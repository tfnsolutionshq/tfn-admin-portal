import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import loginBg from '@/assets/login-bg.jpg';
import { useTheme } from '@/app/providers/ThemeContext';
import { ApiError } from '@/core/api';
import { useForgotPasswordMutation } from '@/hooks/queries';
import { Ic } from '@/shared/components/Icon';

export function ForgotPasswordPage() {
  const { theme, toggleTheme } = useTheme();
  const forgotMut = useForgotPasswordMutation();

  const [email, setEmail] = useState('');
  const [sentMessage, setSentMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setFieldErrors({});
    setSentMessage('');

    if (!email.trim()) {
      setFieldErrors({ email: ['Enter your email address.'] });
      return;
    }

    try {
      const res = await forgotMut.mutateAsync({ email: email.trim() });
      setSentMessage(
        res?.message ||
          'If an account exists for that email, a password reset link has been sent.',
      );
    } catch (err) {
      if (err instanceof ApiError) {
        setErrorMsg(err.message);
        setFieldErrors(err.errors);
      } else {
        setErrorMsg('Unable to send reset link right now. Please try again.');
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
            <small>Password recovery</small>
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
          <h1>Reset your password</h1>
          <p className="muted" style={{ marginBottom: 22 }}>
            Enter your account email and we will send you a password reset link.
          </p>

          {sentMessage && (
            <div className="callout ok" style={{ marginBottom: 16 }}>
              <Ic name="check" />
              <span>{sentMessage}</span>
            </div>
          )}

          {errorMsg && (
            <div className="callout bad" style={{ marginBottom: 16 }}>
              <Ic name="circle-alert" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="fld">
            <label htmlFor="fp-email">Email</label>
            <input
              className="inp"
              id="fp-email"
              type="email"
              autoComplete="email"
              placeholder="name@tfnacademy.ng"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={forgotMut.isPending}
              required
            />
            {fieldErrors.email?.[0] && <span className="emsg">{fieldErrors.email[0]}</span>}
          </div>

          <button
            type="submit"
            className="btn btn-brand"
            style={{ width: '100%', justifyContent: 'center', marginTop: 8 }}
            disabled={forgotMut.isPending}
          >
            <Ic name="mail" />
            {forgotMut.isPending ? 'Sending reset link…' : 'Send reset link'}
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
