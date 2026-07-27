package cn.bugstack.domain.order.service;

import cn.bugstack.domain.order.model.entity.RefundCommandEntity;

public interface IRefundService {

    void executeRefundCommand(RefundCommandEntity refundCommandEntity);

    void dispatchPendingRefundMessages(Integer limit);

}
