package cn.bugstack.infrastructure.dao.po;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Date;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class RefundMessage {

    private Long id;
    private String messageId;
    private String commandId;
    private String orderId;
    private String messageType;
    private String messageBody;
    private Integer messageStatus;
    private Integer retryCount;
    private Date nextRetryTime;
    private Date createTime;
    private Date updateTime;

}
