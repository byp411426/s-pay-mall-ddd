-- Refund skeleton schema for s-pay-mall-ddd
-- Execute on database: s-pay-mall

CREATE DATABASE IF NOT EXISTS `s-pay-mall` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
USE `s-pay-mall`;

ALTER TABLE pay_order
    ADD COLUMN refund_request_no VARCHAR(64) DEFAULT NULL COMMENT '退款请求号',
    ADD COLUMN refund_channel_no VARCHAR(64) DEFAULT NULL COMMENT '渠道退款号(支付宝交易号)',
    ADD COLUMN refund_amount DECIMAL(10,2) DEFAULT NULL COMMENT '退款金额',
    ADD COLUMN refund_reason VARCHAR(128) DEFAULT NULL COMMENT '退款原因',
    ADD COLUMN refund_fail_reason VARCHAR(256) DEFAULT NULL COMMENT '退款失败原因',
    ADD COLUMN refund_time DATETIME DEFAULT NULL COMMENT '退款完成/失败时间';

CREATE INDEX idx_pay_order_refund_request_no ON pay_order(refund_request_no);
CREATE INDEX idx_pay_order_status_order_time ON pay_order(status, order_time);

CREATE TABLE pay_refund_message
(
    id              BIGINT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT '自增ID',
    message_id      VARCHAR(64)     NOT NULL COMMENT '消息ID',
    command_id      VARCHAR(64)     DEFAULT NULL COMMENT '退款命令ID',
    order_id        VARCHAR(32)     NOT NULL COMMENT '支付订单号',
    message_type    VARCHAR(64)     NOT NULL COMMENT '消息类型',
    message_body    TEXT            NOT NULL COMMENT '消息体JSON',
    message_status  TINYINT         NOT NULL DEFAULT 0 COMMENT '消息状态 0待发送 1发送成功 2发送失败',
    retry_count     INT             NOT NULL DEFAULT 0 COMMENT '重试次数',
    next_retry_time DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '下次重试时间',
    create_time     DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    update_time     DATETIME        NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    PRIMARY KEY (id),
    UNIQUE KEY uk_pay_refund_message_message_id (message_id),
    KEY idx_pay_refund_message_status_retry (message_status, next_retry_time)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='退款本地消息表';
