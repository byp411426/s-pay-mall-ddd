# MinIO 商品图片上传指南

## 快速上传步骤

### 方式1：通过MinIO控制台上传（推荐）

1. **访问MinIO控制台**
   ```
   http://127.0.0.1:19001
   ```

2. **登录**
   - 用户名：`malladmin`
   - 密码：`malladmin123`

3. **进入bucket**
   - 点击左侧 `Buckets`
   - 点击 `mall-assets`

4. **创建目录**
   - 如果没有 `catalog` 目录，点击 `Create new path`
   - 输入 `catalog`
   - 点击 `Create`

5. **上传图片**
   - 进入 `catalog` 目录
   - 点击 `Upload` 按钮
   - 选择图片文件（按照下面的命名规范）
   - 点击 `Upload`

---

### 方式2：使用MinIO Client (mc)

```bash
# 1. 配置mc客户端
mc alias set myminio http://127.0.0.1:19000 malladmin malladmin123

# 2. 上传图片（假设图片在当前目录）
mc cp mybatis.png myminio/mall-assets/catalog/
mc cp spring-microservice.png myminio/mall-assets/catalog/
mc cp redis.png myminio/mall-assets/catalog/
mc cp rabbitmq.png myminio/mall-assets/catalog/
mc cp ddd-pay.png myminio/mall-assets/catalog/
mc cp kafka.png myminio/mall-assets/catalog/

# 3. 验证上传
mc ls myminio/mall-assets/catalog/
```

---

### 方式3：使用curl上传

```bash
# 上传单个文件
curl -X PUT \
  -H "Content-Type: image/png" \
  --user malladmin:malladmin123 \
  --data-binary @mybatis.png \
  http://127.0.0.1:19000/mall-assets/catalog/mybatis.png
```

---

## 图片命名规范

根据代码中的配置，图片文件名必须严格按照以下命名：

| 商品ID | 商品名称 | 图片文件名 |
|--------|----------|-----------|
| 9890001 | MyBatis 从入门到精通 | `mybatis.png` |
| 9890002 | Spring 微服务实战 | `spring-microservice.png` |
| 9890003 | Redis 入门指南 | `redis.png` |
| 9890004 | RabbitMQ 实战指南 | `rabbitmq.png` |
| 9890005 | DDD Pay 架构专题 | `ddd-pay.png` |
| 9890006 | Kafka 入门与实战 | `kafka.png` |

⚠️ **注意**：文件名必须完全一致，包括大小写！

---

## 图片规格建议

### 尺寸要求
- **推荐尺寸**: 720 x 960 像素（3:4 比例）
- **最小尺寸**: 540 x 720 像素
- **最大尺寸**: 1080 x 1440 像素

### 文件格式
- **支持格式**: PNG, JPG, JPEG, WebP
- **推荐格式**: PNG（透明背景）或 JPG（压缩后）

### 文件大小
- **单张图片**: 不超过 500 KB
- **优化建议**: 使用 TinyPNG 或 ImageOptim 压缩

---

## 图片设计建议

### 书籍封面设计元素
1. **背景渐变**：使用商品accent颜色
   - MyBatis: `#c5513f` (sunrise)
   - Spring: `#c14766` (berry)
   - Redis: `#d76d2b` (orange)
   - RabbitMQ: `#b88630` (gold)
   - DDD Pay: `#2d8f7b` (mint)
   - Kafka: `#2967a8` (ocean)

2. **品牌标识**：添加"鲸选书城"logo

3. **技术图标**：展示对应的技术栈logo

4. **文字排版**：
   - 主标题：商品名称
   - 副标题：技术要点
   - 底部：出版信息

### 参考模板
代码中已有SVG占位图生成器，可以参考其设计：
```typescript
// src/api/index.ts - createPlaceholderCover 函数
// 包含渐变背景、标题、品牌标识等元素
```

---

## 验证图片上传

### 1. 通过浏览器验证
访问以下URL，应该能看到图片：
```
http://127.0.0.1:19000/mall-assets/catalog/mybatis.png
http://127.0.0.1:19000/mall-assets/catalog/spring-microservice.png
http://127.0.0.1:19000/mall-assets/catalog/redis.png
http://127.0.0.1:19000/mall-assets/catalog/rabbitmq.png
http://127.0.0.1:19000/mall-assets/catalog/ddd-pay.png
http://127.0.0.1:19000/mall-assets/catalog/kafka.png
```

### 2. 通过mc验证
```bash
mc ls myminio/mall-assets/catalog/
```

应该看到类似输出：
```
[2026-03-21 10:30:00 CST] 120KiB STANDARD mybatis.png
[2026-03-21 10:30:01 CST] 135KiB STANDARD spring-microservice.png
[2026-03-21 10:30:02 CST] 128KiB STANDARD redis.png
[2026-03-21 10:30:03 CST] 142KiB STANDARD rabbitmq.png
[2026-03-21 10:30:04 CST] 115KiB STANDARD ddd-pay.png
[2026-03-21 10:30:05 CST] 138KiB STANDARD kafka.png
```

### 3. 通过前端验证
启动前端后访问 http://localhost:3000/mall
- 如果图片上传成功，会显示真实图片
- 如果图片未上传，会显示SVG占位图

---

## 常见问题

### Q1: 图片上传后无法访问
**原因**: bucket权限未设置
**解决**:
```bash
mc anonymous set download myminio/mall-assets
```

### Q2: 前端显示403 Forbidden
**原因**: MinIO CORS配置问题
**解决**: 检查docker-compose配置，确保端口映射正确

### Q3: 图片显示模糊
**原因**: 图片尺寸过小或压缩过度
**解决**: 使用推荐尺寸（720x960）并适当压缩

### Q4: 上传后前端不显示
**原因**: 浏览器缓存
**解决**:
- 清除浏览器缓存
- 或在URL后加时间戳 `?t=123456`
- 或使用硬刷新 Ctrl+Shift+R (Windows) / Cmd+Shift+R (Mac)

---

## 快速测试图片

如果暂时没有图片素材，可以：

1. **使用在线工具生成测试图片**
   - https://placeholder.com/
   - 生成 720x960 尺寸的彩色占位图

2. **使用代码中的SVG占位图**
   - 前端会自动降级到SVG占位图
   - 可以先测试其他功能，后续再上传真实图片

3. **下载免费图片素材**
   - Unsplash: https://unsplash.com/
   - Pexels: https://www.pexels.com/
   - 搜索技术书籍相关图片

---

## 批量上传脚本

创建批量上传脚本 `upload-images.sh`:

```bash
#!/bin/bash

# MinIO配置
MINIO_ENDPOINT="http://127.0.0.1:19000"
MINIO_USER="malladmin"
MINIO_PASS="malladmin123"
BUCKET="mall-assets"
PREFIX="catalog"

# 图片目录（修改为你的图片所在目录）
IMAGE_DIR="./images"

# 图片文件列表
images=(
    "mybatis.png"
    "spring-microservice.png"
    "redis.png"
    "rabbitmq.png"
    "ddd-pay.png"
    "kafka.png"
)

echo "开始上传图片到MinIO..."

for image in "${images[@]}"; do
    if [ -f "$IMAGE_DIR/$image" ]; then
        echo "上传: $image"
        curl -X PUT \
            -H "Content-Type: image/png" \
            --user $MINIO_USER:$MINIO_PASS \
            --data-binary @"$IMAGE_DIR/$image" \
            "$MINIO_ENDPOINT/$BUCKET/$PREFIX/$image"
        echo "✅ $image 上传成功"
    else
        echo "⚠️  文件不存在: $IMAGE_DIR/$image"
    fi
done

echo "上传完成！"
echo "验证地址: $MINIO_ENDPOINT/$BUCKET/$PREFIX/"
```

使用方法：
```bash
chmod +x upload-images.sh
./upload-images.sh
```

---

## 图片访问URL规则

前端通过以下方式构建图片URL：

```typescript
// src/api/index.ts
const ASSET_BASE_URL = import.meta.env.VITE_ASSET_BASE_URL || 'http://127.0.0.1:19000/mall-assets/catalog';

// 商品图片URL
coverImageUrl: `${ASSET_BASE_URL}/${item.coverKey}`

// 例如：
// http://127.0.0.1:19000/mall-assets/catalog/mybatis.png
```

确保：
1. MinIO服务运行在 19000 端口
2. bucket名称为 `mall-assets`
3. 目录名称为 `catalog`
4. 文件名与 `coverKey` 一致
