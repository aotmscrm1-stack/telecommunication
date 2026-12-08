import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import useBreakpoint from '../../hooks/useBreakpoint';
import { useSidebar } from '../../context/SidebarContext';
import { canAccessEmailBlast, canViewCallRecordings, canAccessDigitalCalendar, canAccessDailyActivity, isManager, isExecutive, isCounsellor, isTelecaller, canAccessMarketingLeads, isDigitalMarketing, canViewDashboard, isCEO, isSalesMarketing } from '../../utils/permissions';
import { SiGooglesheets } from 'react-icons/si';

const ACTIVE_BG = '#edf8f8';
const ACTIVE_COLOR = '#1d3557';
const ACTIVE_ICON = '#457b9d';
const HOVER_BG = '#f1faee';
const TEXT = '#1d3557';
const ICON_COLOR = '#457b9d';
const SECTION_COLOR = '#88b1cb';
const ACCENT = '#e63946';
const BORDER_COLOR = '#a8dadc';
const COLLAPSED_W = 48;
const EXPANDED_W = 210;

const Icons = {
  dashboard:    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>,
  blast:        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>,
  calls:        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.6 1.18h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9a16 16 0 0 0 6.29 6.29l1.42-1.42a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>,
  recordings:   <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>,
  tasks:        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>,
  leads:        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>,
  addLead:      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="16" y1="11" x2="22" y2="11"/></svg>,
  singleLead:   <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><line x1="19" y1="8" x2="19" y2="14"/><line x1="16" y1="11" x2="22" y2="11"/></svg>,
  upload:       <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>,
  integration:  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="3"/><path d="M12 1v4M12 19v4M4.22 4.22l2.83 2.83M16.95 16.95l2.83 2.83M1 12h4M19 12h4M4.22 19.78l2.83-2.83M16.95 7.05l2.83-2.83"/></svg>,
  campaigns:    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="3"/></svg>,
  metaLeads:    <SiGooglesheets size={18} style={{ color: '#0F9D58' }} />,
  activitySchedule: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1" ry="1"/><path d="M9 12h6"/><path d="M9 16h6"/></svg>,
  calendar:     <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>,
  templates:    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>,
  whatsapp:     <svg width="18" height="18" viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" stroke="currentColor"/></svg>,
  whatsappBlast: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/><polygon points="12 6 9.5 11 13 11 11.5 16 15 10 12 10 12 6" fill="currentColor" stroke="none"/></svg>,
  contactBook:   <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1-2.5-2.5Z"/><path d="M6 6h10"/><path d="M6 10h10"/><path d="M6 14h6"/></svg>,
  whatsappCampaign: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/><polyline points="10 9 14 12 10 15"/></svg>,
  email:        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg>,
  payslip:      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>,
  offerLetter:  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="m9 15 2 2 4-4"/></svg>,
  experienceLetter: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="8" r="6"/><path d="M15.5 12.5 17 22l-5-3-5 3 1.5-9.5"/></svg>,
  relievingLetter: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="m8 15 2 2 4-4"/><path d="M8 11h4"/></svg>,
  internshipLetter: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 10 12 5 2 10l10 5 10-5z"/><path d="M6 12v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5"/></svg>,
  internshipOffer: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><path d="M8 13h8"/><path d="M8 17h5"/></svg>,
  quotation:    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="10" y1="17" x2="8" y2="17"/></svg>,
  invoice:      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1-2-1z"/><line x1="16" y1="8" x2="8" y2="8"/><line x1="16" y1="12" x2="8" y2="12"/><line x1="11" y1="16" x2="8" y2="16"/></svg>,
  receipt:      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1-2-1z"/><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8"/><line x1="12" y1="6" x2="12" y2="8"/><line x1="12" y1="16" x2="12" y2="18"/></svg>,
  leaderboard:  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polyline points="18 20 18 10"/><polyline points="12 20 12 4"/><polyline points="6 20 6 14"/></svg>,
  reports:      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>,
  teamOps:      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>,
  staleLeads:   <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>,
  blocklist:    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/></svg>,
  users:        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><polyline points="16 11 18 13 22 9"/></svg>,
  callIq:       <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2l2.4 4.8L20 8l-4 3.6.9 5.4L12 14.8 7.1 17l.9-5.4L4 8l5.6-1.2z"/></svg>,
  aiCallReports: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="10" rx="2"/><circle cx="12" cy="5" r="2"/><line x1="12" y1="7" x2="12" y2="11"/><line x1="8" y1="16" x2="8" y2="16.01"/><line x1="16" y1="16" x2="16" y2="16.01"/></svg>,
  accessTokens: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/></svg>,
  integrations: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="3"/><path d="M12 1v4M12 19v4M4.22 4.22l2.83 2.83M16.95 16.95l2.83 2.83M1 12h4M19 12h4M4.22 19.78l2.83-2.83M16.95 7.05l2.83-2.83"/></svg>,
  mcp:          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>,
  liveTracking: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2a8 8 0 0 0-8 8c0 5.25 8 12 8 12s8-6.75 8-12a8 8 0 0 0-8-8z"/><circle cx="12" cy="10" r="3"/></svg>,
  maps:         <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" y1="3" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="21"/></svg>,
  attendanceRecords: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><path d="m9 16 2 2 4-4"/></svg>,
  chevronDown:  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"/></svg>,
  logout:       <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>,
};

export default function Sidebar() {
  const { user, logout, metaLeadAssignment } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const bp = useBreakpoint();
  const isMobile = bp === 'mobile';
  const isTablet = bp === 'tablet';
  const { mobileOpen, closeMobile } = useSidebar();
  const [hoverOpen, setHoverOpen] = useState(false);
  const isOpen = isMobile ? mobileOpen : hoverOpen;
  const [addLeadsOpen, setAddLeadsOpen] = useState(false);
  const [whatsappOpen, setWhatsappOpen] = useState(false);
  const [performanceOpen, setPerformanceOpen] = useState(false);

  const isMarketingStaff = isDigitalMarketing(user) || String(user?.department || '').trim().toLowerCase() === 'marketing' || String(user?.designation || '').trim().toLowerCase().includes('marketing');
  const isManagerStaff = (user?.role === 'manager' || isManager(user)) && !isMarketingStaff;
  const isSalesStaff = isSalesMarketing(user);
  const isAdmin = (user?.role === 'admin' || user?.role === 'superadmin' || isExecutive(user)) && !isManagerStaff;
  const canSeeMetaLeads = isAdmin || canAccessMarketingLeads(user) || isCounsellor(user) || Boolean(metaLeadAssignment?.hasAccess);

  const goTo = (path) => {
    navigate(path);
    if (isMobile) closeMobile();
  };

  const isActive = (path) => {
    if (path === '/leads') return location.pathname === '/leads';
    return location.pathname.startsWith(path);
  };

  const addLeadPaths = ['/leads/new', '/bulk-import'];
  const isAddLeadsActive = addLeadPaths.some(p => location.pathname.startsWith(p));
  const isWhatsAppActive = ['/contacts', '/whatsapp-blast', '/whatsapp'].some(p => location.pathname.startsWith(p));
  const isPerformanceActive = ['/leaderboard', '/reports'].some(p => location.pathname.startsWith(p));

  useEffect(() => {
    if (isAddLeadsActive) setAddLeadsOpen(true);
    if (isWhatsAppActive) setWhatsappOpen(true);
    if (isPerformanceActive) setPerformanceOpen(true);
  }, [location.pathname, isAddLeadsActive, isWhatsAppActive, isPerformanceActive]);

  const NavItem = ({ to, icon, label, iconColor, badge }) => {
    const active = isActive(to);
    return (
      <div
        onClick={() => goTo(to)}
        title={!isOpen ? label : ''}
        style={{
          display: 'flex', alignItems: 'center',
          gap: isOpen ? 10 : 0,
          padding: '0',
          height: 38,
          borderRadius: 8,
          cursor: 'pointer',
          margin: '1px 5px',
          background: active ? ACTIVE_BG : 'transparent',
          color: active ? ACTIVE_COLOR : TEXT,
          fontWeight: active ? 600 : 400,
          fontSize: 13,
          transition: 'background 0.15s',
          borderLeft: active ? `3px solid ${ACCENT}` : '3px solid transparent',
          overflow: 'hidden',
          whiteSpace: 'nowrap',
        }}
        onMouseEnter={e => { if (!active) e.currentTarget.style.background = HOVER_BG; }}
        onMouseLeave={e => { if (!active) e.currentTarget.style.background = 'transparent'; }}
      >
        <span style={{
          width: COLLAPSED_W - 10,
          minWidth: COLLAPSED_W - 10,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: active ? ACTIVE_ICON : (iconColor || ICON_COLOR),
        }}>{icon}</span>
        {isOpen && <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis' }}>{label}</span>}
        {isOpen && badge && (
          <span style={{ marginRight: 8, background: ACCENT, color: '#fff', borderRadius: 10, fontSize: 10, padding: '1px 6px', fontWeight: 700 }}>{badge}</span>
        )}
      </div>
    );
  };

  const SectionLabel = ({ text }) => isOpen ? (
    <div style={{ fontSize: 10, fontWeight: 700, color: SECTION_COLOR, textTransform: 'uppercase', letterSpacing: '0.1em', padding: '10px 14px 4px', marginTop: 4 }}>
      {text}
    </div>
  ) : (
    <div style={{ height: 1, background: BORDER_COLOR, margin: '8px 10px 4px' }} />
  );

  const ExpandGroup = ({ icon, label, isActiveGroup, open, setOpen, children }) => (
    <div style={{ margin: '1px 5px' }}>
      <div
        onClick={() => (isOpen || isMobile) && setOpen(o => !o)}
        title={!isOpen ? label : ''}
        style={{
          display: 'flex', alignItems: 'center',
          height: 38,
          borderRadius: 8, cursor: 'pointer',
          background: isActiveGroup ? ACTIVE_BG : 'transparent',
          color: isActiveGroup ? ACTIVE_COLOR : TEXT,
          fontWeight: isActiveGroup ? 600 : 400,
          fontSize: 13, transition: 'background 0.15s',
          borderLeft: isActiveGroup ? `3px solid ${ACCENT}` : '3px solid transparent',
          overflow: 'hidden', whiteSpace: 'nowrap',
        }}
        onMouseEnter={e => { if (!isActiveGroup) e.currentTarget.style.background = HOVER_BG; }}
        onMouseLeave={e => { if (!isActiveGroup) e.currentTarget.style.background = 'transparent'; }}
      >
        <span style={{
          width: COLLAPSED_W - 10, minWidth: COLLAPSED_W - 10,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: isActiveGroup ? ACTIVE_ICON : ICON_COLOR,
        }}>{icon}</span>
        {isOpen && <span style={{ flex: 1 }}>{label}</span>}
        {isOpen && <span style={{ color: SECTION_COLOR, marginRight: 10, transform: open ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}>{Icons.chevronDown}</span>}
      </div>
      {isOpen && open && (
        <div style={{ marginLeft: 20, borderLeft: `2px solid ${BORDER_COLOR}`, marginTop: 2, marginBottom: 2 }}>
          {children}
        </div>
      )}
    </div>
  );

  const SubItem = ({ to, icon, label }) => {
    const active = location.pathname === to || (location.pathname.startsWith(to) && to.length > 1);
    return (
      <div
        onClick={() => goTo(to)}
        style={{
          display: 'flex', alignItems: 'center', gap: 8,
          padding: '6px 10px', borderRadius: 6, cursor: 'pointer', margin: '1px 4px',
          background: active ? ACTIVE_BG : 'transparent',
          color: active ? ACTIVE_COLOR : ICON_COLOR,
          fontWeight: active ? 600 : 400,
          fontSize: 12.5, transition: 'background 0.15s',
          whiteSpace: 'nowrap', overflow: 'hidden',
        }}
        onMouseEnter={e => { if (!active) e.currentTarget.style.background = HOVER_BG; }}
        onMouseLeave={e => { if (!active) e.currentTarget.style.background = 'transparent'; }}
      >
        <span style={{ color: active ? ACTIVE_ICON : '#9ca3af', flexShrink: 0 }}>{icon}</span>
        {label}
      </div>
    );
  };

  const topOffset = isMobile ? 56 : 64;

  return (
    <>
      {isMobile && mobileOpen && (
        <div
          onClick={closeMobile}
          style={{ position: 'fixed', top: topOffset, left: 0, right: 0, bottom: 0, background: 'rgba(15,23,42,0.45)', zIndex: 98 }}
        />
      )}
      <div
        onMouseEnter={() => { if (!isMobile) setHoverOpen(true); }}
        onMouseLeave={() => { if (!isMobile) setHoverOpen(false); }}
        style={{
          position: 'fixed', top: topOffset, left: 0, bottom: 0,
          width: isMobile ? EXPANDED_W : (isOpen ? EXPANDED_W : COLLAPSED_W),
          zIndex: 99,
          transform: isMobile ? (mobileOpen ? 'translateX(0)' : 'translateX(-100%)') : 'none',
          transition: isMobile ? 'transform 0.25s cubic-bezier(0.4,0,0.2,1)' : 'width 0.22s cubic-bezier(0.4,0,0.2,1)',
        }}
      >
      <div style={{
        position: 'absolute', top: 0, left: 0, bottom: 0,
        width: isMobile ? EXPANDED_W : (isOpen ? EXPANDED_W : COLLAPSED_W),
        background: '#ffffff',
        borderRight: `1px solid ${BORDER_COLOR}`,
        display: 'flex', flexDirection: 'column',
        overflowY: 'auto', overflowX: 'hidden',
        boxShadow: isOpen ? '4px 0 20px rgba(2,132,199,0.10)' : 'none',
        transition: 'width 0.22s cubic-bezier(0.4,0,0.2,1), box-shadow 0.22s',
      }}>
        <div style={{ flex: 1, paddingTop: 6 }}>
          {isSalesStaff ? (
            <>
              <NavItem to="/todo" icon={Icons.tasks} label="TODO List" />

              <SectionLabel text="My Workspace" />
              <NavItem to={user?._id ? `/${user._id}/email` : "/email"} icon={Icons.email} label="Email CRM" iconColor="#ea4335" />
              <NavItem to={user?._id ? `/${user._id}/attendance-records` : "/attendance-records"} icon={Icons.attendanceRecords} label="Attendance" iconColor="#10b981" />
              <NavItem to={user?._id ? `/${user._id}/activity-schedule` : "/activity-schedule"} icon={Icons.activitySchedule} label="Activity Schedule" iconColor="#0284c7" />
            </>
          ) : isTelecaller(user) ? (
            <>
              <NavItem to="/todo" icon={Icons.tasks} label="TODO List" />

              <SectionLabel text="Overall Marketing" />
              <ExpandGroup
                icon={Icons.addLead} label="Leads"
                isActiveGroup={isAddLeadsActive} open={addLeadsOpen} setOpen={setAddLeadsOpen}
              >
                <SubItem to="/leads/new"   icon={Icons.singleLead} label="Add Leads" />
                <SubItem to="/leads"       icon={Icons.leads}      label="All Leads" />
                <SubItem to="/campaigns"   icon={Icons.campaigns}  label="Campaigns" />
              </ExpandGroup>

              <ExpandGroup
                icon={Icons.whatsapp} label="WhatsApp"
                isActiveGroup={isWhatsAppActive} open={whatsappOpen} setOpen={setWhatsappOpen}
              >
                <SubItem to="/contacts"       icon={Icons.contactBook}   label="Contact" />
                <SubItem to="/whatsapp-blast" icon={Icons.whatsappBlast} label="WhatsApp Blast" />
                <SubItem to="/whatsapp"       icon={Icons.whatsapp}      label="WhatsApp" />
              </ExpandGroup>

              <NavItem to="/meta-leads" icon={Icons.metaLeads} label="Meta Leads" iconColor="#0284c7" />

              {(user?.role === 'admin' || user?.role === 'superadmin' || isCEO(user)) && (
                <ExpandGroup
                  icon={Icons.leaderboard} label="Performance"
                  isActiveGroup={isPerformanceActive} open={performanceOpen} setOpen={setPerformanceOpen}
                >
                  <SubItem to="/leaderboard" icon={Icons.leaderboard} label="Leaderboard" />
                  <SubItem to="/reports"     icon={Icons.reports}     label="Report" />
                </ExpandGroup>
              )}

              <SectionLabel text="My Workspace" />
              <NavItem to={user?._id ? `/${user._id}/attendance-records` : "/attendance-records"} icon={Icons.attendanceRecords} label="Attendance" iconColor="#10b981" />
              <NavItem to={user?._id ? `/${user._id}/email` : "/email"} icon={Icons.email} label="Email CRM" iconColor="#ea4335" />
              <NavItem to={user?._id ? `/${user._id}/activity-schedule` : "/activity-schedule"} icon={Icons.activitySchedule} label="Activity Schedule" iconColor="#0284c7" />
            </>
          ) : isManagerStaff ? (
            <>
              <NavItem to="/todo" icon={Icons.tasks} label="TODO List" />

              <SectionLabel text="Marketing" />
              <ExpandGroup
                icon={Icons.addLead} label="Leads"
                isActiveGroup={isAddLeadsActive} open={addLeadsOpen} setOpen={setAddLeadsOpen}
              >
                <SubItem to="/leads/new"   icon={Icons.singleLead} label="Add Leads" />
                <SubItem to="/leads"       icon={Icons.leads}      label="All Leads" />
                <SubItem to="/campaigns"   icon={Icons.campaigns}  label="Campaigns" />
              </ExpandGroup>

              <ExpandGroup
                icon={Icons.whatsapp} label="WhatsApp"
                isActiveGroup={isWhatsAppActive} open={whatsappOpen} setOpen={setWhatsappOpen}
              >
                <SubItem to="/contacts"       icon={Icons.contactBook}   label="Contact" />
                <SubItem to="/whatsapp-blast" icon={Icons.whatsappBlast} label="WhatsApp Blast" />
                <SubItem to="/whatsapp"       icon={Icons.whatsapp}      label="WhatsApp" />
              </ExpandGroup>

              <NavItem to="/meta-leads" icon={Icons.metaLeads} label="Meta Leads" iconColor="#0284c7" />

              <SectionLabel text="Finance" />
              <NavItem to="/offer-letter"     icon={Icons.offerLetter} label="Offer letter" iconColor="#3b82f6" />
              <NavItem to="/experience-letter" icon={Icons.experienceLetter} label="Experience letter" iconColor="#0284c7" />
              <NavItem to="/relieving-letter"  icon={Icons.relievingLetter}  label="Relieving letter"  iconColor="#6366f1" />
              <NavItem to="/internship-letter" icon={Icons.internshipLetter} label="Internship completion letter" iconColor="#047857" />
              <NavItem to="/internship-offer-letter" icon={Icons.internshipOffer} label="Internship offer letter" iconColor="#0d9488" />
              <NavItem to="/payslips"         icon={Icons.payslip}     label="Payslip"      iconColor="#6366f1" />
              <NavItem to="/quotation"        icon={Icons.quotation}   label="Quotation"    iconColor="#f59e0b" />
              <NavItem to="/invoice"          icon={Icons.invoice}     label="Invoice"      iconColor="#059669" />
              <NavItem to="/b2b-quotation"    icon={Icons.quotation}   label="B2B Quotation" iconColor="#7c3aed" />
              <NavItem to="/b2b-invoice"      icon={Icons.invoice}     label="B2B Invoice"   iconColor="#0891b2" />
              <NavItem to="/fee-receipt"      icon={Icons.receipt}     label="Fee Receipt"  iconColor="#8b5cf6" />

              <SectionLabel text="Management" />
              <NavItem to="/daily-activity-schedule" icon={Icons.activitySchedule} label="Daily Activity Schedule" iconColor="#0284c7" />
              <NavItem to={user?._id ? `/${user._id}/attendance-records` : "/attendance-records"} icon={Icons.attendanceRecords} label="Attendance Records" iconColor="#10b981" />
              <NavItem to="/recordings"  icon={Icons.recordings}  label="Call Recordings" iconColor="#0284c7" />
              <NavItem to={user?._id ? `/${user._id}/email` : "/email"} icon={Icons.email} label="Email CRM" iconColor="#ea4335" />
            </>
          ) : (
            <>
              {canViewDashboard(user) && (
                <NavItem to="/dashboard"     icon={Icons.dashboard}   label="Dashboard" />
              )}
              <NavItem to="/leads"         icon={Icons.leads}       label="All Leads" />
              <NavItem to="/daily-activity-schedule" icon={Icons.activitySchedule} label="Daily Activity Schedule" iconColor="#0284c7" />
              {!isMarketingStaff && (
                <NavItem to="/todo" icon={Icons.tasks} label="TODO List" />
              )}
              {canViewCallRecordings(user) && (
                <NavItem to="/recordings"  icon={Icons.recordings}  label="Call Recordings" iconColor="#0284c7" />
              )}
              {canAccessDigitalCalendar(user) && (
                <NavItem to="/digital-calendar" icon={Icons.calendar} label="Digital Calendar" iconColor="#f97316" />
              )}
              {canSeeMetaLeads && !isAdmin && (
                <NavItem to="/meta-leads" icon={Icons.metaLeads} label="Meta Leads" iconColor="#0284c7" />
              )}

              {isAdmin && (
                <>
                  <SectionLabel text="Marketing & Campaigns" />

                  {/* 1. Leads */}
                  <ExpandGroup
                    icon={Icons.addLead} label="Add Leads"
                    isActiveGroup={isAddLeadsActive} open={addLeadsOpen} setOpen={setAddLeadsOpen}
                  >
                    <SubItem to="/leads/new"   icon={Icons.singleLead} label="Add Single Lead" />
                    <SubItem to="/bulk-import" icon={Icons.upload}     label="Add From Excel" />
                    <SubItem to="/integrations" icon={Icons.integration} label="Add From Integration" />
                  </ExpandGroup>
                  <NavItem to="/campaigns"        icon={Icons.campaigns}   label="Campaigns" />

                  {/* 2. WhatsApp */}
                  <NavItem to="/contacts" icon={Icons.contactBook} label="Contact" iconColor="#3b82f6" />
                  <NavItem to="/whatsapp-blast"   icon={Icons.whatsappBlast} label="WhatsApp Blast" iconColor="#25D366" />
                  <NavItem to="/whatsapp"         icon={Icons.whatsapp}    label="WhatsApp" iconColor="#25D366" />

                  {/* 3. Meta Leads */}
                  <NavItem to="/meta-leads"       icon={Icons.metaLeads}   label="Meta Leads" iconColor="#0284c7" />

                  {/* 4. Performance (Strictly Admin Only) */}
                  {(user?.role === 'admin' || user?.role === 'superadmin' || isCEO(user)) && (
                    <>
                      <NavItem to="/leaderboard"      icon={Icons.leaderboard} label="Leaderboard" />
                      <NavItem to="/reports"          icon={Icons.reports}     label="Reports" />
                    </>
                  )}
                  <NavItem to="/message-templates" icon={Icons.templates}  label="Message Templates" />

                  <SectionLabel text="Finance & Documents" />
                  <NavItem to="/offer-letter"     icon={Icons.offerLetter} label="Offer letter" iconColor="#3b82f6" />
                  <NavItem to="/experience-letter" icon={Icons.experienceLetter} label="Experience letter" iconColor="#0284c7" />
                  <NavItem to="/relieving-letter"  icon={Icons.relievingLetter}  label="Relieving letter"  iconColor="#6366f1" />
                  <NavItem to="/internship-letter" icon={Icons.internshipLetter} label="Internship completion letter" iconColor="#047857" />
                  <NavItem to="/internship-offer-letter" icon={Icons.internshipOffer} label="Internship offer letter" iconColor="#0d9488" />
                  <NavItem to="/payslips"         icon={Icons.payslip}     label="Payslip"      iconColor="#6366f1" />
                  <NavItem to="/quotation"        icon={Icons.quotation}   label="Quotation"    iconColor="#f59e0b" />
                  <NavItem to="/invoice"          icon={Icons.invoice}     label="Invoice"      iconColor="#059669" />
                  <NavItem to="/b2b-quotation"    icon={Icons.quotation}   label="B2B Quotation" iconColor="#7c3aed" />
                  <NavItem to="/b2b-invoice"      icon={Icons.invoice}     label="B2B Invoice"   iconColor="#0891b2" />
                  <NavItem to="/fee-receipt"      icon={Icons.receipt}     label="Fee Receipt"  iconColor="#8b5cf6" />

                  <SectionLabel text="Management" />
                  {(user?.role === 'admin' || user?.role === 'manager' || isManager(user)) && (
                    <NavItem to={user?._id ? `/${user._id}/attendance-records` : "/attendance-records"} icon={Icons.attendanceRecords} label="Attendance Records" iconColor="#10b981" />
                  )}
                  {user?.role === 'admin' && (
                    <NavItem to="/admin/employee-tracking" icon={Icons.liveTracking} label="Live Employee Tracking" iconColor="#0284c7" />
                  )}
                  <NavItem to="/maps"            icon={Icons.maps}       label="Interactive Maps" iconColor="#6366f1" />
                  <NavItem to={user?._id ? `/${user._id}/email` : "/email"} icon={Icons.email} label="Email CRM" iconColor="#ea4335" />
              <NavItem to={user?._id ? `/${user._id}/activity-schedule` : "/activity-schedule"} icon={Icons.activitySchedule} label="Activity Schedule" iconColor="#0284c7" />
                  {canAccessEmailBlast(user) && (
                    <NavItem to="/email-blast"   icon={Icons.blast}      label="Email Blast" iconColor="#2563eb" badge="n8n" />
                  )}
                  <NavItem to="/team-operations" icon={Icons.teamOps}    label="Team Operations" />
                  <NavItem to="/stale-leads"     icon={Icons.staleLeads} label="Idle Leads" />
                  <NavItem to="/users"           icon={Icons.users}      label="Users" />

                  <SectionLabel text="Developer" />
                  <NavItem to="/access-tokens"  icon={Icons.accessTokens} label="Access Tokens" />
                  <NavItem to="/integrations"   icon={Icons.integrations} label="Integrations" />
                </>
              )}
            </>
          )}
        </div>

        <div style={{ borderTop: `1px solid ${BORDER_COLOR}`, padding: '6px 5px 10px' }}>
          <div
            onClick={() => { logout(); if (isMobile) closeMobile(); }}
            title={!isOpen ? 'Logout' : ''}
            style={{
              display: 'flex', alignItems: 'center',
              height: 38, borderRadius: 8, cursor: 'pointer',
              color: '#ef4444', fontSize: 13, fontWeight: 500,
              transition: 'background 0.15s', overflow: 'hidden', whiteSpace: 'nowrap',
            }}
            onMouseEnter={e => e.currentTarget.style.background = '#fee2e2'}
            onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
          >
            <span style={{ width: COLLAPSED_W - 10, minWidth: COLLAPSED_W - 10, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{Icons.logout}</span>
            {isOpen && <span>Logout</span>}
          </div>
          {isOpen && <div style={{ fontSize: 9, color: '#d1d5db', textAlign: 'center', marginTop: 4 }}>v189.1</div>}
        </div>
      </div>
      </div>
    </>
  );
}