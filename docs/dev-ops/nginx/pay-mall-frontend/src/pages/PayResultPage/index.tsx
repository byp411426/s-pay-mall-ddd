import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Button, Card, Space, Spin, Tag, Typography } from 'antd';
import { CheckCircleFilled, ClockCircleFilled, CloseCircleFilled } from '@ant-design/icons';
import { queryUserOrders } from '@/api';
import { PayStatus, UserOrder } from '@/types';
import { storage } from '@/utils';
import styles from './index.module.less';

const { Title, Text } = Typography;

interface LocationState {
  status?: PayStatus;
  goodsName?: string;
}

const PayResultPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [currentOrder, setCurrentOrder] = useState<UserOrder | null>(null);
  const [querying, setQuerying] = useState(false);

  const state = (location.state as LocationState | null) || null;
  const tradeStatus = searchParams.get('trade_status');
  const tradeNo = searchParams.get('trade_no');
  const pendingPayContext = storage.getPendingPayContext();
  const orderId = searchParams.get('out_trade_no') || pendingPayContext?.orderId || '';
  const userId = storage.getLoginToken() || '';
  const status = useMemo<PayStatus>(() => {
    if (tradeStatus === 'TRADE_SUCCESS' || tradeStatus === 'TRADE_FINISHED') {
      return 'success';
    }
    if (searchParams.get('status') === 'success' || !!tradeNo) {
      return 'success';
    }
    if (searchParams.get('status') === 'failed') {
      return 'failed';
    }
    return state?.status || 'processing';
  }, [searchParams, state?.status, tradeNo, tradeStatus]);

  const goodsName = state?.goodsName || pendingPayContext?.goodsName || '当前商品';

  useEffect(() => {
    let cancelled = false;
    let timer: number | undefined;
    let redirectTimer: number | undefined;

    const loadOrder = async (retryCount = 0) => {
      if (!userId || !orderId) {
        return;
      }

      try {
        if (!cancelled) {
          setQuerying(true);
        }
        const orders = await queryUserOrders(userId);
        const matchedOrder = orders.find((item) => item.orderId === orderId || item.outTradeNo === orderId) || null;
        if (!cancelled) {
          setCurrentOrder(matchedOrder);
        }

        // 如果订单已支付成功，3秒后自动跳转到商城首页
        if (matchedOrder && matchedOrder.statusDesc !== '未支付' && status === 'success') {
          redirectTimer = window.setTimeout(() => {
            if (!cancelled) {
              storage.clearPayFormHtml();
              storage.clearPendingPayContext();
              navigate('/mall');
            }
          }, 3000);
          return;
        }

        const shouldRetry = retryCount < 8 && (!matchedOrder || matchedOrder.statusDesc === '未支付');
        if (!cancelled && shouldRetry) {
          timer = window.setTimeout(() => {
            void loadOrder(retryCount + 1);
          }, 3000);
        }
      } catch {
        if (!cancelled && retryCount < 5) {
          timer = window.setTimeout(() => {
            void loadOrder(retryCount + 1);
          }, 3000);
        }
      } finally {
        if (!cancelled) {
          setQuerying(false);
        }
      }
    };

    if (status === 'success' || status === 'processing') {
      void loadOrder();
    }

    return () => {
      cancelled = true;
      if (timer) {
        window.clearTimeout(timer);
      }
      if (redirectTimer) {
        window.clearTimeout(redirectTimer);
      }
    };
  }, [orderId, status, userId, navigate]);

  const currentMap: Record<PayStatus, { icon: React.ReactNode; title: string; desc: string; tag: string }> = {
    pending: {
      icon: <ClockCircleFilled className={`${styles.icon} ${styles.processing}`} />,
      title: '订单已创建',
      desc: '订单已经生成，请在支付页面完成付款，完成后状态会自动更新。',
      tag: '等待支付',
    },
    success: {
      icon: <CheckCircleFilled className={`${styles.icon} ${styles.success}`} />,
      title: '支付成功',
      desc: '付款已经完成，订单状态会自动同步刷新。3秒后自动返回商城首页。',
      tag: '支付完成',
    },
    processing: {
      icon: <ClockCircleFilled className={`${styles.icon} ${styles.processing}`} />,
      title: '等待支付完成',
      desc: '请先在打开的支付页面完成付款，成功后可在这里继续查看订单更新。',
      tag: '处理中',
    },
    failed: {
      icon: <CloseCircleFilled className={`${styles.icon} ${styles.failed}`} />,
      title: '支付未完成',
      desc: '这次支付还没有成功落单，你可以返回商城重新发起支付，或稍后再查看。',
      tag: '需要重试',
    },
  };
  const current = currentMap[status];

  const handleGoOrders = () => {
    storage.clearPayFormHtml();
    storage.clearPendingPayContext();
    navigate('/orders');
  };

  const handleGoMall = () => {
    storage.clearPayFormHtml();
    storage.clearPendingPayContext();
    navigate('/mall');
  };

  return (
    <div className={styles.page}>
      <Card className={styles.card}>
        <div className={styles.banner}>
          <Tag bordered={false} className={styles.bannerTag}>{current.tag}</Tag>
          {current.icon}
          <Title level={2} className={styles.title}>{current.title}</Title>
          <Text className={styles.desc}>{current.desc}</Text>
        </div>

        <div className={styles.goodsBlock}>
          <Text className={styles.label}>本次商品</Text>
          <Title level={4} className={styles.goodsName}>{goodsName}</Title>
        </div>

        {(orderId || currentOrder) && (
          <div className={styles.orderStatusBlock}>
            <div>
              <Text className={styles.label}>订单号</Text>
              <Text className={styles.orderCode}>{orderId || currentOrder?.orderId}</Text>
            </div>
            <div className={styles.orderStatusRight}>
              {querying && <Spin size="small" />}
              <Tag bordered={false} className={styles.orderStatusTag}>
                {currentOrder?.statusDesc || (status === 'success' ? '支付成功，等待状态同步' : '等待支付确认')}
              </Tag>
            </div>
          </div>
        )}

        <div className={styles.timeline}>
          <div className={styles.timelineItem}>
            <span className={styles.timelineStep}>1</span>
            <div>
              <Text className={styles.timelineTitle}>确认付款</Text>
              <Text className={styles.timelineText}>完成支付后，订单会进入已付款状态。</Text>
            </div>
          </div>
          <div className={styles.timelineItem}>
            <span className={styles.timelineStep}>2</span>
            <div>
              <Text className={styles.timelineTitle}>订单同步</Text>
              <Text className={styles.timelineText}>系统会自动刷新当前订单的最新结果。</Text>
            </div>
          </div>
          <div className={styles.timelineItem}>
            <span className={styles.timelineStep}>3</span>
            <div>
              <Text className={styles.timelineTitle}>后续跟进</Text>
              <Text className={styles.timelineText}>你可以去订单页查看完整进度和后续状态。</Text>
            </div>
          </div>
        </div>

        {currentOrder && (
          <div className={styles.syncNotice}>
            当前订单状态：{currentOrder.statusDesc}。如需继续查看拼单进度、外部单号或创建时间，可以直接进入订单页。
          </div>
        )}

        <Space size={12} wrap className={styles.actions}>
          <Button type="primary" size="large" onClick={handleGoOrders}>
            查看我的订单
          </Button>
          <Button size="large" onClick={handleGoMall}>
            返回商城继续选购
          </Button>
        </Space>
      </Card>
    </div>
  );
};

export default PayResultPage;
