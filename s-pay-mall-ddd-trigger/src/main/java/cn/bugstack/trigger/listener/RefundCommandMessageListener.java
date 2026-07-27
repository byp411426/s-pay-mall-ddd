package cn.bugstack.trigger.listener;

import cn.bugstack.domain.order.model.entity.RefundCommandEntity;
import cn.bugstack.domain.order.service.IRefundService;
import cn.bugstack.types.mq.RefundCommandMessage;
import cn.bugstack.types.mq.RefundCommandMqConstants;
import com.alibaba.fastjson.JSON;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

import javax.annotation.Resource;

@Slf4j
@Component
public class RefundCommandMessageListener {

    @Resource
    private IRefundService refundService;

    @RabbitListener(queues = RefundCommandMqConstants.QUEUE)
    public void onMessage(String messageBody) {
        RefundCommandMessage message = JSON.parseObject(messageBody, RefundCommandMessage.class);
        log.info("接收退款指令消息 {}", messageBody);

        refundService.executeRefundCommand(RefundCommandEntity.builder()
                .messageId(message.getMessageId())
                .commandId(message.getCommandId())
                .orderId(message.getOrderId())
                .userId(message.getUserId())
                .refundAmount(message.getRefundAmount())
                .refundReason(message.getRefundReason())
                .refundScene(message.getRefundScene())
                .needReverseStock(Boolean.TRUE.equals(message.getNeedReverseStock()))
                .activityId(message.getActivityId())
                .teamId(message.getTeamId())
                .goodsId(message.getGoodsId())
                .commandTime(message.getCommandTime())
                .build());
    }

}
