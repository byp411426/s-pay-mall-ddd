import { MarketingCoupon } from '@/types';

const MIN_PAY_AMOUNT = 0.01;

export interface CouponGroup {
  key: string;
  coupon: MarketingCoupon;
  count: number;
  couponIds: string[];
}

export interface CouponGroupPreview extends CouponGroup {
  applicable: boolean;
  reason?: string;
  discountAmount: number;
  estimatedPrice: number;
}

const normalizeGoodsIds = (value?: string) => {
  if (!value) {
    return [] as string[];
  }

  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
};

const toNumber = (value?: number) => Number(value || 0);

const buildCouponGroupKey = (coupon: MarketingCoupon) => {
  return [
    coupon.couponName,
    coupon.couponType,
    coupon.discountDesc,
    coupon.scopeDesc,
    coupon.discountRate ?? '',
    coupon.thresholdAmount ?? '',
    coupon.reduceAmount ?? '',
    coupon.minPayAmount ?? '',
    coupon.goodsAmountMax ?? '',
    coupon.applicableGoodsIds ?? '',
  ].join('|');
};

export const groupCouponsByKind = (coupons: MarketingCoupon[]): CouponGroup[] => {
  const groupMap = new Map<string, CouponGroup>();

  coupons.forEach((coupon) => {
    const key = buildCouponGroupKey(coupon);
    const current = groupMap.get(key);
    if (current) {
      current.count += 1;
      current.couponIds.push(coupon.couponId);
      return;
    }

    groupMap.set(key, {
      key,
      coupon,
      count: 1,
      couponIds: [coupon.couponId],
    });
  });

  return Array.from(groupMap.values());
};

export const evaluateCouponGroup = (
  group: CouponGroup,
  currentPrice: number,
  goodsId?: string
): CouponGroupPreview => {
  const coupon = group.coupon;
  const price = Number(currentPrice.toFixed(2));
  const applicableGoodsIds = normalizeGoodsIds(coupon.applicableGoodsIds);

  if (applicableGoodsIds.length > 0 && goodsId && !applicableGoodsIds.includes(goodsId)) {
    return {
      ...group,
      applicable: false,
      reason: '当前商品不可用',
      discountAmount: 0,
      estimatedPrice: price,
    };
  }

  if (coupon.goodsAmountMax && price > coupon.goodsAmountMax) {
    return {
      ...group,
      applicable: false,
      reason: `限${coupon.goodsAmountMax}元内商品`,
      discountAmount: 0,
      estimatedPrice: price,
    };
  }

  if (coupon.thresholdAmount && price < coupon.thresholdAmount) {
    return {
      ...group,
      applicable: false,
      reason: `还差${(coupon.thresholdAmount - price).toFixed(2)}元可用`,
      discountAmount: 0,
      estimatedPrice: price,
    };
  }

  const minPay = Math.max(toNumber(coupon.minPayAmount), MIN_PAY_AMOUNT);
  const maxDiscount = Math.max(price - minPay, 0);
  let rawDiscount = 0;

  if (coupon.couponType === 'PERCENTAGE' && coupon.discountRate) {
    rawDiscount = price - price * coupon.discountRate;
  } else if ((coupon.couponType === 'FULL_REDUCTION' || coupon.couponType === 'DIRECT_REDUCTION') && coupon.reduceAmount) {
    rawDiscount = coupon.reduceAmount;
  } else if (coupon.couponType === 'FREE_ORDER') {
    rawDiscount = price - minPay;
  }

  const discountAmount = Number(Math.min(rawDiscount, maxDiscount).toFixed(2));
  const estimatedPrice = Number(Math.max(price - discountAmount, minPay).toFixed(2));

  if (discountAmount <= 0) {
    return {
      ...group,
      applicable: false,
      reason: '当前价格不可用',
      discountAmount: 0,
      estimatedPrice: price,
    };
  }

  return {
    ...group,
    applicable: true,
    discountAmount,
    estimatedPrice,
  };
};
