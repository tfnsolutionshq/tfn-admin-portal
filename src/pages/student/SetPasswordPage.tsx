import { useState } from 'react';
import { useAuth } from '@/app/providers/AuthContext';
import { usePlatformData } from '@/app/providers/PlatformDataContext';
import { useToast } from '@/app/providers/ToastContext';
import { getStudent } from '@/data/selectors';
import { Ic } from '@/shared/components/Icon';
import { BareShell } from '@/shared/components/layout/BareShell';

export function SetPasswordPage() {
  const { db, updateDb, logAct } = usePlatformData();
  const { ids } = useAuth();
  const { toast } = useToast();

  const student = getStudent(db, ids.stu)!;
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [err, setErr] = useState<{ pw?: string; pw2?: string }>({});

  const handleSubmit = () => {
    const nextErr: { pw?: string; pw2?: string } = {};
    if (pw.length < 8) nextErr.pw = 'Use at least 8 characters';
    if (pw !== pw2) nextErr.pw2 = 'The passwords do not match';
    setErr(nextErr);
    if (Object.keys(nextErr).length) return;

    updateDb((draft) => {
      const s = draft.students.find((x) => x.id === student.id);
      if (s) s.needsPassword = false;
    });
    logAct(student.name, 'set a new password on first login', 'key-round', 'people');
    toast('Password saved. Welcome to TFN Academy!');
  };

  return (
    <BareShell>
      <div className="bare-c">
        <span className="mark big">TFN</span>
        <h1>Welcome, {student.name.split(' ')[0]}</h1>
        <p className="muted">
          Your payment is confirmed and your account is ready. Create a new password to continue.
        </p>

        <div className="card" style={{ marginTop: 22 }}>
          <div className="callout">
            <Ic name="info" />
            <span>
              Your temporary login was sent to <b>{student.email}</b>.
            </span>
          </div>

          <div className="fld">
            <label htmlFor="pw-new">New password</label>
            <input
              id="pw-new"
              type="password"
              className="inp"
              value={pw}
              onChange={(e) => setPw(e.target.value)}
            />
            <span className="hint">At least 8 characters</span>
            {err.pw && <span className="emsg">{err.pw}</span>}
          </div>

          <div className="fld">
            <label htmlFor="pw-confirm">Confirm new password</label>
            <input
              id="pw-confirm"
              type="password"
              className="inp"
              value={pw2}
              onChange={(e) => setPw2(e.target.value)}
            />
            {err.pw2 && <span className="emsg">{err.pw2}</span>}
          </div>

          <button
            type="button"
            className="btn btn-brand"
            style={{ marginTop: 16, width: '100%' }}
            onClick={handleSubmit}
          >
            Save password and continue
          </button>
        </div>
      </div>
    </BareShell>
  );
}

