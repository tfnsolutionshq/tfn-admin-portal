import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import loginBg from '@/assets/login-bg.jpg';
import { useAuth } from '@/app/providers/AuthContext';
import { useTheme } from '@/app/providers/ThemeContext';
import { useToast } from '@/app/providers/ToastContext';
import { ApiError, getDefaultRouteForUser } from '@/core/api';
import { Ic } from '@/shared/components/Icon';
import { Loader } from '@/shared/components/ui/Loader';

export function LoginPage() {
  const { user, isAuthenticated, isLoading, login } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  if (isLoading) {
    return (
      <div className="login-wrap login-admin">
        <img src={loginBg} alt="" className="login-bg-img" aria-hidden="true" />
        <div className="login-bg-overlay" aria-hidden="true" />
        <div className="login-mid">
          <div className="login-card" style={{ textAlign: 'center' }}>
            <Loader label="Restoring your session…" />
          </div>
        </div>
      </div>
    );
  }

  if (isAuthenticated && user) {
    const from = (location.state as { from?: string } | null)?.from;
    const target = user.must_change_password
      ? '/change-password'
      : from && from !== '/' && from !== '/login'
      ? from
      : getDefaultRouteForUser(user);
    return <Navigate to={target} replace />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    setFieldErrors({});

    const nextErrs: Record<string, string[]> = {};
    if (!email.trim()) nextErrs.email = ['Enter your email address.'];
    if (!password) nextErrs.password = ['Enter your password.'];
    if (Object.keys(nextErrs).length) {
      setFieldErrors(nextErrs);
      return;
    }

    setSubmitting(true);
    try {
      const res = await login({ email: email.trim(), password });
      const firstName = res.user?.name?.split(' ')[0] || 'back';
      toast(`Welcome, ${firstName}`);
      navigate(getDefaultRouteForUser(res.user), { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setFormError(err.message);
        setFieldErrors(err.errors);
      } else {
        setFormError('Unable to sign in right now. Please try again.');
      }
    } finally {
      setSubmitting(false);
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
            <small>Back office &amp; learning portals</small>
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
          <h1>Sign in to TFN Academy</h1>
          <p className="muted" style={{ marginBottom: 22 }}>
            Enter your account credentials to access your portal.
          </p>

          {formError && (
            <div className="callout bad" style={{ marginBottom: 16 }}>
              <Ic name="circle-alert" />
              <span>{formError}</span>
            </div>
          )}

          <div className="fld">
            <label htmlFor="li-email">Email</label>
            <input
              className="inp"
              id="li-email"
              type="email"
              autoComplete="email"
              placeholder="name@tfnacademy.ng"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={submitting}
              required
            />
            {fieldErrors.email?.[0] && <span className="emsg">{fieldErrors.email[0]}</span>}
          </div>

          <div className="fld">
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <label htmlFor="li-pass" style={{ margin: 0 }}>
                Password
              </label>
              <Link
                to="/forgot-password"
                style={{ fontSize: '.82rem', fontWeight: 600, color: 'var(--brand-text)' }}
              >
                Forgot password?
              </Link>
            </div>
            <div style={{ position: 'relative' }}>
              <input
                className="inp"
                id="li-pass"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={submitting}
                style={{ paddingRight: 42 }}
                required
              />
              <button
                type="button"
                className="iconbtn sm"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                style={{
                  position: 'absolute',
                  right: 6,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  border: 0,
                  background: 'transparent',
                }}
              >
                <Ic name={showPassword ? 'eye-off' : 'eye'} />
              </button>
            </div>
            {fieldErrors.password?.[0] && <span className="emsg">{fieldErrors.password[0]}</span>}
          </div>

          <button
            type="submit"
            className="btn btn-brand"
            style={{ width: '100%', justifyContent: 'center', marginTop: 8 }}
            disabled={submitting}
          >
            <Ic name="lock" />
            {submitting ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
      </div>

      <footer className="ch-foot">
        TFN Academy · Secure role-based access for staff, facilitators, and students.
      </footer>
    </div>
  );
}
