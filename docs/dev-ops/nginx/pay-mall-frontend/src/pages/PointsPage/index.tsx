import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Card, Empty, List, Modal, Skeleton, Typography, message } from 'antd';
import { ArrowLeftOutlined } from '@ant-design/icons';
import { Wheel } from 'react-custom-roulette';
import { checkIn, drawLottery, queryMarketingOverview } from '@/api';
import { DrawLotteryResult, MarketingOverview } from '@/types';
import { groupCouponsByKind, handleApiError } from '@/utils';
import { useAuth } from '@/hooks';
import styles from './index.module.less';

const { Title, Text } = Typography;

// 转盘数据 - 8个奖品
const wheelData = [
  { option: '10积分', style: { backgroundColor: '#B2F5EA', textColor: '#333' } },
  { option: '95折券', style: { backgroundColor: '#B3E5FC', textColor: '#333' } },
  { option: '满50减5', style: { backgroundColor: '#F8BBD0', textColor: '#333' } },
  { option: '立减5元', style: { backgroundColor: '#E1BEE7', textColor: '#333' } },
  { option: '免单券', style: { backgroundColor: '#FFCCBC', textColor: '#333' } },
  { option: '满100减10', style: { backgroundColor: '#C5E1A5', textColor: '#333' } },
  { option: '8折券', style: { backgroundColor: '#B2EBF2', textColor: '#333' } },
  { option: '5折券', style: { backgroundColor: '#D1C4E9', textColor: '#333' } },
];

// 后端奖品名称到转盘索引的映射
const rewardIndexMap: Record<string, number> = {
  '10积分': 0,
  '95折券': 1,
  '9.5折券': 1,
  '满50减5': 2,
  '满50减5元券': 2,
  '立减5元': 3,
  '立减5元券': 3,
  '免单券': 4,
  '100元内免单券': 4,
  '满100减10': 5,
  '满100减10元券': 5,
  '8折券': 6,
  '全场8折券': 6,
  '5折券': 7,
  '100元内5折券': 7,
};

const resolveWheelIndex = (rewardName?: string) => {
  if (!rewardName) return 0;
  if (rewardName in rewardIndexMap) return rewardIndexMap[rewardName];
  const matched = Object.entries(rewardIndexMap).find(([key]) => rewardName.includes(key));
  return matched?.[1] ?? 0;
};

const PointsPage: React.FC = () => {
  const navigate = useNavigate();
  const { userId, checkAuth } = useAuth();
  const [loading, setLoading] = useState(true);
  const [checkingIn, setCheckingIn] = useState(false);
  const [overview, setOverview] = useState<MarketingOverview | null>(null);
  const [latestDrawResult, setLatestDrawResult] = useState<DrawLotteryResult | null>(null);
  const [drawModalOpen, setDrawModalOpen] = useState(false);

  // 转盘状态
  const [mustSpin, setMustSpin] = useState(false);
  const [prizeNumber, setPrizeNumber] = useState(0);

  const loadOverview = async (currentUserId: string) => {
    try {
      setLoading(true);
      const result = await queryMarketingOverview(currentUserId);
      setOverview(result);
    } catch (error) {
      handleApiError(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!checkAuth() || !userId) {
      return;
    }
    void loadOverview(userId);
  }, [checkAuth, userId]);

  const handleCheckIn = async () => {
    if (!userId) return;
    setCheckingIn(true);
    try {
      const response = await checkIn(userId);
      if (response.code === '0000' && response.data) {
        message.success(response.data.gainedPoints > 0 ? `签到成功，+${response.data.gainedPoints} 积分` : '今日已签到');
        await loadOverview(userId);
      } else {
        message.warning(response.info || '签到失败');
      }
    } catch (error) {
      handleApiError(error);
    } finally {
      setCheckingIn(false);
    }
  };

  const handleDrawLottery = async () => {
    if (!userId || mustSpin) return;
    try {
      const response = await drawLottery({ userId, source: 's01', channel: 'c01' });
      if (response.code !== '0000' || !response.data) {
        message.error(response.info || '抽奖失败，请稍后再试');
        return;
      }

      // 计算目标索引
      const targetIndex = resolveWheelIndex(response.data.primaryReward.rewardName);

      console.log('=== 抽奖调试信息 ===');
      console.log('后端返回奖品:', response.data.primaryReward.rewardName);
      console.log('映射到索引:', targetIndex);
      console.log('索引对应奖品:', wheelData[targetIndex].option);

      // 设置中奖结果并启动转盘
      setLatestDrawResult(response.data);
      setPrizeNumber(targetIndex);
      setMustSpin(true);
    } catch (error) {
      handleApiError(error);
    }
  };

  // 转盘停止后的回调
  const handleStopSpinning = async () => {
    setMustSpin(false);
    setDrawModalOpen(true);
    // 刷新数据
    if (userId) {
      await loadOverview(userId);
    }
  };

  const canDraw = useMemo(() => {
    if (!overview) return false;
    return overview.availablePoints >= overview.drawCostPoints;
  }, [overview]);

  const groupedCoupons = useMemo(() => {
    return groupCouponsByKind(overview?.couponList || []);
  }, [overview]);

  return (
    <div className={styles.page}>
      <div className={styles.topBar}>
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/mall')}>返回首页</Button>
        <Button onClick={() => navigate('/orders')}>我的订单</Button>
      </div>

      {loading ? (
        <Skeleton active paragraph={{ rows: 8 }} />
      ) : !overview ? (
        <Empty description="积分中心暂不可用，请稍后重试" />
      ) : (
        <>
          <Card className={styles.infoCard}>
            <div className={styles.infoGrid}>
              <div>
                <Text className={styles.label}>当前积分</Text>
                <div className={styles.value}>{overview.availablePoints}</div>
              </div>
              <div>
                <Text className={styles.label}>累计抽奖</Text>
                <div className={styles.value}>{overview.totalDrawCount}</div>
              </div>
              <div>
                <Text className={styles.label}>可用优惠券</Text>
                <div className={styles.value}>{overview.availableCouponCount}</div>
              </div>
            </div>
            <div className={styles.actionRow}>
              <Button onClick={() => void handleCheckIn()} loading={checkingIn}>签到得积分</Button>
              <Text>每次抽奖消耗 {overview.drawCostPoints} 积分</Text>
            </div>
          </Card>

          <Card className={styles.wheelCard}>
            <Title level={4}>好运大转盘</Title>
            <div className={styles.wheelWrapper}>
              <Wheel
                mustStartSpinning={mustSpin}
                prizeNumber={prizeNumber}
                data={wheelData}
                onStopSpinning={() => void handleStopSpinning()}
                backgroundColors={['#B2F5EA', '#B3E5FC', '#F8BBD0', '#E1BEE7', '#FFCCBC', '#C5E1A5', '#B2EBF2', '#D1C4E9']}
                textColors={['#333']}
                outerBorderColor="#FF5252"
                outerBorderWidth={3}
                innerRadius={25}
                innerBorderColor="#FF5252"
                innerBorderWidth={3}
                radiusLineColor="#fff"
                radiusLineWidth={1}
                fontSize={14}
                spinDuration={0.5}
              />
              <button
                className={`${styles.btn} ${mustSpin ? styles.btnDisabled : ''}`}
                onClick={() => void handleDrawLottery()}
                disabled={mustSpin || !canDraw}
              >
                {mustSpin ? '抽奖中' : '抽奖'}
              </button>
            </div>
          </Card>

          <Card className={styles.couponCard}>
            <Title level={4}>我的优惠券（{groupedCoupons.length} 种，共{overview.availableCouponCount}张）</Title>
            {groupedCoupons.length === 0 ? (
              <Empty description="还没有可用券，先去抽奖试试手气" image={Empty.PRESENTED_IMAGE_SIMPLE} />
            ) : (
              <List
                dataSource={groupedCoupons}
                renderItem={(couponGroup) => (
                  <List.Item className={styles.couponItem}>
                    <div>
                      <div className={styles.couponName}>{couponGroup.coupon.couponName}</div>
                      <div className={styles.couponDesc}>{couponGroup.coupon.discountDesc}</div>
                    </div>
                    <div className={styles.couponCount}>剩余 {couponGroup.count} 张</div>
                  </List.Item>
                )}
              />
            )}
          </Card>
        </>
      )}

      <Modal
        open={drawModalOpen && !!latestDrawResult}
        onCancel={() => setDrawModalOpen(false)}
        centered
        footer={[
          <Button key="close" type="primary" size="large" onClick={() => setDrawModalOpen(false)}>
            太棒了！
          </Button>,
        ]}
      >
        {latestDrawResult && (
          <div className={styles.resultBox}>
            <div className={styles.resultIcon}>🎉</div>
            <Title level={3} className={styles.resultTitle}>恭喜中奖</Title>
            <div className={styles.resultName}>{latestDrawResult.primaryReward.rewardName}</div>
            <div className={styles.resultDesc}>{latestDrawResult.primaryReward.rewardDesc}</div>
            {latestDrawResult.milestoneRewards && latestDrawResult.milestoneRewards.length > 0 && (
              <div className={styles.bonusRewards}>
                <Text className={styles.bonusTitle}>额外奖励</Text>
                {latestDrawResult.milestoneRewards.map((reward, idx) => (
                  <div key={idx} className={styles.bonusItem}>
                    {reward.rewardName}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default PointsPage;
