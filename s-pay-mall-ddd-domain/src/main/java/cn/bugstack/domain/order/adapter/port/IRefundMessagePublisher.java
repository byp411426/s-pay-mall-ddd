package cn.bugstack.domain.order.adapter.port;

import cn.bugstack.domain.order.model.entity.RefundMessageEntity;

public interface IRefundMessagePublisher {

    void publish(RefundMessageEntity messageEntity);

}
