package cn.bugstack.infrastructure.gateway;

import cn.bugstack.infrastructure.gateway.dto.ProductDTO;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.Map;

@Service
public class ProductRPC {

    private static final Map<String, ProductDTO> PRODUCT_MAP = new HashMap<>();

    static {
        PRODUCT_MAP.put("9890001", build("9890001", "手写MyBatis渐进式源码实践", "拼团爆款图书，适合做完整支付与拼团联调", "100.00"));
        PRODUCT_MAP.put("9890002", build("9890002", "Spring Boot 微服务实战手册", "企业级微服务实战课程配套图书", "129.00"));
        PRODUCT_MAP.put("9890003", build("9890003", "Redis 高性能缓存设计", "缓存、分布式锁与高并发实践合集", "88.00"));
        PRODUCT_MAP.put("9890004", build("9890004", "RabbitMQ 消息驱动开发", "消息队列、异步削峰、事务消息实战", "159.00"));
        PRODUCT_MAP.put("9890005", build("9890005", "DDD 支付架构落地指南", "聚焦订单、支付、补偿与领域建模的完整案例", "199.00"));
        PRODUCT_MAP.put("9890006", build("9890006", "Kafka 实时数据流实践", "事件流处理、消息总线与实时监控的工程打法", "69.00"));
    }

    public ProductDTO queryProductByProductId(String productId){
        return PRODUCT_MAP.getOrDefault(productId, build(productId, "测试商品", "这是一个测试商品", "1.68"));
    }

    private static ProductDTO build(String productId, String productName, String productDesc, String price) {
        ProductDTO productVO = new ProductDTO();
        productVO.setProductId(productId);
        productVO.setProductName(productName);
        productVO.setProductDesc(productDesc);
        productVO.setPrice(new BigDecimal(price));
        return productVO;
    }

}
