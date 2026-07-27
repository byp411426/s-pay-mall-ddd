package cn.bugstack.infrastructure.dao;

import cn.bugstack.infrastructure.dao.po.RefundMessage;
import org.apache.ibatis.annotations.Mapper;

import java.util.List;

@Mapper
public interface IRefundMessageDao {

    void insert(RefundMessage refundMessage);

    List<RefundMessage> queryPendingMessageList(Integer limit);

    boolean changeMessageStatusSuccess(String messageId);

    boolean changeMessageStatusFail(RefundMessage refundMessage);

}
