import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthContext';
import { usePlatformData } from '@/app/providers/PlatformDataContext';
import { useTheme } from '@/app/providers/ThemeContext';
import { useToast } from '@/app/providers/ToastContext';
import { formatRoleLabel, type AdminPermissionArea } from '@/core/api/auth.types';
import {
  useAdminDashboardQuery,
  useMarkAllNotificationsReadMutation,
  useMarkAllStudentNotificationsReadMutation,
  useMarkNotificationReadMutation,
  useMarkStudentNotificationReadMutation,
  useMediaFileQuery,
  useNotificationsQuery,
  usePlatformSettingsQuery,
  useStudentDashboardQuery,
  useStudentNotificationsQuery,
} from '@/hooks/queries';
import {
  asArray,
  asRecord,
  iconForKind,
  isNotificationRead,
  notificationText,
  pickNum,
  pickStr,
  safeDate,
} from '@/pages/admin/generalHelpers';
import { toGradeCount } from '@/data/selectors';
import type { PortalRole } from '@/data/types';
import { ago } from '@/shared/utils/format';
import { Ic } from '../Icon';
import { Av } from '../ui/Avatar';
import { Loader } from '../ui/Loader';

interface NavItem {
  k: string;
  l: string;
  ic: string;
  n?: number | string;
  areas?: AdminPermissionArea | AdminPermissionArea[];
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
  const { user, ids, canAccess, logout, logoutAll } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { toast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();

  const [menuOpen, setMenuOpen] = useState(false);
  const [pop, setPop] = useState<'account' | 'notif' | null>(null);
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
  const displayName = user?.name || 'TFN User';
  const displayEmail = user?.email || '';
  const mySub = user?.roles?.length
    ? formatRoleLabel(user.roles)
    : role === 'admin'
    ? 'Admin'
    : role === 'fac'
    ? 'Facilitator'
    : 'Student';

  const handleSignOut = async () => {
    setPop(null);
    await logout();
    toast('Signed out');
    navigate('/', { replace: true });
  };

  const handleSignOutAll = async () => {
    setPop(null);
    await logoutAll();
    toast('Signed out of all devices');
    navigate('/', { replace: true });
  };

  const isAdminRole = role === 'admin';
  // Keep the full menu while loading: each cohort page checks access itself.
  const inCohort = useStudentDashboardQuery(role === 'stu').data?.inCohort !== false;
  const adminDashQ = useAdminDashboardQuery(isAdminRole);
  const settingsQ = usePlatformSettingsQuery(isAdminRole);
  const brandLogoMediaId = settingsQ.data?.branding?.logo_media_id || null;
  const directBrandLogo =
    settingsQ.data?.branding?.logo?.download_url ||
    settingsQ.data?.branding?.logo_media?.download_url ||
    settingsQ.data?.branding?.logo_url ||
    '';
  const brandLogoFileQ = useMediaFileQuery(
    brandLogoMediaId,
    isAdminRole && Boolean(brandLogoMediaId && !directBrandLogo),
  );
  const liveLogoUrl =
    directBrandLogo || brandLogoFileQ.data?.download_url || brandLogoFileQ.data?.url || '';
  const liveAcademyName = settingsQ.data?.profile?.name || db.academy.name;
  const hubEnabled =
    settingsQ.data?.features?.hub !== undefined ? settingsQ.data.features.hub : db.flags.hub;
  const adminAttention = asArray<Record<string, unknown>>(
    asRecord(adminDashQ.data)?.needs_attention,
  );
  const badgeFor = (key: string): number | '' => {
    const found = adminAttention.find((x) => pickStr(x, ['key']) === key);
    const count = pickNum(found, ['count']);
    return count > 0 ? count : '';
  };

  const navGroups: NavGroup[] = (() => {
    if (role === 'admin') {
      const rawGroups: NavGroup[] = [
        {
          items: [
            { k: 'dashboard', l: 'Dashboard', ic: 'layout-dashboard' },
            { k: 'inbox', l: 'Inbox', ic: 'inbox', n: badgeFor('requests'), areas: 'inbox' },
            { k: 'activity', l: 'Activity', ic: 'activity', areas: ['reports', 'settings'] },
          ],
        },
        {
          h: 'Academy',
          items: [
            {
              k: 'admissions',
              l: 'Admissions',
              ic: 'user-check',
              n: badgeFor('allocation_queue'),
              areas: 'admissions',
            },
            { k: 'cohorts', l: 'Cohorts', ic: 'layers', areas: 'cohorts' },
            { k: 'programmes', l: 'Programmes', ic: 'book-open', areas: 'programmes' },
            { k: 'people', l: 'People', ic: 'users', areas: ['people', 'staff'] },
            { k: 'classrooms', l: 'Classrooms', ic: 'message-square', areas: 'classrooms' },
          ],
        },
        {
          h: 'Business',
          items: [
            {
              k: 'finance',
              l: 'Finance',
              ic: 'wallet',
              n: badgeFor('transfers_to_confirm'),
              areas: 'finance',
            },
            { k: 'certificates', l: 'Certificates', ic: 'badge-check', areas: 'certificates' },
            ...(hubEnabled
              ? [{ k: 'hub', l: 'Hub', ic: 'door-closed', areas: 'hub' as AdminPermissionArea }]
              : []),
            { k: 'cms', l: 'Website CMS', ic: 'newspaper', areas: 'website' },
          ],
        },
        {
          h: 'System',
          items: [
            { k: 'reports', l: 'Reports', ic: 'bar-chart-3', areas: 'reports' },
            { k: 'settings', l: 'Settings', ic: 'settings', areas: ['settings', 'staff'] },
          ],
        },
      ];
      return rawGroups
        .map((g) => ({
          ...g,
          items: g.items.filter((it) => canAccess(it.areas)),
        }))
        .filter((g) => g.items.length > 0);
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
    return [
      {
        items: [
          { k: 'today', l: inCohort ? 'Home' : 'My status', ic: 'layout-dashboard' },
          ...(inCohort
            ? [
                { k: 'learn', l: 'Learn', ic: 'book-open' },
                { k: 'schedule', l: 'Schedule', ic: 'calendar-days' },
                { k: 'classroom', l: 'Classroom', ic: 'message-square' },
                { k: 'progress', l: 'My progress', ic: 'trending-up' },
                { k: 'leaderboard', l: 'Leaderboard', ic: 'trophy' },
              ]
            : []),
          { k: 'payments', l: 'Payments', ic: 'wallet' },
          { k: 'certificates', l: 'Certificates', ic: 'badge-check' },
          { k: 'profile', l: 'Profile', ic: 'user' },
        ],
      },
    ];
  })();

  const routeSeg = location.pathname.split('/')[2] || PORTAL_META[role].home;
  const isStudentRole = role === 'stu';
  const hasLiveNotifs = isAdminRole || isStudentRole;
  const adminNotifQ = useNotificationsQuery(
    { page: 1, per_page: 15, sort: '-created_at' },
    isAdminRole,
  );
  const studentNotifQ = useStudentNotificationsQuery(isStudentRole);
  const adminReadMut = useMarkNotificationReadMutation();
  const studentReadMut = useMarkStudentNotificationReadMutation();
  const adminReadAllMut = useMarkAllNotificationsReadMutation();
  const studentReadAllMut = useMarkAllStudentNotificationsReadMutation();
  const notifQuery = isStudentRole ? studentNotifQ : adminNotifQ;
  const markReadMut = isStudentRole ? studentReadMut : adminReadMut;
  const markAllReadMut = isStudentRole ? studentReadAllMut : adminReadAllMut;
  const liveNotifs = notifQuery.data?.data || [];
  const unreadCount = isStudentRole
    ? studentNotifQ.data?.unread_count ?? liveNotifs.filter((n) => !isNotificationRead(n)).length
    : liveNotifs.filter((n) => !isNotificationRead(n)).length;
  const legacyNotifs = role === 'fac' ? db.notifs[role] || [] : [];
  const hasUnreadDot = hasLiveNotifs ? unreadCount > 0 : legacyNotifs.length > 0;
  const showTabbar = false;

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
        <Link className="sb-brand" to={`/${role}/${PORTAL_META[role].home}`}>
          {liveLogoUrl ? (
            <img
              src={liveLogoUrl}
              alt=""
              className="logo-prev"
              style={{ width: 38, height: 38, borderColor: 'rgba(255,255,255,.25)' }}
            />
          ) : (
            <span className="mark">TFN</span>
          )}
          <span>
            <b>{liveAcademyName}</b>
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
            <Av name={displayName} size={36} />
            <div>
              <b>{displayName}</b>
              <small>{mySub}</small>
            </div>
          </div>
          <button
            type="button"
            className="sb-i"
            onClick={handleSignOut}
            style={{ marginTop: 8, width: '100%', background: 'transparent', border: 0, textAlign: 'left' }}
          >
            <Ic name="log-out" />
            <span>Sign out</span>
          </button>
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
                  setPop((p) => (p === 'account' ? null : 'account'));
                }}
                aria-expanded={pop === 'account'}
              >
                <Av name={displayName} size={22} />
                <span>{displayName}</span>
                <Ic name="chevron-down" />
              </button>
              {pop === 'account' && (
                <div className="pop" role="menu">
                  <div className="pop-h">
                    {displayName}
                    {displayEmail ? ` · ${displayEmail}` : ''}
                  </div>
                  <button
                    type="button"
                    className="pop-i"
                    onClick={() => {
                      setPop(null);
                      navigate('/change-password');
                    }}
                  >
                    <Ic name="key-round" />
                    <span>
                      <b>Change password</b>
                      <small>Update your account password</small>
                    </span>
                  </button>
                  <button type="button" className="pop-i" onClick={handleSignOut}>
                    <Ic name="log-out" />
                    <span>
                      <b>Sign out</b>
                      <small>End this session</small>
                    </span>
                  </button>
                  <button type="button" className="pop-i" onClick={handleSignOutAll}>
                    <Ic name="shield-check" />
                    <span>
                      <b>Sign out all devices</b>
                      <small>Revoke all active sessions</small>
                    </span>
                  </button>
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
                {hasUnreadDot && <span className="dot" />}
              </button>
              {pop === 'notif' && (
                <div className="pop wide">
                  <div
                    className="pop-h"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                    }}
                  >
                    <span>Notifications</span>
                    {hasLiveNotifs && unreadCount > 0 && (
                      <button
                        type="button"
                        className="linkbtn"
                        style={{ fontSize: '.74rem' }}
                        disabled={markAllReadMut.isPending}
                        onClick={() => {
                          markAllReadMut.mutate(undefined, {
                            onSuccess: () => toast('All notifications marked as read'),
                          });
                        }}
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  {hasLiveNotifs ? (
                    notifQuery.isLoading ? (
                      <div className="pop-i static">
                        <Loader inline size="sm" label="Loading notifications…" />
                      </div>
                    ) : liveNotifs.length ? (
                      liveNotifs.map((n) => {
                        const read = isNotificationRead(n);
                        return (
                          <button
                            key={n.id}
                            type="button"
                            className={`pop-i ${read ? '' : 'on'}`}
                            onClick={() => {
                              if (!read) {
                                markReadMut.mutate(n.id);
                              }
                            }}
                          >
                            <Ic name={n.icon || iconForKind(n.type, 'bell')} />
                            <span>
                              <b>{notificationText(n)}</b>
                              {isStudentRole && n.title && n.body && <small>{n.body}</small>}
                              <small>
                                {ago(safeDate(n.created_at))}
                                {!read ? ' · Unread' : ''}
                              </small>
                            </span>
                          </button>
                        );
                      })
                    ) : (
                      <div className="pop-i static">
                        <span className="muted">No notifications yet</span>
                      </div>
                    )
                  ) : (
                    legacyNotifs.map((n, idx) => (
                      <div key={idx} className="pop-i static">
                        <Ic name={n.ic} />
                        <span>
                          <b>{n.t}</b>
                          <small>{ago(n.at)}</small>
                        </span>
                      </div>
                    ))
                  )}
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

