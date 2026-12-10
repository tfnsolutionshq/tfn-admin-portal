import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { TOKEN_STORAGE_KEY } from '@/core/api';
import {
  canAccessArea,
  resolvePortalRole,
  type AdminPermissionArea,
  type AuthUser,
  type LoginPayload,
  type LoginResponse,
} from '@/core/api/auth.types';
import { queryKeys } from '@/core/query';
import type { PortalRole } from '@/data/types';
import {
  useLoginMutation,
  useLogoutAllMutation,
  useLogoutMutation,
  useMeQuery,
} from '@/hooks/queries/useAuthQuery';

interface AuthIds {
  admin: string;
  fac: string;
  stu: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  portalRole: PortalRole;
  login: (payload: LoginPayload) => Promise<LoginResponse>;
  logout: () => Promise<void>;
  logoutAll: () => Promise<void>;
  refreshUser: () => Promise<void>;
  canAccess: (areas?: AdminPermissionArea | AdminPermissionArea[]) => boolean;
  /** Legacy local prototype IDs kept for un-migrated modules */
  ids: AuthIds;
  setActiveId: (role: PortalRole, id: string) => void;
  selectedStuCohort: string;
  setSelectedStuCohort: (cid: string) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const qc = useQueryClient();
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_STORAGE_KEY));
  const [ids, setIds] = useState<AuthIds>({ admin: 'u1', fac: 'f1', stu: 's1' });
  const [selectedStuCohort, setSelectedStuCohort] = useState('');

  const meQuery = useMeQuery(Boolean(token));
  const loginMut = useLoginMutation();
  const logoutMut = useLogoutMutation();
  const logoutAllMut = useLogoutAllMutation();

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken(null);
    qc.clear();
  }, [qc]);

  // Clear session automatically if /auth/me fails with 401/403 or any request emits 401
  useEffect(() => {
    if (meQuery.isError) {
      const status = (meQuery.error as { status?: number } | null)?.status;
      if (status === 401 || status === 403) {
        clearSession();
      }
    }
  }, [meQuery.isError, meQuery.error, clearSession]);

  useEffect(() => {
    const onUnauthorized = () => clearSession();
    window.addEventListener('tfn:unauthorized', onUnauthorized);
    return () => window.removeEventListener('tfn:unauthorized', onUnauthorized);
  }, [clearSession]);

  const user = token ? meQuery.data ?? null : null;
  const isLoading = Boolean(token) && meQuery.isLoading && !user;
  const isAuthenticated = Boolean(token && user);
  const portalRole = useMemo(() => resolvePortalRole(user), [user]);

  const login = useCallback(
    async (payload: LoginPayload): Promise<LoginResponse> => {
      const res = await loginMut.mutateAsync(payload);
      if (res?.token) {
        localStorage.setItem(TOKEN_STORAGE_KEY, res.token);
        setToken(res.token);
      }
      if (res?.user) {
        qc.setQueryData(queryKeys.auth.me(), res.user);
      }
      return res;
    },
    [loginMut, qc],
  );

  const logout = useCallback(async () => {
    try {
      await logoutMut.mutateAsync();
    } catch {
      // Even if server call fails, clear local session
    } finally {
      clearSession();
    }
  }, [logoutMut, clearSession]);

  const logoutAll = useCallback(async () => {
    try {
      await logoutAllMut.mutateAsync();
    } catch {
      // Even if server call fails, clear local session
    } finally {
      clearSession();
    }
  }, [logoutAllMut, clearSession]);

  const refreshUser = useCallback(async () => {
    await qc.invalidateQueries({ queryKey: queryKeys.auth.me() });
  }, [qc]);

  const canAccess = useCallback(
    (areas?: AdminPermissionArea | AdminPermissionArea[]) => canAccessArea(user, areas),
    [user],
  );

  const setActiveId = (role: PortalRole, id: string) => {
    setIds((prev) => ({ ...prev, [role]: id }));
    if (role === 'stu') setSelectedStuCohort('');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated,
        isLoading,
        portalRole,
        login,
        logout,
        logoutAll,
        refreshUser,
        canAccess,
        ids,
        setActiveId,
        selectedStuCohort,
        setSelectedStuCohort,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
