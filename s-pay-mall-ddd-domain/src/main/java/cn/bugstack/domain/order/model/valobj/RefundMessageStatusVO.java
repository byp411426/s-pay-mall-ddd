package cn.bugstack.domain.order.model.valobj;

import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public enum RefundMessageStatusVO {

    PENDING(0, "待发送"),
    SEND_SUCCESS(1, "发送成功"),
    SEND_FAIL(2, "发送失败");

    private final Integer code;
    private final String desc;

}
