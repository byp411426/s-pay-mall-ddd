import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Button,
  Checkbox,
  Col,
  Divider,
  Form,
  Input,
  Row,
  Tabs,
  Typography,
  message,
} from 'antd';
import { LockOutlined, QrcodeOutlined, UserOutlined } from '@ant-design/icons';
import { loginGroupBuyUser, registerGroupBuyUser } from '@/api';
import { QrcodeCard } from '@/components';
import { useLoginPolling } from '@/hooks';
import { RegisterRequestParams, ResponseCode } from '@/types';
import { storage } from '@/utils';
import styles from './index.module.less';

const { Title, Text } = Typography;

type LoginValues = {
  userId: string;
  password: string;
  rememberLogin: boolean;
};

type RegisterValues = RegisterRequestParams & {
  confirmPassword: string;
  rememberLogin: boolean;
};

const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [loginForm] = Form.useForm<LoginValues>();
  const [registerForm] = Form.useForm<RegisterValues>();
  const [submitting, setSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState('password');
  const startedRef = useRef(false);
  const [rememberedAccount, setRememberedAccount] = useState(() => storage.getRememberedAccount());

  const handleLoginSuccess = useCallback(() => {
    message.success('登录成功，欢迎回来');
    navigate('/mall');
  }, [navigate]);

  const {
    qrcodeUrl,
    status,
    countdown,
    error,
    startPolling,
    refreshQrcode,
  } = useLoginPolling(handleLoginSuccess);

  useEffect(() => {
    if (storage.isLoggedIn()) {
      navigate('/mall');
      return;
    }

    if (!startedRef.current) {
      startedRef.current = true;
      startPolling();
    }
  }, [navigate, startPolling]);

  useEffect(() => {
    if (rememberedAccount?.userId) {
      loginForm.setFieldsValue({
        userId: rememberedAccount.userId,
        rememberLogin: rememberedAccount.rememberLogin,
      });
      registerForm.setFieldsValue({
        userId: rememberedAccount.userId,
        rememberLogin: rememberedAccount.rememberLogin,
      });
    }
  }, [rememberedAccount, loginForm, registerForm]);

  useEffect(() => {
    const rememberLogin = rememberedAccount?.rememberLogin ?? true;
    loginForm.setFieldValue('rememberLogin', rememberLogin);
    registerForm.setFieldValue('rememberLogin', rememberLogin);
  }, [loginForm, registerForm, rememberedAccount]);

  const persistRememberedAccount = (userId: string, rememberLogin: boolean) => {
    if (rememberLogin) {
      storage.setRememberedAccount(userId);
      setRememberedAccount({
        userId,
        rememberLogin: true,
      });
      return;
    }
    storage.clearRememberedAccount();
    setRememberedAccount(null);
  };

  const clearRememberedAccount = (showToast = true, clearFields = true) => {
    storage.clearRememberedAccount();
    setRememberedAccount(null);
    if (clearFields) {
      loginForm.setFieldsValue({
        userId: undefined,
        password: undefined,
      });
      registerForm.setFieldValue('userId', undefined);
    }
    if (showToast) {
      message.success('已清除记住的账号');
    }
  };

  const handlePasswordLogin = async (values: LoginValues) => {
    try {
      setSubmitting(true);
      const response = await loginGroupBuyUser({
        userId: values.userId.trim(),
        password: values.password,
      });

      if (response.code !== ResponseCode.SUCCESS || !response.data) {
        message.error(response.info || '账号或密码错误');
        return;
      }

      storage.setLoginSession({
        userId: response.data.userId,
        nickname: response.data.nickname || response.data.userId,
        authType: 'password',
      });
      persistRememberedAccount(response.data.userId, values.rememberLogin);
      handleLoginSuccess();
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (values: RegisterValues) => {
    try {
      setSubmitting(true);
      const response = await registerGroupBuyUser({
        userId: values.userId.trim(),
        password: values.password,
        nickname: values.nickname?.trim(),
      });

      if (response.code !== ResponseCode.SUCCESS || !response.data) {
        message.error(response.info || '注册失败，请稍后再试');
        return;
      }

      storage.setLoginSession({
        userId: response.data.userId,
        nickname: response.data.nickname || response.data.userId,
        authType: 'register',
      });
      persistRememberedAccount(response.data.userId, values.rememberLogin);
      message.success('注册成功，已自动登录');
      navigate('/mall');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className={styles.page}>
      <div className={styles.backgroundGlow} />
      <Row className={styles.shell} gutter={[28, 28]}>
        <Col xs={24} lg={13}>
          <div className={styles.heroCard}>
            <div className={styles.brandRow}>
              <div className={styles.brandIcon}>鲸</div>
              <div>
                <Text className={styles.brandEyebrow}>拼团优惠，好书聚集</Text>
                <Title className={styles.brandTitle}>鲸选书城</Title>
              </div>
            </div>

            <Title level={1} className={styles.heroTitle}>技术好书拼着买</Title>

            <div className={styles.highlightBoard}>
              <div className={styles.highlightCard}>
                <Text className={styles.highlightLabel}>热门专区</Text>
                <Text className={styles.highlightValue}>RabbitMQ / DDD Pay / Kafka</Text>
              </div>
            </div>
          </div>
        </Col>

        <Col xs={24} lg={11}>
          <div className={styles.authCard}>
            <div className={styles.authHead}>
              <Title level={3} className={styles.authTitle}>欢迎来到鲸选书城</Title>
              <Text className={styles.authDesc}>选择登录方式，开始挑选优惠商品</Text>
            </div>

            <Tabs
              activeKey={activeTab}
              onChange={setActiveTab}
              className={styles.tabs}
              items={[
                {
                  key: 'password',
                  label: '账号登录',
                  children: (
                    <Form<LoginValues>
                      name="mall-password-login"
                      autoComplete="on"
                      layout="vertical"
                      form={loginForm}
                      onFinish={(values) => void handlePasswordLogin(values)}
                    >
                      <Form.Item<LoginValues>
                        label="账号"
                        name="userId"
                        rules={[{ required: true, message: '请输入账号' }]}
                      >
                        <Input
                          prefix={<UserOutlined />}
                          size="large"
                          placeholder="请输入用户名"
                          autoComplete="username"
                          name="userId"
                          allowClear
                        />
                      </Form.Item>
                      <Form.Item<LoginValues>
                        label="密码"
                        name="password"
                        rules={[{ required: true, message: '请输入密码' }]}
                      >
                        <Input.Password
                          prefix={<LockOutlined />}
                          size="large"
                          placeholder="请输入密码"
                          autoComplete="current-password"
                        />
                      </Form.Item>
                      <Form.Item<LoginValues> name="rememberLogin" valuePropName="checked" className={styles.checkRow}>
                        <Checkbox>保存登录信息</Checkbox>
                      </Form.Item>
                      <Button type="primary" htmlType="submit" size="large" block loading={submitting}>
                        登录并进入商城
                      </Button>
                    </Form>
                  ),
                },
                {
                  key: 'register',
                  label: '注册账号',
                  children: (
                    <Form<RegisterValues>
                      name="mall-register-form"
                      autoComplete="on"
                      layout="vertical"
                      form={registerForm}
                      onFinish={(values) => void handleRegister(values)}
                    >
                      <Form.Item<RegisterValues>
                        label="账号"
                        name="userId"
                        rules={[{ required: true, message: '请输入注册账号' }]}
                      >
                        <Input
                          prefix={<UserOutlined />}
                          size="large"
                          placeholder="建议使用简短英文或数字"
                          autoComplete="username"
                          name="registerUserId"
                          allowClear
                        />
                      </Form.Item>
                      <Form.Item<RegisterValues> label="昵称" name="nickname">
                        <Input size="large" placeholder="可选，不填默认使用账号名" />
                      </Form.Item>
                      <Form.Item<RegisterValues>
                        label="密码"
                        name="password"
                        rules={[
                          { required: true, message: '请输入密码' },
                          { min: 6, message: '密码至少 6 位' },
                        ]}
                      >
                        <Input.Password
                          prefix={<LockOutlined />}
                          size="large"
                          placeholder="请设置登录密码"
                          autoComplete="new-password"
                        />
                      </Form.Item>
                      <Form.Item<RegisterValues>
                        label="确认密码"
                        name="confirmPassword"
                        dependencies={['password']}
                        rules={[
                          { required: true, message: '请再次输入密码' },
                          ({ getFieldValue }) => ({
                            validator(_, value) {
                              if (!value || getFieldValue('password') === value) {
                                return Promise.resolve();
                              }
                              return Promise.reject(new Error('两次输入的密码不一致'));
                            },
                          }),
                        ]}
                      >
                        <Input.Password
                          prefix={<LockOutlined />}
                          size="large"
                          placeholder="请再次确认密码"
                          autoComplete="new-password"
                        />
                      </Form.Item>
                      <Form.Item<RegisterValues> name="rememberLogin" valuePropName="checked" className={styles.checkRow}>
                        <Checkbox>注册后保存登录信息</Checkbox>
                      </Form.Item>
                      <Button type="primary" htmlType="submit" size="large" block loading={submitting}>
                        注册并自动登录
                      </Button>
                    </Form>
                  ),
                },
                {
                  key: 'qrcode',
                  label: (
                    <span>
                      <QrcodeOutlined /> 微信扫码
                    </span>
                  ),
                  children: (
                    <QrcodeCard
                      qrcodeUrl={qrcodeUrl}
                      status={status}
                      countdown={countdown}
                      error={error}
                      onRefresh={refreshQrcode}
                    />
                  ),
                },
              ]}
            />

            {rememberedAccount?.userId && (
              <Button
                type="link"
                className={styles.clearRememberBtn}
                onClick={() => clearRememberedAccount()}
              >
                清除已记住账号：{rememberedAccount.userId}
              </Button>
            )}

            <Divider className={styles.divider} />
            <Text className={styles.bottomTips}>
              登录信息保存在本地，方便下次访问
            </Text>
          </div>
        </Col>
      </Row>
    </div>
  );
};

export default LoginPage;
