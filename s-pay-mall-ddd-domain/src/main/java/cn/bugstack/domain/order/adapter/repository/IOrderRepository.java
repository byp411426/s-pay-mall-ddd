package cn.bugstack.domain.order.adapter.repository;

import cn.bugstack.domain.order.model.aggregate.CreateOrderAggregate;
import cn.bugstack.domain.order.model.entity.OrderEntity;
import cn.bugstack.domain.order.model.entity.PayOrderEntity;
import cn.bugstack.domain.order.model.entity.RefundMessageEntity;
import cn.bugstack.domain.order.model.entity.ShopCartEntity;

import java.util.List;
import java.util.Date;

public interface IOrderRepository {
    void doSaveOrder(CreateOrderAggregate orderAggregate);

    OrderEntity queryUnPayOrder(ShopCartEntity shopCartEntity);

    void updateOrderPayInfo(PayOrderEntity payOrderEntity);

    void changeOrderPaySuccess(String orderId, Date outTradeTime, String alipayTradeNo);

    boolean isOrderPaid(String orderId);

    List<String> queryNoPayNotifyOrder();

    List<String> queryTimeoutCloseOrderList();

    boolean changeOrderClose(String orderId);

    OrderEntity queryOrderByOrderId(String orderId);

    boolean changeOrderRefundProgress(String orderId, String refundRequestNo, Date refundTime, String refundReason);

    boolean changeOrderRefundSuccess(String orderId, String refundRequestNo, String refundChannelNo, Date refundTime);

    boolean changeOrderRefundFail(String orderId, String refundRequestNo, Date refundTime, String refundFailReason);

    void saveRefundMessage(RefundMessageEntity messageEntity);

    List<RefundMessageEntity> queryPendingRefundMessageList(Integer limit);

    boolean changeRefundMessageSendSuccess(String messageId);

    boolean changeRefundMessageSendFail(String messageId, Integer retryCount, Date nextRetryTime);
}
