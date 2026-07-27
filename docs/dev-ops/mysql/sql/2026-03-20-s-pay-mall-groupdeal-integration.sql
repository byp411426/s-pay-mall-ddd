CREATE DATABASE IF NOT EXISTS `s-pay-mall` DEFAULT CHARACTER SET utf8mb4;
USE `s-pay-mall`;

SET @db_name = DATABASE();

SET @sql = IF(
    EXISTS(
        SELECT 1
        FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = @db_name
          AND TABLE_NAME = 'pay_order'
          AND COLUMN_NAME = 'team_id'
    ),
    'SELECT 1',
    'ALTER TABLE pay_order ADD COLUMN team_id VARCHAR(32) DEFAULT NULL COMMENT ''拼团组队ID'' AFTER order_id'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = IF(
    EXISTS(
        SELECT 1
        FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = @db_name
          AND TABLE_NAME = 'pay_order'
          AND COLUMN_NAME = 'coupon_id'
    ),
    'SELECT 1',
    'ALTER TABLE pay_order ADD COLUMN coupon_id VARCHAR(64) DEFAULT NULL COMMENT ''用户优惠券ID'' AFTER group_buy_order_id'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = IF(
    EXISTS(
        SELECT 1
        FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = @db_name
          AND TABLE_NAME = 'pay_order'
          AND COLUMN_NAME = 'coupon_name'
    ),
    'SELECT 1',
    'ALTER TABLE pay_order ADD COLUMN coupon_name VARCHAR(128) DEFAULT NULL COMMENT ''优惠券名称'' AFTER coupon_id'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = IF(
    EXISTS(
        SELECT 1
        FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = @db_name
          AND TABLE_NAME = 'pay_order'
          AND COLUMN_NAME = 'coupon_type'
    ),
    'SELECT 1',
    'ALTER TABLE pay_order ADD COLUMN coupon_type VARCHAR(32) DEFAULT NULL COMMENT ''优惠券类型'' AFTER coupon_name'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = IF(
    EXISTS(
        SELECT 1
        FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = @db_name
          AND TABLE_NAME = 'pay_order'
          AND COLUMN_NAME = 'coupon_discount_amount'
    ),
    'SELECT 1',
    'ALTER TABLE pay_order ADD COLUMN coupon_discount_amount DECIMAL(10,2) DEFAULT 0.00 COMMENT ''优惠券抵扣金额'' AFTER coupon_type'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = IF(
    EXISTS(
        SELECT 1
        FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = @db_name
          AND TABLE_NAME = 'pay_order'
          AND COLUMN_NAME = 'activity_id'
    ),
    'SELECT 1',
    'ALTER TABLE pay_order ADD COLUMN activity_id BIGINT(20) DEFAULT NULL COMMENT ''拼团活动ID'' AFTER team_id'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = IF(
    EXISTS(
        SELECT 1
        FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = @db_name
          AND TABLE_NAME = 'pay_order'
          AND COLUMN_NAME = 'goods_id'
    ),
    'SELECT 1',
    'ALTER TABLE pay_order ADD COLUMN goods_id VARCHAR(32) DEFAULT NULL COMMENT ''拼团商品ID'' AFTER activity_id'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = IF(
    EXISTS(
        SELECT 1
        FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = @db_name
          AND TABLE_NAME = 'pay_order'
          AND COLUMN_NAME = 'source'
    ),
    'SELECT 1',
    'ALTER TABLE pay_order ADD COLUMN source VARCHAR(16) DEFAULT NULL COMMENT ''渠道'' AFTER goods_id'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = IF(
    EXISTS(
        SELECT 1
        FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = @db_name
          AND TABLE_NAME = 'pay_order'
          AND COLUMN_NAME = 'channel'
    ),
    'SELECT 1',
    'ALTER TABLE pay_order ADD COLUMN channel VARCHAR(16) DEFAULT NULL COMMENT ''来源'' AFTER source'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = IF(
    EXISTS(
        SELECT 1
        FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = @db_name
          AND TABLE_NAME = 'pay_order'
          AND COLUMN_NAME = 'group_buy_order_id'
    ),
    'SELECT 1',
    'ALTER TABLE pay_order ADD COLUMN group_buy_order_id VARCHAR(32) DEFAULT NULL COMMENT ''拼团锁单订单ID'' AFTER channel'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = IF(
    EXISTS(
        SELECT 1
        FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = @db_name
          AND TABLE_NAME = 'pay_order'
          AND COLUMN_NAME = 'alipay_trade_no'
    ),
    'SELECT 1',
    'ALTER TABLE pay_order ADD COLUMN alipay_trade_no VARCHAR(64) DEFAULT NULL COMMENT ''支付宝交易号'' AFTER pay_url'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @sql = IF(
    EXISTS(
        SELECT 1
        FROM information_schema.STATISTICS
        WHERE TABLE_SCHEMA = @db_name
          AND TABLE_NAME = 'pay_order'
          AND INDEX_NAME = 'idx_user_product_activity'
    ),
    'SELECT 1',
    'CREATE INDEX idx_user_product_activity ON pay_order(user_id, product_id, activity_id)'
);
PREPARE stmt FROM @sql;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;
