import axios from 'axios';
import request from './request';
import {
  ApiResponse,
  AvailableCouponsResult,
  CheckInResult,
  CreatePayOrderParams,
  DrawLotteryParams,
  DrawLotteryResult,
  GroupBuyMarketData,
  LoginRequestParams,
  LoginResponseData,
  MallCatalogItem,
  MarketingOverview,
  MallProductView,
  RefundOrderParams,
  RefundOrderResult,
  RegisterRequestParams,
  RegisterResponseData,
  ResponseCode,
  UserOrder,
} from '@/types';

const MOCK_ENABLED = import.meta.env.VITE_MOCK_ENABLED === 'true';
const GROUP_DEAL_BASE_URL = import.meta.env.VITE_GROUP_DEAL_BASE_URL || 'http://127.0.0.1:18093/api/v1/gbm';
const ASSET_BASE_URL = (import.meta.env.VITE_ASSET_BASE_URL || 'http://127.0.0.1:19000/mall-assets/catalog').replace(/\/$/, '');

const mockTicket = 'mock_ticket_' + Date.now();
let mockLoginAttempts = 0;

const accentColorMap: Record<string, string> = {
  sunrise: '#c5513f',
  berry: '#c14766',
  orange: '#d76d2b',
  gold: '#b88630',
  mint: '#2d8f7b',
  ocean: '#2967a8',
};

const createPlaceholderCover = (title: string, accent: string) => {
  const background = accentColorMap[accent] || '#5b596c';
  const safeTitle = title.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 960">
      <defs>
        <linearGradient id="g" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0%" stop-color="${background}" />
          <stop offset="100%" stop-color="#f5efe7" />
        </linearGradient>
      </defs>
      <rect width="720" height="960" rx="36" fill="url(#g)" />
      <rect x="44" y="44" width="632" height="872" rx="26" fill="rgba(255,255,255,0.92)" />
      <text x="86" y="172" fill="${background}" font-size="42" font-family="Avenir Next, PingFang SC, Microsoft YaHei, sans-serif" font-weight="700">鲸选书城</text>
      <text x="86" y="260" fill="#2f221b" font-size="72" font-family="Avenir Next, PingFang SC, Microsoft YaHei, sans-serif" font-weight="800">${safeTitle}</text>
      <text x="86" y="824" fill="#5b4d47" font-size="32" font-family="Avenir Next, PingFang SC, Microsoft YaHei, sans-serif">图片待同步到对象存储</text>
    </svg>
  `;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
};

export const PRODUCT_CATALOG: MallCatalogItem[] = [
  {
    productId: '9890001',
    goodsId: '9890001',
    title: 'MyBatis 从入门到精通',
    subtitle: '源码思维、映射细节、执行链路，一套看懂 ORM 的核心设计。',
    badge: '今日热卖',
    hero: '源码进阶',
    imageText: 'MyBatis',
    accent: 'sunrise',
    coverKey: 'mybatis.png',
    sellingPoints: ['适合夯实 ORM 基础', '拼团直降更划算', '适合收藏和送同事'],
  },
  {
    productId: '9890002',
    goodsId: '9890002',
    title: 'Spring 微服务实战',
    subtitle: '从服务拆分到治理落地，热门微服务主题一次配齐。',
    badge: '人气推荐',
    hero: '微服务',
    imageText: 'Spring',
    accent: 'berry',
    coverKey: 'spring-microservice.png',
    sellingPoints: ['新人开团优先推荐', '热门主题常年畅销', '适合团队共读'],
  },
  {
    productId: '9890003',
    goodsId: '9890003',
    title: 'Redis 入门指南',
    subtitle: '缓存、分布式锁、热点数据治理，性能优化一路带你上手。',
    badge: '限时优惠',
    hero: '缓存性能',
    imageText: 'Redis',
    accent: 'orange',
    coverKey: 'redis.png',
    sellingPoints: ['高频技术面试主题', '适合项目实战补课', '拼着买更省'],
  },
  {
    productId: '9890004',
    goodsId: '9890004',
    title: 'RabbitMQ 实战指南',
    subtitle: '异步消息、队列模型、可靠投递，消息系统学习必备。',
    badge: '口碑爆款',
    hero: '消息驱动',
    imageText: 'RabbitMQ',
    accent: 'gold',
    coverKey: 'rabbitmq.png',
    sellingPoints: ['适合搭配架构书一起买', '支付后订单自动更新', '适合自学与复盘'],
  },
  {
    productId: '9890005',
    goodsId: '9890005',
    title: 'DDD Pay 架构专题',
    subtitle: '从领域建模到支付链路设计，把复杂业务拆得清清楚楚。',
    badge: '架构精选',
    hero: '领域设计',
    imageText: 'DDD Pay',
    accent: 'mint',
    coverKey: 'ddd-pay.png',
    sellingPoints: ['适合架构设计进阶', '复杂业务拆解更清晰', '技术负责人常看'],
  },
  {
    productId: '9890006',
    goodsId: '9890006',
    title: 'Kafka 入门与实战',
    subtitle: '流式处理、消息吞吐、实时链路，热门中间件一本打底。',
    badge: '新品上架',
    hero: '实时数据',
    imageText: 'Kafka',
    accent: 'ocean',
    coverKey: 'kafka.png',
    sellingPoints: ['适合补齐消息组件版图', '热门团队采购主题', '支持拼团价'],
  },
];

export const getWeixinQrcodeTicket = async (): Promise<ApiResponse<string>> => {
  if (MOCK_ENABLED) {
    return {
      code: '0000',
      info: '调用成功',
      data: mockTicket,
    };
  }
  const response = await request.get<ApiResponse<string>>('/api/v1/login/weixin_qrcode_ticket');
  return response.data;
};

export const checkLogin = async (ticket: string): Promise<ApiResponse<string | null>> => {
  if (MOCK_ENABLED) {
    mockLoginAttempts += 1;
    if (mockLoginAttempts >= 3) {
      mockLoginAttempts = 0;
      return {
        code: '0000',
        info: '调用成功',
        data: 'demo-user-10001',
      };
    }
    return {
      code: '0003',
      info: '未登录',
      data: null,
    };
  }
  const response = await request.get<ApiResponse<string | null>>('/api/v1/login/check_login', {
    params: { ticket },
  });
  return response.data;
};

export const loginGroupBuyUser = async (params: LoginRequestParams): Promise<ApiResponse<LoginResponseData>> => {
  const response = await axios.post<ApiResponse<LoginResponseData>>(
    `${GROUP_DEAL_BASE_URL}/user/login`,
    params,
    { headers: { 'Content-Type': 'application/json' } }
  );
  return response.data;
};

export const registerGroupBuyUser = async (params: RegisterRequestParams): Promise<ApiResponse<RegisterResponseData>> => {
  const response = await axios.post<ApiResponse<RegisterResponseData>>(
    `${GROUP_DEAL_BASE_URL}/user/register`,
    params,
    { headers: { 'Content-Type': 'application/json' } }
  );
  return response.data;
};

export const createPayOrder = async (params: CreatePayOrderParams): Promise<ApiResponse<string>> => {
  if (MOCK_ENABLED) {
    return {
      code: '0000',
      info: '调用成功',
      data: '<form><input type="hidden" value="mock" /></form>',
    };
  }
  const response = await request.post<ApiResponse<string>>('/api/v1/alipay/create_pay_order', params);
  return response.data;
};

export const queryGroupBuyMarketConfig = async (
  userId: string,
  goodsId: string,
  source = 's01',
  channel = 'c01'
): Promise<GroupBuyMarketData> => {
  const response = await axios.post<ApiResponse<GroupBuyMarketData>>(
    `${GROUP_DEAL_BASE_URL}/index/query_group_buy_market_config`,
    { userId, goodsId, source, channel },
    { headers: { 'Content-Type': 'application/json' } }
  );

  if (response.data.code !== ResponseCode.SUCCESS || !response.data.data) {
    throw new Error(response.data.info || '加载商品信息失败');
  }

  return response.data.data;
};

export const queryMallProducts = async (userId: string): Promise<MallProductView[]> => {
  const result = await Promise.allSettled(PRODUCT_CATALOG.map(async (item) => {
    const data = await queryGroupBuyMarketConfig(userId, item.goodsId);
    return {
      ...item,
      activityId: data.goods.activityId,
      goodsName: data.goods.goodsName || item.title,
      originalPrice: Number(data.goods.originalPrice),
      deductionPrice: Number(data.goods.deductionPrice),
      payPrice: Number(data.goods.payPrice),
      teamList: data.teamList || [],
      teamStatistic: data.teamStatistic || {
        allTeamCount: 0,
        allTeamCompleteCount: 0,
        allTeamUserCount: 0,
      },
      coverImageUrl: `${ASSET_BASE_URL}/${item.coverKey}`,
      coverPlaceholderUrl: createPlaceholderCover(item.imageText, item.accent),
    } satisfies MallProductView;
  }));

  return result.flatMap((item) => {
    if (item.status === 'fulfilled') {
      return [item.value];
    }
    console.warn('skip mall product because product data is unavailable', item.reason);
    return [];
  });
};

export const queryUserOrders = async (userId: string): Promise<UserOrder[]> => {
  const response = await axios.get<ApiResponse<UserOrder[]>>(
    `${GROUP_DEAL_BASE_URL}/trade/query_user_order_list`,
    { params: { userId } }
  );

  if (response.data.code !== ResponseCode.SUCCESS) {
    throw new Error(response.data.info || '查询订单失败');
  }

  return response.data.data || [];
};

export const refundGroupBuyOrder = async (params: RefundOrderParams): Promise<ApiResponse<RefundOrderResult>> => {
  const response = await axios.post<ApiResponse<RefundOrderResult>>(
    `${GROUP_DEAL_BASE_URL}/trade/refund_order`,
    params,
    { headers: { 'Content-Type': 'application/json' } }
  );
  return response.data;
};

export const queryMarketingOverview = async (userId: string): Promise<MarketingOverview> => {
  const response = await axios.get<ApiResponse<MarketingOverview>>(
    `${GROUP_DEAL_BASE_URL}/marketing/query_overview`,
    { params: { userId } }
  );

  if (response.data.code !== ResponseCode.SUCCESS || !response.data.data) {
    throw new Error(response.data.info || '查询营销信息失败');
  }

  return response.data.data;
};

export const queryAvailableCoupons = async (params: {
  userId: string;
  goodsId: string;
  amount: number;
  source?: string;
  channel?: string;
}): Promise<AvailableCouponsResult> => {
  const response = await axios.get<ApiResponse<AvailableCouponsResult>>(
    `${GROUP_DEAL_BASE_URL}/marketing/query_available_coupons`,
    { params }
  );

  if (response.data.code !== ResponseCode.SUCCESS || !response.data.data) {
    throw new Error(response.data.info || '查询可用优惠券失败');
  }

  return response.data.data;
};

const GROUP_DEAL_API_ROOT = GROUP_DEAL_BASE_URL.replace(/\/api\/v1\/gbm\/?$/, '');

export interface GoodsSearchItem {
  spuId: number;
  goodsName: string;
  subTitle?: string;
  mainImage?: string;
  brandName?: string;
  groupPrice?: number;
  originalPrice?: number;
}

export const searchGoods = async (keyword: string, page = 1, size = 20): Promise<GoodsSearchItem[]> => {
  const response = await axios.get<ApiResponse<GoodsSearchItem[]>>(
    `${GROUP_DEAL_API_ROOT}/api/v1/goods/search`,
    { params: { keyword, page, size } }
  );

  if (response.data.code !== ResponseCode.SUCCESS) {
    throw new Error(response.data.info || '搜索商品失败');
  }

  return response.data.data || [];
};

export const drawLottery = async (params: DrawLotteryParams): Promise<ApiResponse<DrawLotteryResult>> => {
  const response = await axios.post<ApiResponse<DrawLotteryResult>>(
    `${GROUP_DEAL_BASE_URL}/marketing/draw_lottery`,
    params,
    { headers: { 'Content-Type': 'application/json' } }
  );
  return response.data;
};

export const checkIn = async (userId: string): Promise<ApiResponse<CheckInResult>> => {
  const response = await axios.post<ApiResponse<CheckInResult>>(
    `${GROUP_DEAL_BASE_URL}/marketing/check_in`,
    null,
    { params: { userId } }
  );
  return response.data;
};
