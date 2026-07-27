#!/bin/bash

echo "🧹 清理所有缓存..."

# 清理构建产物
rm -rf dist
echo "✅ dist 已删除"

# 清理vite缓存
rm -rf .vite
rm -rf node_modules/.vite
echo "✅ vite 缓存已清理"

# 重新构建
echo ""
echo "🔨 重新构建..."
npm run build

echo ""
echo "✅ 构建完成！"
echo ""
echo "📋 接下来请："
echo "1. 在浏览器中打开 http://localhost:3000"
echo "2. 按 Cmd+Shift+R (Mac) 或 Ctrl+Shift+R (Windows) 硬刷新"
echo "3. 或者打开开发者工具 → Network → 勾选 Disable cache"
echo "4. 然后运行: npm run dev"
