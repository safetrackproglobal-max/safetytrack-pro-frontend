// src/components/PublicHeader.js
import React, { useLayoutEffect, useRef, useState } from 'react';
import { Layout, Button, Dropdown, Avatar, Drawer, Space } from 'antd';
import { 
  UserOutlined, LoginOutlined, UserAddOutlined, LogoutOutlined,
  ProfileOutlined, DashboardOutlined, MenuOutlined 
} from '@ant-design/icons';
import { Link, useLocation, useHistory } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useTranslation } from 'react-i18next';
import LanguageSelector from './LanguageSelector';
import HoverNav, { NavList } from './nav/HoverNav';
import { SOLUTIONS_BY_SLUG, INDUSTRIES, COMPLIANCE_PAGES } from '../data/marketingPages';
import { MODULE_GROUPS, HEADER_GROUP_COUNT } from '../data/homeContent';
import { TRUST_PAGES } from '../data/trustPages';
import './PublicHeader.css';

const { Header } = Layout;

function PublicHeader() {
  const location = useLocation();
  const history = useHistory();
  const { user, logout } = useAuth();
  const { t } = useTranslation();
  const { isRTL } = useLanguage();
  
  // ✅ State for mobile menu drawer
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // The full menu is shown whenever everything fits next to each other, in any language and at any zoom.
  // On laptops it first gets closer together (data-dense 1, 2, 3 in the css); only then the menu button takes over.
  // Otherwise the bar keeps the logo, one button and the menu button, and the rest moves to the side menu.
  const bar = useRef(null);
  const [small, setSmall] = useState(() => window.innerWidth < 992);
  const [tiny, setTiny] = useState(false); // a very narrow phone with a long word on the button: the button moves to the side menu too
  useLayoutEffect(() => {
    const el = bar.current;
    if (!el) return undefined;
    const fit = () => {
      const parts = [...el.querySelectorAll('[data-fit]')];
      const st = getComputedStyle(el);
      const wide = (p) => Math.ceil(p.getBoundingClientRect().width);
      const edge = parseFloat(st.paddingLeft) + parseFloat(st.paddingRight);
      const fits = () => parts.reduce((w, p) => w + wide(p), 0) + (parts.length - 1) * 12 + edge + 8 <= el.clientWidth;
      let dense = 0;
      el.dataset.dense = '0';
      while (!fits() && dense < 3) { dense += 1; el.dataset.dense = String(dense); }
      const ok = fits();
      if (!ok) el.dataset.dense = '0';
      setSmall(!ok);
      setTiny(wide(parts[0]) + wide(parts[parts.length - 1]) + 46 + 16 + edge > el.clientWidth);
    };
    fit();
    if (!('ResizeObserver' in window)) { window.addEventListener('resize', fit); return () => window.removeEventListener('resize', fit); }
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    el.querySelectorAll('[data-fit]').forEach((p) => ro.observe(p));
    return () => ro.disconnect();
  }, []);

  const handleLogout = () => {
    logout();
    history.push('/');
  };

  const userMenuItems = [
    { key: 'profile', icon: <ProfileOutlined />, label: t('navigation.profile'), onClick: () => history.push('/profile') },
    { key: 'dashboard', icon: <DashboardOutlined />, label: t('navigation.dashboard'), onClick: () => history.push('/dashboard') },
    { type: 'divider' },
    { key: 'logout', icon: <LogoutOutlined />, label: t('navigation.logout'), danger: true, onClick: handleLogout },
  ];

  const tr = (key, fallback) => t(`navigation.${key}`) || fallback;
  const page = (label, to, hint) => ({ key: to, label, to, hint });
  const guide = (path) => TRUST_PAGES.find((p) => p.path === path);
  const groups = [
    { key: 'products', label: tr('products', 'Products'), sections: [
      ...MODULE_GROUPS.slice(0, HEADER_GROUP_COUNT).map(([name, slugs]) => [name, slugs.map((slug) => SOLUTIONS_BY_SLUG[slug]).filter(Boolean).map((m) => page(m.name, `/${m.slug}`))]),
      ['More', [page(tr('allProducts', 'All products'), '/products'), page(tr('features', 'Features'), '/features')]],
    ] },
    { key: 'industries', label: tr('industries', 'Industries'), items: [
      ...INDUSTRIES.map((i) => page(i.name, `/industries/${i.slug}`)),
      ...COMPLIANCE_PAGES.map((c) => page(`${c.code} guide`, `/compliance/${c.slug}`)),
    ] },
    { key: 'free', label: tr('freeTools', 'Free tools'), items: [
      page('Free safety documents', '/free-safety-documents', '172 templates to edit and download'),
      page('Free safety calculators', '/free-safety-tools', 'Risk, noise, gas test, lifting, TRIR, chemical compatibility'),
      page('Free CSP practice test', '/csp-practice-exam/free-test', '10 questions with explanations'),
      page('Exam and certificate guide', '/csp-practice-exam/exam-guide', guide('/csp-practice-exam/exam-guide') && 'Rules, scoring and limits'),
    ] },
    { key: 'voice', label: tr('reportConcern', 'Report a Concern'), accent: true, items: [
      page('Report now', '/voice', 'Find your company. No account needed'),
      page('Track a report', '/voice/track', 'Use your tracking code'),
      page('My reward points', '/voice/rewards', 'Open with your Reward ID'),
      page('Who sees my report?', '/anonymous-safety-reporting/how-it-works', 'Anonymous, protected or named'),
    ] },
    { key: 'trust', label: tr('trust', 'Trust'), items: [
      page('Trust centre', '/trust', 'Security and what we do not claim'),
      page('How we use your data', '/data-use', 'Photos, video, voice and text'),
      page('AI transparency', '/ai-transparency', 'What AI does and gets wrong'),
      page('Help centre', '/help-center', 'Register, pay and use each tool'),
      page('System status', '/status', 'Is the service working right now?'),
      page('Company facts', '/facts', 'Plain answers about us'),
      page('Compare HSE software', '/compare', 'Questions to ask any vendor, with our answers'),
      page('Privacy policy', '/privacy'), page('Terms', '/terms'),
    ] },
    { key: '/pricing', label: t('navigation.pricing'), to: '/pricing' },
    { key: 'company', label: tr('company', 'Company'), items: [
      page('About', '/about'), page(t('navigation.contact'), '/contact'), page('Request a demo', '/demo'), page('Support', '/info/support'),
    ] },
  ];

  groups.forEach((g) => { if (g.sections) g.items = g.sections.flatMap(([, list]) => list); });

  // Close mobile menu when a link is clicked
  const handleNavClick = (path) => {
    history.push(path);
    setMobileMenuOpen(false);
  };

  return (
    <>
      <Header className={`public-header ${isRTL ? 'rtl' : 'ltr'}${small ? ' compact' : ''}${small && tiny ? ' tiny' : ''}`} dir={isRTL ? 'rtl' : 'ltr'}>
        <div className="ph-bar" ref={bar}>
          <Link to="/" className="ph-logo logo" aria-label="SafeTrack Pro, home" data-fit>
            <img src="/img/logo-mark.webp" alt="" width="165" height="108" />
            <span>SafeTrack<span className="logo-pro">Pro</span></span>
          </Link>

          {/* Stays in the page when it does not fit (hidden, not focusable), so its width can still be measured */}
          <div className="ph-nav" data-fit aria-hidden={small || undefined}>
            <HoverNav className="nav-menu" groups={groups} active={location.pathname} label="Main" />
          </div>

          <div className="ph-extra" data-fit aria-hidden={small || undefined}>
            <LanguageSelector />
            {user ? (
              <Dropdown menu={{ items: userMenuItems }} trigger={['click']} placement="bottomRight">
                <button type="button" className="user-avatar">
                  <Avatar size="default" icon={<UserOutlined />} src={user?.avatar} style={{ backgroundColor: '#1558d6' }} />
                  <span className="user-name">{user?.name || user?.email?.split('@')[0]}</span>
                </button>
              </Dropdown>
            ) : <Link to="/login" className="ph-login login-btn">{t('navigation.login')}</Link>}
          </div>

          <div className="ph-main" data-fit>
            {user
              ? <Link to="/dashboard" className="ph-cta dashboard-btn">{t('navigation.dashboard')}</Link>
              : <Link to="/signup" className="ph-cta signup-btn">{t('navigation.signup')}</Link>}
          </div>
          <button type="button" className="mobile-menu-btn" aria-label="Open menu" aria-expanded={mobileMenuOpen} onClick={() => setMobileMenuOpen(true)}><MenuOutlined /></button>
        </div>
      </Header>

      {/* ✅ MOBILE MENU DRAWER */}
      <Drawer
        title={
          <div className="drawer-logo">
            <img src="/img/logo-mark.webp" alt="" width="165" height="108" />
            <span>SafeTrack<span className="logo-pro">Pro</span></span>
          </div>
        }
        placement="right"
        onClose={() => setMobileMenuOpen(false)}
        open={mobileMenuOpen}
        width={Math.min(360, window.innerWidth - 40)}
        className="mobile-drawer"
      >
        <div className="mobile-nav-links">
          <NavList groups={groups} active={location.pathname} onSelect={() => setMobileMenuOpen(false)} label="Main" />
        </div>

        <div className="mobile-drawer-actions">
          <LanguageSelector />
          
          <hr className="drawer-divider" />

          {user ? (
            <Space direction="vertical" style={{ width: '100%' }}>
              <Button type="primary" block icon={<DashboardOutlined />} onClick={() => handleNavClick('/dashboard')}>
                Dashboard
              </Button>
              <Button block icon={<ProfileOutlined />} onClick={() => handleNavClick('/profile')}>
                Profile
              </Button>
              <Button danger block icon={<LogoutOutlined />} onClick={handleLogout}>
                Logout
              </Button>
            </Space>
          ) : (
            <Space direction="vertical" style={{ width: '100%' }}>
              <Button type="text" block icon={<LoginOutlined />} onClick={() => handleNavClick('/login')}>
                {t('navigation.login')}
              </Button>
              <Button type="primary" block icon={<UserAddOutlined />} onClick={() => handleNavClick('/signup')}>
                {t('navigation.signup')}
              </Button>
            </Space>
          )}
        </div>
      </Drawer>
    </>
  );
}

export default PublicHeader;
