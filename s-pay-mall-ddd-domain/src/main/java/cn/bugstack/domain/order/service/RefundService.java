package cn.bugstack.domain.order.service;

import cn.bugstack.domain.order.adapter.port.IRefundMessagePublisher;
import cn.bugstack.domain.order.adapter.port.IRefundPaymentPort;
import cn.bugstack.domain.order.adapter.repository.IOrderRepository;
import cn.bugstack.domain.order.model.entity.OrderEntity;
import cn.bugstack.domain.order.model.entity.RefundApplyEntity;
import cn.bugstack.domain.order.model.entity.RefundCommandEntity;
import cn.bugstack.domain.order.model.entity.RefundMessageEntity;
import cn.bugstack.domain.order.model.entity.RefundPaymentResultEntity;
import cn.bugstack.domain.order.model.valobj.OrderStatusVO;
import cn.bugstack.domain.order.model.valobj.RefundMessageStatusVO;
import cn.bugstack.domain.order.model.valobj.RefundMessageTypeVO;
import cn.bugstack.types.mq.RefundResultMessage;
import cn.bugstack.types.mq.RefundStockRollbackMessage;
import com.alibaba.fastjson.JSON;
import lombok.extern.slf4j.Slf4j;
import org.apache.commons.lang3.RandomStringUtils;
import org.apache.commons.lang3.StringUtils;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Date;
import java.util.List;
import java.util.UUID;

@Slf4j
@Service
public class RefundService implements IRefundService {

    private final IOrderRepository orderRepository;
    private final IRefundPaymentPort refundPaymentPort;
    private final IRefundMessagePublisher refundMessagePublisher;

    public RefundService(IOrderRepository orderRepository, IRefundPaymentPort refundPaymentPort, IRefundMessagePublisher refundMessagePublisher) {
        this.orderRepository = orderRepository;
        this.refundPaymentPort = refundPaymentPort;
        this.refundMessagePublisher = refundMessagePublisher;
    }

    @Override
    @Transactional
    public void executeRefundCommand(RefundCommandEntity refundCommandEntity) {
        if (null == refundCommandEntity || StringUtils.isBlank(refundCommandEntity.getOrderId())) {
            return;
        }

        OrderEntity orderEntity = orderRepository.queryOrderByOrderId(refundCommandEntity.getOrderId());
        if (null == orderEntity) {
            saveRefundResultMessage(refundCommandEntity, false, null, "ORDER_NOT_FOUND", false, null);
            return;
        }

        if (OrderStatusVO.REFUND_SUCCESS == orderEntity.getOrderStatusVO()) {
            saveRefundResultMessage(refundCommandEntity, true, orderEntity.getRefundChannelNo(), null, false, orderEntity.getRefundRequestNo());
            return;
        }

        if (OrderStatusVO.CREATE == orderEntity.getOrderStatusVO()
                || OrderStatusVO.PAY_WAIT == orderEntity.getOrderStatusVO()
                || OrderStatusVO.CLOSE == orderEntity.getOrderStatusVO()) {
            orderRepository.changeOrderClose(orderEntity.getOrderId());
            saveRefundResultMessage(refundCommandEntity, true, null, null, refundCommandEntity.isNeedReverseStock(), buildRefundRequestNo(orderEntity.getRefundRequestNo()));
            if (refundCommandEntity.isNeedReverseStock()) {
                saveStockRollbackMessage(refundCommandEntity);
            }
            return;
        }

        String refundRequestNo = buildRefundRequestNo(orderEntity.getRefundRequestNo());
        Date now = new Date();
        boolean statusChanged = orderRepository.changeOrderRefundProgress(orderEntity.getOrderId(), refundRequestNo, now,
                StringUtils.defaultIfBlank(refundCommandEntity.getRefundReason(), "GROUP_DEAL_REFUND"));
        if (!statusChanged && OrderStatusVO.REFUND_PROGRESS != orderEntity.getOrderStatusVO()) {
            saveRefundResultMessage(refundCommandEntity, false, null, "ORDER_STATUS_NOT_ALLOW_REFUND", false, refundRequestNo);
            return;
        }

        BigDecimal refundAmount = null == refundCommandEntity.getRefundAmount() ? orderEntity.getTotalAmount() : refundCommandEntity.getRefundAmount();
        RefundPaymentResultEntity refundPaymentResultEntity = refundPaymentPort.refundPay(RefundApplyEntity.builder()
                .orderId(orderEntity.getOrderId())
                .alipayTradeNo(orderEntity.getAlipayTradeNo())
                .refundAmount(refundAmount)
                .refundRequestNo(refundRequestNo)
                .refundReason(StringUtils.defaultIfBlank(refundCommandEntity.getRefundReason(), "GROUP_DEAL_REFUND"))
                .build());

        if (refundPaymentResultEntity.isSuccess()) {
            orderRepository.changeOrderRefundSuccess(orderEntity.getOrderId(), refundRequestNo, refundPaymentResultEntity.getRefundChannelNo(), new Date());
            saveRefundResultMessage(refundCommandEntity, true, refundPaymentResultEntity.getRefundChannelNo(), null,
                    refundCommandEntity.isNeedReverseStock(), refundRequestNo);
            if (refundCommandEntity.isNeedReverseStock()) {
                saveStockRollbackMessage(refundCommandEntity);
            }
            return;
        }

        orderRepository.changeOrderRefundFail(orderEntity.getOrderId(), refundRequestNo, new Date(),
                StringUtils.defaultIfBlank(refundPaymentResultEntity.getFailReason(), "REFUND_CHANNEL_FAIL"));
        saveRefundResultMessage(refundCommandEntity, false, null, refundPaymentResultEntity.getFailReason(), false, refundRequestNo);
    }

    @Override
    public void dispatchPendingRefundMessages(Integer limit) {
        int messageLimit = null == limit || limit <= 0 ? 50 : limit;
        List<RefundMessageEntity> messageEntities = orderRepository.queryPendingRefundMessageList(messageLimit);
        if (null == messageEntities || messageEntities.isEmpty()) {
            return;
        }

        for (RefundMessageEntity messageEntity : messageEntities) {
            try {
                refundMessagePublisher.publish(messageEntity);
                orderRepository.changeRefundMessageSendSuccess(messageEntity.getMessageId());
            } catch (Exception e) {
                int retryCount = (null == messageEntity.getRetryCount() ? 0 : messageEntity.getRetryCount()) + 1;
                Date nextRetryTime = new Date(System.currentTimeMillis() + retryCount * 30_000L);
                orderRepository.changeRefundMessageSendFail(messageEntity.getMessageId(), retryCount, nextRetryTime);
                log.error("退款本地消息发送失败 messageId:{}", messageEntity.getMessageId(), e);
            }
        }
    }

    private void saveRefundResultMessage(RefundCommandEntity commandEntity, boolean success, String refundChannelNo, String failReason,
                                         boolean needReverseStock, String refundRequestNo) {
        RefundResultMessage refundResultMessage = RefundResultMessage.builder()
                .messageId(UUID.randomUUID().toString())
                .commandId(commandEntity.getCommandId())
                .orderId(commandEntity.getOrderId())
                .userId(commandEntity.getUserId())
                .refundRequestNo(refundRequestNo)
                .refundChannelNo(refundChannelNo)
                .refundAmount(commandEntity.getRefundAmount())
                .success(success)
                .refundStatus(success ? "REFUND_SUCCESS" : "REFUND_FAIL")
                .refundScene(commandEntity.getRefundScene())
                .failReason(failReason)
                .refundTime(new Date())
                .needReverseStock(needReverseStock)
                .activityId(commandEntity.getActivityId())
                .teamId(commandEntity.getTeamId())
                .goodsId(commandEntity.getGoodsId())
                .build();

        orderRepository.saveRefundMessage(RefundMessageEntity.builder()
                .messageId(refundResultMessage.getMessageId())
                .commandId(commandEntity.getCommandId())
                .orderId(commandEntity.getOrderId())
                .messageType(RefundMessageTypeVO.REFUND_RESULT.getCode())
                .messageBody(JSON.toJSONString(refundResultMessage))
                .messageStatus(RefundMessageStatusVO.PENDING.getCode())
                .retryCount(0)
                .nextRetryTime(new Date())
                .build());
    }

    private void saveStockRollbackMessage(RefundCommandEntity commandEntity) {
        RefundStockRollbackMessage rollbackMessage = RefundStockRollbackMessage.builder()
                .messageId(UUID.randomUUID().toString())
                .commandId(commandEntity.getCommandId())
                .orderId(commandEntity.getOrderId())
                .userId(commandEntity.getUserId())
                .activityId(commandEntity.getActivityId())
                .teamId(commandEntity.getTeamId())
                .goodsId(commandEntity.getGoodsId())
                .eventTime(new Date())
                .reason("REFUND_SUCCESS_REVERSE_STOCK")
                .build();

        orderRepository.saveRefundMessage(RefundMessageEntity.builder()
                .messageId(rollbackMessage.getMessageId())
                .commandId(commandEntity.getCommandId())
                .orderId(commandEntity.getOrderId())
                .messageType(RefundMessageTypeVO.REFUND_STOCK_ROLLBACK.getCode())
                .messageBody(JSON.toJSONString(rollbackMessage))
                .messageStatus(RefundMessageStatusVO.PENDING.getCode())
                .retryCount(0)
                .nextRetryTime(new Date())
                .build());
    }

    private String buildRefundRequestNo(String existingRefundRequestNo) {
        if (StringUtils.isNotBlank(existingRefundRequestNo)) {
            return existingRefundRequestNo;
        }
        return "RF" + System.currentTimeMillis() + RandomStringUtils.randomNumeric(4);
    }

}
