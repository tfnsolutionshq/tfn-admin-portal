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
  const [name, setName] = useState(student.name);
  const [phone, setPhone] = useState(student.phone);
  const [state, setState] = useState(student.state);
  const [pw, setPw] = useState('');
  const [emailNotif, setEmailNotif] = useState(student.notifPrefs?.email ?? true);
  const [waNotif, setWaNotif] = useState(student.notifPrefs?.whatsapp ?? true);
  const [remNotif, setRemNotif] = useState(student.notifPrefs?.reminders ?? true);

  return (
    <>
      <PageHeader title="Profile" sub="Your details, password and preferences." />

      <div className="cols c2">
        <Card
          title="Personal details"
          right={
            <button
              type="button"
              className="btn btn-brand btn-sm"
              onClick={() => {
                updateDb((draft) => {
                  const target = draft.students.find((x) => x.id === student.id);
                  if (target) {
                    target.name = name.trim() || target.name;
                    target.phone = phone;
                    target.state = state;
                  }
                });
                toast('Profile updated');
              }}
            >
              Save
            </button>
          }
        >
          <div className="pc big">
            <Av name={student.name} size={52} />
            <span>
              <b>{student.name}</b>
              <small>{student.email}</small>
            </span>
          </div>
          <div className="fld">
            <label>Full name</label>
            <input className="inp" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="fld">
            <label>Phone</label>
            <input className="inp" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <div className="fld">
            <label>State</label>
            <input className="inp" value={state} onChange={(e) => setState(e.target.value)} />
          </div>
        </Card>

        <div>
          <Card title="Change password">
            <div className="fld">
              <label>New password</label>
              <input
                type="password"
                className="inp"
                placeholder="At least 8 characters"
                value={pw}
                onChange={(e) => setPw(e.target.value)}
              />
            </div>
            <button
              type="button"
              className="btn btn-line btn-sm"
              onClick={() => {
                if (pw.length < 8) {
                  toast('Use at least 8 characters', 'circle-alert');
                  return;
                }
                setPw('');
                toast('Password updated');
              }}
            >
              Update password
            </button>
          </Card>

          <Card title="Notifications & consent">
            <div className="swrow">
              <Ic name="mail" />
              <b>Email updates</b>
              <button
                type="button"
                className={`swt ${emailNotif ? 'on' : ''}`}
                onClick={() => setEmailNotif((v) => !v)}
              />
            </div>
            <div className="swrow">
              <Ic name="message-square" />
              <b>WhatsApp messages</b>
              <button
                type="button"
                className={`swt ${waNotif ? 'on' : ''}`}
                onClick={() => setWaNotif((v) => !v)}
              />
            </div>
            <div className="swrow">
              <Ic name="bell" />
              <b>Deadline reminders</b>
              <button
                type="button"
                className={`swt ${remNotif ? 'on' : ''}`}
                onClick={() => setRemNotif((v) => !v)}
              />
            </div>
            <div className="swrow">
              <Ic name="user-check" />
              <b>Feature my profile in the TFN Talent Directory</b>
              <button
                type="button"
                className={`swt ${student.talentOptIn ? 'on' : ''}`}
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
          </Card>
        </div>
      </div>
    </>
  );
}

