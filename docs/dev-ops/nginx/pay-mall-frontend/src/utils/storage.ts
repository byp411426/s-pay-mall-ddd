import { AuthProfile, RememberedAccount } from '@/types';

const STORAGE_KEYS = {
  LOGIN_TOKEN: 'loginToken',
  LOGIN_PROFILE: 'loginProfile',
  REMEMBERED_ACCOUNT: 'rememberedAccount',
  PAY_FORM_HTML: 'payFormHtml',
  PENDING_PAY_CONTEXT: 'pendingPayContext',
} as const;

const COOKIE_KEYS = {
  LOGIN_TOKEN: 'mall_login_token',
} as const;

const DEFAULT_COOKIE_DAYS = 30;

export interface PendingPayContext {
  orderId?: string;
  goodsName?: string;
  teamId?: string;
}

const getCookie = (name: string): string | null => {
  const matched = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return matched ? decodeURIComponent(matched[1]) : null;
};

const setCookie = (name: string, value: string, days = DEFAULT_COOKIE_DAYS): void => {
  const maxAge = days * 24 * 60 * 60;
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${maxAge}; SameSite=Lax`;
};

const removeCookie = (name: string): void => {
  document.cookie = `${name}=; path=/; max-age=0; SameSite=Lax`;
};

const parseJson = <T,>(value: string | null): T | null => {
  if (!value) {
    return null;
  }

  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
};

export const storage = {
  getLoginToken: (): string | null => {
    return localStorage.getItem(STORAGE_KEYS.LOGIN_TOKEN) || getCookie(COOKIE_KEYS.LOGIN_TOKEN);
  },

  getUserProfile: (): AuthProfile | null => {
    const localProfile = parseJson<AuthProfile>(localStorage.getItem(STORAGE_KEYS.LOGIN_PROFILE));
    if (localProfile?.userId) {
      return localProfile;
    }

    const token = storage.getLoginToken();
    return token ? { userId: token } : null;
  },

  setLoginSession: (profile: AuthProfile, rememberDays = DEFAULT_COOKIE_DAYS): void => {
    localStorage.setItem(STORAGE_KEYS.LOGIN_TOKEN, profile.userId);
    localStorage.setItem(STORAGE_KEYS.LOGIN_PROFILE, JSON.stringify(profile));
    setCookie(COOKIE_KEYS.LOGIN_TOKEN, profile.userId, rememberDays);
  },

  setLoginToken: (token: string): void => {
    storage.setLoginSession({ userId: token, authType: 'qrcode' });
  },

  removeLoginToken: (): void => {
    localStorage.removeItem(STORAGE_KEYS.LOGIN_TOKEN);
    localStorage.removeItem(STORAGE_KEYS.LOGIN_PROFILE);
    removeCookie(COOKIE_KEYS.LOGIN_TOKEN);
  },

  isLoggedIn: (): boolean => {
    return !!storage.getLoginToken();
  },

  setRememberedAccount: (userId: string): void => {
    const payload: RememberedAccount = {
      userId,
      rememberLogin: true,
    };
    localStorage.setItem(STORAGE_KEYS.REMEMBERED_ACCOUNT, JSON.stringify(payload));
  },

  getRememberedAccount: (): RememberedAccount | null => {
    return parseJson<RememberedAccount>(localStorage.getItem(STORAGE_KEYS.REMEMBERED_ACCOUNT));
  },

  clearRememberedAccount: (): void => {
    localStorage.removeItem(STORAGE_KEYS.REMEMBERED_ACCOUNT);
  },

  setPayFormHtml: (html: string): void => {
    sessionStorage.setItem(STORAGE_KEYS.PAY_FORM_HTML, html);
  },

  getPayFormHtml: (): string | null => {
    return sessionStorage.getItem(STORAGE_KEYS.PAY_FORM_HTML);
  },

  clearPayFormHtml: (): void => {
    sessionStorage.removeItem(STORAGE_KEYS.PAY_FORM_HTML);
  },

  setPendingPayContext: (context: PendingPayContext): void => {
    sessionStorage.setItem(STORAGE_KEYS.PENDING_PAY_CONTEXT, JSON.stringify(context));
  },

  getPendingPayContext: (): PendingPayContext | null => {
    return parseJson<PendingPayContext>(sessionStorage.getItem(STORAGE_KEYS.PENDING_PAY_CONTEXT));
  },

  clearPendingPayContext: (): void => {
    sessionStorage.removeItem(STORAGE_KEYS.PENDING_PAY_CONTEXT);
  },
};
