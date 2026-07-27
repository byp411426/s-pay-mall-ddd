package cn.bugstack.infrastructure.adapter.port;

import cn.bugstack.domain.order.adapter.port.IRefundPaymentPort;
import cn.bugstack.domain.order.model.entity.RefundApplyEntity;
import cn.bugstack.domain.order.model.entity.RefundPaymentResultEntity;
import com.alipay.api.AlipayClient;
import com.alipay.api.domain.AlipayTradeRefundModel;
import com.alipay.api.request.AlipayTradeRefundRequest;
import com.alipay.api.response.AlipayTradeRefundResponse;
import org.apache.commons.lang3.StringUtils;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import javax.annotation.Resource;

@Component
@ConditionalOnProperty(prefix = "alipay.refund", name = "force-noop", havingValue = "false")
public class AliPayRefundPaymentPort implements IRefundPaymentPort {

    @Resource
    private AlipayClient alipayClient;

    @Override
    public RefundPaymentResultEntity refundPay(RefundApplyEntity refundApplyEntity) {
        try {
            AlipayTradeRefundRequest request = new AlipayTradeRefundRequest();
            AlipayTradeRefundModel model = new AlipayTradeRefundModel();
            model.setOutTradeNo(refundApplyEntity.getOrderId());
            model.setTradeNo(refundApplyEntity.getAlipayTradeNo());
            model.setOutRequestNo(refundApplyEntity.getRefundRequestNo());
            model.setRefundAmount(refundApplyEntity.getRefundAmount().toPlainString());
            model.setRefundReason(StringUtils.defaultIfBlank(refundApplyEntity.getRefundReason(), "GROUP_DEAL_REFUND"));
            request.setBizModel(model);

            AlipayTradeRefundResponse response = alipayClient.execute(request);
            if ("10000".equals(response.getCode()) && "Y".equalsIgnoreCase(response.getFundChange())) {
                return RefundPaymentResultEntity.builder()
                        .success(true)
                        .refundRequestNo(refundApplyEntity.getRefundRequestNo())
                        .refundChannelNo(response.getTradeNo())
                        .refundAmount(refundApplyEntity.getRefundAmount())
                        .build();
            }

            return RefundPaymentResultEntity.builder()
                    .success(false)
                    .refundRequestNo(refundApplyEntity.getRefundRequestNo())
                    .refundAmount(refundApplyEntity.getRefundAmount())
                    .failReason(StringUtils.defaultIfBlank(response.getSubMsg(), response.getMsg()))
                    .build();
        } catch (Exception e) {
            return RefundPaymentResultEntity.builder()
                    .success(false)
                    .refundRequestNo(refundApplyEntity.getRefundRequestNo())
                    .refundAmount(refundApplyEntity.getRefundAmount())
                    .failReason(StringUtils.defaultIfBlank(e.getMessage(), "ALIPAY_REFUND_EXCEPTION"))
                    .build();
        }
    }

}
