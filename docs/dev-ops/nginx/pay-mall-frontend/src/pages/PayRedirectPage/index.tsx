import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Card, Typography, Spin, Button, Alert } from 'antd';
import { LoadingOutlined, ReloadOutlined } from '@ant-design/icons';
import { storage } from '@/utils';
import styles from './index.module.less';

const { Title, Text } = Typography;

interface LocationState {
  formHtml?: string;
  goodsName?: string;
}

const PayRedirectPage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);
  const hasSubmittedRef = useRef(false);

  const state = location.state as LocationState | null;
  const formHtml = state?.formHtml || storage.getPayFormHtml();

  const submitPayForm = (html: string) => {
    if (hasSubmittedRef.current) return;

    try {
      const container = document.getElementById('pay-form-container');
      if (!container) {
        throw new Error('支付容器不存在');
      }

      container.innerHTML = html;
      const form = container.querySelector('form') as HTMLFormElement | null;
      if (!form) {
        throw new Error('支付表单不存在');
      }
      hasSubmittedRef.current = true;
      form.submit();
    } catch (err) {
      setError('支付跳转失败，请点击重试');
    }
  };

  useEffect(() => {
    if (!formHtml) {
      setError('支付信息丢失，请返回重新下单');
      return;
    }
    submitPayForm(formHtml);
  }, [formHtml, retryCount]);

  const handleRetry = () => {
    hasSubmittedRef.current = false;
    setError(null);
    setRetryCount((prev) => prev + 1);
  };

  const handleBack = () => {
    storage.clearPayFormHtml();
    storage.clearPendingPayContext();
    navigate('/mall');
  };

  if (!formHtml) {
    return (
      <div className={styles.container}>
        <Card className={styles.card}>
          <Alert
            type="error"
            message="支付信息丢失"
            description="请返回商城重新下单"
            showIcon
          />
          <Button type="primary" onClick={handleBack} className={styles.backBtn}>
            返回商城
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <Card className={styles.card}>
        <div className={styles.content}>
          {error ? (
            <>
              <Alert type="error" message={error} showIcon />
              <div className={styles.actions}>
                <Button type="primary" icon={<ReloadOutlined />} onClick={handleRetry}>
                  重试
                </Button>
                <Button onClick={handleBack}>返回商城</Button>
              </div>
            </>
          ) : (
            <>
              <Spin indicator={<LoadingOutlined spin style={{ fontSize: 48 }} />} />
              <Title level={4}>正在跳转支付宝收银台</Title>
              <Text type="secondary">请稍候，如长时间未跳转请点击下方按钮</Text>
              <Button type="link" icon={<ReloadOutlined />} onClick={handleRetry}>
                若未跳转请点击重试
              </Button>
            </>
          )}
        </div>
        {/* 降级方案：当前页面提交表单的容器 */}
        <div id="pay-form-container" style={{ display: 'none' }} />
      </Card>
    </div>
  );
};

export default PayRedirectPage;
