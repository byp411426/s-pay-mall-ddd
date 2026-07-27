import { message } from 'antd';
import { ResponseCode } from '@/types';

export class ApiError extends Error {
  code: string;

  constructor(code: string, info: string) {
    super(info);
    this.code = code;
    this.name = 'ApiError';
  }
}

export const handleApiError = (error: unknown): void => {
  if (error instanceof ApiError) {
    if (error.code === ResponseCode.NOT_LOGIN) {
      message.warning('请先登录');
      window.location.href = '/login';
      return;
    }
    message.error(error.message || '操作失败');
  } else if (error instanceof Error) {
    message.error(error.message || '网络错误，请稍后重试');
  } else {
    message.error('未知错误');
  }
};

export const showError = (msg: string): void => {
  message.error(msg);
};

export const showSuccess = (msg: string): void => {
  message.success(msg);
};

export const showLoading = (msg: string = '加载中...'): void => {
  message.loading(msg);
};
