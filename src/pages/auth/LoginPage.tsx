import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import loginBg from '@/assets/login-bg.jpg';
import { useAuth } from '@/app/providers/AuthContext';
import { useTheme } from '@/app/providers/ThemeContext';
import { DEMO_USERS } from '@/data/constants';
import type { PortalRole } from '@/data/types';
import { Ic } from '@/shared/components/Icon';
import { CustomDropdown } from '@/shared/components/ui/CustomDropdown';

const HOME_BY_ROLE: Record<PortalRole, string> = {
  admin: '/admin/dashboard',
  fac: '/fac/today',
  stu: '/stu/today',
};

export function LoginPage() {
  const { setActiveId } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();

  const [selectedKey, setSelectedKey] = useState('admin:u1');
  const currentUser =
    DEMO_USERS.find((u) => `${u.role}:${u.id}` === selectedKey) || DEMO_USERS[0];
  const isAdmin = currentUser.role === 'admin';

  const options = DEMO_USERS.map((u) => ({
    v: `${u.role}:${u.id}`,
    l: u.name,
    r: u.title,
  }));

  const handleSignIn = () => {
    setActiveId(currentUser.role, currentUser.id);
    navigate(HOME_BY_ROLE[currentUser.role]);
  };

  return (
    <div className={`login-wrap ${isAdmin ? 'login-admin' : 'login-learn'}`}>
      <img src={loginBg} alt="" className="login-bg-img" aria-hidden="true" />
      <div className="login-bg-overlay" aria-hidden="true" />
      <header className="ch-top">
        <Link className="sb-brand" to="/">
          <span className="mark">TFN</span>
          <span>
            <b>TFN Academy</b>
            <small>{isAdmin ? 'Back office' : 'Learning platform'}</small>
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
        <div className="login-card">
          <h1>{isAdmin ? 'Sign in to the back office' : 'Sign in to your portal'}</h1>
          <p className="muted" style={{ marginBottom: 22 }}>
            Pick a demo account below — this is a prototype, so your password is prefilled for you.
          </p>

          <div className="fld">
            <label>Log in as</label>
            <CustomDropdown
              value={selectedKey}
              options={options}
              onChange={setSelectedKey}
              placeholder="Choose a demo account"
              ariaLabel="Log in as"
            />
          </div>

          <div className="fld">
            <label htmlFor="li-email">Email</label>
            <input className="inp" id="li-email" value={currentUser.email} readOnly />
          </div>

          <div className="fld">
            <label htmlFor="li-pass">Password</label>
            <input
              className="inp"
              id="li-pass"
              type="password"
              value="demo-password"
              readOnly
            />
          </div>

          <button
            type="button"
            className={`btn ${isAdmin ? 'btn-brand' : 'btn-accent'}`}
            style={{ width: '100%', justifyContent: 'center', marginTop: 8 }}
            onClick={handleSignIn}
          >
            <Ic name="log-out" />
            Sign in as {currentUser.name.split(' ')[0]}
          </button>

          <p className="muted small" style={{ marginTop: 16, textAlign: 'center' }}>
            Prototype only — no real authentication happens here.
          </p>
        </div>
      </div>

      <footer className="ch-foot">
        Three connected portals share the same data. Allocate a student as the admin, then sign in
        as the student or facilitator to see it appear.
      </footer>
    </div>
  );
}

