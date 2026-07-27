package cn.bugstack.api.dto;

import lombok.Data;

@Data
public class CreatePayRequestDTO {

    // 用户ID 【实际产生中会通过登录模块获取，不需要透彻】
    private String userId;
    // 产品编号
    private String productId;
    // 拼团组队ID，为空表示发起新团
    private String teamId;
    // 拼团活动ID
    private Long activityId;
    // 拼团商品ID
    private String goodsId;
    // 用户优惠券ID
    private String couponId;
    // 渠道
    private String source;
    // 来源
    private String channel;

}
