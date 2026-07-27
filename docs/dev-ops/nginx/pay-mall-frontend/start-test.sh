#!/bin/bash

# 前端快速启动脚本
# 用于测试前端优化效果

echo "================================"
echo "前端优化测试启动脚本"
echo "================================"
echo ""

# 检查是否在正确的目录
FRONTEND_DIR="/Users/linnuo/IdeaProjects/java_project/s-pay-mall-ddd/docs/dev-ops/nginx/pay-mall-frontend"

if [ ! -d "$FRONTEND_DIR" ]; then
    echo "❌ 错误：前端目录不存在"
    exit 1
fi

cd "$FRONTEND_DIR" || exit 1

echo "✅ 当前目录：$(pwd)"
echo ""

# 检查node_modules
if [ ! -d "node_modules" ]; then
    echo "📦 检测到未安装依赖，正在安装..."
    npm install
    echo ""
fi

# 检查MinIO是否运行
echo "🔍 检查MinIO服务..."
MINIO_STATUS=$(curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:19000/minio/health/live 2>/dev/null)

if [ "$MINIO_STATUS" = "200" ]; then
    echo "✅ MinIO服务正常运行 (端口19000)"
else
    echo "⚠️  MinIO服务未运行，请先启动："
    echo "   cd /Users/linnuo/IdeaProjects/java_project/s-pay-mall-ddd/docs/dev-ops"
    echo "   docker-compose -f docker-compose-minio.yml up -d"
    echo ""
fi

# 检查MinIO控制台
echo "🌐 MinIO控制台：http://127.0.0.1:19001"
echo "   用户名：malladmin"
echo "   密码：malladmin123"
echo ""

# 检查后端服务
echo "🔍 检查后端服务..."
PAY_MALL_STATUS=$(curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:8080/actuator/health 2>/dev/null)
GROUP_DEAL_STATUS=$(curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:8092/actuator/health 2>/dev/null)

if [ "$PAY_MALL_STATUS" = "200" ]; then
    echo "✅ 支付商城后端正常 (端口8080)"
else
    echo "⚠️  支付商城后端未运行 (端口8080)"
fi

if [ "$GROUP_DEAL_STATUS" = "200" ]; then
    echo "✅ 拼团营销后端正常 (端口8092)"
else
    echo "⚠️  拼团营销后端未运行 (端口8092)"
fi
echo ""

# 显示优化清单
echo "📋 本次优化内容："
echo "   ✅ 商品首页：添加商品图片，拼多多风格布局"
echo "   ✅ 商品详情：大图展示，优化价格区域"
echo "   ✅ 抽奖页面：转盘动画优化（3.8s→2.2s），立即显示中奖"
echo "   ✅ 登录页面：简化冗余文案"
echo ""

# 显示测试要点
echo "🧪 测试要点："
echo "   1. 商品卡片是否显示图片（图片未上传会显示占位符）"
echo "   2. 抽奖转盘是否流畅，中奖是否立即显示"
echo "   3. 登录页面文案是否简洁"
echo ""

echo "🚀 启动开发服务器..."
echo "   前端地址：http://localhost:3000"
echo ""

# 启动开发服务器
npm run dev
