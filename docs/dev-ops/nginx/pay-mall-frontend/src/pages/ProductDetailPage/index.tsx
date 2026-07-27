import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeftOutlined } from '@ant-design/icons';
import { Avatar, Button, Card, Empty, List, Modal, Radio, Skeleton, Tag, Typography, message } from 'antd';
import { createPayOrder, queryAvailableCoupons, queryMallProducts } from '@/api';
import { AvailableCouponItem, GroupBuyTeam, MallProductView } from '@/types';
import { handleApiError, storage } from '@/utils';
import { useAuth } from '@/hooks';
import styles from './index.module.less';

const { Title, Text } = Typography;

const source = 's01';
const channel = 'c01';

const formatRemain = (targetTime: string, now: number) => {
  const diff = Math.floor((new Date(targetTime).getTime() - now) / 1000);
  if (diff <= 0) return '00:00:00';
  const h = Math.floor(diff / 3600).toString().padStart(2, '0');
  const m = Math.floor((diff % 3600) / 60).toString().padStart(2, '0');
  const s = Math.floor(diff % 60).toString().padStart(2, '0');
  return `${h}:${m}:${s}`;
};

const ProductDetailPage: React.FC = () => {
  const navigate = useNavigate();
  const { goodsId } = useParams<{ goodsId: string }>();
  const { userId, checkAuth } = useAuth();
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState<MallProductView[]>([]);
  const [buyingKey, setBuyingKey] = useState<string | null>(null);
  const [nowTs, setNowTs] = useState(Date.now());
  const [payModalOpen, setPayModalOpen] = useState(false);
  const [payMode, setPayMode] = useState<'group' | 'direct'>('group');
  const [selectedCoupon, setSelectedCoupon] = useState<string | undefined>();
  const [availableCoupons, setAvailableCoupons] = useState<AvailableCouponItem[]>([]);
  const [unavailableCoupons, setUnavailableCoupons] = useState<AvailableCouponItem[]>([]);
  const [couponLoading, setCouponLoading] = useState(false);
  const [currentTeam, setCurrentTeam] = useState<GroupBuyTeam | undefined>();

  useEffect(() => {
    if (!checkAuth() || !userId) {
      return;
    }
    void loadProducts(userId);
  }, [checkAuth, userId]);

  useEffect(() => {
    const timer = window.setInterval(() => setNowTs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const loadProducts = async (currentUserId: string) => {
    try {
      setLoading(true);
      const result = await queryMallProducts(currentUserId);
      setProducts(result);
    } catch (error) {
      handleApiError(error);
    } finally {
      setLoading(false);
    }
  };

  const product = useMemo(() => products.find((item) => item.goodsId === goodsId), [products, goodsId]);
  const availableTeams = useMemo(() => {
    return (product?.teamList || []).filter((team) => {
      if (team.userId === userId) {
        return false;
      }

      return new Date(team.validEndTime).getTime() > nowTs;
    });
  }, [nowTs, product?.teamList, userId]);

  const currentPrice = useMemo(() => {
    if (!product) return 0;
    return payMode === 'direct' ? product.originalPrice : product.payPrice;
  }, [product, payMode]);

  const selectedCouponItem = useMemo(
    () => availableCoupons.find((coupon) => coupon.couponId === selectedCoupon),
    [availableCoupons, selectedCoupon]
  );

  const couponDiscount = selectedCouponItem?.couponDiscountPrice ?? 0;
  const finalPrice = selectedCouponItem?.estimatedPayPrice ?? currentPrice;

  const loadCheckoutCoupons = async (mode: 'group' | 'direct', currentProduct: MallProductView) => {
    if (!userId) return;
    const amount = mode === 'direct' ? currentProduct.originalPrice : currentProduct.payPrice;
    setCouponLoading(true);
    setAvailableCoupons([]);
    setUnavailableCoupons([]);
    setSelectedCoupon(undefined);
    try {
      const result = await queryAvailableCoupons({
        userId,
        goodsId: currentProduct.goodsId,
        amount,
        source,
        channel,
      });
      setAvailableCoupons(result.availableList || []);
      setUnavailableCoupons(result.unavailableList || []);
    } catch (error) {
      console.error('加载可用优惠券失败', error);
      message.warning('优惠券加载失败，可先不使用优惠券继续下单');
    } finally {
      setCouponLoading(false);
    }
  };

  const openPayModal = (mode: 'group' | 'direct', _teamId?: string, team?: GroupBuyTeam) => {
    if (!product) return;
    setCurrentTeam(team);
    setPayMode(mode);
    setSelectedCoupon(undefined);
    setPayModalOpen(true);
    void loadCheckoutCoupons(mode, product);
  };

  const handleCreatePayOrder = async () => {
    if (!userId || !product) return;
    const teamId = payMode === 'group' ? currentTeam?.teamId : undefined;
    const actionKey = `${product.goodsId}-${teamId || 'new'}`;
    setBuyingKey(actionKey);
    try {
      const response = await createPayOrder({
        userId,
        productId: product.productId,
        teamId,
        activityId: product.activityId,
        goodsId: product.goodsId,
        couponId: selectedCoupon,
        source,
        channel,
      });

      if (response.code !== '0000' || !response.data) {
        message.error(response.info || '创建支付单失败');
        return;
      }

      storage.setPayFormHtml(response.data);
      storage.setPendingPayContext({
        goodsName: product.goodsName,
        teamId: currentTeam?.teamId,
      });
      setPayModalOpen(false);
      navigate('/pay/redirect', {
        state: {
          formHtml: response.data,
          goodsName: product.goodsName,
        },
      });
    } catch (error) {
      handleApiError(error);
    } finally {
      setBuyingKey(null);
    }
  };

  if (loading) {
    return (
      <div className={styles.page}>
        <Skeleton active paragraph={{ rows: 8 }} />
      </div>
    );
  }

  if (!product) {
    return (
      <div className={styles.page}>
        <Empty description="商品不存在或已下架">
          <Button onClick={() => navigate('/mall')}>返回商城</Button>
        </Empty>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.topBar}>
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate('/mall')}>
          返回首页
        </Button>
        <Button onClick={() => navigate('/points')}>积分中心</Button>
      </div>

      <Card className={styles.productCard}>
        <div className={styles.productLayout}>
          <div className={styles.imageSection}>
            {product.badge && <span className={styles.badge}>{product.badge}</span>}
            <img
              src={product.coverImageUrl}
              alt={product.title}
              className={styles.productImage}
              onError={(e) => {
                const target = e.target as HTMLImageElement;
                target.src = product.coverPlaceholderUrl;
              }}
            />
          </div>
          <div className={styles.infoSection}>
            <Tag color="gold">{product.hero}</Tag>
            <Title level={3} className={styles.goodsTitle}>{product.goodsName}</Title>
            <Text className={styles.subtitle}>{product.subtitle}</Text>
            <div className={styles.priceRow}>
              <div className={styles.priceGroup}>
                <span className={styles.priceLabel}>拼团价</span>
                <span className={styles.payPrice}>¥{product.payPrice.toFixed(2)}</span>
              </div>
              <div className={styles.priceCompare}>
                <span className={styles.originPrice}>原价 ¥{product.originalPrice.toFixed(2)}</span>
                <span className={styles.discount}>立减 ¥{product.deductionPrice.toFixed(2)}</span>
              </div>
            </div>
            <div className={styles.detailRow}>
              <div className={styles.statItem}>
                <span className={styles.statValue}>{product.teamStatistic.allTeamCount}</span>
                <span className={styles.statLabel}>拼团队伍</span>
              </div>
              <div className={styles.statItem}>
                <span className={styles.statValue}>{product.teamStatistic.allTeamUserCount}</span>
                <span className={styles.statLabel}>参团人数</span>
              </div>
              <div className={styles.statItem}>
                <span className={styles.statValue}>{product.teamStatistic.allTeamCompleteCount}</span>
                <span className={styles.statLabel}>成团数量</span>
              </div>
            </div>
            <div className={styles.sellingPoints}>
              {product.sellingPoints.map((point) => (
                <span key={point} className={styles.sellingPoint}>{point}</span>
              ))}
            </div>
            <div className={styles.payModes}>
              <Button
                type="primary"
                size="large"
                block
                onClick={() => openPayModal('direct')}
              >
                直接购买 ¥{product.originalPrice.toFixed(2)}
              </Button>
              <Button
                size="large"
                block
                onClick={() => openPayModal('group')}
              >
                发起拼团 ¥{product.payPrice.toFixed(2)}
              </Button>
            </div>
          </div>
        </div>
      </Card>

      <Card className={styles.teamCard}>
        <Title level={4} className={styles.sectionTitle}>可参与拼团队伍</Title>
        {availableTeams.length === 0 ? (
          <Empty description="暂无可加入队伍，快发起新团吧" image={Empty.PRESENTED_IMAGE_SIMPLE} />
        ) : (
          <List
            dataSource={availableTeams}
            renderItem={(team) => {
              const remainCount = Math.max(team.targetCount - team.lockCount, 0);
              const remainText = formatRemain(team.validEndTime, nowTs);
              const disabled = remainText === '00:00:00';
              return (
                <List.Item className={styles.teamItem}>
                  <div className={styles.teamLeft}>
                    <Avatar>{team.userId.slice(0, 1).toUpperCase()}</Avatar>
                    <div>
                      <div className={styles.teamUser}>{team.userId}</div>
                      <div className={styles.teamMeta}>
                        还差 {remainCount} 人成团 · 剩余 {remainText}
                      </div>
                    </div>
                  </div>
                  <Button
                    type="primary"
                    ghost
                    disabled={disabled}
                    onClick={() => openPayModal('group', team.teamId, team)}
                  >
                    {disabled ? '已结束' : '加入拼团'}
                  </Button>
                </List.Item>
              );
            }}
          />
        )}
      </Card>

      <Modal
        title="确认订单 / 选择优惠券"
        open={payModalOpen}
        onCancel={() => setPayModalOpen(false)}
        footer={[
          <Button key="cancel" onClick={() => setPayModalOpen(false)}>
            取消
          </Button>,
          <Button
            key="submit"
            type="primary"
            loading={!!buyingKey}
            onClick={() => void handleCreatePayOrder()}
          >
            去支付 ¥{finalPrice.toFixed(2)}
          </Button>,
        ]}
      >
        {product && (
          <div className={styles.payModalContent}>
            <div className={styles.payInfoSection}>
              <div className={styles.payInfoRow}>
                <Text className={styles.payInfoLabel}>商品价格</Text>
                <Text className={styles.payInfoValue}>¥{currentPrice.toFixed(2)}</Text>
              </div>
              <div className={styles.payInfoRow}>
                <Text className={styles.payInfoLabel}>优惠券抵扣</Text>
                <Text className={styles.payInfoValue}>-¥{Number(couponDiscount).toFixed(2)}</Text>
              </div>
              <div className={styles.payInfoRow}>
                <Text className={styles.payInfoLabel}>最终应付</Text>
                <Text className={styles.finalPriceValue}>¥{finalPrice.toFixed(2)}</Text>
              </div>
              {payMode === 'direct' ? (
                <div className={styles.payModeNote}>
                  <Text>原价购买，支付成功立即发货</Text>
                </div>
              ) : (
                <div className={styles.payModeNote}>
                  <Text>
                    {currentTeam
                      ? `加入拼团，还差${Math.max(currentTeam.targetCount - currentTeam.lockCount, 0)}人成团`
                      : '发起拼团，成团后发货'}
                  </Text>
                </div>
              )}
            </div>

            <div className={styles.couponSection}>
              <Text className={styles.sectionLabel}>
                选择优惠券
                {availableCoupons.length + unavailableCoupons.length > 0
                  ? `（可用 ${availableCoupons.length} / 不可用 ${unavailableCoupons.length}）`
                  : ''}
              </Text>
              {couponLoading ? (
                <Skeleton active paragraph={{ rows: 3 }} />
              ) : (
                <Radio.Group
                  value={selectedCoupon}
                  onChange={(e) => setSelectedCoupon(e.target.value)}
                  className={styles.couponGroup}
                >
                  <Radio value={undefined} className={styles.couponRadio}>
                    不使用优惠券
                  </Radio>
                  {availableCoupons.length > 0 && (
                    <>
                      <div className={styles.couponGroupTitle}>可用优惠券</div>
                      {availableCoupons.map((coupon) => (
                        <Radio key={coupon.couponId} value={coupon.couponId} className={styles.couponRadio}>
                          <div className={styles.couponOption}>
                            <div>
                              <span className={styles.couponName}>{coupon.couponName}</span>
                              <span className={styles.couponDesc}>
                                {coupon.discountDesc}
                                {coupon.estimatedPayPrice != null
                                  ? ` · 预计实付 ¥${Number(coupon.estimatedPayPrice).toFixed(2)}`
                                  : ''}
                              </span>
                            </div>
                          </div>
                        </Radio>
                      ))}
                    </>
                  )}
                  {unavailableCoupons.length > 0 && (
                    <>
                      <div className={styles.couponGroupTitle}>不可用优惠券</div>
                      {unavailableCoupons.map((coupon) => (
                        <Radio
                          key={coupon.couponId}
                          value={coupon.couponId}
                          disabled
                          className={`${styles.couponRadio} ${styles.couponDisabled}`}
                        >
                          <div className={styles.couponOption}>
                            <div>
                              <span className={styles.couponName}>{coupon.couponName}</span>
                              <span className={styles.couponDesc}>{coupon.reason || coupon.discountDesc}</span>
                            </div>
                          </div>
                        </Radio>
                      ))}
                    </>
                  )}
                </Radio.Group>
              )}
              {!couponLoading && availableCoupons.length === 0 && unavailableCoupons.length === 0 && (
                <Empty description="暂无优惠券，可直接去支付" image={Empty.PRESENTED_IMAGE_SIMPLE} />
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default ProductDetailPage;
