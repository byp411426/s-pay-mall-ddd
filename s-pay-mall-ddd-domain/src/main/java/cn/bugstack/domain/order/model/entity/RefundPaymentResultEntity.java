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
public class RefundPaymentResultEntity {

    private boolean success;
    private String refundRequestNo;
    private String refundChannelNo;
    private BigDecimal refundAmount;
    private String failReason;

}
