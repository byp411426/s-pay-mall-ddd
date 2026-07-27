# 鲸选书城对象存储

这里使用 MinIO 作为商品图片文件存储服务，Docker 启动后即可给商城前端提供公开图片地址。

## 启动方式

```bash
docker compose -f /Users/linnuo/IdeaProjects/java_project/s-pay-mall-ddd/docs/dev-ops/docker-compose-minio.yml up -d
```

启动后可访问：

- MinIO API: `http://127.0.0.1:19000`
- MinIO Console: `http://127.0.0.1:19001`
- 用户名: `malladmin`
- 密码: `malladmin123`

默认会自动创建并公开一个桶：`mall-assets`

## 前端默认图片路径

前端已经默认读取下面这些对象路径：

- `mall-assets/catalog/mybatis.png`
- `mall-assets/catalog/spring-microservice.png`
- `mall-assets/catalog/redis.png`
- `mall-assets/catalog/rabbitmq.png`
- `mall-assets/catalog/ddd-pay.png`
- `mall-assets/catalog/kafka.png`

## 上传商品图

你可以在 Console 里直接上传到 `mall-assets/catalog/` 目录。

如果要用命令行，可参考：

```bash
docker run --rm --network host -v /your/local/image/folder:/upload minio/mc   sh -c "
  mc alias set local http://127.0.0.1:19000 malladmin malladmin123 &&
  mc cp /upload/mybatis.png local/mall-assets/catalog/mybatis.png &&
  mc cp /upload/spring-microservice.png local/mall-assets/catalog/spring-microservice.png &&
  mc cp /upload/redis.png local/mall-assets/catalog/redis.png &&
  mc cp /upload/rabbitmq.png local/mall-assets/catalog/rabbitmq.png &&
  mc cp /upload/ddd-pay.png local/mall-assets/catalog/ddd-pay.png &&
  mc cp /upload/kafka.png local/mall-assets/catalog/kafka.png
  "
```

前端环境变量已经默认配置为：

```env
VITE_ASSET_BASE_URL=http://127.0.0.1:19000/mall-assets/catalog
```
