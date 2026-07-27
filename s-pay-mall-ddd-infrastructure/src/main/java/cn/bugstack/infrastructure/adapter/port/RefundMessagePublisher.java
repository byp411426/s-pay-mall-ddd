package cn.bugstack.infrastructure.adapter.port;

import cn.bugstack.domain.order.adapter.port.IRefundMessagePublisher;
import cn.bugstack.domain.order.model.entity.RefundMessageEntity;
import cn.bugstack.domain.order.model.valobj.RefundMessageTypeVO;
import cn.bugstack.types.mq.RefundResultMqConstants;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Component;

import javax.annotation.Resource;

@Component
public class RefundMessagePublisher implements IRefundMessagePublisher {

    @Resource
    private RabbitTemplate rabbitTemplate;

    @Override
    public void publish(RefundMessageEntity messageEntity) {
        if (RefundMessageTypeVO.REFUND_RESULT.getCode().equals(messageEntity.getMessageType())) {
            rabbitTemplate.convertAndSend(
                    RefundResultMqConstants.EXCHANGE,
                    RefundResultMqConstants.ROUTING_KEY,
                    messageEntity.getMessageBody()
            );
            return;
        }

        if (RefundMessageTypeVO.REFUND_STOCK_ROLLBACK.getCode().equals(messageEntity.getMessageType())) {
            rabbitTemplate.convertAndSend(
                    RefundResultMqConstants.STOCK_ROLLBACK_EXCHANGE,
                    RefundResultMqConstants.STOCK_ROLLBACK_ROUTING_KEY,
                    messageEntity.getMessageBody()
            );
            return;
        }

        throw new IllegalArgumentException("unknown refund message type: " + messageEntity.getMessageType());
    }

}
