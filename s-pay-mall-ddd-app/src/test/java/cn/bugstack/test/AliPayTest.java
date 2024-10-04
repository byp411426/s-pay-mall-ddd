package cn.bugstack.test;

import com.alibaba.fastjson.JSONObject;
import com.alipay.api.AlipayApiException;
import com.alipay.api.AlipayClient;
import com.alipay.api.DefaultAlipayClient;
import com.alipay.api.domain.AlipayTradeQueryModel;
import com.alipay.api.domain.AlipayTradeRefundModel;
import com.alipay.api.request.AlipayTradePagePayRequest;
import com.alipay.api.request.AlipayTradeQueryRequest;
import com.alipay.api.request.AlipayTradeRefundRequest;
import com.alipay.api.response.AlipayTradeRefundResponse;
import lombok.extern.slf4j.Slf4j;
import org.junit.Before;
import org.junit.Test;

import java.math.BigDecimal;

@Slf4j
public class AliPayTest {

    // 「沙箱环境」应用ID - 您的APPID，收款账号既是你的APPID对应支付宝账号。获取地址；https://open.alipay.com/develop/sandbox/app
    public static String app_id = "9021000132689924";
    // 「沙箱环境」商户私钥，你的PKCS8格式RSA2私钥
    public static String merchant_private_key = "MIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQCP1O8TRLFyMODdMY1SLx56dJlol/MERVNQqFE3uZI0fOMuII4ZcAoU0cqVtDZiGgvR4sOvfVjSMoVDgp+Co3Vg49VLT5y5D+IMNH/9AhWWWh8oc2aLStAuIiehLr0w6S5K90+yyB/pPBYsioTdWAHrw28UV1iQDJexiOPT3GRLvRrzLVXU2Sk6oKGOazxW9IG0oYHGELxN4KO6FShEb+8I2dH1bR869G7cxcEpS7sKPpnNfkfitJtZjonNqVOgNmIbhAPzA+AOXfAEKCdoCenlCBv+MjHLRguDz+zKqMsdSHe8xoTVd6zlOfAyNlKkELneT+937nsj442bxF6Zpv09AgMBAAECggEAZ3lc9ZO5xNj9LKR1cuaLGrW/l8uY/T2SjrhIlbpfQHuIRKsPD6XW2tuCzuhzJ2htkHV/KkUXHUFTNhpG/wjxbN77l86ShWCz0uwCF9bkCOKU/9jlsNgFpOrVb9PcL8/RigUZxRjMPFMJ8MlGhKbH2wEibJPaFue4SfSdUtF/Jiy1haPje+KOcALPEsE2lwltiQe7vpXkO7bKwxMdWprahw6ERRAlGXN+whPydNZnT6nwVnRo2wWZ6k691FZPMvsJrsPnplZJ6gCx5GKrTdfAe68cizKYmOHYghfTnG+JrwDUk51dCMYfx/RoahdVVMqgXtRdU17afLgjhACBp2TAAQKBgQDEjXAIDq2BQVtRlwT+1DmxmLLrm3N5Tw+t+RExL3MDTjDVTyvAq24Dbv48nTMwyyscTs5h+rTnm00etLYgXHYzxkG99yH5G4ESxMrejKMwH4JJfwB/0eKZ+RwlzafrEJiewMr1s43yMIO8kFMzwu3+EYDQOlsVOrOE4b6+GO+BPQKBgQC7VXbinVP5taGqddhM4uEDZUqVWauPIgcdAvGWtMW6Inhy7rqXm30qkVyi7Xp9vzBVNEvHJ8ujEEi3EzGZ24KEgO1GQQviICHjJjBv1u6sSYg1yGm7HuI1d8L4otpmTTi+ZeUZKnP9C7HVjfNelIMHVIw/ti32BIoDlBnLdpUsAQKBgQC3qY5RCR4Z1K93Gw4A7OCIUi6GODj71uPI5h6pfjQTl6HMAPHaVJY1QSbyDtaBtqcvCXiSV4lpjlXO5n/011FgadaOovos4wWGOztyH6pxUlAVS0Z1KfN7eypRLM3GujhSx8YfN0vhTnIa5iXJDVIEAekDKjRoLvUGq0boLTbH5QKBgHwqQ2gkezpxZrwC6+DaJ+YGRw8CpjFyjmBuSQ5otv2OR2N2U/qUtrt2KX5cBOo/xJtU1D0mZVSpQGkHscKWucV1Zs8/4c55Gbzi3Qvj28IZ4swzD9FUwP5LaNE/r55K5KdeBiFOAB7il3ZCZeJ0cPx0z5iS+ZesnoWMriQrbugBAoGAXwMG2w2ONic3y2jpuOgdbr4s5jv1PYqkx2LELPDaE1mLkAqFTHr+3vYOukMqzHL+v4H9AdR5Iu4Bo3rgPZjlCOkQ7RinFVig66MeKMNVM1irKYaaEVur1xjSpYWvvWg1+cIL9gaNMFcNqsRUtG9U9FqBLrDn1gA4lfDlu02Ttzg=";
    // 「沙箱环境」支付宝公钥
    public static String alipay_public_key = "MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAmgtSO8GV5YSl01AWgGWe2xKJ9oDfjzf5vNtJS6SSc5klmGMToVdsi3gmLipN04yzmnEEchmFxsuxKLLhdQuC4d9V74I6CVIZPPHtaSuz/T3EZTHtQIGwF705Yrq1bd63l70iTfkrS0Ry9f72SDZEBBLllXfFo+otChwRRN+UXDd8X/bplV3/cbRncV5yWRnHHCgzQiwpH3ilS+sOmMfdfac0bi/xB7HIU6nUX04VCjAR7itSr0OmU8HC6p20Ubvjs45R6VuR7FMI+OahCd3LDe/ayelScfQ4zavruk4HGx3TDH4hLDA3N+xid5Cu5erLDPHtFXfnQHI4n/opQaXo5wIDAQAB";
    // 「沙箱环境」服务器异步通知回调地址
    public static String notify_url = "https://xfg.natapp.cn/api/v1/alipay/alipay_notify_url";
    // 「沙箱环境」页面跳转同步通知页面路径 需http://格式的完整路径，不能加?id=123这类自定义参数，必须外网可以正常访问
    public static String return_url = "https://gaga.plus";
    // 「沙箱环境」
    public static String gatewayUrl = "https://openapi-sandbox.dl.alipaydev.com/gateway.do";
    // 签名方式
    public static String sign_type = "RSA2";
    // 字符编码格式
    public static String charset = "utf-8";

    private AlipayClient alipayClient;

    @Before
    public void init() {
        this.alipayClient = new DefaultAlipayClient(gatewayUrl,
                app_id,
                merchant_private_key,
                "json",
                charset,
                alipay_public_key,
                sign_type);
    }

    @Test
    public void test_aliPay_pageExecute() throws AlipayApiException {
        AlipayTradePagePayRequest request = new AlipayTradePagePayRequest();  // 发送请求的 Request类
        request.setNotifyUrl(notify_url);
        request.setReturnUrl(return_url);

        JSONObject bizContent = new JSONObject();
        bizContent.put("out_trade_no", "xfg000091004001");  // 我们自己生成的订单编号
        bizContent.put("total_amount", "0.01"); // 订单的总金额
        bizContent.put("subject", "测试商品");   // 支付的名称
        bizContent.put("product_code", "FAST_INSTANT_TRADE_PAY");  // 固定配置
        request.setBizContent(bizContent.toString());

        String form = alipayClient.pageExecute(request).getBody();
        log.info("测试结果：{}", form);

        /**
         * 会生成一个form表单；
         * <form name="punchout_form" method="post" action="https://openapi-sandbox.dl.alipaydev.com/gateway.do?charset=utf-8&method=alipay.trade.page.pay&sign=CAAYYDIbvUNRDvY%2B%2BF5vghx2dL9wovodww8CK0%2FferNP1KtyXdytBVLdZKssaFJV%2B8QksVuKlU3qneWhWUuI7atLDgzpussJlJhxTMYQ3GpAfOP4PEBYQFE%2FORemzA2XPjEn88HU7esdJdUxCs602kiFoZO8nMac9iqN6P8deoGWYO4UAwE0RCV65PKeJTcy8mzhOTgkz7V018N9yIL0%2BEBf5iQJaP9tGXM4ODWwFRxJ4l1Egx46FNfjLAMzysy7D14LvTwBi5uDXV4Y%2Bp4VCnkxh3Jhkp%2BDP9SXx6Ay7QaoerxHA09kwYyLQrZ%2FdMZgoQ%2BxSEOgklIZtYj%2FLbfx1A%3D%3D&return_url=https%3A%2F%2Fgaga.plus&notify_url=http%3A%2F%2Fngrok.sscai.club%2Falipay%2FaliPayNotify_url&version=1.0&app_id=9021000132689924&sign_type=RSA2&timestamp=2023-12-13+11%3A36%3A29&alipay_sdk=alipay-sdk-java-4.38.157.ALL&format=json">
         * <input type="hidden" name="biz_content" value="{&quot;out_trade_no&quot;:&quot;100001001&quot;,&quot;total_amount&quot;:&quot;1.00&quot;,&quot;subject&quot;:&quot;测试&quot;,&quot;product_code&quot;:&quot;FAST_INSTANT_TRADE_PAY&quot;}">
         * <input type="submit" value="立即支付" style="display:none" >
         * </form>
         * <script>document.forms[0].submit();</script>
         */
    }

    /**
     * 查询订单
     */
    @Test
    public void test_alipay_certificateExecute() throws AlipayApiException {

        AlipayTradeQueryModel bizModel = new AlipayTradeQueryModel();
        bizModel.setOutTradeNo("daniel82AAAA000032333361Y001");

        AlipayTradeQueryRequest request = new AlipayTradeQueryRequest();
        request.setBizModel(bizModel);

        String body = alipayClient.execute(request).getBody();
        log.info("测试结果：{}", body);
    }

    /**
     * 退款接口
     */
    @Test
    public void test_alipay_refund() throws AlipayApiException {
        AlipayTradeRefundRequest request =new AlipayTradeRefundRequest();
        AlipayTradeRefundModel refundModel =new AlipayTradeRefundModel();
        refundModel.setOutTradeNo("daniel82AAAA000032333361X03");
        refundModel.setRefundAmount("1.00");
        refundModel.setRefundReason("退款说明");
        request.setBizModel(refundModel);

        AlipayTradeRefundResponse execute = alipayClient.execute(request);
        log.info("测试结果：{}", execute.isSuccess());
    }

    public static void main(String[] args) {
        System.out.println(new BigDecimal("9.99").doubleValue());
    }

}