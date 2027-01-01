// src/App.js - Complete with Full-Page Route Override + All Document Management Components

console.log('🔴 App component is rendering');

import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Route, Switch, Redirect, Link, useLocation } from 'react-router-dom';
import { I18nextProvider, useTranslation } from 'react-i18next';
import i18n from './i18n';
import MainLayout from './Layouts/MainLayout';
import DashboardLayout from './Layouts/DashboardLayout';
import { NotificationProvider } from './context/NotificationContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import { AdminProvider } from './context/AdminContext';
import ProtectedRoute from './components/ProtectedRoute';
import ConsentGate, { AiWarningBar } from './components/ConsentGate';
import { track } from './services/tracker';
import { syncLanguage } from './services/languageSync';
import ResponsiveWrapper from './components/ResponsiveWrapper';

// Import the HSE Industry API Service

// ✅ ADD NEW COMPONENTS

// ✅ ADD COMPANY SETUP AND RESUME REGISTRATION

// Public Pages
import HomePage from './pages/HomePage';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import BillingBanner from './components/BillingBanner';
import AdminMfaBanner from './components/account/AdminMfaBanner';

// ✅ SEO marketing pages (solutions, industries, compliance guides, trust, demo)
import { marketingRoutes } from './pages/marketing/marketingRoutes';
import AdPage from './pages/marketing/AdPage';
import { AD_PAGES, adPath } from './data/adPages';
import './pages/marketing/marketing.css';
// Dashboard Pages - Role Based

// User Profile & Settings

// ✅ ADD ENVIRONMENTAL AI SERVICE IMPORT

// Risk Assessment

// AI Services

// Industry-specific API services

// Module Management Pages

// NEW: Industry-Specific HSE Pages
import UpgradeModal from './components/UpgradeModal';

// ✅ KEPT: Valid imports

// ============================================================
// ✅ SAFETY FEATURE COMPONENT IMPORTS
// ============================================================




// ============================================================
// ✅ SAFETY DASHBOARD PAGES (Lazy)
// ============================================================

// Existing Protected Routes

// ============================================================
// DOCUMENT MANAGEMENT IMPORTS
// ============================================================

// ============================================================
// ✅ NEW: PDF EDITOR IMPORTS (Ribbon + PDF Viewer + Panels)
// ============================================================
import './components/editor/EditorRibbon.css';

// AI Components
// dark-mode.css is intentionally NOT imported: it darkened page backgrounds while antd
// components stayed light, making text unreadable. The app uses one light theme.
import './styles/main.css';
import './pages/safetyproDashboard.css';
import './pages/PerformanceDashboard.css';
import './App.css';

// ============================================================
// Pages load on demand (keeps the first download small).
// lazyPage: if a page file is missing because a new version was deployed while this tab was open,
// reload once to get the new version instead of showing a broken page.
// ============================================================
const lazyPage = (load) => React.lazy(() => load().then((m) => {
  try { sessionStorage.removeItem('chunk-reload'); } catch (e) { /* ignore */ }
  return m;
}).catch((err) => {
  let reloaded = false;
  try { reloaded = sessionStorage.getItem('chunk-reload') === '1'; } catch (e) { /* ignore */ }
  if (!reloaded) {
    try { sessionStorage.setItem('chunk-reload', '1'); } catch (e) { /* ignore */ }
    window.location.reload();
    return new Promise(() => {}); // wait for the reload
  }
  throw err;
}));

// Loaded only when their page opens (they used to sit in the main script that every visitor downloads).
const FirstAidPage = lazyPage(() => import('./pages/FirstAidPage'));
const PerformanceDashboard = lazyPage(() => import('./pages/PerformanceDashboard'));
const QualityManagement = lazyPage(() => import('./pages/Modules/QualityManagement'));
const PageThumbnailPanel = lazyPage(() => import('./components/documents/PageThumbnailPanel'));
const PDFFormPanel = lazyPage(() => import('./components/documents/PDFFormPanel'));
const PDFSignaturePlacer = lazyPage(() => import('./components/documents/PDFSignaturePlacer'));
const voicePart = (name) => lazyPage(() => import('./pages/voice/VoicePortal').then((m) => ({ default: m[name] })));
const VoiceHome = voicePart('VoiceHome');
const VoiceReport = voicePart('VoiceReport');
const VoiceTrack = voicePart('VoiceTrack');
const VoiceRewards = voicePart('VoiceRewards');

// One page crashing must not blank the whole app: show a message and keep the menu.
class PageErrorBoundary extends React.Component {
  constructor(props) { super(props); this.state = { failed: false }; }
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error) { console.error('Page error:', error); }
  componentDidUpdate(prev) { if (this.state.failed && prev.resetKey !== this.props.resetKey) this.setState({ failed: false }); }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div role="alert" style={{ maxWidth: 560, margin: '48px auto', padding: 24, background: '#fff', border: '1px solid #e3eaf2', borderRadius: 14, textAlign: 'center' }}>
        <h2 style={{ marginTop: 0, color: '#10263d' }}>This page could not be shown</h2>
        <p style={{ color: '#55697f' }}>Something in the data for this page was not what we expected. Your other pages still work.</p>
        <button type="button" onClick={() => window.location.reload()} style={{ height: 38, padding: '0 18px', border: 0, borderRadius: 10, background: '#1561c9', color: '#fff', fontWeight: 600, cursor: 'pointer' }}>Reload</button>
      </div>
    );
  }
}
const PageArea = ({ children }) => {
  const loc = useLocation();
  return <PageErrorBoundary resetKey={loc.pathname + loc.search}><React.Suspense fallback={<RouteLoading />}>{children}</React.Suspense></PageErrorBoundary>;
};

const RouteLoading = () => (
  <div role="status" aria-live="polite" style={{ minHeight: '40vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748b' }}>
    Loading…
  </div>
);

const PaymentCallbackPage = lazyPage(() => import('./pages/PaymentCallbackPage'));
const HelpCenterPage = lazyPage(() => import('./pages/HelpCenterPage'));
const EmbedToolPage = lazyPage(() => import('./pages/tools/EmbedToolPage'));
const HelpAssistant = lazyPage(() => import('./components/HelpAssistant'));
const SafetyProDashboard = lazyPage(() => import('./pages/safetyproDashboard'));
const CompanySetup = lazyPage(() => import('./pages/CompanySetup'));
const ResumeRegistration = lazyPage(() => import('./pages/ResumeRegistration'));
const ResetPasswordPage = lazyPage(() => import('./pages/ResetPasswordPage'));
const AccountStatusPage = lazyPage(() => import('./pages/AccountStatusPage'));
const GuardianConsentPage = lazyPage(() => import('./pages/GuardianConsentPage'));
const ReviewsPage = lazyPage(() => import('./pages/ReviewsPage'));
const AcceptInvitePage = lazyPage(() => import('./pages/AcceptInvitePage'));
const EmployeeLogin = lazyPage(() => import('./pages/EmployeeLogin'));
const FeaturesPage = lazyPage(() => import('./pages/FeaturesPage'));
const PricingPage = lazyPage(() => import('./pages/PricingPage'));
const TermsPolicy = lazyPage(() => import('./components/TermsPolicy'));
const ContactBrandInfo = lazyPage(() => import('./components/ContactBrandInfo'));
const ContactTeamPage = lazyPage(() => import('./pages/ContactTeamPage'));
const CommandCenter = lazyPage(() => import('./pages/CommandCenter'));
const InfoPage = lazyPage(() => import('./pages/InfoPage'));
const About = lazyPage(() => import('./pages/About'));
const AcceptTermsPage = lazyPage(() => import('./pages/AcceptTermsPage'));
const LibraryPage = lazyPage(() => import('./pages/library/LibraryPage'));
const LibraryDocPage = lazyPage(() => import('./pages/library/LibraryDocPage'));
const PracticeTestPage = lazyPage(() => import('./pages/library/PracticeTestPage'));
const EmployeeDashboard = lazyPage(() => import('./pages/Dashboard/EmployeeDashboard'));
const UserDashboard = lazyPage(() => import('./pages/Dashboard/UserDashboard'));
const AdminDashboard = lazyPage(() => import('./pages/Dashboard/AdminDashboard'));
const OccupationalHealthPage = lazyPage(() => import('./pages/Dashboard/OccupationalHealthPage'));
const ProfilePage = lazyPage(() => import('./pages/ProfilePage'));
const SettingsPage = lazyPage(() => import('./pages/SettingsPage'));
const RiskAssessmentPage = lazyPage(() => import('./pages/RiskAssessmentPage'));
const EnvironmentalCameraMonitoringPage = lazyPage(() => import('./pages/EnvironmentalCameraMonitoringPage'));
const AIServiceTab = lazyPage(() => import('./components/AI/AIServiceTab'));
const AIServicesPage = lazyPage(() => import('./pages/AIServicesPage'));
const MedicalNERPage = lazyPage(() => import('./pages/AIServices/MedicalNERPage'));
const SymptomAnalysisPage = lazyPage(() => import('./pages/AIServices/SymptomAnalysisPage'));
const DiseasePredictionPage = lazyPage(() => import('./pages/AIServices/DiseasePredictionPage'));
const LabAnalysisPage = lazyPage(() => import('./pages/AIServices/LabAnalysisPage'));
const RiskAssessmentAIPage = lazyPage(() => import('./pages/AIServices/RiskAssessmentAIPage'));
const SafetyDocumentAnalysisPage = lazyPage(() => import('./pages/AIServices/SafetyDocumentAnalysisPage'));
const VideoAnalysisPage = lazyPage(() => import('./pages/AIServices/VideoAnalysisPage'));
const EnvironmentalAnalysisPage = lazyPage(() => import('./pages/AIServices/EnvironmentalAnalysisPage'));
const AIMedicalAnalysisTab = lazyPage(() => import('./pages/AIMedicalAnalysisTab'));
const HospitalMoved = lazyPage(() => import('./pages/HospitalMoved'));
const HSEManagement = lazyPage(() => import('./pages/Modules/HSEManagement'));
const EnvironmentalManagement = lazyPage(() => import('./pages/Modules/EnvironmentalManagement'));
const SupplyChainManagement = lazyPage(() => import('./pages/Modules/SupplyChainManagement'));
const IndustryHSEDashboard = lazyPage(() => import('./pages/Modules/IndustryHSEDashboard'));
const IndustryWorkspace = lazyPage(() => import('./pages/Modules/Industries/IndustryWorkspace'));
const IncidentPage = lazyPage(() => import('./pages/IncidentPage'));
const PredictivePage = lazyPage(() => import('./pages/PredictivePage'));
const SafetyDashboardPage = lazyPage(() => import('./pages/safety/SafetyDashboardPage'));
const SafetyObservationsPage = lazyPage(() => import('./pages/safety/SafetyObservationsPage'));
const LessonsLearnedPage = lazyPage(() => import('./pages/safety/LessonsLearnedPage'));
const PredictiveAnalyticsPage = lazyPage(() => import('./pages/safety/PredictiveAnalyticsPage'));
const CostAnalysisPage = lazyPage(() => import('./pages/safety/CostAnalysisPage'));
const RegulatoryCompliancePage = lazyPage(() => import('./pages/safety/RegulatoryCompliancePage'));
const EscalationManagementPage = lazyPage(() => import('./pages/safety/EscalationManagementPage'));
const InvestigationWorkspacePage = lazyPage(() => import('./pages/safety/InvestigationWorkspacePage'));
const BillingPage = lazyPage(() => import('./pages/BillingPage'));
const AIDocumentsPage = lazyPage(() => import('./pages/AIDocumentsPage'));
const ToolboxTalksPage = lazyPage(() => import('./pages/ToolboxTalksPage'));
const ReadyCheckPage = lazyPage(() => import('./pages/ReadyCheckPage'));
const EsgPage = lazyPage(() => import('./pages/EsgPage'));
const EsgBoardPage = lazyPage(() => import('./pages/EsgPart7').then((m) => ({ default: m.EsgBoardPage })));
const RollCallPage = lazyPage(() => import('./pages/RollCallPage'));
const TodayOnSitePage = lazyPage(() => import('./pages/TodayOnSitePage'));
const SiteSafetyIndexPage = lazyPage(() => import('./pages/SiteSafetyIndexPage'));
const CompetencePage = lazyPage(() => import('./pages/CompetencePage'));
const SifPage = lazyPage(() => import('./pages/SifPage'));
const SiteSignInPage = lazyPage(() => import('./pages/SiteSignInPage'));
// First aid is in the main bundle (not lazy): the service worker pre-stores main, so the guides and emergency numbers open without signal.
const SiteSignInPublic = lazyPage(() => import('./pages/SiteSignInPublic'));
const RemindersOff = lazyPage(() => import('./pages/RemindersOff'));
const CnInductionPage = lazyPage(() => import('./pages/CnPublic').then((m) => ({ default: m.InductionPage })));
const CnSwmsPage = lazyPage(() => import('./pages/CnPublic').then((m) => ({ default: m.SwmsSignPage })));
const CnTransmittalPage = lazyPage(() => import('./pages/CnPublic').then((m) => ({ default: m.TransmittalPage })));
const CnRfiPage = lazyPage(() => import('./pages/CnPublic').then((m) => ({ default: m.RfiAnswerPage })));
const EsgSupplierPage = lazyPage(() => import('./pages/CnPublic').then((m) => ({ default: m.EsgSupplierPage })));
const EsgAuditPage = lazyPage(() => import('./pages/CnPublic').then((m) => ({ default: m.EsgAuditPage })));
const EsgPublicReportPage = lazyPage(() => import('./pages/CnPublic').then((m) => ({ default: m.EsgPublicReportPage })));
const QrOpenPage = lazyPage(() => import('./pages/QrOpenPage'));
const ContractorsPage = lazyPage(() => import('./pages/ContractorsPage'));
const InspectionsPage = lazyPage(() => import('./pages/InspectionsPage'));
const CapaPage = lazyPage(() => import('./pages/CapaPage'));
const InjuryCasesPage = lazyPage(() => import('./pages/InjuryCasesPage'));
const EhsToolsPage = lazyPage(() => import('./pages/ehs/EhsToolsPage'));
const LiftingPage = lazyPage(() => import('./pages/lifting/LiftingPage'));
const SiteCheckPage = lazyPage(() => import('./pages/sitecheck/SiteCheckPage'));
const LiftPlanPage = lazyPage(() => import('./pages/lifting/LiftPlanPage'));
const LiftDayPage = lazyPage(() => import('./pages/lifting/LiftDayPage'));
const SurveyPublicPage = lazyPage(() => import('./pages/ehs/SurveyPublicPage'));
const EmergencyCardPage = lazyPage(() => import('./pages/ehs/EmergencyCardPage'));
const WorkplaceVoicePage = lazyPage(() => import('./pages/WorkplaceVoicePage'));
const EquipmentTagPage = lazyPage(() => import('./pages/EquipmentTagPage'));
const ChemScanPage = lazyPage(() => import('./pages/Modules/Industries/chemical/ChemicalPart5').then((m) => ({ default: m.ChemScanPage })));
const PublicSdsPage = lazyPage(() => import('./pages/PublicSdsPage'));
const PublicSdsSitePage = lazyPage(() => import('./pages/PublicSdsSitePage'));
const SdsOfflinePage = lazyPage(() => import('./pages/SdsOfflinePage'));
const VerifyCertificatePage = lazyPage(() => import('./pages/VerifyCertificatePage'));
const FreeToolsPage = lazyPage(() => import('./pages/tools/FreeToolsPage'));
const SharedRecordPage = lazyPage(() => import('./pages/SharedRecordPage'));
const ProjectViewPage = lazyPage(() => import('./pages/ProjectViewPage'));
const LiftSharePage = lazyPage(() => import('./pages/LiftSharePage'));
const StatusPage = lazyPage(() => import('./pages/StatusPage'));
const ContractorPortalPage = lazyPage(() => import('./pages/ContractorPortalPage'));
const NotificationsPage = lazyPage(() => import('./pages/NotificationsPage'));
const AnalyticsPage = lazyPage(() => import('./pages/AnalyticsPage'));
const TeamManagementPage = lazyPage(() => import('./pages/TeamManagementPage'));
const IntegrationsPage = lazyPage(() => import('./pages/IntegrationsPage'));
const TemplatesPage = lazyPage(() => import('./pages/TemplatesPage'));
const ReportsPage = lazyPage(() => import('./pages/ReportsPage'));
const ProjectPlannerPage = lazyPage(() => import('./pages/ProjectPlannerPage'));
const SiteBriefPage = lazyPage(() => import('./pages/SiteBriefPage'));
const SiteWeekPage = lazyPage(() => import('./pages/SiteWeekPage'));
const SiteEmergencyPage = lazyPage(() => import('./pages/SiteEmergencyPage'));
const SiteAlertPage = lazyPage(() => import('./pages/SiteAlertPage'));
const TendersPage = lazyPage(() => import('./pages/TendersPage'));
const TemplateMarketplacePage = lazyPage(() => import('./pages/TemplateMarketplacePage'));
const DocumentControl = lazyPage(() => import('./components/DocumentControl'));
const DocumentManagementPage = lazyPage(() => import('./pages/DocumentManagementPage'));
const AccessControl = lazyPage(() => import('./components/documents/AccessControl'));
const RetentionPolicy = lazyPage(() => import('./components/documents/RetentionPolicy'));
const Watermarking = lazyPage(() => import('./components/documents/Watermarking'));
const WorkflowBuilder = lazyPage(() => import('./components/documents/WorkflowBuilder'));
const ComplianceReports = lazyPage(() => import('./components/documents/ComplianceReports'));
const DocumentBundles = lazyPage(() => import('./components/documents/DocumentBundles'));
const SharePortal = lazyPage(() => import('./components/documents/SharePortal'));
const SmartIntake = lazyPage(() => import('./components/documents/SmartIntake'));
const AdvancedSearch = lazyPage(() => import('./components/documents/AdvancedSearch'));
const DocumentAssistant = lazyPage(() => import('./components/documents/DocumentAssistant'));
const DocumentBI = lazyPage(() => import('./components/documents/DocumentBI'));
const AnomalyDetection = lazyPage(() => import('./components/documents/AnomalyDetection'));
const CustomReportBuilder = lazyPage(() => import('./components/documents/CustomReportBuilder'));
const PredictiveAnalytics = lazyPage(() => import('./components/documents/PredictiveAnalytics'));
const QualityManagementSystem = lazyPage(() => import('./components/documents/QualityManagement'));
const OfflineManager = lazyPage(() => import('./components/documents/OfflineManager'));
const IntegrationHub = lazyPage(() => import('./components/documents/IntegrationHub'));
const RealtimeCollaborativeEditor = lazyPage(() => import('./components/editor/RealtimeCollaborativeEditor'));
const DocumentReview = lazyPage(() => import('./components/documents/DocumentReview'));
const DocumentAudit = lazyPage(() => import('./components/documents/DocumentAudit'));
const DocumentIntegration = lazyPage(() => import('./components/documents/DocumentIntegration'));
const DocumentSearch = lazyPage(() => import('./components/documents/DocumentSearch'));
const DocumentBulk = lazyPage(() => import('./components/documents/DocumentBulk'));
const DocumentAnalytics = lazyPage(() => import('./components/documents/DocumentAnalytics'));
const DocumentEditor = lazyPage(() => import('./components/documents/DocumentEditor'));
const DocumentSignature = lazyPage(() => import('./components/documents/DocumentSignature'));
const DocumentDashboard = lazyPage(() => import('./components/documents/DocumentDashboard'));
const DocumentCompare = lazyPage(() => import('./components/documents/DocumentCompare'));
const TemplateLibrary = lazyPage(() => import('./components/documents/TemplateLibrary'));
const IncidentLinking = lazyPage(() => import('./components/documents/IncidentLinking'));
const SDSManagement = lazyPage(() => import('./components/documents/SDSManagement'));
const PTWIntegration = lazyPage(() => import('./components/documents/PTWIntegration'));
const AIClassification = lazyPage(() => import('./components/documents/AIClassification'));
const OCRProcessor = lazyPage(() => import('./components/documents/OCRProcessor'));
const ExpirationDashboard = lazyPage(() => import('./components/documents/ExpirationDashboard'));
const ApprovalChain = lazyPage(() => import('./components/documents/ApprovalChain'));
const ComplianceFramework = lazyPage(() => import('./components/documents/ComplianceFramework'));
const PDFEditor = lazyPage(() => import('./components/editor/PDFEditor'));
const VideoAI = lazyPage(() => import('./components/AI/VideoAi'));



const NotFoundMeta = () => {
  useEffect(() => {
    document.title = 'Page not found | SafeTrack Pro Global';
    let m = document.head.querySelector('meta[name="robots"]');
    const before = m ? m.getAttribute('content') : null;
    if (!m) { m = document.createElement('meta'); m.setAttribute('name', 'robots'); document.head.appendChild(m); }
    m.setAttribute('content', 'noindex');
    return () => m.setAttribute('content', before || 'index, follow');
  }, []);
  return null;
};

const FULL_PAGE_ROUTES = [
  '/document-management',
  '/investigation-workspace',
  '/documents/pdf-editor',        // ✅ NEW: Standalone PDF editor
  '/documents/editor-ribbon',     // ✅ NEW: Standalone ribbon editor
  // Add more routes here as needed for future full-page workspaces
];

// ============================================================
// Wrapper components for different layouts
// ============================================================
// Floating help assistant: signed-in screens and the sign-up / payment pages, not on full-screen or emergency tools
const HELP_BUBBLE_PUBLIC = ['/signup', '/login', '/pricing', '/payment', '/contact-team', '/employee-login', '/admin-signup'];
const HELP_BUBBLE_HIDE = ['/help', '/sds/', '/sds-site/', '/sds-offline', '/first-aid', '/ready-check', '/roll-call', '/voice', '/signin/', '/tag/', '/verify/', '/shared/', '/project-view/', '/survey/', '/emergency/', '/d/', '/editor', '/documents/', '/reviews'];
// counts page views for the platform team (no cookies, nothing stored on the device; see services/tracker.js)
const RouteTracker = () => {
  const { pathname } = useLocation();
  useEffect(() => { track('pv'); }, [pathname]);
  return null;
};

const HelpBubble = () => {
  const { pathname } = useLocation();
  if (HELP_BUBBLE_HIDE.some((p) => pathname.startsWith(p)) || /^\/lifting\/[^/]+\/day/.test(pathname) || FULL_PAGE_ROUTES.some((r) => pathname.startsWith(r))) return null;
  // inside the app, Help is a button in the top bar (it no longer floats over page content); the bubble stays on public pages
  if (!HELP_BUBBLE_PUBLIC.includes(pathname)) return null;
  return <React.Suspense fallback={null}><HelpAssistant /></React.Suspense>;
};

const MainLayoutWrapper = ({ children }) => (
  <MainLayout>
    <PageArea>{children}</PageArea>
  </MainLayout>
);

// ============================================================
// ✅ SMART DashboardLayoutWrapper
// Detects full-page routes and bypasses the global layout
// ============================================================
const DashboardLayoutWrapper = ({ children }) => {
  const location = useLocation();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const isFullPageRoute = FULL_PAGE_ROUTES.some(route =>
    location.pathname.startsWith(route)
  );

  console.log('🔍 [Layout] Path:', location.pathname, '| Full-page?', isFullPageRoute);

  if (isFullPageRoute) {
    return <><AdminMfaBanner /><AiWarningBar /><PageArea>{children}</PageArea></>;
  }

  const handleToggleSidebar = () => {
    setSidebarCollapsed(!sidebarCollapsed);
  };

  return (
    <DashboardLayout
      sidebarCollapsed={sidebarCollapsed}
      onToggleSidebar={handleToggleSidebar}
    >
      <BillingBanner />
      <AdminMfaBanner />
      <AiWarningBar />
      <PageArea>{children}</PageArea>
    </DashboardLayout>
  );
};


// ============================================
// ✅ SMART DASHBOARD REDIRECT
// ============================================
const SmartDashboardRedirect = () => {
  const { user } = useAuth();

  const localUser = JSON.parse(localStorage.getItem('user') || '{}');
  const userData = user || localUser;

  const stage = userData?.stage || localStorage.getItem('userStage') || 'complete';
  const requiresPayment = userData?.requires_payment || localStorage.getItem('requires_payment') === 'true';
  const requiresPlanSelection = userData?.requires_plan_selection || localStorage.getItem('requires_plan_selection') === 'true';
  const needsApproval = userData?.needs_approval || localStorage.getItem('requires_approval') === 'true';
  const requiresCompanySetup = userData?.requires_company_setup || localStorage.getItem('requires_company_setup') === 'true';

  console.log('🔍 SmartDashboardRedirect:', {
    stage,
    requiresPayment,
    requiresPlanSelection,
    needsApproval,
    requiresCompanySetup,
    verified: userData?.verified,
    userType: userData?.user_type,
    email: userData?.email,
  });

  // ✅ STAGE-FIRST ordering — consent must come before anything else
  if (stage === 'needs_consent') {
    console.log('📜 needs_consent → /accept-terms');
    return <Redirect to="/accept-terms" />;
  }

  // ✅ Only block on verification when explicitly false (not undefined)
  if (userData?.verified === false) {
    console.log('📧 Requires verification → /verify-email');
    return <Redirect to="/verify-email" />;
  }

  if (stage === 'needs_plan' && ['admin', 'company_admin'].includes(userData?.user_type)) {
    return <Redirect to="/payment" />;
  }

  if (stage === 'needs_plan' || requiresPlanSelection) {
    console.log('📋 needs_plan → /select-plan');
    return <Redirect to="/select-plan" />;
  }

  if (stage === 'needs_payment' || requiresPayment) {
    console.log('💳 needs_payment → /payment');
    return <Redirect to="/payment" />;
  }

  if (stage === 'needs_approval' || needsApproval) {
    console.log('⏳ needs_approval → /pending-approval');
    return <Redirect to="/pending-approval" />;
  }

  if (stage === 'needs_company_setup' || requiresCompanySetup) {
    console.log('🏢 needs_company_setup → /company-setup');
    return <Redirect to="/company-setup" />;
  }

  if (stage === 'complete') {
    const actualUserType = userData?.user_type || localUser?.user_type;

    // platform access comes from the server's user record only (no hard-coded emails, no browser-storage flags)
    const src = userData || localUser || {};
    const isSuperAdmin = src.is_super_admin === true || src.is_platform_owner === true ||
      ['super_admin', 'platform_owner'].includes(actualUserType);

    if (actualUserType === 'client_reviewer') {
      return <Redirect to="/reviews" />;
    }

    if (isSuperAdmin) {
      console.log('👑 Super Admin → /safetypro/dashboard');
      return <Redirect to="/safetypro/dashboard" />;
    }

    if (actualUserType === 'safetypro' || actualUserType === 'safety_pro') {
      console.log('🛡️ Safety Pro → /safetypro/dashboard');
      return <Redirect to="/safetypro/dashboard" />;
    }

    if (actualUserType === 'admin' || actualUserType === 'company_admin') {
      console.log('👤 Admin → /admin/dashboard');
      return <Redirect to="/admin/dashboard" />;
    }

    if (actualUserType === 'employee' || actualUserType === 'staff') {
      console.log('👤 Employee → /employee/dashboard');
      return <Redirect to="/employee/dashboard" />;
    }

    console.log('👤 User → /user/dashboard');
    return <Redirect to="/user/dashboard" />;
  }

  console.log('⚠️ Fallback → /user/dashboard');
  return <Redirect to="/user/dashboard" />;
};

// ============================================================
// AppContent
// ============================================================
const AppContent = () => {
  const { i18n } = useTranslation();
  const { isAuthenticated } = useAuth();
  const [loading, setLoading] = useState(true);
  useEffect(() => { if (isAuthenticated) import('./services/pushService').then((m) => m.pushSync()).catch(() => null); }, [isAuthenticated]);

  useEffect(() => {
    const initLanguage = async () => {
      try {
        await syncLanguage();
      } catch (error) {
        console.error('Failed to sync language:', error);
      } finally {
        setLoading(false);
      }
    };
    initLanguage();
  }, []);

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh',
        fontSize: '18px'
      }}>
        Loading...
      </div>
    );
  }

  return (
    <Router>
      <NotificationProvider>
      <ConsentGate>

        <UpgradeModal />

        <React.Suspense fallback={<RouteLoading />}>
        <Switch>
          {/* ============================================ */}
          {/* PUBLIC ROUTES */}
          {/* ============================================ */}
          <Route path="/" exact>
            <MainLayoutWrapper>
              <HomePage />
            </MainLayoutWrapper>
          </Route>

          <Route path="/home" exact>
            <Redirect to="/" />
          </Route>

          <Route path="/features">
            <MainLayoutWrapper>
              <FeaturesPage />
            </MainLayoutWrapper>
          </Route>

          {/* Workplace Voice - public worker reporting (no login) */}
          <Route path="/voice/track/:code?"><VoiceTrack /></Route>
          <Route path="/voice/rewards" exact><VoiceRewards /></Route>
          <Route path="/voice/:slug"><VoiceReport /></Route>
          <Route path="/voice" exact><VoiceHome /></Route>

          {/* Equipment QR safety tag (status for the company, or public when the company allows it) */}
          <Route path="/tag/:token"><EquipmentTagPage /></Route>
          <Route path="/chem/c/:token"><ChemScanPage /></Route>
          <Route path="/sds/:token"><PublicSdsPage /></Route>
          <Route path="/sds-site/:token"><PublicSdsSitePage /></Route>
          <Route path="/sds-offline"><SdsOfflinePage /></Route>
          <Route path="/signin/:token"><SiteSignInPublic /></Route>
          <Route path="/induction/:token"><CnInductionPage /></Route>
          <Route path="/reminders-off/:uid/:tok"><RemindersOff /></Route>
          <Route path="/swms/:token"><CnSwmsPage /></Route>
          <Route path="/transmittal/:token"><CnTransmittalPage /></Route>
          <Route path="/rfi/:token"><CnRfiPage /></Route>
          <Route path="/esg-supplier/:token"><EsgSupplierPage /></Route>
          <Route path="/esg-audit/:token"><EsgAuditPage /></Route>
          <Route path="/esg-report/:token"><EsgPublicReportPage /></Route>
          <Route path="/verify/:id"><VerifyCertificatePage /></Route>
          <Route path="/shared/:token"><SharedRecordPage /></Route>
          <Route path="/project-view/:token"><ProjectViewPage /></Route>
          <Route path="/lift/:token"><LiftSharePage /></Route>
          <Route exact path="/status"><MainLayoutWrapper><StatusPage /></MainLayoutWrapper></Route>
          <Route path="/contractor-portal/:token"><ContractorPortalPage /></Route>
          <Route path="/survey/:token"><SurveyPublicPage /></Route>
          <Route path="/emergency/:token"><EmergencyCardPage /></Route>

          <Route exact path={['/payment-callback', '/payment/callback', '/payment-success', '/payment-failed', '/payment-cancel']}>
            <MainLayoutWrapper>
              <PaymentCallbackPage />
            </MainLayoutWrapper>
          </Route>

          <Route path="/pricing">
            <MainLayoutWrapper>
              <PricingPage />
            </MainLayoutWrapper>
          </Route>

          <Route path="/login">
            <MainLayoutWrapper>
              <LoginPage />
            </MainLayoutWrapper>
          </Route>

          <Route path="/signup">
            <MainLayoutWrapper>
              <SignupPage />
            </MainLayoutWrapper>
          </Route>

          {/* Admin signup is part of the single /signup flow */}
          <Route path="/admin-signup">
            <Redirect to="/signup?type=admin" />
          </Route>

          {/* Public: approval / guardian / company-inactive status explanations */}
          <Route path="/pending-approval" exact>
            <MainLayoutWrapper>
              <AccountStatusPage />
            </MainLayoutWrapper>
          </Route>
          {/* Public: parent/guardian approves or declines a minor's account (link from email) */}
          <Route path="/guardian-consent" exact>
            <MainLayoutWrapper>
              <GuardianConsentPage />
            </MainLayoutWrapper>
          </Route>
          {/* Public: client reviewer creates a password from the invitation email */}
          <Route path="/accept-invite" exact>
            <MainLayoutWrapper>
              <AcceptInvitePage />
            </MainLayoutWrapper>
          </Route>
          {/* Review portal: documents sent to me for signature / stamp / approval */}
          <ProtectedRoute path="/reviews/:id">
            <ReviewsPage />
          </ProtectedRoute>
          <ProtectedRoute path="/reviews" exact>
            <ReviewsPage />
          </ProtectedRoute>

          <Route path="/employee-login">
            <MainLayoutWrapper>
              <EmployeeLogin />
            </MainLayoutWrapper>
          </Route>

          <Route path="/reset-password">
            <MainLayoutWrapper>
              <ResetPasswordPage />
            </MainLayoutWrapper>
          </Route>

          <Route path="/terms">
            <MainLayoutWrapper>
              <TermsPolicy />
            </MainLayoutWrapper>
          </Route>

          <Route path="/contact">
            <MainLayoutWrapper>
              <ContactBrandInfo headingLevel={1} />
            </MainLayoutWrapper>
          </Route>
                                                                                                                 
          <Route path="/about">
  <MainLayoutWrapper>
    <About />
  </MainLayoutWrapper>
</Route>


          <Route path="/contact-team">
            <MainLayoutWrapper>
              <ContactTeamPage />
            </MainLayoutWrapper>
          </Route>

          <Route path="/help-center">
            <MainLayoutWrapper>
              <HelpCenterPage />
            </MainLayoutWrapper>
          </Route>

          <Route path="/help" render={() => (isAuthenticated
            ? <DashboardLayoutWrapper><HelpCenterPage embedded /></DashboardLayoutWrapper>
            : <MainLayoutWrapper><HelpCenterPage /></MainLayoutWrapper>)} />
                                                                                                                 
                                                                                                          

          <Route path="/resume-registration">
            <MainLayoutWrapper>
              <ResumeRegistration />
            </MainLayoutWrapper>
          </Route>

          {/* ============================================ */}
          {/* SEO MARKETING PAGES (public)                 */}
          {/* MUST stay above the protected '/compliance'  */}
          {/* route, which would otherwise swallow         */}
          {/* /compliance/osha, /compliance/hipaa, etc.    */}
          {/* ============================================ */}
          {AD_PAGES.map((p) => <Route key={p.slug} exact path={adPath(p.slug)}><AdPage slug={p.slug} /></Route>)}
          {marketingRoutes.map((r) => (
            <Route key={r.path} exact path={r.path}>
              <MainLayoutWrapper>{r.element}</MainLayoutWrapper>
            </Route>
          ))}
          <Route exact path="/free-safety-documents"><MainLayoutWrapper><LibraryPage /></MainLayoutWrapper></Route>
          <Route exact path="/embed/tool/:slug"><EmbedToolPage /></Route>
          <Route exact path="/embed/voice/:slug"><VoiceReport /></Route>
          <Route exact path="/free-safety-tools/:slug?"><MainLayoutWrapper><FreeToolsPage /></MainLayoutWrapper></Route>
          <Route exact path="/free-safety-documents/:slug"><MainLayoutWrapper><LibraryDocPage /></MainLayoutWrapper></Route>
          <Route exact path="/csp-practice-exam/free-test"><MainLayoutWrapper><PracticeTestPage /></MainLayoutWrapper></Route>
          {/* Practice exam lives in AI Documents -> "Exams & Verification" (login required) */}
          <Redirect exact from="/exam" to="/ai-documents?tab=tools" />
          <Redirect exact from="/security" to="/trust" />
          <Redirect exact from="/info/security" to="/trust" />
          <Redirect exact from="/info/cookies" to="/data-use" />
          <Redirect exact from="/info/compliance" to="/compliance-management-software" />
          <Redirect exact from="/info/sla" to="/trust" />
          <Redirect exact from="/csp-exam-simulator" to="/csp-practice-exam" />

          {/* ============================================ */}
          {/* DASHBOARD REDIRECT */}
          {/* ============================================ */}
          <ProtectedRoute path="/dashboard" exact>
            <SmartDashboardRedirect />
          </ProtectedRoute>

          <ProtectedRoute path="/company-setup" exact>
  <MainLayoutWrapper>
    <CompanySetup />
  </MainLayoutWrapper>
</ProtectedRoute>

{/* ✅ NEW: Accept Terms (consent re-acceptance) */}
<ProtectedRoute path="/accept-terms" exact>
  <MainLayoutWrapper>
    <AcceptTermsPage />
  </MainLayoutWrapper>
</ProtectedRoute>

<ProtectedRoute path="/payment-waiting">
  <MainLayoutWrapper>
    <BillingPage />
  </MainLayoutWrapper>
</ProtectedRoute>

          <ProtectedRoute path="/select-plan" exact>
            <MainLayoutWrapper>
              <PricingPage />
            </MainLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/plan-selection" exact>
            <MainLayoutWrapper>
              <PricingPage />
            </MainLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/payment" exact>
            <MainLayoutWrapper>
              <BillingPage />
            </MainLayoutWrapper>
          </ProtectedRoute>

          {/* ============================================ */}
          {/* SAFETY PRO DASHBOARD */}
          {/* ============================================ */}
          <ProtectedRoute path="/safetypro/dashboard">
            <DashboardLayoutWrapper>
              <SafetyProDashboard />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/safetypro/performance">
            <DashboardLayoutWrapper>
              <PerformanceDashboard />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          {/* ============================================ */}
          {/* DIRECT DASHBOARDS */}
          {/* ============================================ */}
          <ProtectedRoute path="/employee/dashboard">
            <DashboardLayoutWrapper>
              <EmployeeDashboard />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/user/dashboard">
            <DashboardLayoutWrapper>
              <UserDashboard />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/admin/dashboard">
            <DashboardLayoutWrapper>
              <AdminDashboard />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          {/* ============================================ */}
          {/* PROFILE & SETTINGS */}
          {/* ============================================ */}
          <ProtectedRoute path="/profile" exact>
            <DashboardLayoutWrapper>
              <ProfilePage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/settings" exact>
            <DashboardLayoutWrapper>
              <SettingsPage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/settings/:tab" exact>
            <DashboardLayoutWrapper>
              <SettingsPage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          {/* ============================================ */}
          {/* SAFETY FEATURES */}
          {/* ============================================ */}
          <ProtectedRoute path="/safety" exact>
            <DashboardLayoutWrapper>
              <SafetyDashboardPage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/safety/observations" exact>
            <DashboardLayoutWrapper>
              <SafetyObservationsPage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/safety/lessons-learned" exact>
            <DashboardLayoutWrapper>
              <LessonsLearnedPage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/safety/predictive-analytics" exact>
            <DashboardLayoutWrapper>
              <PredictiveAnalyticsPage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/safety/cost-analysis" exact>
            <DashboardLayoutWrapper>
              <CostAnalysisPage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/safety/regulatory-compliance" exact>
            <DashboardLayoutWrapper>
              <RegulatoryCompliancePage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/safety/escalation-management" exact>
            <DashboardLayoutWrapper>
              <EscalationManagementPage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/investigation-workspace/:incidentId?">
            <DashboardLayoutWrapper>
              <InvestigationWorkspacePage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          {/* ============================================ */}
          {/* RISK ASSESSMENT */}
          {/* ============================================ */}
          <ProtectedRoute path="/risk-assessment" exact>
            <DashboardLayoutWrapper>
              <RiskAssessmentPage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/risk-assessment/:id">
            <DashboardLayoutWrapper>
              <RiskAssessmentPage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          {/* ============================================ */}
          {/* AI SERVICES */}
          {/* ============================================ */}
          <ProtectedRoute path="/ai-services" exact>
            <DashboardLayoutWrapper>
              <AIServicesPage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/ai-services/medical-analysis">
            <DashboardLayoutWrapper>
              <AIMedicalAnalysisTab />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/ai-services/video-ai">
            <DashboardLayoutWrapper>
              <VideoAI />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/ai-services/medical-ner">
            <DashboardLayoutWrapper>
              <MedicalNERPage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/ai-services/symptom-analysis">
            <DashboardLayoutWrapper>
              <SymptomAnalysisPage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/ai-services/disease-prediction">
            <DashboardLayoutWrapper>
              <DiseasePredictionPage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/ai-services/lab-analysis">
            <DashboardLayoutWrapper>
              <LabAnalysisPage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/ai-services/risk-assessment">
            <DashboardLayoutWrapper>
              <RiskAssessmentAIPage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/ai-services/safety-documents">
            <DashboardLayoutWrapper>
              <SafetyDocumentAnalysisPage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/ai-services/video-analysis">
            <DashboardLayoutWrapper>
              <VideoAnalysisPage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/ai-services/environmental-analysis">
            <DashboardLayoutWrapper>
              <EnvironmentalAnalysisPage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/camera-monitoring">
            <DashboardLayoutWrapper>
              <EnvironmentalCameraMonitoringPage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/ai-services/environmental-ai">
            <DashboardLayoutWrapper>
              <AIServiceTab />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          {/* ============================================================ */}
          {/* DOCUMENT MANAGEMENT ROUTES */}
          {/* ============================================================ */}

          {/* Main Document Management Page */}
          <ProtectedRoute path="/document-management">
            <DashboardLayoutWrapper>
              <DocumentManagementPage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          {/* ✅ NEW: Standalone PDF Editor (full-page, bypasses global layout) */}
          <ProtectedRoute path="/documents/pdf-editor/:documentId">
            <DashboardLayoutWrapper>
              <div className="pe-full">
                <div className="pe-full-bar"><Link to="/document-management?tab=documents">Back to documents</Link></div>
                <PDFEditor documentId={Number(window.location.pathname.split('/').filter(Boolean).pop())} />
              </div>
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          {/* ✅ NEW: Standalone Ribbon Editor (full-page) */}
          <ProtectedRoute path="/documents/editor-ribbon">
            <DashboardLayoutWrapper>
              <DocumentEditor />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          {/* ✅ NEW: Standalone Page Thumbnails (full-page) */}
          <ProtectedRoute path="/documents/page-thumbnails/:documentId">
            <DashboardLayoutWrapper>
              <PageThumbnailPanel
                documentId={Number(window.location.pathname.split('/').filter(Boolean).pop())}
              />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          {/* ✅ NEW: Standalone Form Filler (full-page) */}
          <ProtectedRoute path="/documents/form-filler/:documentId">
            <DashboardLayoutWrapper>
              <PDFFormPanel
                documentId={Number(window.location.pathname.split('/').filter(Boolean).pop())}
              />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          {/* ✅ NEW: Standalone Signature Placer (full-page) */}
          <ProtectedRoute path="/documents/signature-placer/:documentId">
            <DashboardLayoutWrapper>
              <PDFSignaturePlacer
                documentId={Number(window.location.pathname.split('/').filter(Boolean).pop())}
              />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          {/* Document Control (Main component) */}
          <ProtectedRoute path="/documents" exact>
            <DashboardLayoutWrapper>
              <DocumentControl />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          {/* ============================================ */}
          {/* ACCESS CONTROL */}
          {/* ============================================ */}
          <ProtectedRoute path="/documents/access-control/:documentId?">
            <DashboardLayoutWrapper>
              <AccessControl />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          {/* RETENTION POLICY */}
          <ProtectedRoute path="/documents/retention/:documentId?">
            <DashboardLayoutWrapper>
              <RetentionPolicy />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          {/* WATERMARKING */}
          <ProtectedRoute path="/documents/watermarking/:documentId?">
            <DashboardLayoutWrapper>
              <Watermarking />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          {/* WORKFLOW BUILDER */}
          <ProtectedRoute path="/documents/workflow-builder/:workflowId?">
            <DashboardLayoutWrapper>
              <WorkflowBuilder />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          {/* COMPLIANCE REPORTS */}
          <ProtectedRoute path="/documents/compliance-reports/:documentId?">
            <DashboardLayoutWrapper>
              <ComplianceReports />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          {/* DOCUMENT BUNDLES */}
          <ProtectedRoute path="/documents/bundles/:bundleId?">
            <DashboardLayoutWrapper>
              <DocumentBundles />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          {/* SHARE PORTAL */}
          <ProtectedRoute path="/documents/share/:documentId?">
            <DashboardLayoutWrapper>
              <SharePortal />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          {/* SMART INTAKE */}
          <ProtectedRoute path="/documents/smart-intake">
            <DashboardLayoutWrapper>
              <SmartIntake />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          {/* ADVANCED SEARCH */}
          <ProtectedRoute path="/documents/advanced-search">
            <DashboardLayoutWrapper>
              <AdvancedSearch />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          {/* DOCUMENT ASSISTANT */}
          <ProtectedRoute path="/documents/assistant/:documentId?">
            <DashboardLayoutWrapper>
              <DocumentAssistant />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          {/* BUSINESS INTELLIGENCE */}
          <ProtectedRoute path="/documents/bi">
            <DashboardLayoutWrapper>
              <DocumentBI />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          {/* ANOMALY DETECTION */}
          <ProtectedRoute path="/documents/anomaly-detection">
            <DashboardLayoutWrapper>
              <AnomalyDetection />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          {/* CUSTOM REPORT BUILDER */}
          <ProtectedRoute path="/documents/report-builder">
            <DashboardLayoutWrapper>
              <CustomReportBuilder />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          {/* PREDICTIVE ANALYTICS */}
          <ProtectedRoute path="/documents/predictive-analytics">
            <DashboardLayoutWrapper>
              <PredictiveAnalytics />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          {/* QUALITY MANAGEMENT */}
          <ProtectedRoute path="/documents/quality-management">
            <DashboardLayoutWrapper>
              <QualityManagementSystem />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          {/* OFFLINE MANAGER */}
          <ProtectedRoute path="/documents/offline">
            <DashboardLayoutWrapper>
              <OfflineManager />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          {/* INTEGRATION HUB */}
          <ProtectedRoute path="/documents/integrations">
            <DashboardLayoutWrapper>
              <IntegrationHub />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          {/* REALTIME COLLABORATIVE EDITOR */}
          <ProtectedRoute path="/documents/collaborate/:documentId?">
            <DashboardLayoutWrapper>
              <RealtimeCollaborativeEditor />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          {/* DOCUMENT REVIEW */}
          <ProtectedRoute path="/documents/review">
            <DashboardLayoutWrapper>
              <DocumentReview />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          {/* DOCUMENT AUDIT */}
          <ProtectedRoute path="/documents/audit">
            <DashboardLayoutWrapper>
              <DocumentAudit />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          {/* DOCUMENT INTEGRATION */}
          <ProtectedRoute path="/documents/integration">
            <DashboardLayoutWrapper>
              <DocumentIntegration />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          {/* DOCUMENT SEARCH */}
          <ProtectedRoute path="/documents/search">
            <DashboardLayoutWrapper>
              <DocumentSearch />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          {/* DOCUMENT BULK */}
          <ProtectedRoute path="/documents/bulk">
            <DashboardLayoutWrapper>
              <DocumentBulk />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          {/* DOCUMENT ANALYTICS */}
          <ProtectedRoute path="/documents/analytics">
            <DashboardLayoutWrapper>
              <DocumentAnalytics />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          {/* DOCUMENT DASHBOARD */}
          <ProtectedRoute path="/documents/dashboard">
            <DashboardLayoutWrapper>
              <DocumentDashboard />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          {/* DOCUMENT COMPARE */}
          <ProtectedRoute path="/documents/compare">
            <DashboardLayoutWrapper>
              <DocumentCompare />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          {/* TEMPLATE LIBRARY */}
          <ProtectedRoute path="/documents/templates">
            <DashboardLayoutWrapper>
              <TemplateLibrary />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          {/* DOCUMENT EDITOR (with :id) */}
          <ProtectedRoute path="/documents/edit/:id?">
            <DashboardLayoutWrapper>
              <DocumentEditor />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          {/* DOCUMENT SIGNATURES */}
          <ProtectedRoute path="/documents/signatures/:id?">
            <DashboardLayoutWrapper>
              <DocumentSignature />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          {/* INCIDENT LINKING */}
          <ProtectedRoute path="/documents/incidents/:documentId?">
            <DashboardLayoutWrapper>
              <IncidentLinking />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          {/* SDS MANAGEMENT */}
          <ProtectedRoute path="/documents/sds">
            <DashboardLayoutWrapper>
              <SDSManagement />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          {/* PTW INTEGRATION */}
          <ProtectedRoute path="/documents/ptw">
            <DashboardLayoutWrapper>
              <PTWIntegration />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          {/* AI CLASSIFICATION */}
          <ProtectedRoute path="/documents/ai-classification">
            <DashboardLayoutWrapper>
              <AIClassification />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          {/* OCR PROCESSOR */}
          <ProtectedRoute path="/documents/ocr">
            <DashboardLayoutWrapper>
              <OCRProcessor />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          {/* EXPIRATION DASHBOARD */}
          <ProtectedRoute path="/documents/expiration">
            <DashboardLayoutWrapper>
              <ExpirationDashboard />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          {/* APPROVAL CHAIN */}
          <ProtectedRoute path="/documents/approvals/:documentId?">
            <DashboardLayoutWrapper>
              <ApprovalChain />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          {/* COMPLIANCE FRAMEWORK */}
          <ProtectedRoute path="/documents/compliance-framework/:documentId?">
            <DashboardLayoutWrapper>
              <ComplianceFramework />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          {/* ============================================ */}
          {/* MODULE MANAGEMENT */}
          {/* ============================================ */}
          <Route path="/hospital-management">
            <MainLayoutWrapper><HospitalMoved /></MainLayoutWrapper>
          </Route>

          <ProtectedRoute path="/hse-management">
            <DashboardLayoutWrapper>
              <HSEManagement />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/environmental-management">
            <DashboardLayoutWrapper>
              <EnvironmentalManagement />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/quality-management">
            <DashboardLayoutWrapper>
              <QualityManagement />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/supplychain-management">
            <DashboardLayoutWrapper>
              <SupplyChainManagement />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          {/* ============================================ */}
          {/* HSE INDUSTRY TAB ROUTES */}
          {/* ============================================ */}
          <ProtectedRoute path="/hse-management" exact>
            <DashboardLayoutWrapper>
              <HSEManagement />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/modules/hse/industry/:industryId">
            <DashboardLayoutWrapper>
              <IndustryHSEDashboard />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/hse/industry/:industryId/:tab?">
            <DashboardLayoutWrapper>
              <IndustryHSEDashboard />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/hse/oil_gas/:tab?">
            <DashboardLayoutWrapper>
              <IndustryWorkspace industryId="oil_gas" />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/hse/construction/:tab?">
            <DashboardLayoutWrapper>
              <IndustryWorkspace industryId="construction" />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/hse/healthcare/:tab?">
            <DashboardLayoutWrapper>
              <IndustryWorkspace industryId="healthcare" />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/hse/mining/:tab?">
            <DashboardLayoutWrapper>
              <IndustryWorkspace industryId="mining" />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/hse/chemical/:tab?">
            <DashboardLayoutWrapper>
              <IndustryWorkspace industryId="chemical" />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/hse/aviation/:tab?">
            <DashboardLayoutWrapper>
              <IndustryWorkspace industryId="aviation" />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/hse/maritime/:tab?">
            <DashboardLayoutWrapper>
              <IndustryWorkspace industryId="maritime" />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/hse/general/:tab?">
            <DashboardLayoutWrapper>
              <IndustryWorkspace industryId="general" />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <Redirect exact from="/hse" to="/hse-management" />

          {/* ============================================ */}
          {/* LEGACY ROUTES */}
          {/* ============================================ */}
          <ProtectedRoute path="/incidents">
            <DashboardLayoutWrapper>
              <IncidentPage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          {/* /monitoring: its page file was empty (never worked); send people to the working page */}
          <Route path="/monitoring" exact><Redirect to="/environmental-management" /></Route>

          <ProtectedRoute path="/predictive">
            <DashboardLayoutWrapper>
              <PredictivePage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          {/* ============================================ */}
          {/* EXISTING PROTECTED ROUTES */}
          {/* ============================================ */}
          <ProtectedRoute path="/occupational-health">
            <DashboardLayoutWrapper>
              <OccupationalHealthPage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/subscription">
            <DashboardLayoutWrapper>
              <BillingPage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/workplace-voice">
            <DashboardLayoutWrapper>
              <WorkplaceVoicePage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/d/:token">
            <DashboardLayoutWrapper>
              <QrOpenPage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/roll-call">
            <DashboardLayoutWrapper>
              <RollCallPage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/today">
            <DashboardLayoutWrapper>
              <TodayOnSitePage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/site-index">
            <DashboardLayoutWrapper>
              <SiteSafetyIndexPage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/competence">
            <DashboardLayoutWrapper>
              <CompetencePage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/sif">
            <DashboardLayoutWrapper>
              <SifPage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/site-sign-in">
            <DashboardLayoutWrapper>
              <SiteSignInPage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          {/* Satellite monitoring now lives in Environmental > Satellite; old links (and ?site=) still work */}
          <Route path="/satellite" render={({ location }) => <Redirect to={`/environmental-management?tab=satellite${new URLSearchParams(location.search).get('site') ? `&site=${new URLSearchParams(location.search).get('site')}` : ''}`} />} />

          <ProtectedRoute path="/first-aid">
            <DashboardLayoutWrapper>
              <FirstAidPage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          {/* chemical safety lives in HSE > Chemical; old links keep working */}
          <Route path="/chemicals" render={({ location }) => <Redirect to={`/hse-management/industry/chemical${location.search || '?tab=register'}`} />} />

          <ProtectedRoute path="/inspections">
            <DashboardLayoutWrapper>
              <InspectionsPage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/capa">
            <DashboardLayoutWrapper>
              <CapaPage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/site-check">
            <DashboardLayoutWrapper>
              <SiteCheckPage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/injury-cases">
            <DashboardLayoutWrapper>
              <InjuryCasesPage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/ehs-tools">
            <DashboardLayoutWrapper>
              <EhsToolsPage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/lifting" exact>
            <DashboardLayoutWrapper>
              <LiftingPage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>
          <ProtectedRoute path="/lifting/:id" exact>
            <DashboardLayoutWrapper>
              <LiftPlanPage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>
          <ProtectedRoute path="/lifting/:id/day" exact>
            <LiftDayPage />
          </ProtectedRoute>

          {/* EHS tools moved into one hub page (GHG emissions into Environmental); old links keep working */}
          <Route path="/emissions" exact><Redirect to="/environmental-management?tab=ghg" /></Route>
          <Route path="/legal-register" exact><Redirect to="/ehs-tools?tab=legal-register" /></Route>
          <Route path="/culture-surveys" exact><Redirect to="/ehs-tools?tab=culture-surveys" /></Route>
          <Route path="/supplier-evaluation" exact><Redirect to="/ehs-tools?tab=supplier-evaluation" /></Route>
          <Route path="/emergency-plans" exact><Redirect to="/ehs-tools?tab=emergency-plans" /></Route>
          <Route path="/forms" exact><Redirect to="/ehs-tools?tab=forms" /></Route>
          <Route path="/ergonomics" exact><Redirect to="/ehs-tools?tab=ergonomics" /></Route>
          <Route path="/import" exact><Redirect to="/ehs-tools?tab=import" /></Route>

          <ProtectedRoute path="/contractors">
            <DashboardLayoutWrapper>
              <ContractorsPage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/esg-board">
            <DashboardLayoutWrapper>
              <EsgBoardPage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/esg">
            <DashboardLayoutWrapper>
              <EsgPage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/ready-check">
            <DashboardLayoutWrapper>
              <ReadyCheckPage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/toolbox-talks">
            <DashboardLayoutWrapper>
              <ToolboxTalksPage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/ai-documents">
            <DashboardLayoutWrapper>
              <AIDocumentsPage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/notifications">
            <DashboardLayoutWrapper>
              <NotificationsPage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/analytics">
            <DashboardLayoutWrapper>
              <AnalyticsPage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/team">
            <DashboardLayoutWrapper>
              <TeamManagementPage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/integrations">
            <DashboardLayoutWrapper>
              <IntegrationsPage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <ProtectedRoute path="/admin/command-center">
  <DashboardLayoutWrapper>
    <CommandCenter />
  </DashboardLayoutWrapper>
</ProtectedRoute>

          {/* /admin: its page file was empty (never worked); send people to the working page */}
          <Route path="/admin" exact><Redirect to="/admin/dashboard" /></Route>

          <ProtectedRoute path="/templates">
            <DashboardLayoutWrapper>
              <TemplatesPage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          {/* 2026-12-26: these pages called back-end routes that never existed (screen crawl); sent to the working page instead */}
          <Route exact path="/editor"><Redirect to="/documents" /></Route>

          <Route exact path="/workflow"><Redirect to="/documents" /></Route>

          <Route exact path="/referral"><Redirect to="/dashboard" /></Route>

          <ProtectedRoute path="/reports">
            <DashboardLayoutWrapper>
              <ReportsPage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <Route exact path="/project-upload"><Redirect to="/project-planner" /></Route>
          <ProtectedRoute path="/project-planner">
            <DashboardLayoutWrapper>
              <ProjectPlannerPage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>
          <ProtectedRoute path="/site-brief/:id">
            <DashboardLayoutWrapper>
              <SiteBriefPage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>
          <ProtectedRoute path="/site-week/:id">
            <DashboardLayoutWrapper>
              <SiteWeekPage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>
          <ProtectedRoute path="/site-emergency/:id">
            <DashboardLayoutWrapper>
              <SiteEmergencyPage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>
          <ProtectedRoute path="/site-alert/:id">
            <DashboardLayoutWrapper>
              <SiteAlertPage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>
          <ProtectedRoute path="/tenders">
            <DashboardLayoutWrapper>
              <TendersPage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <Route exact path="/compliance"><Redirect to="/ehs-tools?tab=legal-register" /></Route>

          <Route exact path="/supply-chain"><Redirect to="/dashboard" /></Route>

          <ProtectedRoute path="/template-marketplace">
            <DashboardLayoutWrapper>
              <TemplateMarketplacePage />
            </DashboardLayoutWrapper>
          </ProtectedRoute>

          <Redirect exact from="/hse/incidents" to="/incidents" />

          <Redirect exact from="/hse/compliance" to="/compliance" />

         {/* ============================================ */}
          {/* INFO PAGES (Consolidated: documentation, guides, blog, etc.) */}
          {/* ============================================ */}
          <Route path="/info/:section">
            <MainLayoutWrapper>
              <InfoPage />
            </MainLayoutWrapper>
          </Route>

          <Route path="/info" exact>
            <MainLayoutWrapper>
              <InfoPage />
            </MainLayoutWrapper>
          </Route>


          {/* ============================================ */}
          {/* 404 FALLBACK */}
          {/* ============================================ */}
          <Route path="*">
            <MainLayoutWrapper>
              <NotFoundMeta />
              <div style={{ padding: '50px', textAlign: 'center' }}>
                <h1>404 - Page Not Found</h1>
                <p>The page you're looking for doesn't exist.</p>
                <p>
                  <a href="/" style={{ color: '#1890ff', marginRight: '20px' }}>
                    Return to Home
                  </a>
                  <a href="/dashboard" style={{ color: '#1890ff' }}>
                    Go to Dashboard
                  </a>
                </p>
              </div>
              <UpgradeModal />
            </MainLayoutWrapper>
          </Route>
        </Switch>
        </React.Suspense>
        <HelpBubble />
        <RouteTracker />
      </ConsentGate>
      </NotificationProvider>
    </Router>
  );
};

// ============================================================
// App (root component)
// ============================================================
function App() {
  return (
    <I18nextProvider i18n={i18n}>
      <AuthProvider>
        <LanguageProvider>
          <AdminProvider>
            <ResponsiveWrapper>
              <AppContent />
            </ResponsiveWrapper>
          </AdminProvider>
        </LanguageProvider>
      </AuthProvider>
    </I18nextProvider>
  );
}

export default App;
