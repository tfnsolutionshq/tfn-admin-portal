import { useState } from 'react';
import { useAuth } from '@/app/providers/AuthContext';
import { useToast } from '@/app/providers/ToastContext';
import { ApiError } from '@/core/api';
import { useChangePasswordMutation, useStudentProfileQuery } from '@/hooks/queries';
import { Av } from '@/shared/components/ui/Avatar';
import { Loader } from '@/shared/components/ui/Loader';
import { Card, PageHeader } from '@/shared/components/ui/PageHeader';
import { LoadError } from './LoadError';
import { NotificationPreferences } from './NotificationPreferences';
import { ProfileForm } from './ProfileForm';

export function StuProfilePage() {
  const { user, refreshUser } = useAuth();
  const { toast } = useToast();
  const changeMut = useChangePasswordMutation();
  const profileQ = useStudentProfileQuery();

  const [cur, setCur] = useState('');
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [errs, setErrs] = useState<{ cur?: string; pw?: string; pw2?: string }>({});

  const displayName = user?.name || 'Student';
  const displayEmail = user?.email || '';
  const contact = [profileQ.data?.phone, profileQ.data?.state].filter(Boolean).join(' · ');

  const handlePwChange = async () => {
    const nextErrs: { cur?: string; pw?: string; pw2?: string } = {};
    if (!cur) nextErrs.cur = 'Enter your current password';
    if (pw.length < 10) nextErrs.pw = 'Use at least 10 characters';
    if (pw !== pw2) nextErrs.pw2 = 'The passwords do not match';
    setErrs(nextErrs);
    if (Object.keys(nextErrs).length) return;

    try {
      await changeMut.mutateAsync({
        current_password: cur,
        password: pw,
        password_confirmation: pw2,
      });
      await refreshUser();
      setCur('');
      setPw('');
      setPw2('');
      setErrs({});
      toast('Password updated');
    } catch (err) {
      if (err instanceof ApiError) {
        setErrs({
          cur: err.errors.current_password?.[0],
          pw: err.errors.password?.[0] || (!err.errors.current_password ? err.message : undefined),
          pw2: err.errors.password_confirmation?.[0],
        });
      } else {
        toast('Unable to update password right now', 'circle-alert');
      }
    }
  };

  return (
    <>
      <PageHeader title="Profile and settings" />

      <div className="cols c2">
        <Card title="About you">
          <div className="pc big">
            <Av name={displayName} size={56} />
            <span>
              <b>{displayName}</b>
              <small>
                {displayEmail}
                {contact && (
                  <>
                    <br />
                    {contact}
                  </>
                )}
              </small>
            </span>
          </div>
          <div style={{ marginTop: 18 }}>
            {profileQ.isLoading ? (
              <Loader label="Loading your details…" />
            ) : profileQ.data ? (
              <ProfileForm key={JSON.stringify(profileQ.data)} profile={profileQ.data} />
            ) : (
              <LoadError onRetry={() => profileQ.refetch()} />
            )}
          </div>
        </Card>

        <div>
          <Card title="Change password">
            <div className="fld">
              <label htmlFor="stu-cur-pw">Current password</label>
              <input
                id="stu-cur-pw"
                type="password"
                className="inp"
                value={cur}
                onChange={(e) => setCur(e.target.value)}
                disabled={changeMut.isPending}
              />
              {errs.cur && <span className="emsg">{errs.cur}</span>}
            </div>
            <div className="fld">
              <label htmlFor="stu-new-pw">New password</label>
              <input
                id="stu-new-pw"
                type="password"
                className="inp"
                value={pw}
                onChange={(e) => setPw(e.target.value)}
                disabled={changeMut.isPending}
              />
              <span className="hint">At least 10 characters</span>
              {errs.pw && <span className="emsg">{errs.pw}</span>}
            </div>
            <div className="fld">
              <label htmlFor="stu-conf-pw">Confirm new password</label>
              <input
                id="stu-conf-pw"
                type="password"
                className="inp"
                value={pw2}
                onChange={(e) => setPw2(e.target.value)}
                disabled={changeMut.isPending}
              />
              {errs.pw2 && <span className="emsg">{errs.pw2}</span>}
            </div>
            <button
              type="button"
              className="btn btn-brand btn-sm"
              style={{ marginTop: 12 }}
              onClick={handlePwChange}
              disabled={changeMut.isPending}
            >
              {changeMut.isPending ? 'Updating…' : 'Update password'}
            </button>
          </Card>
          <NotificationPreferences />
        </div>
      </div>
    </>
  );
}
