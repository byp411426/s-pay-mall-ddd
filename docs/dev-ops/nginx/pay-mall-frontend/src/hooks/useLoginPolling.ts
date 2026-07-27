import { useState, useCallback, useRef, useEffect } from 'react';
import { checkLogin, getWeixinQrcodeTicket } from '@/api';
import { LoginStatus, ResponseCode } from '@/types';
import { storage } from '@/utils';

interface UseLoginPollingResult {
  ticket: string | null;
  qrcodeUrl: string | null;
  status: LoginStatus;
  countdown: number;
  error: string | null;
  startPolling: () => void;
  stopPolling: () => void;
  refreshQrcode: () => void;
}

const POLLING_INTERVAL = 3000;
const QRCODE_TIMEOUT = 120000;
const QRCODE_TIMEOUT_SECONDS = QRCODE_TIMEOUT / 1000;

export const useLoginPolling = (onSuccess: () => void): UseLoginPollingResult => {
  const [ticket, setTicket] = useState<string | null>(null);
  const [status, setStatus] = useState<LoginStatus>('idle');
  const [error, setError] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(QRCODE_TIMEOUT_SECONDS);

  const pollingTimerRef = useRef<number | null>(null);
  const timeoutTimerRef = useRef<number | null>(null);
  const countdownTimerRef = useRef<number | null>(null);

  const clearAllTimers = useCallback(() => {
    if (pollingTimerRef.current) {
      clearInterval(pollingTimerRef.current);
      pollingTimerRef.current = null;
    }
    if (timeoutTimerRef.current) {
      clearTimeout(timeoutTimerRef.current);
      timeoutTimerRef.current = null;
    }
    if (countdownTimerRef.current) {
      clearInterval(countdownTimerRef.current);
      countdownTimerRef.current = null;
    }
  }, []);

  const stopPolling = useCallback(() => {
    clearAllTimers();
    setStatus('idle');
  }, [clearAllTimers]);

  const fetchTicket = useCallback(async () => {
    try {
      setError(null);
      const response = await getWeixinQrcodeTicket();
      if (response.code === ResponseCode.SUCCESS && response.data) {
        setTicket(response.data);
        return response.data;
      }
      throw new Error(response.info || '获取二维码失败');
    } catch (err) {
      setError(err instanceof Error ? err.message : '获取二维码失败');
      setStatus('error');
      return null;
    }
  }, []);

  const poll = useCallback(async (currentTicket: string) => {
    try {
      const response = await checkLogin(currentTicket);
      if (response.code === ResponseCode.SUCCESS && response.data) {
        clearAllTimers();
        setStatus('success');
        storage.setLoginSession({
          userId: response.data,
          nickname: '微信用户',
          authType: 'qrcode',
        });
        onSuccess();
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }, [clearAllTimers, onSuccess]);

  const startPolling = useCallback(async () => {
    clearAllTimers();
    setStatus('polling');
    setCountdown(QRCODE_TIMEOUT_SECONDS);

    const newTicket = await fetchTicket();
    if (!newTicket) {
      return;
    }

    pollingTimerRef.current = window.setInterval(() => {
      void poll(newTicket);
    }, POLLING_INTERVAL);

    countdownTimerRef.current = window.setInterval(() => {
      setCountdown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);

    timeoutTimerRef.current = window.setTimeout(() => {
      clearAllTimers();
      setCountdown(0);
      setStatus('timeout');
    }, QRCODE_TIMEOUT);
  }, [clearAllTimers, fetchTicket, poll]);

  const refreshQrcode = useCallback(() => {
    void startPolling();
  }, [startPolling]);

  useEffect(() => {
    return () => {
      clearAllTimers();
    };
  }, [clearAllTimers]);

  const qrcodeUrl = ticket
    ? `https://mp.weixin.qq.com/cgi-bin/showqrcode?ticket=${encodeURIComponent(ticket)}`
    : null;

  return {
    ticket,
    qrcodeUrl,
    status,
    countdown,
    error,
    startPolling,
    stopPolling,
    refreshQrcode,
  };
};
