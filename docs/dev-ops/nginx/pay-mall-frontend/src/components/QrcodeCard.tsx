import React from 'react';
import { Alert, Button, Card, Spin, Typography } from 'antd';
import { CheckCircleOutlined, LoadingOutlined, ReloadOutlined } from '@ant-design/icons';
import { LoginStatus } from '@/types';
import styles from './QrcodeCard.module.less';

const { Title, Text } = Typography;

interface QrcodeCardProps {
  qrcodeUrl: string | null;
  status: LoginStatus;
  countdown: number;
  error: string | null;
  onRefresh: () => void;
}

const QrcodeCard: React.FC<QrcodeCardProps> = ({
  qrcodeUrl,
  status,
  countdown,
  error,
  onRefresh,
}) => {
  const isExpired = status === 'timeout';

  const renderContent = () => {
    if (error) {
      return (
        <div className={styles.stateBox}>
          <Alert type="error" message={error} showIcon />
          <Button type="primary" icon={<ReloadOutlined />} onClick={onRefresh} className={styles.refreshBtn}>
            重新获取二维码
          </Button>
        </div>
      );
    }

    if (status === 'success') {
      return (
        <div className={styles.stateBox}>
          <CheckCircleOutlined className={styles.successIcon} />
          <Text className={styles.successText}>登录成功，正在进入商城...</Text>
        </div>
      );
    }

    if (!qrcodeUrl) {
      return (
        <div className={styles.stateBox}>
          <Spin indicator={<LoadingOutlined spin />} size="large" />
          <Text>正在生成二维码...</Text>
        </div>
      );
    }

    return (
      <div className={styles.qrcodeWrap}>
        <img src={qrcodeUrl} alt="微信扫码登录二维码" className={styles.qrcodeImage} />
        {isExpired && (
          <div className={styles.overlay}>
            <Text className={styles.overlayTitle}>二维码已失效</Text>
            <Text className={styles.overlayDesc}>如需继续扫码，请手动刷新二维码。</Text>
            <Button type="primary" icon={<ReloadOutlined />} onClick={onRefresh} className={styles.refreshBtn}>
              刷新二维码
            </Button>
          </div>
        )}
      </div>
    );
  };

  return (
    <Card className={styles.card} bordered={false}>
      <div className={styles.cardHead}>
        <div>
          <Title level={4} className={styles.title}>微信扫码登录</Title>
          <Text className={styles.desc}>适合手机微信快速登录，登录成功后会自动进入商城。</Text>
        </div>
        <Button type="link" icon={<ReloadOutlined />} onClick={onRefresh} disabled={status === 'success'}>
          刷新
        </Button>
      </div>

      {renderContent()}

      <div className={styles.footer}>
        {status === 'polling' ? (
          <Text className={styles.statusText}>等待扫码中，二维码剩余 {countdown}s</Text>
        ) : isExpired ? (
          <Text className={styles.statusText}>二维码已过期，页面会停留在这里，等待你手动刷新。</Text>
        ) : (
          <Text className={styles.statusText}>打开微信扫一扫，确认后即可快速登录。</Text>
        )}
        <div className={styles.steps}>
          <span>1. 打开微信扫一扫</span>
          <span>2. 扫码确认登录</span>
          <span>3. 自动进入商城首页</span>
        </div>
      </div>
    </Card>
  );
};

export default QrcodeCard;
