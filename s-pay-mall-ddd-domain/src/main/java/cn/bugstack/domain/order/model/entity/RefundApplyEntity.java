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
public class RefundApplyEntity {

    private String orderId;
    private String alipayTradeNo;
    private BigDecimal refundAmount;
    private String refundRequestNo;
    private String refundReason;

}
