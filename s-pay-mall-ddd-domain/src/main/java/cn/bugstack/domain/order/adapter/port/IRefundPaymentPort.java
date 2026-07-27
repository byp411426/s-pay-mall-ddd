package cn.bugstack.domain.order.adapter.port;

import cn.bugstack.domain.order.model.entity.RefundApplyEntity;
import cn.bugstack.domain.order.model.entity.RefundPaymentResultEntity;

public interface IRefundPaymentPort {

    RefundPaymentResultEntity refundPay(RefundApplyEntity refundApplyEntity);

}
