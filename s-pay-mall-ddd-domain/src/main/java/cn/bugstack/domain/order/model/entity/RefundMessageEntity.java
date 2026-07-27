package cn.bugstack.domain.order.model.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Date;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class RefundMessageEntity {

    private String messageId;
    private String commandId;
    private String orderId;
    private String messageType;
    private String messageBody;
    private Integer messageStatus;
    private Integer retryCount;
    private Date nextRetryTime;

}
