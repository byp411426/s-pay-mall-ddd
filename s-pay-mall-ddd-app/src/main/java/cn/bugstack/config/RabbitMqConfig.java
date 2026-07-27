package cn.bugstack.config;

import cn.bugstack.types.mq.PaySuccessMqConstants;
import cn.bugstack.types.mq.RefundCommandMqConstants;
import cn.bugstack.types.mq.RefundResultMqConstants;
import org.springframework.amqp.core.Binding;
import org.springframework.amqp.core.BindingBuilder;
import org.springframework.amqp.core.DirectExchange;
import org.springframework.amqp.core.Queue;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RabbitMqConfig {

    @Bean
    public DirectExchange paySuccessExchange() {
        return new DirectExchange(PaySuccessMqConstants.EXCHANGE, true, false);
    }

    @Bean
    public Queue paySuccessQueue() {
        return new Queue(PaySuccessMqConstants.QUEUE, true);
    }

    @Bean
    public Binding paySuccessBinding(Queue paySuccessQueue, DirectExchange paySuccessExchange) {
        return BindingBuilder.bind(paySuccessQueue).to(paySuccessExchange).with(PaySuccessMqConstants.ROUTING_KEY);
    }

    @Bean
    public DirectExchange refundCommandExchange() {
        return new DirectExchange(RefundCommandMqConstants.EXCHANGE, true, false);
    }

    @Bean
    public Queue refundCommandQueue() {
        return new Queue(RefundCommandMqConstants.QUEUE, true);
    }

    @Bean
    public Binding refundCommandBinding(Queue refundCommandQueue, DirectExchange refundCommandExchange) {
        return BindingBuilder.bind(refundCommandQueue).to(refundCommandExchange).with(RefundCommandMqConstants.ROUTING_KEY);
    }

    @Bean
    public DirectExchange refundResultExchange() {
        return new DirectExchange(RefundResultMqConstants.EXCHANGE, true, false);
    }

    @Bean
    public Queue refundResultQueue() {
        return new Queue(RefundResultMqConstants.QUEUE, true);
    }

    @Bean
    public Binding refundResultBinding(Queue refundResultQueue, DirectExchange refundResultExchange) {
        return BindingBuilder.bind(refundResultQueue).to(refundResultExchange).with(RefundResultMqConstants.ROUTING_KEY);
    }

    @Bean
    public DirectExchange refundStockRollbackExchange() {
        return new DirectExchange(RefundResultMqConstants.STOCK_ROLLBACK_EXCHANGE, true, false);
    }

    @Bean
    public Queue refundStockRollbackQueue() {
        return new Queue(RefundResultMqConstants.STOCK_ROLLBACK_QUEUE, true);
    }

    @Bean
    public Binding refundStockRollbackBinding(Queue refundStockRollbackQueue, DirectExchange refundStockRollbackExchange) {
        return BindingBuilder.bind(refundStockRollbackQueue).to(refundStockRollbackExchange).with(RefundResultMqConstants.STOCK_ROLLBACK_ROUTING_KEY);
    }

}
