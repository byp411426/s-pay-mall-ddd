package cn.bugstack.trigger.job;

import cn.bugstack.domain.order.service.IRefundService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import javax.annotation.Resource;

@Slf4j
@Component
public class RefundOutboxDispatchJob {

    @Resource
    private IRefundService refundService;

    @Value("${refund.outbox.batch-size:50}")
    private Integer batchSize;

    @Scheduled(cron = "${refund.outbox.dispatch-cron:0/10 * * * * ?}")
    public void exec() {
        try {
            refundService.dispatchPendingRefundMessages(batchSize);
        } catch (Exception e) {
            log.error("退款本地消息发送任务失败", e);
        }
    }

}
