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
  selectedStuCohort: string;
  setSelectedStuCohort: (cid: string) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ids, setIds] = useState<AuthIds>({ admin: 'u1', fac: 'f1', stu: 's1' });
  const [selectedStuCohort, setSelectedStuCohort] = useState('');

  const setActiveId = (role: PortalRole, id: string) => {
    setIds((prev) => ({ ...prev, [role]: id }));
    if (role === 'stu') setSelectedStuCohort('');
  };

  return (
    <AuthContext.Provider
      value={{ ids, setActiveId, selectedStuCohort, setSelectedStuCohort }}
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
