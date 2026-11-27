import { ENDPOINTS, httpClient, TOKEN_STORAGE_KEY } from '@/core/api';
import type {
  AuthUser,
  ChangePasswordPayload,
  ForgotPasswordPayload,
  LoginPayload,
  LoginResponse,
  MessageResponse,
  ResetPasswordPayload,
} from '@/core/api/auth.types';

export const authService = {
  async login(payload: LoginPayload): Promise<LoginResponse> {
    const res = await httpClient.post<LoginResponse>(ENDPOINTS.auth.login, {
      device_name: 'tfn-admin-web',
      ...payload,
    });
    if (res?.token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, res.token);
    }
    return res;
  },

  me(): Promise<AuthUser> {
    return httpClient.get<AuthUser>(ENDPOINTS.auth.me);
  },

  forgotPassword(payload: ForgotPasswordPayload): Promise<MessageResponse> {
    return httpClient.post<MessageResponse>(ENDPOINTS.auth.forgotPassword, payload);
  },

  resetPassword(payload: ResetPasswordPayload): Promise<MessageResponse> {
    return httpClient.post<MessageResponse>(ENDPOINTS.auth.resetPassword, payload);
  },

  changePassword(payload: ChangePasswordPayload): Promise<MessageResponse> {
    return httpClient.post<MessageResponse>(ENDPOINTS.auth.changePassword, payload);
  },

  async logout(): Promise<void> {
    try {
      await httpClient.post<MessageResponse>(ENDPOINTS.auth.logout);
    } finally {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  },

  async logoutAll(): Promise<void> {
    try {
      await httpClient.post<MessageResponse>(ENDPOINTS.auth.logoutAll);
    } finally {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  },
};
