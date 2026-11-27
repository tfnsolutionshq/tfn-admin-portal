import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import loginBg from '@/assets/login-bg.jpg';
import { useAuth } from '@/app/providers/AuthContext';
import { useTheme } from '@/app/providers/ThemeContext';
import { useToast } from '@/app/providers/ToastContext';
import { ApiError, getDefaultRouteForUser } from '@/core/api';
import { useChangePasswordMutation } from '@/hooks/queries';
import { Ic } from '@/shared/components/Icon';

export function ChangePasswordPage() {
  const { user, isAuthenticated, isLoading, refreshUser, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { toast } = useToast();
  const navigate = useNavigate();
  const changeMut = useChangePasswordMutation();

  const [currentPassword, setCurrentPassword] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  if (!isLoading && !isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const forced = Boolean(user?.must_change_password);
  const homePath = user
    ? getDefaultRouteForUser({ ...user, must_change_password: false })
    : '/admin/dashboard';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setFieldErrors({});

    const nextErrs: Record<string, string[]> = {};
    if (!currentPassword) nextErrs.current_password = ['Enter your current password.'];
    if (password.length < 10) nextErrs.password = ['Use at least 10 characters.'];
    if (password !== passwordConfirmation) {
      nextErrs.password_confirmation = ['Passwords do not match.'];
    }
    if (Object.keys(nextErrs).length) {
      setFieldErrors(nextErrs);
      return;
    }

    try {
      await changeMut.mutateAsync({
        current_password: currentPassword,
        password,
        password_confirmation: passwordConfirmation,
      });
      await refreshUser();
      toast('Password updated successfully.');
      navigate(homePath, { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMsg(err.message);
        setFieldErrors(err.errors);
      } else {
        setErrorMsg('Unable to update password right now. Please try again.');
      }
    }
  };

  return (
    <div className="login-wrap login-admin">
      <img src={loginBg} alt="" className="login-bg-img" aria-hidden="true" />
      <div className="login-bg-overlay" aria-hidden="true" />
      <header className="ch-top">
        <Link className="sb-brand" to={forced ? '/change-password' : homePath}>
          <span className="mark">TFN</span>
          <span>
            <b>TFN Academy</b>
            <small>Update password</small>
          </span>
        </Link>
        <button
          type="button"
          className="iconbtn"
          onClick={toggleTheme}
          aria-label="Toggle theme"
        >
          <Ic name={theme === 'dark' ? 'sun' : 'moon'} />
        </button>
      </header>

      <div className="login-mid">
        <form className="login-card" onSubmit={handleSubmit} noValidate>
          <h1>{forced ? 'Create your new password' : 'Change password'}</h1>
          <p className="muted" style={{ marginBottom: 22 }}>
            {forced
              ? 'For security, please replace your temporary password before continuing.'
              : 'Updating your password will sign out all other active devices.'}
          </p>

          {errorMsg && (
            <div className="callout bad" style={{ marginBottom: 16 }}>
              <Ic name="circle-alert" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="fld">
            <label htmlFor="cp-cur">Current password</label>
            <input
              className="inp"
              id="cp-cur"
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              disabled={changeMut.isPending}
              required
            />
            {fieldErrors.current_password?.[0] && (
              <span className="emsg">{fieldErrors.current_password[0]}</span>
            )}
          </div>

          <div className="fld">
            <label htmlFor="cp-new">New password</label>
            <input
              className="inp"
              id="cp-new"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={changeMut.isPending}
              required
            />
            <span className="hint">At least 10 characters</span>
            {fieldErrors.password?.[0] && <span className="emsg">{fieldErrors.password[0]}</span>}
          </div>

          <div className="fld">
            <label htmlFor="cp-confirm">Confirm new password</label>
            <input
              className="inp"
              id="cp-confirm"
              type="password"
              autoComplete="new-password"
              value={passwordConfirmation}
              onChange={(e) => setPasswordConfirmation(e.target.value)}
              disabled={changeMut.isPending}
              required
            />
            {fieldErrors.password_confirmation?.[0] && (
              <span className="emsg">{fieldErrors.password_confirmation[0]}</span>
            )}
          </div>

          <button
            type="submit"
            className="btn btn-brand"
            style={{ width: '100%', justifyContent: 'center', marginTop: 8 }}
            disabled={changeMut.isPending}
          >
            <Ic name="key-round" />
            {changeMut.isPending ? 'Saving password…' : 'Update password'}
          </button>

          <div style={{ marginTop: 18, textAlign: 'center' }}>
            {forced ? (
              <button
                type="button"
                className="linkbtn"
                onClick={async () => {
                  await logout();
                  navigate('/', { replace: true });
                }}
              >
                Sign out instead
              </button>
            ) : (
              <Link
                to={homePath}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: '.88rem',
                  fontWeight: 600,
                  color: 'var(--brand-text)',
                }}
              >
                <Ic name="arrow-left" />
                Back to portal
              </Link>
            )}
          </div>
        </form>
      </div>

      <footer className="ch-foot">TFN Academy · Account security</footer>
    </div>
  );
}
