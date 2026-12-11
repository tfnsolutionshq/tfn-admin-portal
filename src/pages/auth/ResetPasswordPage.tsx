import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import loginBg from '@/assets/login-bg.jpg';
import { useTheme } from '@/app/providers/ThemeContext';
import { useToast } from '@/app/providers/ToastContext';
import { ApiError } from '@/core/api';
import { useResetPasswordMutation } from '@/hooks/queries';
import { Ic } from '@/shared/components/Icon';

export function ResetPasswordPage() {
  const { theme, toggleTheme } = useTheme();
  const { toast } = useToast();
  const navigate = useNavigate();
  const { token: pathToken } = useParams<{ token?: string }>();
  const [params] = useSearchParams();
  const resetMut = useResetPasswordMutation();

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
      toast('Password reset successfully. Please sign in.');
      navigate('/', { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMsg(err.message);
        setFieldErrors(err.errors);
      } else {
        setErrorMsg('Unable to reset password right now. Please try again.');
      }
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
            <small>Choose a new password</small>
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
          <h1>Set a new password</h1>
          <p className="muted" style={{ marginBottom: 22 }}>
            Choose a strong password of at least 10 characters. All existing sessions will be signed
            out.
          </p>

          {errorMsg && (
            <div className="callout bad" style={{ marginBottom: 16 }}>
              <Ic name="circle-alert" />
              <span>{errorMsg}</span>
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
                disabled={resetMut.isPending}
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
              disabled={resetMut.isPending}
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
                disabled={resetMut.isPending}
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
                disabled={resetMut.isPending}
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
            disabled={resetMut.isPending}
          >
            <Ic name="key-round" />
            {resetMut.isPending ? 'Updating password…' : 'Reset password'}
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
