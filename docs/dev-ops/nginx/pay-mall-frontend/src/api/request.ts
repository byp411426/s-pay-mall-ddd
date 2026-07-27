import axios, { AxiosError, AxiosResponse } from 'axios';
import { ApiResponse, ResponseCode } from '@/types';
import { ApiError } from '@/utils';

const baseURL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8080';

const request = axios.create({
  baseURL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

request.interceptors.response.use(
  (response: AxiosResponse<ApiResponse>) => {
    const { data } = response;
    if (data.code !== ResponseCode.SUCCESS && data.code !== ResponseCode.NOT_LOGIN) {
      return Promise.reject(new ApiError(data.code, data.info));
    }
    return response;
  },
  (error: AxiosError) => {
    const message = error.response?.status === 404
      ? '接口不存在'
      : error.response?.status === 500
        ? '服务器错误'
        : error.message || '网络错误';
    return Promise.reject(new Error(message));
  }
);

export default request;
