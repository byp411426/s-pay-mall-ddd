package cn.bugstack.trigger.http;

import cn.bugstack.api.dto.GroupBuyNotifyRequestDTO;
import com.alibaba.fastjson.JSON;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestMethod;
import org.springframework.web.bind.annotation.RestController;

@Slf4j
@RestController
@CrossOrigin("*")
@RequestMapping("/api/v1/groupbuy/")
public class GroupBuyNotifyController {

    @RequestMapping(value = "notify", method = RequestMethod.POST)
    public String notify(@RequestBody GroupBuyNotifyRequestDTO requestDTO) {
        log.info("接收拼团完团回调 {}", JSON.toJSONString(requestDTO));
        return "success";
    }

}
