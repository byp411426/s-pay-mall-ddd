# 支付商城前端

基于 React 18 + Vite + TypeScript + Ant Design 的支付商城前端项目。

## 业务流程

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│  登录页面   │────▶│  商城页面   │────▶│  支付跳转   │────▶│  结果页面   │
│  /login     │     │  /mall      │     │ /pay/redirect│     │ /pay/result │
└─────────────┘     └─────────────┘     └─────────────┘     └─────────────┘
      │                   │                   │                   │
      ▼                   ▼                   ▼                   ▼
 获取微信二维码      展示商品列表       接收支付表单HTML      显示支付结果
 轮询登录状态        点击下单按钮       新窗口/当前页提交      (处理中/成功/失败)
 登录成功跳转        创建支付订单       跳转支付宝收银台
```

## 快速开始

```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 构建生产版本
npm run build
```

## 环境配置

复制 `.env.example` 为 `.env` 并配置：

```env
VITE_API_BASE_URL=http://byp.nat100.top
VITE_MOCK_ENABLED=false
```

## 目录结构

```
src/
├── api/          # API 请求封装
├── components/   # 通用组件
├── hooks/        # 自定义 Hooks
├── pages/        # 页面组件
├── router/       # 路由配置
├── styles/       # 全局样式
├── types/        # TypeScript 类型
└── utils/        # 工具函数
```

## 本地联调

1. 确保后端服务已启动
2. 配置 `.env` 中的 `VITE_API_BASE_URL`
3. Vite 已配置代理，开发时会自动转发 `/api` 请求

## Mock 模式

设置 `VITE_MOCK_ENABLED=true` 可在无后端时本地演示。
