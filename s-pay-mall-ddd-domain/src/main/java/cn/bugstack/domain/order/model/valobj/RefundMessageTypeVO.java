package cn.bugstack.domain.order.model.valobj;

import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public enum RefundMessageTypeVO {

    REFUND_RESULT("REFUND_RESULT", "退款处理结果"),
    REFUND_STOCK_ROLLBACK("REFUND_STOCK_ROLLBACK", "退款成功库存回滚");

    private final String code;
    private final String desc;

}
