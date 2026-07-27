package cn.bugstack.infrastructure.adapter.repository;

import cn.bugstack.domain.order.adapter.event.PaySuccessMessageEvent;
import cn.bugstack.domain.order.adapter.port.IGroupBuyPort;
import cn.bugstack.domain.order.adapter.repository.IOrderRepository;
import cn.bugstack.domain.order.model.aggregate.CreateOrderAggregate;
import cn.bugstack.domain.order.model.entity.GroupBuyOrderLockEntity;
import cn.bugstack.domain.order.model.entity.OrderEntity;
import cn.bugstack.domain.order.model.entity.PayOrderEntity;
import cn.bugstack.domain.order.model.entity.ProductEntity;
import cn.bugstack.domain.order.model.entity.RefundMessageEntity;
import cn.bugstack.domain.order.model.entity.ShopCartEntity;
import cn.bugstack.domain.order.model.valobj.OrderStatusVO;
import cn.bugstack.infrastructure.dao.IOrderDao;
import cn.bugstack.infrastructure.dao.IRefundMessageDao;
import cn.bugstack.infrastructure.dao.po.PayOrder;
import cn.bugstack.infrastructure.dao.po.RefundMessage;
import cn.bugstack.types.mq.PaySuccessMessage;
import cn.bugstack.types.mq.PaySuccessMqConstants;
import cn.bugstack.types.event.BaseEvent;
import com.alibaba.fastjson.JSON;
import com.google.common.eventbus.EventBus;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Repository;

import javax.annotation.Resource;
import java.util.Date;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Repository
public class OrderRepository implements IOrderRepository {

    @Resource
    private IOrderDao orderDao;
    @Resource
    private IRefundMessageDao refundMessageDao;
    @Resource
    private PaySuccessMessageEvent paySuccessMessageEvent;
    @Resource
    private EventBus eventBus;
    @Resource
    private RabbitTemplate rabbitTemplate;
    @Resource
    private IGroupBuyPort groupBuyPort;

    @Override
    public void doSaveOrder(CreateOrderAggregate orderAggregate) {
        String userId = orderAggregate.getUserId();
        ProductEntity productEntity = orderAggregate.getProductEntity();
        OrderEntity orderEntity = orderAggregate.getOrderEntity();
        GroupBuyOrderLockEntity groupBuyOrderLockEntity = orderAggregate.getGroupBuyOrderLockEntity();

        PayOrder order = new PayOrder();
        order.setUserId(userId);
        order.setProductId(productEntity.getProductId());
        order.setProductName(productEntity.getProductName());
        order.setOrderId(orderEntity.getOrderId());
        if (null != groupBuyOrderLockEntity) {
            order.setTeamId(groupBuyOrderLockEntity.getTeamId());
            order.setActivityId(groupBuyOrderLockEntity.getActivityId());
            order.setGoodsId(groupBuyOrderLockEntity.getGoodsId());
            order.setSource(groupBuyOrderLockEntity.getSource());
            order.setChannel(groupBuyOrderLockEntity.getChannel());
            order.setGroupBuyOrderId(groupBuyOrderLockEntity.getGroupBuyOrderId());
            order.setCouponId(groupBuyOrderLockEntity.getCouponId());
            order.setCouponName(groupBuyOrderLockEntity.getCouponName());
            order.setCouponType(groupBuyOrderLockEntity.getCouponType());
            order.setCouponDiscountAmount(groupBuyOrderLockEntity.getCouponDiscountAmount());
        }
        order.setOrderTime(orderEntity.getOrderTime());
        order.setTotalAmount(orderEntity.getTotalAmount());
        order.setStatus(orderEntity.getOrderStatusVO().getCode());

        orderDao.insert(order);
    }

    @Override
    public OrderEntity queryUnPayOrder(ShopCartEntity shopCartEntity) {
        // 1. 封装参数
        PayOrder orderReq = new PayOrder();
        orderReq.setUserId(shopCartEntity.getUserId());
        orderReq.setProductId(shopCartEntity.getProductId());
        orderReq.setTeamId(shopCartEntity.getTeamId());
        orderReq.setActivityId(shopCartEntity.getActivityId());
        orderReq.setGoodsId(shopCartEntity.getGoodsId());

        // 2. 查询到订单
        PayOrder order = orderDao.queryUnPayOrder(orderReq);
        if (null == order) return null;

        // 3. 返回结果
        return OrderEntity.builder()
                .productId(order.getProductId())
                .productName(order.getProductName())
                .orderId(order.getOrderId())
                .orderStatusVO(OrderStatusVO.valueOf(order.getStatus()))
                .orderTime(order.getOrderTime())
                .totalAmount(order.getTotalAmount())
                .payUrl(order.getPayUrl())
                .couponId(order.getCouponId())
                .build();
    }

    @Override
    public void updateOrderPayInfo(PayOrderEntity payOrderEntity) {
        PayOrder payOrderReq = PayOrder.builder()
                .userId(payOrderEntity.getUserId())
                .orderId(payOrderEntity.getOrderId())
                .status(payOrderEntity.getOrderStatus().getCode())
                .payUrl(payOrderEntity.getPayUrl())
                .build();
        orderDao.updateOrderPayInfo(payOrderReq);
    }

    @Override
    public void changeOrderPaySuccess(String orderId, Date outTradeTime, String alipayTradeNo) {
        PayOrder currentOrder = orderDao.queryOrderByOrderId(orderId);
        if (null == currentOrder) {
            return;
        }

        if (OrderStatusVO.PAY_SUCCESS.getCode().equals(currentOrder.getStatus())
                || OrderStatusVO.DEAL_DONE.getCode().equals(currentOrder.getStatus())) {
            return;
        }

        PayOrder payOrderReq = new PayOrder();
        payOrderReq.setOrderId(orderId);
        payOrderReq.setStatus(OrderStatusVO.PAY_SUCCESS.getCode());
        payOrderReq.setPayTime(null == outTradeTime ? new Date() : outTradeTime);
        payOrderReq.setAlipayTradeNo(alipayTradeNo);
        orderDao.changeOrderPaySuccess(payOrderReq);

        BaseEvent.EventMessage<PaySuccessMessageEvent.PaySuccessMessage> paySuccessMessageEventMessage = paySuccessMessageEvent.buildEventMessage(PaySuccessMessageEvent.PaySuccessMessage.builder()
                .userId(currentOrder.getUserId())
                .tradeNo(orderId)
                .build());
        PaySuccessMessageEvent.PaySuccessMessage paySuccessMessage = paySuccessMessageEventMessage.getData();
        eventBus.post(paySuccessMessage);

        if (null != currentOrder.getActivityId()) {
            PaySuccessMessage mqMessage = PaySuccessMessage.builder()
                    .messageId(UUID.randomUUID().toString())
                    .orderId(currentOrder.getOrderId())
                    .userId(currentOrder.getUserId())
                    .teamId(currentOrder.getTeamId())
                    .activityId(currentOrder.getActivityId())
                    .groupBuyOrderId(currentOrder.getGroupBuyOrderId())
                    .goodsId(currentOrder.getGoodsId())
                    .source(currentOrder.getSource())
                    .channel(currentOrder.getChannel())
                    .outTradeNo(currentOrder.getOrderId())
                    .alipayTradeNo(alipayTradeNo)
                    .outTradeTime(null == outTradeTime ? new Date() : outTradeTime)
                    .totalAmount(currentOrder.getTotalAmount())
                    .build();
            rabbitTemplate.convertAndSend(
                    PaySuccessMqConstants.EXCHANGE,
                    PaySuccessMqConstants.ROUTING_KEY,
                    JSON.toJSONString(mqMessage)
            );
        }
    }

    @Override
    public boolean isOrderPaid(String orderId) {
        PayOrder currentOrder = orderDao.queryOrderByOrderId(orderId);
        return null != currentOrder
                && (OrderStatusVO.PAY_SUCCESS.getCode().equals(currentOrder.getStatus())
                || OrderStatusVO.DEAL_DONE.getCode().equals(currentOrder.getStatus()));
    }

    @Override
    public List<String> queryNoPayNotifyOrder() {
        return orderDao.queryNoPayNotifyOrder();
    }

    @Override
    public List<String> queryTimeoutCloseOrderList() {
        return orderDao.queryTimeoutCloseOrderList();
    }

    @Override
    public boolean changeOrderClose(String orderId) {
        PayOrder currentOrder = orderDao.queryOrderByOrderId(orderId);
        if (null == currentOrder) {
            return false;
        }

        if (OrderStatusVO.CLOSE.getCode().equals(currentOrder.getStatus())) {
            return true;
        }

        if (OrderStatusVO.PAY_SUCCESS.getCode().equals(currentOrder.getStatus())
                || OrderStatusVO.DEAL_DONE.getCode().equals(currentOrder.getStatus())) {
            return false;
        }

        if (null != currentOrder.getActivityId()) {
            boolean cancelStatus = groupBuyPort.cancelGroupBuyOrder(currentOrder.getUserId(), currentOrder.getOrderId());
            if (!cancelStatus) {
                return false;
            }
        }

        return orderDao.changeOrderClose(orderId);
    }

    @Override
    public OrderEntity queryOrderByOrderId(String orderId) {
        PayOrder order = orderDao.queryOrderByOrderId(orderId);
        if (null == order) {
            return null;
        }

        return OrderEntity.builder()
                .productId(order.getProductId())
                .productName(order.getProductName())
                .orderId(order.getOrderId())
                .orderStatusVO(OrderStatusVO.valueOf(order.getStatus()))
                .orderTime(order.getOrderTime())
                .totalAmount(order.getTotalAmount())
                .payUrl(order.getPayUrl())
                .couponId(order.getCouponId())
                .alipayTradeNo(order.getAlipayTradeNo())
                .refundRequestNo(order.getRefundRequestNo())
                .refundChannelNo(order.getRefundChannelNo())
                .refundAmount(order.getRefundAmount())
                .refundReason(order.getRefundReason())
                .refundFailReason(order.getRefundFailReason())
                .refundTime(order.getRefundTime())
                .build();
    }

    @Override
    public boolean changeOrderRefundProgress(String orderId, String refundRequestNo, Date refundTime, String refundReason) {
        PayOrder payOrder = PayOrder.builder()
                .orderId(orderId)
                .refundRequestNo(refundRequestNo)
                .refundTime(refundTime)
                .refundReason(refundReason)
                .build();
        return orderDao.changeOrderRefundProgress(payOrder);
    }

    @Override
    public boolean changeOrderRefundSuccess(String orderId, String refundRequestNo, String refundChannelNo, Date refundTime) {
        PayOrder payOrder = PayOrder.builder()
                .orderId(orderId)
                .refundRequestNo(refundRequestNo)
                .refundChannelNo(refundChannelNo)
                .refundTime(refundTime)
                .build();
        return orderDao.changeOrderRefundSuccess(payOrder);
    }

    @Override
    public boolean changeOrderRefundFail(String orderId, String refundRequestNo, Date refundTime, String refundFailReason) {
        PayOrder payOrder = PayOrder.builder()
                .orderId(orderId)
                .refundRequestNo(refundRequestNo)
                .refundTime(refundTime)
                .refundFailReason(refundFailReason)
                .build();
        return orderDao.changeOrderRefundFail(payOrder);
    }

    @Override
    public void saveRefundMessage(RefundMessageEntity messageEntity) {
        refundMessageDao.insert(RefundMessage.builder()
                .messageId(messageEntity.getMessageId())
                .commandId(messageEntity.getCommandId())
                .orderId(messageEntity.getOrderId())
                .messageType(messageEntity.getMessageType())
                .messageBody(messageEntity.getMessageBody())
                .messageStatus(messageEntity.getMessageStatus())
                .retryCount(messageEntity.getRetryCount())
                .nextRetryTime(messageEntity.getNextRetryTime())
                .build());
    }

    @Override
    public List<RefundMessageEntity> queryPendingRefundMessageList(Integer limit) {
        List<RefundMessage> refundMessages = refundMessageDao.queryPendingMessageList(limit);
        return refundMessages.stream()
                .map(item -> RefundMessageEntity.builder()
                        .messageId(item.getMessageId())
                        .commandId(item.getCommandId())
                        .orderId(item.getOrderId())
                        .messageType(item.getMessageType())
                        .messageBody(item.getMessageBody())
                        .messageStatus(item.getMessageStatus())
                        .retryCount(item.getRetryCount())
                        .nextRetryTime(item.getNextRetryTime())
                        .build())
                .collect(Collectors.toList());
    }

    @Override
    public boolean changeRefundMessageSendSuccess(String messageId) {
        return refundMessageDao.changeMessageStatusSuccess(messageId);
    }

    @Override
    public boolean changeRefundMessageSendFail(String messageId, Integer retryCount, Date nextRetryTime) {
        return refundMessageDao.changeMessageStatusFail(RefundMessage.builder()
                .messageId(messageId)
                .retryCount(retryCount)
                .nextRetryTime(nextRetryTime)
                .build());
    }

}
