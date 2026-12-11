import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { canViewDashboard, isLimitedStaff, canAccessEmailBlast, canViewCallRecordings, isCEO, isHR, isCounsellor, isTelecaller, canAccessDigitalCalendar, canAccessMarketingLeads, canAccessDailyActivity, isDigitalMarketing } from '../utils/permissions';
import { ProtectedRoute } from './guards';
import AICallingComingSoon from '../modules/marketing/ai-calling/AICallingComingSoon';
import AotmsSpinner from '../components/common/AotmsSpinner';

const RouteSpinner = () => (
  <div className="min-h-screen flex items-center justify-center bg-slate-50">
    <AotmsSpinner size={38} text="Loading CRM Workspace..." />
  </div>
);

// Layouts
import PublicLayout from '../layouts/PublicLayout/PublicLayout';
import AuthLayout from '../layouts/AuthLayout/AuthLayout';
import AdminLayout from '../layouts/AdminLayout/AdminLayout';
import ManagerLayout from '../layouts/ManagerLayout/ManagerLayout';
import EmployeeLayout from '../layouts/EmployeeLayout/EmployeeLayout';
import ShellLayout from '../components/Layout/Layout';

// Public & Landing
import Landing from '../pages/landing/Landing';

// Auth Pages
import Login from '../pages/auth/login/Login';
import SignUp from '../pages/auth/signup/SignUp';
import ForgotPassword from '../pages/auth/forgot-password/ForgotPassword';
import ResetPassword from '../pages/auth/reset-password/ResetPassword';
import VerifyAccount from '../pages/auth/verify-account/VerifyAccount';

// Dashboard & Daily Activity Modules
import Dashboard from '../modules/dashboard';
import Tasks from '../modules/tasks';

// Marketing Modules
import { AllLeads, AddLead, BulkImport, LeadBin } from '../modules/marketing/leads';
import { Campaigns, CampaignDetail } from '../modules/marketing/campaigns';
import { Contact as Contacts } from '../modules/marketing/contacts';
import { WhatsappBlast } from '../modules/marketing/whatsapp-blast';
import { WhatsApp } from '../modules/marketing/whatsapp';
import { Leaderboard, LeadProfile } from '../modules/marketing/leaderboard';
import { Reports } from '../modules/marketing/reports';
import { DigitalCalendar } from '../modules/marketing/digital-calendar';
import { MetaLeads } from '../modules/marketing/meta-leads';
import { DemoBookings } from '../modules/marketing/demo-bookings';

// Finance Modules
import { OfferLetter } from '../modules/finance/offer-letters';
import { Payslip } from '../modules/finance/payslips';
import { Quotation } from '../modules/finance/quotations';
import { Invoice } from '../modules/finance/invoices';
import { B2BQuotation } from '../modules/finance/b2b-quotations';
import { B2BInvoice } from '../modules/finance/b2b-invoices';
import { FeeReceipt } from '../modules/finance/fee-receipts';
import { ExperienceLetter } from '../modules/finance/experience-letters';
import { RelievingLetter } from '../modules/finance/relieving-letters';
import { InternshipLetter } from '../modules/finance/internship-letters';
import { InternshipOfferLetter } from '../modules/finance/internship-offer-letters';

// Management Modules
import { Departments } from '../modules/management/departments';
import { AttendanceRecords } from '../modules/management/attendance';
import { LiveEmployeeTracking } from '../modules/management/live-tracking';
import { DailyActivitySchedule } from '../modules/management/daily-activity-schedule';
import { PerformanceDashboard } from '../modules/management/performance';

// Communication Modules
import { CallRecordings } from '../modules/communication/call-recordings';
import { EmailCRM, BulkEmailBlast } from '../modules/communication/email-crm';
import InstagramCRM from '../modules/communication/instagram';

// Developer Modules
import { Integrations, IntegrationSetup, IntegrationDetail } from '../modules/developer/integrations';
import { AccessTokens } from '../modules/developer/access-tokens';
import Webhooks from '../modules/developer/webhooks';
import ApiLogs from '../modules/developer/api-logs';
import SystemLogs from '../modules/developer/system-logs';

// Settings & Additional Pages
import Profile from '../pages/Profile';
import MyPreferences from '../pages/MyPreferences';
import WorkspacePreferences from '../pages/WorkspacePreferences';
import PermissionTemplates from '../pages/PermissionTemplates';
import Fields from '../pages/Fields';
import CustomActions from '../pages/CustomActions';
import Billing from '../pages/Billing';
import MapsDashboard from '../modules/developer/maps';

// Error Pages
import Forbidden from '../pages/errors/403/Forbidden';
import NotFound from '../pages/errors/404/NotFound';
import ServerError from '../pages/errors/500/ServerError';

// Default route helper based on role and department
const getDefaultHomeRoute = (user) => {
  if (!user) return '/login';
  if (canViewDashboard(user)) return '/dashboard';
  const isMarketingStaff = isDigitalMarketing(user) || String(user?.department || '').trim().toLowerCase() === 'marketing';
  if (isMarketingStaff) {
    if (canAccessDigitalCalendar(user)) return user?._id ? `/${user._id}/digital-calendar` : '/digital-calendar';
    return '/meta-leads';
  }
  if (canAccessDigitalCalendar(user)) return user?._id ? `/${user._id}/digital-calendar` : '/digital-calendar';
  return '/todo';
};

// Guard Wrappers
const TodoRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <RouteSpinner />;
  if (!user) return <Navigate to="/login" replace />;
  const isMarketingStaff = isDigitalMarketing(user) || String(user?.department || '').trim().toLowerCase() === 'marketing';
  if (isMarketingStaff) {
    return <Navigate to={getDefaultHomeRoute(user)} replace />;
  }
  return children;
};

// Guard Wrappers
const PublicRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <RouteSpinner />;
  if (!user) return children;
  return <Navigate to={getDefaultHomeRoute(user)} replace />;
};

const DashboardRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <RouteSpinner />;
  if (!user) return <Navigate to="/login" replace />;
  return canViewDashboard(user) ? children : <Navigate to={getDefaultHomeRoute(user)} replace />;
};

const AdminRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <RouteSpinner />;
  const isAdmin = user?.role === 'admin' || user?.role === 'manager' || isCEO(user) || isHR(user);
  return isAdmin ? children : <Navigate to={getDefaultHomeRoute(user)} replace />;
};

const AdminOnlyRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <RouteSpinner />;
  const isStrictAdmin = user?.role === 'admin' || isCEO(user) || isHR(user);
  return isStrictAdmin ? children : <Navigate to={getDefaultHomeRoute(user)} replace />;
};

// Lead Bin: admins, CEO and managers (matches the server's manager/admin rule).
const LeadBinRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <RouteSpinner />;
  const ok = ['admin', 'superadmin', 'manager'].includes(user?.role) || isCEO(user);
  return ok ? children : <Navigate to={getDefaultHomeRoute(user)} replace />;
};

const StaffRestrictedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <RouteSpinner />;
  if (!user) return <Navigate to="/login" replace />;
  if (isLimitedStaff(user) && !user?.isHead) {
    return <Navigate to={getDefaultHomeRoute(user)} replace />;
  }
  return children;
};

const MetaLeadsRoute = ({ children }) => {
  const { user, loading, metaLeadAssignment } = useAuth();
  if (loading) return <RouteSpinner />;
  const isAllowed = isCEO(user) || isHR(user) || isCounsellor(user) || isTelecaller(user) || canAccessMarketingLeads(user, metaLeadAssignment) || user?.role === 'admin' || user?.role === 'manager' || metaLeadAssignment?.hasAccess || Boolean(user?.isHead);
  if (isAllowed) {
    return children;
  }
  return <Navigate to={getDefaultHomeRoute(user)} replace />;
};

const BlastRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <RouteSpinner />;
  if (!user) return <Navigate to="/login" replace />;
  return canAccessEmailBlast(user) ? children : <Navigate to={getDefaultHomeRoute(user)} replace />;
};

const CallRecordingsRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <RouteSpinner />;
  if (!user) return <Navigate to="/login" replace />;
  return canViewCallRecordings(user) ? children : <Navigate to={getDefaultHomeRoute(user)} replace />;
};

const DigitalCalendarRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <RouteSpinner />;
  if (!user) return <Navigate to="/login" replace />;
  return canAccessDigitalCalendar(user) ? children : <Navigate to={getDefaultHomeRoute(user)} replace />;
};

const DailyActivityRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <RouteSpinner />;
  if (!user) return <Navigate to="/login" replace />;
  return canAccessDailyActivity(user) ? children : <Navigate to={getDefaultHomeRoute(user)} replace />;
};

const DailyActivityScheduleRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <RouteSpinner />;
  if (!user) return <Navigate to="/login" replace />;
  return children;
};

const RootRedirect = () => {
  const { user, loading } = useAuth();
  if (loading) return <RouteSpinner />;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={getDefaultHomeRoute(user)} replace />;
};

export function AppRoutes() {
  return (
    <Routes>
      {/* Public Pages */}
      <Route path="/" element={<Landing />} />
      <Route path="/logo" element={<Navigate to="/" replace />} />
      <Route path="/landing" element={<Landing />} />

      {/* Auth Pages */}
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
        {/* Public sign-up is disabled: all employee accounts are provisioned by an Admin */}
        <Route path="/signup" element={<Navigate to="/login" replace />} />
        <Route path="/sign-up" element={<Navigate to="/login" replace />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/verify-account" element={<VerifyAccount />} />
      </Route>

      {/* Protected CRM Application Shell */}
      <Route element={<ProtectedRoute><ShellLayout /></ProtectedRoute>}>
        <Route path="dashboard" element={<DashboardRoute><Dashboard /></DashboardRoute>} />
        <Route path="billing" element={<AdminRoute><Billing /></AdminRoute>} />
        
        {/* Digital Calendar & Info Module Routes */}
        <Route path="digital-calendar" element={<DigitalCalendarRoute><DigitalCalendar /></DigitalCalendarRoute>} />
        <Route path="info/digital-calendar" element={<DigitalCalendarRoute><DigitalCalendar /></DigitalCalendarRoute>} />
        <Route path="marketing/digital-calendar" element={<DigitalCalendarRoute><DigitalCalendar /></DigitalCalendarRoute>} />
        <Route path=":userId/digital-calendar" element={<DigitalCalendarRoute><DigitalCalendar /></DigitalCalendarRoute>} />
        <Route path="leads" element={<StaffRestrictedRoute><AllLeads /></StaffRestrictedRoute>} />
        <Route path="all-leads" element={<StaffRestrictedRoute><AllLeads /></StaffRestrictedRoute>} />
        <Route path="leads/bin" element={<LeadBinRoute><LeadBin /></LeadBinRoute>} />
        <Route path="leads/new" element={<StaffRestrictedRoute><AddLead /></StaffRestrictedRoute>} />
        <Route path="leads/:id" element={<StaffRestrictedRoute><LeadProfile /></StaffRestrictedRoute>} />
        <Route path="leads/:id/edit" element={<StaffRestrictedRoute><AddLead /></StaffRestrictedRoute>} />
        <Route path="campaigns" element={<StaffRestrictedRoute><Campaigns /></StaffRestrictedRoute>} />
        <Route path="campaigns/:id" element={<StaffRestrictedRoute><CampaignDetail /></StaffRestrictedRoute>} />
        <Route path="meta-leads" element={<MetaLeadsRoute><MetaLeads /></MetaLeadsRoute>} />
        <Route path="marketing/meta-leads" element={<MetaLeadsRoute><MetaLeads /></MetaLeadsRoute>} />
        <Route path="ai-calling" element={<MetaLeadsRoute><AICallingComingSoon /></MetaLeadsRoute>} />
        <Route path="leaderboard" element={<AdminOnlyRoute><Leaderboard /></AdminOnlyRoute>} />
        <Route path="reports" element={<AdminOnlyRoute><Reports /></AdminOnlyRoute>} />
        <Route path="contacts" element={<StaffRestrictedRoute><Contacts /></StaffRestrictedRoute>} />
        <Route path="demo-bookings" element={<AdminOnlyRoute><DemoBookings /></AdminOnlyRoute>} />
        <Route path="marketing/demo-bookings" element={<AdminOnlyRoute><DemoBookings /></AdminOnlyRoute>} />
        <Route path="demos" element={<Navigate to="/demo-bookings" replace />} />
        <Route path="client-demos" element={<Navigate to="/demo-bookings" replace />} />
        <Route path="contact" element={<Navigate to="/contacts" replace />} />
        <Route path="whatsapp-campaigns" element={<Navigate to="/contacts" replace />} />
        <Route path="whatsapp-campaign" element={<Navigate to="/contacts" replace />} />
        <Route path="whatsapp-blast" element={<StaffRestrictedRoute><WhatsappBlast /></StaffRestrictedRoute>} />
        <Route path="whatsapp" element={<StaffRestrictedRoute><WhatsApp /></StaffRestrictedRoute>} />
        <Route path="bulk-import" element={<StaffRestrictedRoute><BulkImport /></StaffRestrictedRoute>} />
        <Route path="add-lead" element={<StaffRestrictedRoute><AddLead /></StaffRestrictedRoute>} />

        {/* Todo List (Tasks & Followups replaced with Todo) */}
        <Route path="tasks" element={<Navigate to="/todo" replace />} />
        <Route path="task" element={<Navigate to="/todo" replace />} />
        <Route path="todo" element={<TodoRoute><Tasks /></TodoRoute>} />
        <Route path="todos" element={<TodoRoute><Tasks /></TodoRoute>} />
        <Route path="follow-ups" element={<Navigate to="/todo" replace />} />
        <Route path="followups" element={<Navigate to="/todo" replace />} />
        <Route path=":userId/tasks" element={<Navigate to="/todo" replace />} />
        <Route path=":userId/task" element={<Navigate to="/todo" replace />} />
        <Route path=":userId/todo" element={<TodoRoute><Tasks /></TodoRoute>} />
        <Route path=":userId/todos" element={<TodoRoute><Tasks /></TodoRoute>} />
        <Route path=":userId/follow-ups" element={<Navigate to="/todo" replace />} />
        <Route path=":userId/followups" element={<Navigate to="/todo" replace />} />
        <Route path="daily-activity" element={<Navigate to="/todo" replace />} />
        <Route path="daily-activities" element={<Navigate to="/todo" replace />} />
        <Route path=":userId/daily-activity" element={<Navigate to="/todo" replace />} />
        <Route path=":userId/daily-activities" element={<Navigate to="/todo" replace />} />

        {/* Finance Module Routes */}
        <Route path="offer-letter" element={<AdminRoute><OfferLetter /></AdminRoute>} />
        <Route path="payslips" element={<AdminRoute><Payslip /></AdminRoute>} />
        <Route path="payslip" element={<Navigate to="/payslips" replace />} />
        <Route path="quotation" element={<AdminRoute><Quotation /></AdminRoute>} />
        <Route path="invoice" element={<AdminRoute><Invoice /></AdminRoute>} />
        <Route path="invoices" element={<Navigate to="/invoice" replace />} />
        <Route path="b2b-quotation" element={<AdminRoute><B2BQuotation /></AdminRoute>} />
        <Route path="b2b-quotations" element={<Navigate to="/b2b-quotation" replace />} />
        <Route path="b2b-invoice" element={<AdminRoute><B2BInvoice /></AdminRoute>} />
        <Route path="b2b-invoices" element={<Navigate to="/b2b-invoice" replace />} />
        <Route path="fee-receipt" element={<AdminRoute><FeeReceipt /></AdminRoute>} />
        <Route path="fee-receipts" element={<Navigate to="/fee-receipt" replace />} />
        <Route path="feereceipt" element={<Navigate to="/fee-receipt" replace />} />
        <Route path="experience-letter" element={<AdminRoute><ExperienceLetter /></AdminRoute>} />
        <Route path="experience-letters" element={<Navigate to="/experience-letter" replace />} />
        <Route path="relieving-letter" element={<AdminRoute><RelievingLetter /></AdminRoute>} />
        <Route path="relieving-letters" element={<Navigate to="/relieving-letter" replace />} />
        <Route path="internship-letter" element={<AdminRoute><InternshipLetter /></AdminRoute>} />
        <Route path="internship-letters" element={<Navigate to="/internship-letter" replace />} />
        <Route path="internship-offer-letter" element={<AdminRoute><InternshipOfferLetter /></AdminRoute>} />
        <Route path="internship-offer-letters" element={<Navigate to="/internship-offer-letter" replace />} />

        {/* Management Module Routes */}
        <Route path="performance" element={<AdminOnlyRoute><PerformanceDashboard /></AdminOnlyRoute>} />
        <Route path="admin/performance" element={<AdminOnlyRoute><PerformanceDashboard /></AdminOnlyRoute>} />
        <Route path=":userId/performance" element={<AdminOnlyRoute><PerformanceDashboard /></AdminOnlyRoute>} />
        <Route path="admin/employee-tracking" element={<AdminOnlyRoute><LiveEmployeeTracking /></AdminOnlyRoute>} />
        <Route path="employee-tracking" element={<AdminOnlyRoute><LiveEmployeeTracking /></AdminOnlyRoute>} />
        <Route path="admin/departments" element={<AdminOnlyRoute><Departments /></AdminOnlyRoute>} />
        <Route path="departments" element={<Navigate to="/admin/departments" replace />} />
        <Route path="admin/attendance-records" element={<AttendanceRecords />} />
        <Route path="attendance-records" element={<AttendanceRecords />} />
        <Route path=":userId/attendance-records" element={<AttendanceRecords />} />
        <Route path="management/digital-calendar" element={<DigitalCalendarRoute><DigitalCalendar /></DigitalCalendarRoute>} />
        <Route path="admin/digital-calendar" element={<DigitalCalendarRoute><DigitalCalendar /></DigitalCalendarRoute>} />

        {/* Daily Activity Schedule Module Routes */}
        <Route path="daily-activity-schedule" element={<DailyActivityScheduleRoute><DailyActivitySchedule /></DailyActivityScheduleRoute>} />
        <Route path="activity-schedule" element={<DailyActivityScheduleRoute><DailyActivitySchedule /></DailyActivityScheduleRoute>} />
        <Route path=":userId/activity-schedule" element={<DailyActivityScheduleRoute><DailyActivitySchedule /></DailyActivityScheduleRoute>} />
        <Route path=":userId/daily-activity-schedule" element={<DailyActivityScheduleRoute><DailyActivitySchedule /></DailyActivityScheduleRoute>} />

        {/* Communication Module Routes */}
        <Route path="email" element={<EmailCRM />} />
        <Route path=":userId/email" element={<EmailCRM />} />
        <Route path="email-blast" element={<BlastRoute><BulkEmailBlast /></BlastRoute>} />
        <Route path="recordings" element={<CallRecordingsRoute><CallRecordings /></CallRecordingsRoute>} />
        <Route path="call-recordings" element={<CallRecordingsRoute><CallRecordings /></CallRecordingsRoute>} />
        <Route path="instagram" element={<InstagramCRM />} />
        <Route path="maps" element={<AdminOnlyRoute><MapsDashboard /></AdminOnlyRoute>} />

        {/* Developer Module Routes */}
        <Route path="integrations" element={<AdminOnlyRoute><Integrations /></AdminOnlyRoute>} />
        <Route path="integrations/setup/:type" element={<AdminOnlyRoute><IntegrationSetup /></AdminOnlyRoute>} />
        <Route path="integrations/:id" element={<AdminOnlyRoute><IntegrationDetail /></AdminOnlyRoute>} />
        <Route path="access-tokens" element={<AdminOnlyRoute><AccessTokens /></AdminOnlyRoute>} />
        <Route path="webhooks" element={<AdminOnlyRoute><Webhooks /></AdminOnlyRoute>} />
        <Route path="api-logs" element={<AdminOnlyRoute><ApiLogs /></AdminOnlyRoute>} />
        <Route path="system-logs" element={<AdminOnlyRoute><SystemLogs /></AdminOnlyRoute>} />

        {/* User & System Settings */}
        <Route path="profile" element={<Profile />} />
        <Route path="my-preferences" element={<MyPreferences />} />
        <Route path="fields" element={<AdminOnlyRoute><Fields /></AdminOnlyRoute>} />
        <Route path="custom-actions" element={<AdminOnlyRoute><CustomActions /></AdminOnlyRoute>} />
        <Route path="workspace-preferences" element={<AdminOnlyRoute><WorkspacePreferences /></AdminOnlyRoute>} />
        <Route path="permission-templates" element={<AdminOnlyRoute><PermissionTemplates /></AdminOnlyRoute>} />
      </Route>

      {/* Standalone Error Routes */}
      <Route path="/403" element={<Forbidden />} />
      <Route path="/500" element={<ServerError />} />

      {/* Fallback Catch-All */}
      <Route path="*" element={<RootRedirect />} />
    </Routes>
  );
}

export default AppRoutes;
