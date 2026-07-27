import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Card, Empty, Segmented, Skeleton, Tag, Typography, message } from 'antd';
import { ArrowLeftOutlined, ReloadOutlined } from '@ant-design/icons';
import { createPayOrder, PRODUCT_CATALOG, queryUserOrders, refundGroupBuyOrder } from '@/api';
import { UserOrder } from '@/types';
import { handleApiError, storage } from '@/utils';
import { useAuth } from '@/hooks';
import styles from './index.module.less';

const { Title, Text } = Typography;

const filters = ['全部', '未支付', '拼团中', '待发货', '已发货'] as const;

const tagColorMap: Record<string, string> = {
  未支付: 'default',
  拼团中: 'processing',
  待发货: 'warning',
  已发货: 'success',
  已取消: 'error',
  支付超时: 'error',
  已退款: 'success',
};

const refundTagColorMap: Record<string, string> = {
  NO_PAY_CANCELED: 'default',
  REFUNDED: 'success',
  REFUND_PROCESSING: 'processing',
  REFUND_FAIL: 'error',
};

const source = 's01';
const channel = 'c01';
const ORDER_PAY_TIMEOUT_SECONDS = 30 * 60;

const getUnpaidRemainSeconds = (createTime: string, nowTs: number) => {
  const createTs = new Date(createTime).getTime();
  const elapsed = Math.floor((nowTs - createTs) / 1000);
  return Math.max(ORDER_PAY_TIMEOUT_SECONDS - elapsed, 0);
};

const formatCountdown = (seconds: number) => {
  const minutes = Math.floor(seconds / 60).toString().padStart(2, '0');
  const secs = Math.floor(seconds % 60).toString().padStart(2, '0');
  return `${minutes}:${secs}`;
};

const OrderPage: React.FC = () => {
  const navigate = useNavigate();
  const { userId, checkAuth } = useAuth();
  const [orders, setOrders] = useState<UserOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentFilter, setCurrentFilter] = useState<(typeof filters)[number]>('全部');
  const [repayingOrderId, setRepayingOrderId] = useState<string | null>(null);
  const [refundingTradeNo, setRefundingTradeNo] = useState<string | null>(null);
  const [nowTs, setNowTs] = useState(Date.now());

  useEffect(() => {
    if (!checkAuth() || !userId) {
      return;
    }
    void loadOrders(userId);
  }, [userId, checkAuth]);

  useEffect(() => {
    const timer = window.setInterval(() => setNowTs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const loadOrders = async (currentUserId: string) => {
    try {
      setLoading(true);
      const result = await queryUserOrders(currentUserId);
      setOrders(result);
    } catch (error) {
      handleApiError(error);
    } finally {
      setLoading(false);
    }
  };

  const filteredOrders = useMemo(() => {
    if (currentFilter === '全部') return orders;
    return orders.filter((item) => item.statusDesc === currentFilter);
  }, [orders, currentFilter]);

  const formatTime = (value: string) => new Date(value).toLocaleString('zh-CN');

  const canRefundOrder = (order: UserOrder) => {
    if (typeof order.canRefund === 'boolean') {
      return order.canRefund;
    }

    if (order.status === 0) {
      return true;
    }

    return order.status === 1 && (order.deliveryStatus == null || order.deliveryStatus === 0);
  };

  const resolveRefundButtonText = (order: UserOrder) => {
    if (order.refundButtonText) {
      return order.refundButtonText;
    }

    if (order.status === 0) {
      return '取消订单';
    }

    return canRefundOrder(order) ? '申请退款' : '';
  };

  const handleRepay = async (order: UserOrder) => {
    if (!userId) {
      return;
    }

    if (getUnpaidRemainSeconds(order.createTime, Date.now()) <= 0) {
      message.warning('订单已超过 30 分钟未支付，系统将自动取消并退回优惠券');
      return;
    }

    const matchedProduct = PRODUCT_CATALOG.find((item) => item.goodsId === order.goodsId);
    const productId = matchedProduct?.productId || order.goodsId;

    try {
      setRepayingOrderId(order.orderId);
      const response = await createPayOrder({
        userId,
        productId,
        teamId: order.teamId,
        activityId: order.activityId,
        goodsId: order.goodsId,
        couponId: order.couponId,
        source,
        channel,
      });

      if (response.code !== '0000' || !response.data) {
        message.error(response.info || '拉起支付失败，请稍后重试');
        return;
      }

      storage.setPayFormHtml(response.data);
      storage.setPendingPayContext({
        orderId: order.orderId,
        goodsName: order.goodsName,
        teamId: order.teamId,
      });
      navigate('/pay/redirect', {
        state: {
          formHtml: response.data,
          goodsName: order.goodsName,
          orderId: order.orderId,
        },
      });
    } catch (error) {
      handleApiError(error);
    } finally {
      setRepayingOrderId(null);
    }
  };

  const handleRefund = async (order: UserOrder) => {
    if (!userId) {
      return;
    }

    const buttonText = resolveRefundButtonText(order);
    const confirmText = order.status === 0
      ? `确认取消订单 ${order.orderId} 吗？已锁定库存和优惠券会自动退回。`
      : `确认提交${buttonText}吗？退款成功后会同步回退当前拼团订单。`;

    if (!window.confirm(confirmText)) {
      return;
    }

    try {
      setRefundingTradeNo(order.outTradeNo);
      const response = await refundGroupBuyOrder({
        userId,
        outTradeNo: order.outTradeNo,
        refundReason: order.status === 0 ? '用户主动取消未支付订单' : '用户主动申请退款',
        triggerSource: 'pay-mall-order-page',
      });

      if (response.code !== '0000' || !response.data) {
        message.error(response.info || `${buttonText}失败，请稍后重试`);
        return;
      }

      message.success(response.data.message || response.data.refundStatusDesc || `${buttonText}成功`);
      await loadOrders(userId);
    } catch (error) {
      handleApiError(error);
    } finally {
      setRefundingTradeNo(null);
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.topBar}>
        <Button icon={<ArrowLeftOutlined />} className={styles.topBtn} onClick={() => navigate('/mall')}>
          返回商城
        </Button>
        <Title level={3} className={styles.title}>我的拼团订单</Title>
        <Button
          icon={<ReloadOutlined />}
          className={styles.topBtn}
          onClick={() => userId && void loadOrders(userId)}
        >
          刷新
        </Button>
      </div>

      <Card className={styles.summary}>
        <div>
          <Text className={styles.summaryLabel}>当前账号</Text>
          <Title level={4} className={styles.summaryValue}>{userId}</Title>
        </div>
        <div>
          <Text className={styles.summaryLabel}>订单总数</Text>
          <Title level={4} className={styles.summaryValue}>{orders.length}</Title>
        </div>
        <div>
          <Text className={styles.summaryLabel}>待跟进</Text>
          <Title level={4} className={styles.summaryValue}>
            {orders.filter((item) => item.statusDesc === '拼团中' || item.statusDesc === '待发货').length}
          </Title>
        </div>
      </Card>

      <div className={styles.filterBar}>
        <Segmented
          options={filters as unknown as string[]}
          value={currentFilter}
          onChange={(value) => setCurrentFilter(value as (typeof filters)[number])}
        />
      </div>

      {loading ? (
        <div className={styles.skeletons}>
          {Array.from({ length: 3 }).map((_, index) => (
            <Card key={index} className={styles.orderCard}>
              <Skeleton active paragraph={{ rows: 4 }} />
            </Card>
          ))}
        </div>
      ) : filteredOrders.length === 0 ? (
        <Empty
          description="当前筛选条件下暂无订单"
          image={Empty.PRESENTED_IMAGE_SIMPLE}
        >
          <Button type="primary" onClick={() => navigate('/mall')}>去拼团</Button>
        </Empty>
      ) : (
        <div className={styles.orderList}>
          {filteredOrders.map((order) => {
            const isUnpaid = order.statusDesc === '未支付';
            const remainSeconds = isUnpaid ? getUnpaidRemainSeconds(order.createTime, nowTs) : 0;
            const timeout = isUnpaid && remainSeconds <= 0;
            const canRefund = canRefundOrder(order);
            const refundButtonText = resolveRefundButtonText(order);
            const showActionBar = isUnpaid || canRefund;

            return (
              <Card key={order.orderId} className={styles.orderCard}>
                <div className={styles.orderHeader}>
                  <div>
                    <Text className={styles.orderCode}>订单号 {order.orderId}</Text>
                    <Title level={5} className={styles.orderName}>{order.goodsName || order.goodsId}</Title>
                  </div>
                  <Tag color={tagColorMap[order.statusDesc] || 'default'} className={styles.statusTag}>
                    {order.statusDesc}
                  </Tag>
                </div>

                <div className={styles.orderBody}>
                  <div className={styles.metric}>
                    <span className={styles.metricLabel}>拼团价格</span>
                    <span className={styles.metricValue}>¥{Number(order.payPrice).toFixed(2)}</span>
                  </div>
                  <div className={styles.metric}>
                    <span className={styles.metricLabel}>活动优惠</span>
                    <span className={styles.metricValue}>¥{Number(order.deductionPrice).toFixed(2)}</span>
                  </div>
                  <div className={styles.metric}>
                    <span className={styles.metricLabel}>用券优惠</span>
                    <span className={styles.metricValue}>¥{Number(order.couponDiscountPrice || 0).toFixed(2)}</span>
                  </div>
                  <div className={styles.metric}>
                    <span className={styles.metricLabel}>拼团进度</span>
                    <span className={styles.metricValue}>{order.completeCount || 0}/{order.targetCount || 0}</span>
                  </div>
                </div>

                <div className={styles.orderFooter}>
                  <Text className={styles.metaText}>团号：{order.teamId}</Text>
                  <Text className={styles.metaText}>外部单号：{order.outTradeNo}</Text>
                  {order.couponName && (
                    <Text className={styles.metaText}>已用优惠券：{order.couponName}</Text>
                  )}
                  <Text className={styles.metaText}>下单时间：{formatTime(order.createTime)}</Text>
                </div>

                {order.refundStatusDesc && (
                  <div className={styles.refundRow}>
                    <Text className={styles.refundLabel}>售后状态</Text>
                    <Tag color={refundTagColorMap[order.refundStatus || ''] || 'default'} className={styles.refundTag}>
                      {order.refundStatusDesc}
                    </Tag>
                  </div>
                )}

                {showActionBar && (
                  <div className={styles.orderActions}>
                    <div className={styles.actionHint}>
                      {isUnpaid ? (
                        <Text className={timeout ? styles.timeoutText : styles.countdownText}>
                          {timeout
                            ? '支付已超时，系统将自动取消并退回优惠券'
                            : `请在 ${formatCountdown(remainSeconds)} 内支付，超时将自动取消并退回优惠券`}
                        </Text>
                      ) : (
                        <Text className={styles.refundHint}>未发货前支持原路退款，提交后会自动同步拼团状态。</Text>
                      )}
                    </div>

                    <div className={styles.actionButtons}>
                      {canRefund && (
                        <Button
                          disabled={timeout && isUnpaid}
                          loading={refundingTradeNo === order.outTradeNo}
                          onClick={() => void handleRefund(order)}
                        >
                          {refundButtonText}
                        </Button>
                      )}
                      {isUnpaid && (
                        <Button
                          type="primary"
                          disabled={timeout}
                          loading={repayingOrderId === order.orderId}
                          onClick={() => void handleRepay(order)}
                        >
                          重新支付
                        </Button>
                      )}
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default OrderPage;
