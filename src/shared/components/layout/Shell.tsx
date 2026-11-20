import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthContext';
import { usePlatformData } from '@/app/providers/PlatformDataContext';
import { useTheme } from '@/app/providers/ThemeContext';
import { DEMO_USERS } from '@/data/constants';
import {
  getFac,
  getStudent,
  newReqs,
  pendingPay,
  queueOf,
  stuMode,
  toGradeCount,
} from '@/data/selectors';
import type { PortalRole } from '@/data/types';
import { ago } from '@/shared/utils/format';
import { Ic } from '../Icon';
import { Av } from '../ui/Avatar';

interface NavItem {
  k: string;
  l: string;
  ic: string;
  n?: number | string;
}

interface NavGroup {
  h?: string;
  items: NavItem[];
}

const PORTAL_META: Record<PortalRole, { label: string; home: string }> = {
  admin: { label: 'Admin portal', home: 'dashboard' },
  fac: { label: 'Facilitator workspace', home: 'today' },
  stu: { label: 'Student portal', home: 'today' },
};

export function Shell({
  role,
  title,
  children,
}: {
  role: PortalRole;
  title: string;
  children: React.ReactNode;
}) {
  const { db } = usePlatformData();
  const { ids, setActiveId } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();

  const [menuOpen, setMenuOpen] = useState(false);
  const [pop, setPop] = useState<'demo' | 'notif' | null>(null);
  const popRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMenuOpen(false);
    setPop(null);
  }, [location.pathname]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (popRef.current && !popRef.current.contains(e.target as Node)) {
        setPop(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPop(null);
        setMenuOpen(false);
      }
    };
    document.addEventListener('click', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('click', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  const currentId = ids[role];
  const me =
    role === 'admin'
      ? db.staff.find((u) => u.id === currentId) || db.staff[0]
      : role === 'fac'
      ? getFac(db, currentId) || db.facs[0]
      : getStudent(db, currentId) || db.students[0];

  const mySub =
    role === 'admin'
      ? (me as { role?: string }).role || 'Admin'
      : role === 'fac'
      ? 'Facilitator'
      : stuMode(db, currentId) === 'applicant'
      ? 'Applicant'
      : 'Student';

  const navGroups: NavGroup[] = (() => {
    if (role === 'admin') {
      return [
        {
          items: [
            { k: 'dashboard', l: 'Dashboard', ic: 'layout-dashboard' },
            { k: 'inbox', l: 'Inbox', ic: 'inbox', n: newReqs(db) || '' },
            { k: 'activity', l: 'Activity', ic: 'activity' },
          ],
        },
        {
          h: 'Academy',
          items: [
            { k: 'admissions', l: 'Admissions', ic: 'user-check', n: queueOf(db).length || '' },
            { k: 'cohorts', l: 'Cohorts', ic: 'layers' },
            { k: 'programmes', l: 'Programmes', ic: 'book-open' },
            { k: 'people', l: 'People', ic: 'users' },
            { k: 'classrooms', l: 'Classrooms', ic: 'message-square' },
          ],
        },
        {
          h: 'Business',
          items: [
            { k: 'finance', l: 'Finance', ic: 'wallet', n: pendingPay(db).length || '' },
            { k: 'certificates', l: 'Certificates', ic: 'badge-check' },
            ...(db.flags.hub ? [{ k: 'hub', l: 'Hub', ic: 'door-closed' }] : []),
            { k: 'cms', l: 'Website CMS', ic: 'newspaper' },
          ],
        },
        {
          h: 'System',
          items: [
            { k: 'reports', l: 'Reports', ic: 'bar-chart-3' },
            { k: 'settings', l: 'Settings', ic: 'settings' },
          ],
        },
      ];
    }
    if (role === 'fac') {
      return [
        {
          items: [
            { k: 'today', l: 'Today', ic: 'home' },
            { k: 'cohorts', l: 'My cohorts', ic: 'layers' },
            { k: 'schedule', l: 'Schedule', ic: 'calendar-days' },
            { k: 'grading', l: 'Grading queue', ic: 'clipboard-check', n: toGradeCount(db, currentId) || '' },
            { k: 'classrooms', l: 'Classrooms', ic: 'message-square' },
          ],
        },
      ];
    }
    const mode = stuMode(db, currentId);
    if (mode === 'applicant' || mode === 'waiting') {
      return [
        {
          items: [
            {
              k: 'today',
              l: mode === 'applicant' ? 'My application' : 'My status',
              ic: 'layout-dashboard',
            },
            { k: 'payments', l: 'Payments', ic: 'wallet' },
            { k: 'certificates', l: 'Certificates', ic: 'badge-check' },
            { k: 'profile', l: 'Profile', ic: 'user' },
          ],
        },
      ];
    }
    return [
      {
        items: [
          { k: 'today', l: 'Home', ic: 'home' },
          { k: 'learn', l: 'Learn', ic: 'book-open' },
          { k: 'schedule', l: 'Schedule', ic: 'calendar-days' },
          { k: 'classroom', l: 'Classroom', ic: 'message-square' },
        ],
      },
      {
        h: 'My record',
        items: [
          { k: 'progress', l: 'My progress', ic: 'trending-up' },
          { k: 'leaderboard', l: 'Leaderboard', ic: 'trophy' },
          { k: 'certificates', l: 'Certificates', ic: 'badge-check' },
          { k: 'payments', l: 'Payments', ic: 'wallet' },
        ],
      },
      { items: [{ k: 'profile', l: 'Profile', ic: 'user' }] },
    ];
  })();

  const routeSeg = location.pathname.split('/')[2] || PORTAL_META[role].home;
  const notifs = db.notifs[role] || [];
  const showTabbar = role === 'stu' && stuMode(db, currentId) === 'active';

  const mobileTabs: [string, string, string][] = [
    ['today', 'Home', 'home'],
    ['learn', 'Learn', 'book-open'],
    ['classroom', 'Class', 'message-square'],
    ['progress', 'Progress', 'trending-up'],
    ['profile', 'Profile', 'user'],
  ];

  return (
    <div className={`app role-${role}`}>
      <aside className={`sb ${menuOpen ? 'open' : ''}`} aria-label="Portal navigation">
        <Link className="sb-brand" to="/">
          {db.academy.logo ? (
            <img
              src={db.academy.logo}
              alt=""
              className="logo-prev"
              style={{ width: 38, height: 38, borderColor: 'rgba(255,255,255,.25)' }}
            />
          ) : (
            <span className="mark">TFN</span>
          )}
          <span>
            <b>{db.academy.name}</b>
            <small>{PORTAL_META[role].label}</small>
          </span>
        </Link>

        <nav className="sb-nav">
          {navGroups.map((g, gi) => (
            <React.Fragment key={gi}>
              {g.h && <div className="sb-h">{g.h}</div>}
              {g.items.map((i) => (
                <Link
                  key={i.k}
                  className={`sb-i ${routeSeg === i.k ? 'on' : ''}`}
                  to={`/${role}/${i.k}`}
                >
                  <Ic name={i.ic} />
                  <span>{i.l}</span>
                  {i.n ? <em>{i.n}</em> : null}
                </Link>
              ))}
            </React.Fragment>
          ))}
        </nav>

        <div className="sb-foot">
          <div className="sb-me">
            <Av name={me.name} size={36} />
            <div>
              <b>{me.name}</b>
              <small>{mySub}</small>
            </div>
          </div>
          <Link className="sb-i" to="/" style={{ marginTop: 8 }}>
            <Ic name="log-out" />
            <span>Sign out</span>
          </Link>
        </div>
      </aside>

      <div
        className={`scrimm ${menuOpen ? 'show' : ''}`}
        onClick={() => setMenuOpen(false)}
      />

      <div className="main">
        <header className="top">
          <button
            type="button"
            className="iconbtn only-m"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Open menu"
          >
            <Ic name="menu" />
          </button>
          <span className="top-t">{title}</span>
          <div className="top-r" ref={popRef}>
            <div className="pop-wrap">
              <button
                type="button"
                className="btn btn-line btn-sm demo-b"
                onClick={(e) => {
                  e.stopPropagation();
                  setPop((p) => (p === 'demo' ? null : 'demo'));
                }}
                aria-expanded={pop === 'demo'}
              >
                <Ic name="users" />
                <span>{me.name}</span>
                <Ic name="chevron-down" />
              </button>
              {pop === 'demo' && (
                <div className="pop" role="menu">
                  <div className="pop-h">Switch demo account</div>
                  {DEMO_USERS.map((u) => {
                    const isCurrent = u.role === role && u.id === currentId;
                    return (
                      <button
                        key={`${u.role}:${u.id}`}
                        type="button"
                        className={`pop-i ${isCurrent ? 'on' : ''}`}
                        onClick={() => {
                          setActiveId(u.role, u.id);
                          setPop(null);
                          navigate(`/${u.role}/${PORTAL_META[u.role].home}`);
                        }}
                      >
                        <Av name={u.name} size={32} />
                        <span>
                          <b>{u.name}</b>
                          <small>{u.title}</small>
                        </span>
                        {isCurrent && <Ic name="check" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="pop-wrap">
              <button
                type="button"
                className="iconbtn"
                onClick={(e) => {
                  e.stopPropagation();
                  setPop((p) => (p === 'notif' ? null : 'notif'));
                }}
                aria-label="Notifications"
                aria-expanded={pop === 'notif'}
              >
                <Ic name="bell" />
                {notifs.length > 0 && <span className="dot" />}
              </button>
              {pop === 'notif' && (
                <div className="pop wide">
                  <div className="pop-h">Notifications</div>
                  {notifs.map((n, idx) => (
                    <div key={idx} className="pop-i static">
                      <Ic name={n.ic} />
                      <span>
                        <b>{n.t}</b>
                        <small>{ago(n.at)}</small>
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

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

        <main className="page">{children}</main>
      </div>

      {showTabbar && (
        <nav className="tabbar" aria-label="Mobile navigation">
          {mobileTabs.map(([k, l, icName]) => (
            <Link key={k} className={routeSeg === k ? 'on' : ''} to={`/stu/${k}`}>
              <Ic name={icName} />
              <span>{l}</span>
            </Link>
          ))}
        </nav>
      )}
    </div>
  );
}

