import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { storage } from '@/utils';

interface UseAuthResult {
  isLoggedIn: boolean;
  userId: string | null;
  nickname: string | null;
  displayName: string | null;
  logout: () => void;
  checkAuth: () => boolean;
}

export const useAuth = (): UseAuthResult => {
  const navigate = useNavigate();
  const profile = storage.getUserProfile();
  const userId = profile?.userId || null;
  const nickname = profile?.nickname || null;

  const logout = useCallback(() => {
    storage.removeLoginToken();
    navigate('/login');
  }, [navigate]);

  const checkAuth = useCallback(() => {
    if (!storage.isLoggedIn()) {
      navigate('/login');
      return false;
    }
    return true;
  }, [navigate]);

  return {
    isLoggedIn: storage.isLoggedIn(),
    userId,
    nickname,
    displayName: nickname || userId,
    logout,
    checkAuth,
  };
};
