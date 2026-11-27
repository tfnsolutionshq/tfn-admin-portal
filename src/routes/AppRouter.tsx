import React from 'react';
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '@/app/providers/AuthContext';
import { usePlatformData } from '@/app/providers/PlatformDataContext';
import { getDefaultRouteForUser, type AdminPermissionArea } from '@/core/api/auth.types';
import { stuMode } from '@/data/selectors';
import type { PortalRole } from '@/data/types';
import { Shell } from '@/shared/components/layout/Shell';
import { EmptyState } from '@/shared/components/ui/EmptyState';
import { ActivityPage } from '@/pages/admin/ActivityPage';
import { AdmissionsPage } from '@/pages/admin/AdmissionsPage';
import { CertificatesPage } from '@/pages/admin/CertificatesPage';
import { ClassroomsPage } from '@/pages/admin/ClassroomsPage';
import { CmsEditorPage, CmsPage } from '@/pages/admin/CmsPage';
import { CohortDetailPage, CohortsPage } from '@/pages/admin/CohortsPage';
import { DashboardPage } from '@/pages/admin/DashboardPage';
import { FinancePage } from '@/pages/admin/FinancePage';
import { HubPage } from '@/pages/admin/HubPage';
import { InboxPage } from '@/pages/admin/InboxPage';
import { PeoplePage } from '@/pages/admin/PeoplePage';
import { ProgrammeEditorPage, ProgrammesPage } from '@/pages/admin/ProgrammesPage';
import { ReportsPage } from '@/pages/admin/ReportsPage';
import { SettingsPage } from '@/pages/admin/SettingsPage';
import { ChangePasswordPage } from '@/pages/auth/ChangePasswordPage';
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage';
import { LoginPage } from '@/pages/auth/LoginPage';
import { ResetPasswordPage } from '@/pages/auth/ResetPasswordPage';
import { FacClassroomsPage } from '@/pages/facilitator/FacClassroomsPage';
import { FacCohortDetailPage, FacCohortsPage } from '@/pages/facilitator/FacCohortsPage';
import { FacGradingPage } from '@/pages/facilitator/FacGradingPage';
import { FacSchedulePage } from '@/pages/facilitator/FacSchedulePage';
import { FacTodayPage } from '@/pages/facilitator/FacTodayPage';
import { NotFoundPage } from '@/pages/not-found/NotFoundPage';
import { ApplicantView } from '@/pages/student/ApplicantView';
import { SetPasswordPage } from '@/pages/student/SetPasswordPage';
import { StuCertificatesPage } from '@/pages/student/StuCertificatesPage';
import { StuClassroomPage } from '@/pages/student/StuClassroomPage';
import { StuItemPage, StuLearnPage } from '@/pages/student/StuLearnPage';
import { StuLeaderboardPage } from '@/pages/student/StuLeaderboardPage';
import { StuPaymentsPage } from '@/pages/student/StuPaymentsPage';
import { StuProfilePage } from '@/pages/student/StuProfilePage';
import { StuProgressPage } from '@/pages/student/StuProgressPage';
import { StuSchedulePage } from '@/pages/student/StuSchedulePage';
import { StuTodayPage } from '@/pages/student/StuTodayPage';
import { WaitingView } from '@/pages/student/WaitingView';

function PortalPage({
  role,
  title,
  areas,
  children,
}: {
  role: PortalRole;
  title: string;
  areas?: AdminPermissionArea | AdminPermissionArea[];
  children: React.ReactNode;
}) {
  const location = useLocation();
  const { user, isAuthenticated, isLoading, portalRole, canAccess } = useAuth();

  if (isLoading) {
    return (
      <div className="bare" style={{ display: 'grid', placeItems: 'center' }}>
        <p className="muted">Loading your workspace…</p>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/" state={{ from: location.pathname }} replace />;
  }

  if (user.must_change_password) {
    return <Navigate to="/change-password" replace />;
  }

  if (portalRole !== role) {
    return <Navigate to={getDefaultRouteForUser(user)} replace />;
  }

  if (role === 'admin' && areas && !canAccess(areas)) {
    return (
      <Shell role={role} title={title}>
        <div style={{ textAlign: 'center' }}>
          <EmptyState
            title="Access restricted"
            text="Your account role does not have permission to view this section."
            icon="shield-check"
          />
          <Link className="btn btn-brand btn-sm" to="/admin/dashboard">
            Back to dashboard
          </Link>
        </div>
      </Shell>
    );
  }

  return (
    <Shell role={role} title={title}>
      <motion.div
        key={location.pathname}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.16 }}
      >
        {children}
      </motion.div>
    </Shell>
  );
}

function StudentPortalGate({
  page,
  title,
  children,
}: {
  page: string;
  title: string;
  children: React.ReactNode;
}) {
  const { db } = usePlatformData();
  const { ids } = useAuth();
  const mode = stuMode(db, ids.stu);

  if (mode === 'setpass') {
    return <SetPasswordPage />;
  }
  if (mode === 'applicant' && !['payments', 'certificates', 'profile'].includes(page)) {
    return (
      <PortalPage role="stu" title="My application">
        <ApplicantView />
      </PortalPage>
    );
  }
  if (mode === 'waiting' && !['payments', 'certificates', 'profile'].includes(page)) {
    return (
      <PortalPage role="stu" title="My status">
        <WaitingView />
      </PortalPage>
    );
  }

  return (
    <PortalPage role="stu" title={title}>
      {children}
    </PortalPage>
  );
}

export function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<LoginPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/change-password" element={<ChangePasswordPage />} />

      {/* Admin Portal */}
      <Route path="/admin" element={<Navigate to="/admin/dashboard" replace />} />
      <Route
        path="/admin/dashboard"
        element={
          <PortalPage role="admin" title="Dashboard">
            <DashboardPage />
          </PortalPage>
        }
      />
      <Route
        path="/admin/inbox"
        element={
          <PortalPage role="admin" title="Inbox" areas="inbox">
            <InboxPage />
          </PortalPage>
        }
      />
      <Route
        path="/admin/activity"
        element={
          <PortalPage role="admin" title="Activity">
            <ActivityPage />
          </PortalPage>
        }
      />
      <Route
        path="/admin/admissions"
        element={
          <PortalPage role="admin" title="Admissions" areas="admissions">
            <AdmissionsPage />
          </PortalPage>
        }
      />
      <Route
        path="/admin/cohorts"
        element={
          <PortalPage role="admin" title="Cohorts" areas="cohorts">
            <CohortsPage />
          </PortalPage>
        }
      />
      <Route
        path="/admin/cohorts/:id"
        element={
          <PortalPage role="admin" title="Cohort" areas="cohorts">
            <CohortDetailPage />
          </PortalPage>
        }
      />
      <Route
        path="/admin/programmes"
        element={
          <PortalPage role="admin" title="Programmes" areas="programmes">
            <ProgrammesPage />
          </PortalPage>
        }
      />
      <Route
        path="/admin/programmes/:id"
        element={
          <PortalPage role="admin" title="Programme" areas="programmes">
            <ProgrammeEditorPage />
          </PortalPage>
        }
      />
      <Route
        path="/admin/people"
        element={
          <PortalPage role="admin" title="People" areas={['people', 'staff']}>
            <PeoplePage />
          </PortalPage>
        }
      />
      <Route
        path="/admin/classrooms"
        element={
          <PortalPage role="admin" title="Classrooms" areas="classrooms">
            <ClassroomsPage />
          </PortalPage>
        }
      />
      <Route
        path="/admin/classrooms/:cid"
        element={
          <PortalPage role="admin" title="Classroom" areas="classrooms">
            <ClassroomsPage />
          </PortalPage>
        }
      />
      <Route
        path="/admin/finance"
        element={
          <PortalPage role="admin" title="Finance" areas="finance">
            <FinancePage />
          </PortalPage>
        }
      />
      <Route
        path="/admin/certificates"
        element={
          <PortalPage role="admin" title="Certificates" areas="certificates">
            <CertificatesPage />
          </PortalPage>
        }
      />
      <Route
        path="/admin/hub"
        element={
          <PortalPage role="admin" title="Hub" areas="hub">
            <HubPage />
          </PortalPage>
        }
      />
      <Route
        path="/admin/cms"
        element={
          <PortalPage role="admin" title="Website CMS" areas="website">
            <CmsPage />
          </PortalPage>
        }
      />
      <Route
        path="/admin/cms/new/:colKey"
        element={
          <PortalPage role="admin" title="Website CMS" areas="website">
            <CmsEditorPage />
          </PortalPage>
        }
      />
      <Route
        path="/admin/cms/edit/:colKey/:itemId"
        element={
          <PortalPage role="admin" title="Website CMS" areas="website">
            <CmsEditorPage />
          </PortalPage>
        }
      />
      <Route
        path="/admin/reports"
        element={
          <PortalPage role="admin" title="Reports" areas="reports">
            <ReportsPage />
          </PortalPage>
        }
      />
      <Route
        path="/admin/settings"
        element={
          <PortalPage role="admin" title="Settings" areas={['settings', 'staff']}>
            <SettingsPage />
          </PortalPage>
        }
      />

      {/* Facilitator Workspace */}
      <Route path="/fac" element={<Navigate to="/fac/today" replace />} />
      <Route
        path="/fac/today"
        element={
          <PortalPage role="fac" title="Today">
            <FacTodayPage />
          </PortalPage>
        }
      />
      <Route
        path="/fac/cohorts"
        element={
          <PortalPage role="fac" title="My cohorts">
            <FacCohortsPage />
          </PortalPage>
        }
      />
      <Route
        path="/fac/cohorts/:id"
        element={
          <PortalPage role="fac" title="Cohort">
            <FacCohortDetailPage />
          </PortalPage>
        }
      />
      <Route
        path="/fac/schedule"
        element={
          <PortalPage role="fac" title="Schedule">
            <FacSchedulePage />
          </PortalPage>
        }
      />
      <Route
        path="/fac/grading"
        element={
          <PortalPage role="fac" title="Grading queue">
            <FacGradingPage />
          </PortalPage>
        }
      />
      <Route
        path="/fac/classrooms"
        element={
          <PortalPage role="fac" title="Classrooms">
            <FacClassroomsPage />
          </PortalPage>
        }
      />
      <Route
        path="/fac/classrooms/:cid"
        element={
          <PortalPage role="fac" title="Classroom">
            <FacClassroomsPage />
          </PortalPage>
        }
      />

      {/* Student Portal */}
      <Route path="/stu" element={<Navigate to="/stu/today" replace />} />
      <Route
        path="/stu/today"
        element={
          <StudentPortalGate page="today" title="Home">
            <StuTodayPage />
          </StudentPortalGate>
        }
      />
      <Route
        path="/stu/learn"
        element={
          <StudentPortalGate page="learn" title="Learn">
            <StuLearnPage />
          </StudentPortalGate>
        }
      />
      <Route
        path="/stu/learn/item/:itemId"
        element={
          <StudentPortalGate page="learn" title="Lesson">
            <StuItemPage />
          </StudentPortalGate>
        }
      />
      <Route
        path="/stu/schedule"
        element={
          <StudentPortalGate page="schedule" title="Schedule">
            <StuSchedulePage />
          </StudentPortalGate>
        }
      />
      <Route
        path="/stu/classroom"
        element={
          <StudentPortalGate page="classroom" title="Classroom">
            <StuClassroomPage />
          </StudentPortalGate>
        }
      />
      <Route
        path="/stu/progress"
        element={
          <StudentPortalGate page="progress" title="My progress">
            <StuProgressPage />
          </StudentPortalGate>
        }
      />
      <Route
        path="/stu/leaderboard"
        element={
          <StudentPortalGate page="leaderboard" title="Leaderboard">
            <StuLeaderboardPage />
          </StudentPortalGate>
        }
      />
      <Route
        path="/stu/certificates"
        element={
          <StudentPortalGate page="certificates" title="Certificates">
            <StuCertificatesPage />
          </StudentPortalGate>
        }
      />
      <Route
        path="/stu/payments"
        element={
          <StudentPortalGate page="payments" title="Payments">
            <StuPaymentsPage />
          </StudentPortalGate>
        }
      />
      <Route
        path="/stu/profile"
        element={
          <StudentPortalGate page="profile" title="Profile">
            <StuProfilePage />
          </StudentPortalGate>
        }
      />

      {/* 404 */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

