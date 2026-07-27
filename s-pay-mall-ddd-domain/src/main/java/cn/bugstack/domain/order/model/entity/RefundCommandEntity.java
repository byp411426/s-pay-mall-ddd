package cn.bugstack.domain.order.model.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.Date;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class RefundCommandEntity {

    private String messageId;
    private String commandId;
    private String orderId;
    private String userId;
    private BigDecimal refundAmount;
    private String refundReason;
    private String refundScene;
    private boolean needReverseStock;
    private Long activityId;
    private String teamId;
    private String goodsId;
    private Date commandTime;

}
