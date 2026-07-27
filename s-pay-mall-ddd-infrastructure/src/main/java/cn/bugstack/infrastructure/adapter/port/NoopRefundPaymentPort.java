package cn.bugstack.infrastructure.adapter.port;

import cn.bugstack.domain.order.adapter.port.IRefundPaymentPort;
import cn.bugstack.domain.order.model.entity.RefundApplyEntity;
import cn.bugstack.domain.order.model.entity.RefundPaymentResultEntity;
import org.apache.commons.lang3.StringUtils;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnProperty(prefix = "alipay.refund", name = "force-noop", havingValue = "true", matchIfMissing = true)
public class NoopRefundPaymentPort implements IRefundPaymentPort {

    @Override
    public RefundPaymentResultEntity refundPay(RefundApplyEntity refundApplyEntity) {
        return RefundPaymentResultEntity.builder()
                .success(true)
                .refundRequestNo(refundApplyEntity.getRefundRequestNo())
                .refundChannelNo("NOOP-" + StringUtils.defaultIfBlank(refundApplyEntity.getOrderId(), "UNKNOWN"))
                .refundAmount(refundApplyEntity.getRefundAmount())
                .build();
    }

}
