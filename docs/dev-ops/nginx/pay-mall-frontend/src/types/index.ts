export interface ApiResponse<T = unknown> {
  code: string;
  info: string;
  data: T;
}

export const ResponseCode = {
  SUCCESS: '0000',
  FAIL: '0001',
  NOT_LOGIN: '0003',
} as const;

export interface GroupBuyGoods {
  goodsId: string;
  goodsName: string;
  activityId: number;
  originalPrice: number;
  deductionPrice: number;
  payPrice: number;
}

export interface GroupBuyTeam {
  userId: string;
  teamId: string;
  activityId: number;
  targetCount: number;
  completeCount: number;
  lockCount: number;
  validStartTime: string;
  validEndTime: string;
  validTimeCountdown: string;
  outTradeNo: string;
}

export interface TeamStatistic {
  allTeamCount: number;
  allTeamCompleteCount: number;
  allTeamUserCount: number;
}

export interface GroupBuyMarketData {
  goods: GroupBuyGoods;
  teamList: GroupBuyTeam[];
  teamStatistic: TeamStatistic;
}

export interface MallCatalogItem {
  productId: string;
  goodsId: string;
  title: string;
  subtitle: string;
  badge: string;
  hero: string;
  imageText: string;
  accent: string;
  coverKey: string;
  sellingPoints: string[];
}

export interface Product {
  productId: string;
  name: string;
  price: number;
  description?: string;
  image?: string;
}

export interface MallProductView extends MallCatalogItem {
  activityId: number;
  goodsName: string;
  originalPrice: number;
  deductionPrice: number;
  payPrice: number;
  teamList: GroupBuyTeam[];
  teamStatistic: TeamStatistic;
  coverImageUrl: string;
  coverPlaceholderUrl: string;
}

export interface MarketingCoupon {
  couponId: string;
  couponName: string;
  couponType: string;
  discountDesc: string;
  validEndTime: string;
  scopeDesc: string;
  status: string;
  discountRate?: number;
  thresholdAmount?: number;
  reduceAmount?: number;
  minPayAmount?: number;
  goodsAmountMax?: number;
  applicableGoodsIds?: string;
}

export interface AvailableCouponItem extends MarketingCoupon {
  applicable: boolean;
  reason?: string;
  couponDiscountPrice?: number;
  estimatedPayPrice?: number;
}

export interface AvailableCouponsResult {
  userId: string;
  goodsId: string;
  amount: number;
  availableList: AvailableCouponItem[];
  unavailableList: AvailableCouponItem[];
}

export interface MarketingReward {
  rewardType: string;
  rewardName: string;
  rewardDesc: string;
  rewardPoints?: number;
  couponId?: string;
}

export interface MarketingOverview {
  userId: string;
  availablePoints: number;
  totalEarnedPoints: number;
  totalConsumePoints: number;
  drawCostPoints: number;
  availableCouponCount: number;
  totalDrawCount: number;
  nextMilestoneCount: number;
  nextMilestoneGap: number;
  nextMilestoneReward: string;
  couponList: MarketingCoupon[];
}

export interface DrawLotteryParams {
  userId: string;
  source?: string;
  channel?: string;
}

export interface DrawLotteryResult {
  drawOrderId: string;
  costPoints: number;
  availablePoints: number;
  totalDrawCount: number;
  primaryReward: MarketingReward;
  milestoneRewards: MarketingReward[];
}

export interface CheckInResult {
  userId: string;
  signedToday: boolean;
  gainedPoints: number;
  availablePoints: number;
}

export interface CreatePayOrderParams {
  userId: string;
  productId: string;
  teamId?: string;
  activityId?: number;
  goodsId?: string;
  couponId?: string;
  source?: string;
  channel?: string;
}

export interface RefundOrderParams {
  userId: string;
  outTradeNo: string;
  refundReason?: string;
  operator?: string;
  triggerSource?: string;
}

export interface RefundOrderResult {
  userId?: string;
  outTradeNo: string;
  refundScene?: string;
  refundStatus?: string;
  refundStatusDesc?: string;
  accepted?: boolean;
  message?: string;
  success?: boolean;
}

export interface UserOrder {
  orderId: string;
  teamId: string;
  activityId: number;
  goodsId: string;
  goodsName: string;
  originalPrice: number;
  deductionPrice: number;
  couponDiscountPrice?: number;
  payPrice: number;
  couponId?: string;
  couponName?: string;
  couponType?: string;
  status: number;
  statusDesc: string;
  deliveryStatus: number;
  teamStatus: number;
  targetCount: number;
  completeCount: number;
  outTradeNo: string;
  refundStatus?: string;
  refundStatusDesc?: string;
  canRefund?: boolean;
  refundButtonText?: string;
  createTime: string;
}

export interface LoginRequestParams {
  userId: string;
  password: string;
}

export interface RegisterRequestParams {
  userId: string;
  password: string;
  nickname?: string;
}

export interface LoginResponseData {
  userId: string;
  nickname?: string;
}

export interface RegisterResponseData {
  userId: string;
  nickname?: string;
}

export interface AuthProfile {
  userId: string;
  nickname?: string;
  authType?: 'password' | 'register' | 'qrcode';
}

export interface RememberedAccount {
  userId: string;
  rememberLogin: boolean;
}

export type LoginStatus = 'idle' | 'polling' | 'success' | 'timeout' | 'error';
export type PayStatus = 'pending' | 'success' | 'processing' | 'failed';
