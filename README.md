# s-pay-mall-ddd

s-pay-mall-ddd 是 [GroupDeal](https://github.com/byp411426/GroupDeal) 的独立支付商城和支付中台。它负责支付单、支付宝沙箱交易、异步回调验签、主动支付查询、回调补偿、支付成功消息和退款出站消息。

## 服务边界

- GroupDeal 负责商品、营销、拼团、订单、成团、发货和用户消息。
- 本系统负责创建支付单、支付宝交互以及支付状态的权威落库。
- 两个系统通过 HTTP 完成锁单/通知，通过 RabbitMQ 传递支付和退款领域消息。
- 默认端口：支付服务 `8080`，GroupDeal `18093`，统一业务前端 `3000`。

## 技术栈

- Java 8 兼容源码、Spring Boot 2.7.12
- DDD 分层、MyBatis、MySQL 8
- RabbitMQ
- 支付宝 Java SDK、RSA2
- Maven

## 目录结构

```text
s-pay-mall-ddd
├── s-pay-mall-ddd-api
├── s-pay-mall-ddd-domain
├── s-pay-mall-ddd-infrastructure
├── s-pay-mall-ddd-trigger
├── s-pay-mall-ddd-types
├── s-pay-mall-ddd-app
└── docs/dev-ops
```

## 初始化数据库

```sql
CREATE DATABASE `s-pay-mall`
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
```

```bash
mysql -uroot -p s-pay-mall < docs/dev-ops/mysql/sql/s-pay-mall.sql
mysql -uroot -p s-pay-mall < docs/dev-ops/mysql/sql/2026-03-20-s-pay-mall-groupdeal-integration.sql
mysql -uroot -p s-pay-mall < docs/dev-ops/mysql/sql/2026-03-21-s-pay-mall-refund-skeleton.sql
```

## 配置

```bash
cp .env.example .env.local
set -a
source .env.local
set +a
```

必须配置：

- `PAY_MALL_DB_*`
- `RABBITMQ_*`
- `ALIPAY_APP_ID`
- `ALIPAY_MERCHANT_PRIVATE_KEY`
- `ALIPAY_PUBLIC_KEY`
- `ALIPAY_NOTIFY_URL`

可选的微信模板消息变量为空时，不启用微信通知。

## 支付宝沙箱

1. 在支付宝开放平台创建或进入沙箱应用。
2. 生成 RSA2 应用私钥和应用公钥。
3. 上传应用公钥并复制支付宝公钥。
4. 将私钥、公钥写入本机环境变量，禁止提交到 Git。
5. 使用穿透工具将公网地址转发到本机 `8080`。
6. 配置异步通知：

```text
https://你的公网域名/api/v1/alipay/alipay_notify_url
```

7. 配置同步返回：

```text
http://127.0.0.1:8080/api/v1/alipay/pay_result_redirect
```

8. 统一业务前端地址：

```text
http://127.0.0.1:3000/
```

不要使用 `5173`，GroupDeal 统一前端固定运行在 `3000`。

## 启动

先启动 MySQL、RabbitMQ 和 GroupDeal 后端，再启动支付服务：

```bash
mvn clean package -DskipTests

java -jar s-pay-mall-ddd-app/target/s-pay-mall-ddd-app.jar \
  --spring.profiles.active=dev \
  --server.port=8080
```

健康检查可使用支付结果查询接口：

```bash
curl "http://127.0.0.1:8080/api/v1/alipay/query_pay_result?outTradeNo=你的支付单号"
```

本地已为 `PAY_SUCCESS` 的订单会直接返回，不会重复等待支付宝网络。

## 支付状态同步策略

1. 支付宝异步回调验签成功后更新支付单。
2. 同步返回页面主动向支付宝查询。
3. GroupDeal 支付弹窗的“支付完成”按钮主动查询本服务。
4. 定时任务补偿未正确处理的回调。
5. 单笔异常不会阻断同批其他订单，查询按新订单优先。

## 退款

- GroupDeal 发起退款命令。
- 支付系统消费退款消息并调用支付渠道。
- 退款结果通过出站消息可靠投递。
- 开发环境可通过 `alipay.refund.force-noop` 控制是否调用真实沙箱退款；生产环境不得使用假成功。

## 测试

```bash
mvn test
mvn clean package -DskipTests
```

## 安全

- 仓库只保存环境变量占位符。
- 支付宝应用私钥、微信密钥、数据库密码和穿透令牌不得提交。
- 如果密钥曾经写入源码或公开仓库，必须立即在对应平台轮换。
- 回调必须验签，订单金额和商户身份必须以服务端数据为准。
- 可选演示前端只记住账号，不在浏览器保存密码；生产环境仍应由统一网关和服务端会话保护支付接口。

## 可选支付商城前端

`docs/dev-ops/nginx/pay-mall-frontend` 是独立演示前端，默认也使用 `3000`。与 GroupDeal 联调时通常只启动 GroupDeal 统一前端；若要同时启动，请修改该演示前端端口。
