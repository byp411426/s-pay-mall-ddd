package cn.bugstack.trigger.job;

import cn.bugstack.domain.order.service.IOrderService;
import com.alipay.api.AlipayClient;
import com.alipay.api.domain.AlipayTradeQueryModel;
import com.alipay.api.request.AlipayTradeQueryRequest;
import com.alipay.api.response.AlipayTradeQueryResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import javax.annotation.Resource;
import java.util.Date;
import java.util.List;

/**
 * @author Fuzhengwei bugstack.cn @小傅哥
 * @description 检测未接收到或未正确处理的支付回调通知
 * @create 2024-09-30 09:59
 */
@Slf4j
@Component()
public class NoPayNotifyOrderJob {

    @Resource
    private IOrderService orderService;
    @Resource
    private AlipayClient alipayClient;

    @Scheduled(cron = "0 0/5 * * * ?")
    public void exec() {
        log.info("任务；检测未接收到或未正确处理的支付回调通知");
        List<String> orderIds = orderService.queryNoPayNotifyOrder();
        if (null == orderIds || orderIds.isEmpty()) return;

        for (String orderId : orderIds) {
            try {
                AlipayTradeQueryRequest request = new AlipayTradeQueryRequest();
                AlipayTradeQueryModel bizModel = new AlipayTradeQueryModel();
                bizModel.setOutTradeNo(orderId);
                request.setBizModel(bizModel);

                AlipayTradeQueryResponse alipayTradeQueryResponse = alipayClient.execute(request);
                String code = alipayTradeQueryResponse.getCode();
                // 判断状态码
                if ("10000".equals(code)) {
                    orderService.changeOrderPaySuccess(orderId, new Date(), alipayTradeQueryResponse.getTradeNo());
                }
            } catch (Exception e) {
                // 单笔订单查询失败不能中断整批补偿，否则一笔坏单会长期饿死后续已支付订单。
                log.error("检测支付回调补偿失败 orderId:{}", orderId, e);
            }
        }
    }

}
