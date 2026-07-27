package cn.bugstack.trigger.http;

import cn.bugstack.api.IPayService;
import cn.bugstack.api.dto.CreatePayRequestDTO;
import cn.bugstack.api.response.Response;
import cn.bugstack.domain.order.model.entity.PayOrderEntity;
import cn.bugstack.domain.order.model.entity.ShopCartEntity;
import cn.bugstack.domain.order.service.IOrderService;
import cn.bugstack.types.common.Constants;
import com.alipay.api.AlipayApiException;
import com.alipay.api.AlipayClient;
import com.alipay.api.domain.AlipayTradeQueryModel;
import com.alipay.api.internal.util.AlipaySignature;
import com.alipay.api.request.AlipayTradeQueryRequest;
import com.alipay.api.response.AlipayTradeQueryResponse;
import lombok.extern.slf4j.Slf4j;
import org.apache.commons.lang3.StringUtils;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.util.UriComponentsBuilder;

import javax.annotation.Resource;
import javax.servlet.http.HttpServletRequest;
import java.nio.charset.StandardCharsets;
import java.text.ParseException;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.HashMap;
import java.util.Map;

@Slf4j
@RestController()
@CrossOrigin("*")
@RequestMapping("/api/v1/alipay/")
public class AliPayController implements IPayService {

    @Value("${alipay.alipay_public_key}")
    private String alipayPublicKey;

    @Value("${alipay.frontend_result_url:http://127.0.0.1:3000/pay/result}")
    private String frontendResultUrl;

    @Resource
    private IOrderService orderService;
    @Resource
    private AlipayClient alipayClient;

    /**
     * http://localhost:8080/api/v1/alipay/create_pay_order
     *
     * {
     *     "userId": "10001",
     *     "productId": "100001"
     * }
     */
    @RequestMapping(value = "create_pay_order", method =  RequestMethod.POST)
    @Override
    public Response<String> createPayOrder(@RequestBody CreatePayRequestDTO createPayRequestDTO) {
        try {
            log.info("商品下单，根据商品ID创建支付单开始 userId:{} productId:{}", createPayRequestDTO.getUserId(), createPayRequestDTO.getProductId());
            String userId = createPayRequestDTO.getUserId();
            String productId = createPayRequestDTO.getProductId();
            // 下单
            PayOrderEntity payOrderEntity = orderService.createOrder(ShopCartEntity.builder()
                    .userId(userId)
                    .productId(productId)
                    .teamId(createPayRequestDTO.getTeamId())
                    .activityId(createPayRequestDTO.getActivityId())
                    .goodsId(StringUtils.defaultIfBlank(createPayRequestDTO.getGoodsId(), productId))
                    .couponId(createPayRequestDTO.getCouponId())
                    .source(StringUtils.defaultIfBlank(createPayRequestDTO.getSource(), "s01"))
                    .channel(StringUtils.defaultIfBlank(createPayRequestDTO.getChannel(), "c01"))
                    .build());

            log.info("商品下单，根据商品ID创建支付单完成 userId:{} productId:{} orderId:{}", userId, productId, payOrderEntity.getOrderId());
            return Response.<String>builder()
                    .code(Constants.ResponseCode.SUCCESS.getCode())
                    .info(Constants.ResponseCode.SUCCESS.getInfo())
                    .data(payOrderEntity.getPayUrl())
                    .build();
        } catch (IllegalStateException e) {
            log.warn("商品下单，根据商品ID创建支付单失败 userId:{} productId:{} reason:{}",
                    createPayRequestDTO.getUserId(), createPayRequestDTO.getProductId(), e.getMessage());
            return Response.<String>builder()
                    .code(Constants.ResponseCode.UN_ERROR.getCode())
                    .info(StringUtils.defaultIfBlank(e.getMessage(), Constants.ResponseCode.UN_ERROR.getInfo()))
                    .build();
        } catch (Exception e) {
            log.error("商品下单，根据商品ID创建支付单失败 userId:{} productId:{}", createPayRequestDTO.getUserId(), createPayRequestDTO.getProductId(), e);
            return Response.<String>builder()
                    .code(Constants.ResponseCode.UN_ERROR.getCode())
                    .info(StringUtils.defaultIfBlank(e.getMessage(), Constants.ResponseCode.UN_ERROR.getInfo()))
                    .build();
        }
    }

    /**
     * http://xfg-studio.natapp1.cc/api/v1/alipay/alipay_notify_url
     */
    @RequestMapping(value = "alipay_notify_url", method = RequestMethod.POST)
    public String payNotify(HttpServletRequest request) throws AlipayApiException {
        log.info("支付回调，消息接收 {}", request.getParameter("trade_status"));

        if (!request.getParameter("trade_status").equals("TRADE_SUCCESS")) {
            return "false";
        }

        Map<String, String> params = new HashMap<>();
        Map<String, String[]> requestParams = request.getParameterMap();
        for (String name : requestParams.keySet()) {
            params.put(name, request.getParameter(name));
        }

        String tradeNo = params.get("out_trade_no");
        String alipayTradeNo = params.get("trade_no");

        String sign = params.get("sign");
        String content = AlipaySignature.getSignCheckContentV1(params);
        boolean checkSignature = AlipaySignature.rsa256CheckContent(content, sign, alipayPublicKey, "UTF-8"); // 验证签名
        // 支付宝验签
        if (!checkSignature) {
            return "false";
        }

        // 验签通过
        log.info("支付回调，交易名称: {}", params.get("subject"));
        log.info("支付回调，交易状态: {}", params.get("trade_status"));
        log.info("支付回调，支付宝交易凭证号: {}", params.get("trade_no"));
        log.info("支付回调，商户订单号: {}", params.get("out_trade_no"));
        log.info("支付回调，交易金额: {}", params.get("total_amount"));
        log.info("支付回调，买家在支付宝唯一id: {}", params.get("buyer_id"));
        log.info("支付回调，买家付款时间: {}", params.get("gmt_payment"));
        log.info("支付回调，买家付款金额: {}", params.get("buyer_pay_amount"));
        log.info("支付回调，支付回调，更新订单 {}", tradeNo);

        orderService.changeOrderPaySuccess(tradeNo, parseGmtPayment(params.get("gmt_payment")), alipayTradeNo);

        return "success";
    }

    @RequestMapping(value = "pay_result_redirect", method = RequestMethod.GET, produces = "text/html;charset=UTF-8")
    public ResponseEntity<String> payResultRedirect(HttpServletRequest request) {
        String outTradeNo = StringUtils.trimToNull(request.getParameter("out_trade_no"));
        String alipayTradeNo = StringUtils.trimToNull(request.getParameter("trade_no"));
        String totalAmount = StringUtils.trimToNull(request.getParameter("total_amount"));
        boolean paid = false;
        if (null != outTradeNo) {
            try {
                paid = reconcileAlipayOrder(outTradeNo).isPaid();
            } catch (Exception e) {
                log.warn("支付宝同步回跳主动核验失败 outTradeNo:{}", outTradeNo, e);
            }
        }

        String frontendTarget = buildFrontendTarget(frontendResultUrl, outTradeNo, alipayTradeNo, totalAmount,
                paid ? "TRADE_SUCCESS" : "PROCESSING");
        String tradeNo = defaultText(outTradeNo);
        String tradeAmount = defaultText(totalAmount);
        String pageTitle = paid ? "支付成功" : "支付结果确认中";
        String pageTip = paid ? "订单状态已同步，3秒后自动跳转..." : "支付宝结果暂未同步，请返回商城后点击“支付完成”重试";

        String html = new StringBuilder()
                .append("<!DOCTYPE html>")
                .append("<html lang=\"zh-CN\">")
                .append("<head>")
                .append("<meta charset=\"UTF-8\">")
                .append("<meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\">")
                .append("<title>").append(pageTitle).append("</title>")
                .append("<style>")
                .append("*{box-sizing:border-box;margin:0;padding:0;}")
                .append("body{min-height:100vh;display:flex;align-items:center;justify-content:center;font-family:'PingFang SC','Microsoft YaHei',sans-serif;background:#f5f5f5;}")
                .append(".card{width:min(400px,90%);padding:40px 32px;border-radius:16px;background:#fff;text-align:center;box-shadow:0 4px 20px rgba(0,0,0,0.08);}")
                .append(".icon{width:64px;height:64px;margin:0 auto 20px;border-radius:50%;background:#52c41a;display:flex;align-items:center;justify-content:center;}")
                .append(".icon svg{width:32px;height:32px;fill:#fff;}")
                .append("h1{font-size:22px;color:#333;margin-bottom:8px;}")
                .append(".amount{font-size:28px;font-weight:700;color:#ff4d4f;margin:12px 0;}")
                .append(".order-no{font-size:13px;color:#999;margin-bottom:24px;}")
                .append(".btn{display:block;width:100%;padding:12px;border:none;border-radius:8px;background:#ff4d4f;color:#fff;font-size:16px;font-weight:600;cursor:pointer;text-decoration:none;}")
                .append(".btn:hover{background:#ff7875;}")
                .append(".tip{margin-top:16px;font-size:12px;color:#999;}")
                .append("</style>")
                .append("</head>")
                .append("<body>")
                .append("<div class=\"card\">")
                .append("<div class=\"icon\"><svg viewBox=\"0 0 24 24\"><path d=\"M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z\"/></svg></div>")
                .append("<h1>").append(pageTitle).append("</h1>")
                .append("<div class=\"amount\">¥").append(escapeHtml(tradeAmount)).append("</div>")
                .append("<div class=\"order-no\">订单号：").append(escapeHtml(tradeNo)).append("</div>")
                .append("<a class=\"btn\" href=\"").append(escapeHtml(frontendTarget)).append("\">返回商城</a>")
                .append("<div class=\"tip\">").append(pageTip).append("</div>")
                .append("</div>")
                .append("<script>setTimeout(function(){window.location.href=").append(toJsString(frontendTarget)).append(";},3000);</script>")
                .append("</body>")
                .append("</html>")
                .toString();

        return ResponseEntity.ok()
                .contentType(new MediaType("text", "html", StandardCharsets.UTF_8))
                .body(html);
    }

    @RequestMapping(value = "query_pay_result", method = RequestMethod.GET)
    public Response<Map<String, Object>> queryPayResult(@RequestParam String outTradeNo) {
        try {
            PaymentQueryResult queryResult = reconcileAlipayOrder(outTradeNo);
            Map<String, Object> data = new HashMap<>();
            data.put("paid", queryResult.isPaid());
            data.put("status", queryResult.getTradeStatus());
            data.put("alipayTradeNo", queryResult.getAlipayTradeNo());
            return Response.<Map<String, Object>>builder()
                    .code(Constants.ResponseCode.SUCCESS.getCode())
                    .info(Constants.ResponseCode.SUCCESS.getInfo())
                    .data(data)
                    .build();
        } catch (Exception e) {
            log.warn("主动核验支付宝订单失败 outTradeNo:{}", outTradeNo, e);
            return Response.<Map<String, Object>>builder()
                    .code(Constants.ResponseCode.UN_ERROR.getCode())
                    .info("支付宝结果查询暂时失败，请稍后重试")
                    .build();
        }
    }

    private PaymentQueryResult reconcileAlipayOrder(String outTradeNo) throws AlipayApiException {
        if (orderService.isOrderPaid(outTradeNo)) {
            return new PaymentQueryResult(true, "PAY_SUCCESS", null);
        }

        AlipayTradeQueryRequest queryRequest = new AlipayTradeQueryRequest();
        AlipayTradeQueryModel queryModel = new AlipayTradeQueryModel();
        queryModel.setOutTradeNo(outTradeNo);
        queryRequest.setBizModel(queryModel);

        AlipayTradeQueryResponse queryResponse = alipayClient.execute(queryRequest);
        String tradeStatus = StringUtils.defaultString(queryResponse.getTradeStatus(), queryResponse.getCode());
        boolean paid = queryResponse.isSuccess()
                && ("TRADE_SUCCESS".equals(queryResponse.getTradeStatus())
                || "TRADE_FINISHED".equals(queryResponse.getTradeStatus()));
        if (paid) {
            orderService.changeOrderPaySuccess(outTradeNo, new Date(), queryResponse.getTradeNo());
        }
        return new PaymentQueryResult(paid, tradeStatus, queryResponse.getTradeNo());
    }

    private static class PaymentQueryResult {
        private final boolean paid;
        private final String tradeStatus;
        private final String alipayTradeNo;

        private PaymentQueryResult(boolean paid, String tradeStatus, String alipayTradeNo) {
            this.paid = paid;
            this.tradeStatus = tradeStatus;
            this.alipayTradeNo = alipayTradeNo;
        }

        private boolean isPaid() {
            return paid;
        }

        private String getTradeStatus() {
            return tradeStatus;
        }

        private String getAlipayTradeNo() {
            return alipayTradeNo;
        }
    }

    private Date parseGmtPayment(String gmtPayment) {
        if (null == gmtPayment || gmtPayment.isEmpty()) {
            return new Date();
        }

        try {
            return new SimpleDateFormat("yyyy-MM-dd HH:mm:ss").parse(gmtPayment);
        } catch (ParseException e) {
            return new Date();
        }
    }

    private String defaultText(String value) {
        return StringUtils.defaultIfBlank(value, "-");
    }

    private String escapeHtml(String value) {
        if (null == value) {
            return "";
        }
        return value
                .replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&#39;");
    }

    private String toJsString(String value) {
        if (null == value) {
            return "''";
        }
        return "'" + value
                .replace("\\", "\\\\")
                .replace("'", "\\'")
                + "'";
    }

    private String buildFrontendTarget(String baseUrl, String outTradeNo, String alipayTradeNo, String totalAmount, String tradeStatus) {
        UriComponentsBuilder builder = UriComponentsBuilder.fromHttpUrl(baseUrl);
        if (null != outTradeNo) {
            builder.queryParam("out_trade_no", outTradeNo);
        }
        if (null != alipayTradeNo) {
            builder.queryParam("trade_no", alipayTradeNo);
        }
        if (null != totalAmount) {
            builder.queryParam("total_amount", totalAmount);
        }
        if (null != tradeStatus) {
            builder.queryParam("trade_status", tradeStatus);
        } else if (null != alipayTradeNo) {
            builder.queryParam("status", "success");
        }
        return builder.build().encode(StandardCharsets.UTF_8).toUriString();
    }

    private String swapLoopbackHost(String url) {
        if (StringUtils.isBlank(url)) {
            return url;
        }
        if (url.contains("://127.0.0.1")) {
            return url.replace("://127.0.0.1", "://localhost");
        }
        if (url.contains("://localhost")) {
            return url.replace("://localhost", "://127.0.0.1");
        }
        return url;
    }

    private String buildFallbackAction(String primaryUrl, String fallbackUrl, String label) {
        if (StringUtils.isBlank(fallbackUrl) || StringUtils.equals(primaryUrl, fallbackUrl)) {
            return "";
        }
        return new StringBuilder()
                .append("<a class=\"btn btn-secondary\" href=\"")
                .append(escapeHtml(fallbackUrl))
                .append("\">")
                .append(escapeHtml(label))
                .append("</a>")
                .toString();
    }

}
