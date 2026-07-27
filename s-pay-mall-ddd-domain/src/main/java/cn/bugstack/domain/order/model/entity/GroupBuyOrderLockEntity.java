package cn.bugstack.domain.order.model.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class GroupBuyOrderLockEntity {

    private String teamId;
    private String groupBuyOrderId;
    private Long activityId;
    private String goodsId;
    private String source;
    private String channel;
    private BigDecimal payPrice;
    private BigDecimal deductionPrice;
    private String couponId;
    private String couponName;
    private String couponType;
    private BigDecimal couponDiscountAmount;

}
