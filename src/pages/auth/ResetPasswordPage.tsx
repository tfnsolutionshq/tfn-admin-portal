import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import loginBg from '@/assets/login-bg.jpg';
import { useAuth } from '@/app/providers/AuthContext';
import { useTheme } from '@/app/providers/ThemeContext';
import { useToast } from '@/app/providers/ToastContext';
import { ApiError } from '@/core/api';
import { getDefaultRouteForUser } from '@/core/api/auth.types';
import { useResetPasswordMutation } from '@/hooks/queries';
import { Ic } from '@/shared/components/Icon';

/**
 * Sets a password from an emailed one-time link.
 * `welcome` is the first-time version used by new accounts (/set-password).
 */
export function ResetPasswordPage({ welcome = false }: { welcome?: boolean }) {
  const { theme, toggleTheme } = useTheme();
  const { toast } = useToast();
  const { login } = useAuth();
  const navigate = useNavigate();
  const { token: pathToken } = useParams<{ token?: string }>();
  const [params] = useSearchParams();
  const resetMut = useResetPasswordMutation();
  const [signingIn, setSigningIn] = useState(false);
  const busy = resetMut.isPending || signingIn;

  const urlToken = pathToken || params.get('token') || '';
  const urlEmail = params.get('email') || '';

  const [token, setToken] = useState(urlToken);
  const [email, setEmail] = useState(urlEmail);
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  useEffect(() => {
    if (urlToken) setToken(urlToken);
  }, [urlToken]);

  useEffect(() => {
    if (urlEmail) setEmail(urlEmail);
  }, [urlEmail]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setFieldErrors({});

    const nextErrs: Record<string, string[]> = {};
    if (!token.trim()) nextErrs.token = ['Reset token is required.'];
    if (!email.trim()) nextErrs.email = ['Email is required.'];
    if (password.length < 10) nextErrs.password = ['Use at least 10 characters.'];
    if (password !== passwordConfirmation) {
      nextErrs.password_confirmation = ['Passwords do not match.'];
    }
    if (Object.keys(nextErrs).length) {
      setFieldErrors(nextErrs);
      return;
    }

    try {
      await resetMut.mutateAsync({
        token: token.trim(),
        email: email.trim(),
        password,
        password_confirmation: passwordConfirmation,
      });
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMsg(err.message);
        setFieldErrors(err.errors);
      } else {
        setErrorMsg('Unable to save your password right now. Please try again.');
      }
      return;
    }

    // The password is saved at this point, so a failed sign-in must not look like a failed reset.
    setSigningIn(true);
    try {
      const res = await login({ email: email.trim(), password });
      toast(welcome ? 'Password saved. Welcome to TFN Academy!' : 'Password reset successfully.');
      navigate(getDefaultRouteForUser(res.user), { replace: true });
    } catch {
      toast('Password saved. Please sign in.');
      navigate('/login', { replace: true });
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="login-wrap login-admin">
      <img src={loginBg} alt="" className="login-bg-img" aria-hidden="true" />
      <div className="login-bg-overlay" aria-hidden="true" />
      <header className="ch-top">
        <Link className="sb-brand" to="/">
          <span className="mark">TFN</span>
          <span>
            <b>TFN Academy</b>
            <small>{welcome ? 'Set up your account' : 'Choose a new password'}</small>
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
          <h1>{welcome ? 'Welcome, set your password' : 'Set a new password'}</h1>
          <p className="muted" style={{ marginBottom: 22 }}>
            {welcome
              ? 'Your account is ready. Choose a password of at least 10 characters and we’ll take you straight to your dashboard.'
              : 'Choose a strong password of at least 10 characters. All existing sessions will be signed out.'}
          </p>

          {errorMsg && (
            <div className="callout bad" style={{ marginBottom: 16 }}>
              <Ic name="circle-alert" />
              <span>
                {errorMsg}{' '}
                <Link to="/forgot-password" style={{ fontWeight: 600, textDecoration: 'underline' }}>
                  Request a new link
                </Link>
              </span>
            </div>
          )}

          {!urlToken && (
            <div className="fld">
              <label htmlFor="rp-token">Reset token</label>
              <input
                className="inp"
                id="rp-token"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="Paste reset token"
                disabled={busy}
                required
              />
              {fieldErrors.token?.[0] && <span className="emsg">{fieldErrors.token[0]}</span>}
            </div>
          )}

          <div className="fld">
            <label htmlFor="rp-email">Email</label>
            <input
              className="inp"
              id="rp-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@tfnacademy.ng"
              disabled={busy}
              required
            />
            {fieldErrors.email?.[0] && <span className="emsg">{fieldErrors.email[0]}</span>}
          </div>

          <div className="fld">
            <label htmlFor="rp-pass">New password</label>
            <div style={{ position: 'relative' }}>
              <input
                className="inp"
                id="rp-pass"
                type={showPass ? 'text' : 'password'}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={busy}
                style={{ paddingRight: 40 }}
                required
              />
              <button
                type="button"
                className="iconbtn"
                aria-label={showPass ? 'Hide password' : 'Show password'}
                onClick={() => setShowPass((v) => !v)}
                style={{
                  position: 'absolute',
                  right: 4,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  width: 30,
                  height: 30,
                }}
              >
                <Ic name={showPass ? 'eye-off' : 'eye'} />
              </button>
            </div>
            <span className="hint">At least 10 characters</span>
            {fieldErrors.password?.[0] && <span className="emsg">{fieldErrors.password[0]}</span>}
          </div>

          <div className="fld">
            <label htmlFor="rp-confirm">Confirm new password</label>
            <div style={{ position: 'relative' }}>
              <input
                className="inp"
                id="rp-confirm"
                type={showConfirm ? 'text' : 'password'}
                autoComplete="new-password"
                value={passwordConfirmation}
                onChange={(e) => setPasswordConfirmation(e.target.value)}
                disabled={busy}
                style={{ paddingRight: 40 }}
                required
              />
              <button
                type="button"
                className="iconbtn"
                aria-label={showConfirm ? 'Hide password' : 'Show password'}
                onClick={() => setShowConfirm((v) => !v)}
                style={{
                  position: 'absolute',
                  right: 4,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  width: 30,
                  height: 30,
                }}
              >
                <Ic name={showConfirm ? 'eye-off' : 'eye'} />
              </button>
            </div>
            {fieldErrors.password_confirmation?.[0] && (
              <span className="emsg">{fieldErrors.password_confirmation[0]}</span>
            )}
          </div>

          <button
            type="submit"
            className="btn btn-brand"
            style={{ width: '100%', justifyContent: 'center', marginTop: 8 }}
            disabled={busy}
          >
            <Ic name="key-round" />
            {signingIn
              ? 'Signing you in…'
              : resetMut.isPending
              ? 'Saving password…'
              : welcome
              ? 'Set password and continue'
              : 'Reset password'}
          </button>

          <p style={{ marginTop: 18, textAlign: 'center' }}>
            <Link
              to="/"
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
              Back to sign in
            </Link>
          </p>
        </form>
      </div>

      <footer className="ch-foot">TFN Academy · Account security</footer>
    </div>
  );
}
