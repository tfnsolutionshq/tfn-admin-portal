import React, { createContext, useContext, useState } from 'react';
import type { PortalRole } from '@/data/types';

interface AuthIds {
  admin: string;
  fac: string;
  stu: string;
}

interface AuthContextValue {
  ids: AuthIds;
  setActiveId: (role: PortalRole, id: string) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ids, setIds] = useState<AuthIds>({ admin: 'u1', fac: 'f1', stu: 's1' });

  const setActiveId = (role: PortalRole, id: string) => {
    setIds((prev) => ({ ...prev, [role]: id }));
  };

  return (
    <AuthContext.Provider value={{ ids, setActiveId }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

