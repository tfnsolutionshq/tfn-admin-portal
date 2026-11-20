import { useState } from 'react';
import { useAuth } from '@/app/providers/AuthContext';
import { usePlatformData } from '@/app/providers/PlatformDataContext';
import { useToast } from '@/app/providers/ToastContext';
import { getStudent } from '@/data/selectors';
import { Ic } from '@/shared/components/Icon';
import { Av } from '@/shared/components/ui/Avatar';
import { Card, PageHeader } from '@/shared/components/ui/PageHeader';

export function StuProfilePage() {
  const { db, updateDb, logAct } = usePlatformData();
  const { ids } = useAuth();
  const { toast } = useToast();

  const student = getStudent(db, ids.stu)!;
  const [cur, setCur] = useState('');
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [errs, setErrs] = useState<{ cur?: string; pw?: string; pw2?: string }>({});
  const [emailNotif, setEmailNotif] = useState(true);
  const [waNotif, setWaNotif] = useState(true);
  const [inAppNotif, setInAppNotif] = useState(true);

  const handlePwChange = () => {
    const nextErrs: { cur?: string; pw?: string; pw2?: string } = {};
    if (!cur) nextErrs.cur = 'Enter your current password';
    if (pw.length < 8) nextErrs.pw = 'Use at least 8 characters';
    if (pw !== pw2) nextErrs.pw2 = 'The passwords do not match';
    setErrs(nextErrs);
    if (Object.keys(nextErrs).length) return;
    setCur('');
    setPw('');
    setPw2('');
    toast('Password updated');
  };

  return (
    <>
      <PageHeader title="Profile and settings" />

      <div className="cols c2">
        <Card title="About you">
          <div className="pc big">
            <Av name={student.name} size={56} />
            <span>
              <b>{student.name}</b>
              <small>
                {student.email}
                <br />
                {student.phone} · {student.state}
              </small>
            </span>
          </div>
        </Card>

        <Card title="Change password">
          <div className="fld">
            <label>Current password</label>
            <input
              type="password"
              className="inp"
              value={cur}
              onChange={(e) => setCur(e.target.value)}
            />
            {errs.cur && <span className="emsg">{errs.cur}</span>}
          </div>
          <div className="fld">
            <label>New password</label>
            <input
              type="password"
              className="inp"
              value={pw}
              onChange={(e) => setPw(e.target.value)}
            />
            <span className="hint">At least 8 characters</span>
            {errs.pw && <span className="emsg">{errs.pw}</span>}
          </div>
          <div className="fld">
            <label>Confirm new password</label>
            <input
              type="password"
              className="inp"
              value={pw2}
              onChange={(e) => setPw2(e.target.value)}
            />
            {errs.pw2 && <span className="emsg">{errs.pw2}</span>}
          </div>
          <button
            type="button"
            className="btn btn-brand btn-sm"
            style={{ marginTop: 12 }}
            onClick={handlePwChange}
          >
            Update password
          </button>
        </Card>
      </div>

      <div className="cols c2">
        <Card title="Notifications">
          <div className="swrow">
            <b>Email</b>
            <button
              type="button"
              className={`swt ${emailNotif ? 'on' : ''}`}
              aria-pressed={emailNotif}
              aria-label="Email"
              onClick={() => {
                setEmailNotif((v) => !v);
                toast('Preference saved');
              }}
            />
          </div>
          <div className="swrow">
            <b>WhatsApp</b>
            <button
              type="button"
              className={`swt ${waNotif ? 'on' : ''}`}
              aria-pressed={waNotif}
              aria-label="WhatsApp"
              onClick={() => {
                setWaNotif((v) => !v);
                toast('Preference saved');
              }}
            />
          </div>
          <div className="swrow">
            <b>In-app</b>
            <button
              type="button"
              className={`swt ${inAppNotif ? 'on' : ''}`}
              aria-pressed={inAppNotif}
              aria-label="In-app"
              onClick={() => {
                setInAppNotif((v) => !v);
                toast('Preference saved');
              }}
            />
          </div>
        </Card>

        <Card title="Portfolio and talent profile">
          <p className="muted" style={{ marginBottom: 8 }}>
            Show your best work to employers on the TFN talent directory. You stay in control, and
            the academy only publishes your profile with your consent.
          </p>
          <div className="swrow">
            <b>Allow TFN to show my profile to employers</b>
            <button
              type="button"
              className={`swt ${student.talentOptIn ? 'on' : ''}`}
              aria-pressed={student.talentOptIn}
              aria-label="Talent profile consent"
              onClick={() => {
                const next = !student.talentOptIn;
                updateDb((draft) => {
                  const target = draft.students.find((x) => x.id === student.id);
                  if (target) target.talentOptIn = next;
                  const t = draft.cms.talent.items.find((i) => i.title === student.name);
                  if (t) t.consent = next;
                });
                logAct(
                  student.name,
                  `${next ? 'gave' : 'withdrew'} consent to a talent profile`,
                  'user-check',
                  'people'
                );
                toast(next ? 'Thanks. Consent recorded.' : 'Consent withdrawn');
              }}
            />
          </div>
          {student.talentOptIn && (
            <p className="small" style={{ marginTop: 8 }}>
              <Ic name="circle-check" /> Your profile is visible to the content team for review.
              They will contact you before publishing.
            </p>
          )}
        </Card>
      </div>
    </>
  );
}
