package cn.bugstack.infrastructure.gateway.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class GroupDealLockMarketPayOrderResponseDTO {

    private String orderId;
    private String teamId;
    private BigDecimal originalPrice;
    private BigDecimal deductionPrice;
    private BigDecimal couponDiscountPrice;
    private BigDecimal payPrice;
    private String couponId;
    private String couponName;
    private String couponType;
    private Integer tradeOrderStatus;

}
