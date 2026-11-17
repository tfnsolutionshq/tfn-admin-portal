import React from 'react';
import { Link } from 'react-router-dom';
import { useTheme } from '@/app/providers/ThemeContext';
import { Ic } from '../Icon';

export function BareShell({ children }: { children: React.ReactNode }) {
  const { theme, toggleTheme } = useTheme();
  return (
    <div className="bare">
      <header className="ch-top">
        <Link className="sb-brand" to="/">
          <span className="mark">TFN</span>
          <span>
            <b>TFN Academy</b>
            <small>Student portal</small>
          </span>
        </Link>
        <div className="row">
          <Link className="btn btn-line btn-sm" to="/">
            Portal chooser
          </Link>
          <button
            type="button"
            className="iconbtn"
            onClick={toggleTheme}
            aria-label="Toggle theme"
          >
            <Ic name={theme === 'dark' ? 'sun' : 'moon'} />
          </button>
        </div>
      </header>
      <main className="bare-m">{children}</main>
    </div>
  );
}

