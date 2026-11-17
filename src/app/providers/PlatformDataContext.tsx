import React, { createContext, useCallback, useContext, useState } from 'react';
import { INITIAL_SCHOL_TEST } from '@/data/constants';
import { createSeedDB } from '@/data/seedDb';
import type { Certificate, PlatformDB } from '@/data/types';
import { uid } from '@/shared/utils/format';

interface ScholTestState {
  pass: number;
  minutes: number;
  questions: { q: string; options: string[]; correct: number }[];
}

interface PlatformDataContextValue {
  db: PlatformDB;
  version: number;
  scholTest: ScholTestState;
  updateDb: (mutator: (draft: PlatformDB) => void) => void;
  updateScholTest: (updater: (prev: ScholTestState) => ScholTestState) => void;
  logAct: (actor: string, text: string, ic?: string, kind?: string) => void;
  issueCert: (eid: string, who: string) => Certificate | null;
}

const PlatformDataContext = createContext<PlatformDataContextValue | null>(null);

export function PlatformDataProvider({ children }: { children: React.ReactNode }) {
  const [db] = useState<PlatformDB>(() => createSeedDB());
  const [version, setVersion] = useState(0);
  const [scholTest, setScholTest] = useState<ScholTestState>(() => ({
    ...INITIAL_SCHOL_TEST,
    questions: INITIAL_SCHOL_TEST.questions.map((q) => ({ ...q, options: [...q.options] })),
  }));

  const updateDb = useCallback(
    (mutator: (draft: PlatformDB) => void) => {
      mutator(db);
      setVersion((v) => v + 1);
    },
    [db]
  );

  const updateScholTest = useCallback((updater: (prev: ScholTestState) => ScholTestState) => {
    setScholTest(updater);
  }, []);

  const logAct = useCallback(
    (actor: string, text: string, ic = 'activity', kind = 'system') => {
      db.activity.unshift({
        id: uid('ac'),
        actor,
        text,
        ic,
        kind,
        at: new Date(),
      });
      setVersion((v) => v + 1);
    },
    [db]
  );

  const issueCert = useCallback(
    (eid: string, who: string): Certificate | null => {
      const e = db.enrols.find((x) => x.id === eid);
      if (!e) return null;
      const s = db.students.find((x) => x.id === e.sid);
      if (!s) return null;
      const nextNum = Math.max(...db.certs.map((c) => parseInt(c.no.slice(-4), 10) || 0), 0) + 1;
      const cert: Certificate = {
        no: `TFN-CERT-${String(nextNum).padStart(4, '0')}`,
        sid: e.sid,
        prog: e.prog,
        issued: new Date(),
        status: 'Issued',
      };
      db.certs.push(cert);
      e.status = 'Completed';
      e.eligible = false;
      s.status = 'Completed';
      db.activity.unshift({
        id: uid('ac'),
        actor: who,
        text: `issued certificate ${cert.no} to ${s.name}`,
        ic: 'badge-check',
        kind: 'certificate',
        at: new Date(),
      });
      setVersion((v) => v + 1);
      return cert;
    },
    [db]
  );

  return (
    <PlatformDataContext.Provider
      value={{ db, version, scholTest, updateDb, updateScholTest, logAct, issueCert }}
    >
      {children}
    </PlatformDataContext.Provider>
  );
}

export function usePlatformData() {
  const ctx = useContext(PlatformDataContext);
  if (!ctx) throw new Error('usePlatformData must be used within PlatformDataProvider');
  return ctx;
}

