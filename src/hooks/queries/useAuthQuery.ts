import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { TOKEN_STORAGE_KEY } from '@/core/api';
import type {
  ChangePasswordPayload,
  ForgotPasswordPayload,
  LoginPayload,
  ResetPasswordPayload,
} from '@/core/api/auth.types';
import { queryKeys } from '@/core/query';
import { authService } from '@/services/auth.service';

export function useMeQuery(enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.auth.me(),
    queryFn: () => authService.me(),
    enabled,
    retry: false,
  });
}

export function useLoginMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: LoginPayload) => authService.login(payload),
    onSuccess: (data) => {
      if (data?.user) {
        qc.setQueryData(queryKeys.auth.me(), data.user);
      }
      qc.invalidateQueries({ queryKey: queryKeys.auth.me() });
    },
  });
}

export function useForgotPasswordMutation() {
  return useMutation({
    mutationFn: (payload: ForgotPasswordPayload) => authService.forgotPassword(payload),
  });
}

export function useResetPasswordMutation() {
  return useMutation({
    mutationFn: (payload: ResetPasswordPayload) => authService.resetPassword(payload),
  });
}

export function useChangePasswordMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: ChangePasswordPayload) => authService.changePassword(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: queryKeys.auth.me() });
    },
  });
}

export function useLogoutMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => authService.logout(),
    onSettled: () => {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      qc.clear();
    },
  });
}

export function useLogoutAllMutation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => authService.logoutAll(),
    onSettled: () => {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      qc.clear();
    },
  });
}
