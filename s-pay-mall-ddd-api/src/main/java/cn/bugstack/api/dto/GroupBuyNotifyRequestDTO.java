package cn.bugstack.api.dto;

import lombok.Data;

import java.util.List;

@Data
public class GroupBuyNotifyRequestDTO {

    private String teamId;
    private List<String> outTradeNoList;

}
