package cn.bugstack.domain.order.adapter.port;

import cn.bugstack.domain.order.model.entity.GroupBuyOrderLockEntity;
import cn.bugstack.domain.order.model.entity.ShopCartEntity;

public interface IGroupBuyPort {

    GroupBuyOrderLockEntity lockGroupBuyOrder(ShopCartEntity shopCartEntity, String outTradeNo) throws Exception;

    boolean cancelGroupBuyOrder(String userId, String outTradeNo);

}
