package cn.bugstack.infrastructure.adapter.port;

import cn.bugstack.domain.order.adapter.port.IGroupBuyPort;
import cn.bugstack.domain.order.model.entity.GroupBuyOrderLockEntity;
import cn.bugstack.domain.order.model.entity.ShopCartEntity;
import cn.bugstack.infrastructure.gateway.dto.GroupDealCancelOrderRequestDTO;
import cn.bugstack.infrastructure.gateway.dto.GroupDealLockMarketPayOrderRequestDTO;
import cn.bugstack.infrastructure.gateway.dto.GroupDealLockMarketPayOrderResponseDTO;
import cn.bugstack.infrastructure.gateway.dto.GroupDealResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;

import javax.annotation.Resource;

@Component
public class GroupBuyPort implements IGroupBuyPort {

    @Value("${integration.group-buy.group-deal-base-url}")
    private String groupDealBaseUrl;

    @Value("${integration.group-buy.mall-notify-url}")
    private String mallNotifyUrl;

    @Resource
    private RestTemplate restTemplate;

    @Override
    public GroupBuyOrderLockEntity lockGroupBuyOrder(ShopCartEntity shopCartEntity, String outTradeNo) {
        String url = groupDealBaseUrl + "/api/v1/gbm/trade/lock_market_pay_order";
        GroupDealLockMarketPayOrderRequestDTO requestDTO = GroupDealLockMarketPayOrderRequestDTO.builder()
                .userId(shopCartEntity.getUserId())
                .teamId(shopCartEntity.getTeamId())
                .activityId(shopCartEntity.getActivityId())
                .goodsId(shopCartEntity.getGoodsId())
                .source(shopCartEntity.getSource())
                .channel(shopCartEntity.getChannel())
                .outTradeNo(outTradeNo)
                .couponId(shopCartEntity.getCouponId())
                .notifyUrl(mallNotifyUrl)
                .build();

        ResponseEntity<GroupDealResponse<GroupDealLockMarketPayOrderResponseDTO>> response = restTemplate.exchange(
                url,
                HttpMethod.POST,
                new HttpEntity<>(requestDTO),
                new ParameterizedTypeReference<GroupDealResponse<GroupDealLockMarketPayOrderResponseDTO>>() {
                }
        );

        GroupDealResponse<GroupDealLockMarketPayOrderResponseDTO> body = response.getBody();
        if (null == body || !"0000".equals(body.getCode()) || null == body.getData()) {
            throw new IllegalStateException(null == body ? "拼团锁单失败，响应为空" : "拼团锁单失败：" + body.getInfo());
        }

        GroupDealLockMarketPayOrderResponseDTO data = body.getData();
        return GroupBuyOrderLockEntity.builder()
                .teamId(data.getTeamId())
                .groupBuyOrderId(data.getOrderId())
                .activityId(shopCartEntity.getActivityId())
                .goodsId(shopCartEntity.getGoodsId())
                .source(shopCartEntity.getSource())
                .channel(shopCartEntity.getChannel())
                .payPrice(data.getPayPrice())
                .deductionPrice(data.getDeductionPrice())
                .couponId(data.getCouponId())
                .couponName(data.getCouponName())
                .couponType(data.getCouponType())
                .couponDiscountAmount(data.getCouponDiscountPrice())
                .build();
    }

    @Override
    public boolean cancelGroupBuyOrder(String userId, String outTradeNo) {
        String url = groupDealBaseUrl + "/api/v1/gbm/trade/cancel_order";
        GroupDealCancelOrderRequestDTO requestDTO = GroupDealCancelOrderRequestDTO.builder()
                .userId(userId)
                .outTradeNo(outTradeNo)
                .build();

        ResponseEntity<GroupDealResponse<Boolean>> response = restTemplate.exchange(
                url,
                HttpMethod.POST,
                new HttpEntity<>(requestDTO),
                new ParameterizedTypeReference<GroupDealResponse<Boolean>>() {
                }
        );

        GroupDealResponse<Boolean> body = response.getBody();
        return null != body && "0000".equals(body.getCode()) && Boolean.TRUE.equals(body.getData());
    }

}
