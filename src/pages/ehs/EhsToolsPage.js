// EHS tools hub: one page with hover-menu groups (same shell as Environmental), opening the existing tool pages.
// GHG emissions now lives in Environmental (?tab=ghg). Old routes (/legal-register, /forms, ...) redirect here.
import React, { useState } from 'react';
import SectionBoundary from '../../components/SectionBoundary';
import { useHistory, useLocation } from 'react-router-dom';
import { Drawer } from 'antd';
import {
  AppstoreOutlined, AuditOutlined, AlertOutlined, FormOutlined, UploadOutlined, TeamOutlined,
  ShopOutlined, MenuOutlined, HeartOutlined, ArrowRightOutlined, BookOutlined, CloudOutlined
} from '@ant-design/icons';
import HoverNav, { NavList } from '../../components/nav/HoverNav';
import LegalRegisterPage from './LegalRegisterPage';
import EmergencyPlansPage from './EmergencyPlansPage';
import ErgonomicsPage from './ErgonomicsPage';
import CultureSurveysPage from './CultureSurveysPage';
import SupplierEvalPage from './SupplierEvalPage';
import FormsPage from './FormsPage';
import ImportPage from './ImportPage';
import '../Modules/environmentalShell.css';
import './ehsTools.css';

export const EHS_GROUPS = [
  { key: 'overview', label: 'Overview', icon: <AppstoreOutlined /> },
  {
    key: 'g-comply', label: 'Comply and prepare', icon: <AuditOutlined />, items: [
      { key: 'legal-register', label: 'Legal register', hint: 'Laws, permits and duties you must meet', icon: <BookOutlined /> },
      { key: 'emergency-plans', label: 'Emergency plans', hint: 'Plans, drills and emergency cards', icon: <AlertOutlined /> }
    ]
  },
  {
    key: 'g-people', label: 'People', icon: <TeamOutlined />, items: [
      { key: 'ergonomics', label: 'Ergonomics', hint: 'Lifting, posture and task scoring', icon: <HeartOutlined /> },
      { key: 'culture-surveys', label: 'Culture surveys', hint: 'Anonymous safety climate surveys', icon: <TeamOutlined /> }
    ]
  },
  {
    key: 'g-supply', label: 'Suppliers', icon: <ShopOutlined />, items: [
      { key: 'supplier-evaluation', label: 'Supplier evaluation', hint: 'Score suppliers on HSE', icon: <ShopOutlined /> }
    ]
  },
  {
    key: 'g-data', label: 'Forms and data', icon: <FormOutlined />, items: [
      { key: 'forms', label: 'Forms', hint: 'Build your own forms and checklists', icon: <FormOutlined /> },
      { key: 'import', label: 'Import (CSV)', hint: 'Bring in records from spreadsheets', icon: <UploadOutlined /> }
    ]
  }
];
const PAGES = {
  'legal-register': LegalRegisterPage, 'emergency-plans': EmergencyPlansPage, ergonomics: ErgonomicsPage,
  'culture-surveys': CultureSurveysPage, 'supplier-evaluation': SupplierEvalPage, forms: FormsPage, import: ImportPage
};
const TOOLS = EHS_GROUPS.flatMap((g) => (g.items || []).map((i) => ({ ...i, group: g.label })));
const tabOf = (search) => { const t = new URLSearchParams(search).get('tab'); return PAGES[t] ? t : 'overview'; };

function Overview({ onGo, history }) {
  return (
    <div className="ev-section">
      <div className="et-grid">
        {TOOLS.map((t) => (
          <button key={t.key} type="button" className="et-card" onClick={() => onGo(t.key)}>
            <span className="et-ico" aria-hidden="true">{t.icon}</span>
            <span className="et-txt"><b>{t.label}</b><span>{t.hint}</span><em>{t.group}</em></span>
            <ArrowRightOutlined className="et-go" aria-hidden="true" />
          </button>
        ))}
        <button type="button" className="et-card" onClick={() => history.push('/environmental-management?tab=ghg')}>
          <span className="et-ico" aria-hidden="true"><CloudOutlined /></span>
          <span className="et-txt"><b>GHG emissions</b><span>Now in Environmental, under Performance</span><em>Environmental</em></span>
          <ArrowRightOutlined className="et-go" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

export default function EhsToolsPage() {
  const history = useHistory();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const tab = tabOf(location.search);
  const go = (key) => { setMenuOpen(false); if (key !== tab) history.push(key === 'overview' ? '/ehs-tools' : `/ehs-tools?tab=${key}`); };
  const group = EHS_GROUPS.find((g) => g.key === tab || (g.items || []).some((i) => i.key === tab));
  const Page = PAGES[tab];
  return (
    <div className="ev">
      <div className="ev-head">
        <div className="ev-line">
          <button type="button" className="ev-btn ev-burger" aria-label="Open EHS tools menu" onClick={() => setMenuOpen(true)}><MenuOutlined /></button>
          <div className="ev-title">
            <h1>EHS tools</h1>
            <span>{tab === 'overview' ? 'Compliance, emergency, people, supplier and data tools' : `EHS tools / ${group?.label || ''}`}</span>
          </div>
        </div>
        <div className="ev-nav"><HoverNav groups={EHS_GROUPS} active={tab} onSelect={(g) => go(g.key)} label="EHS tools sections" /></div>
      </div>
      <Drawer title="EHS tools" placement="left" open={menuOpen} onClose={() => setMenuOpen(false)} width={300} rootClassName="hn-drawer">
        <NavList groups={EHS_GROUPS} active={tab} onSelect={(g) => go(g.key)} label="EHS tools sections" />
      </Drawer>
      {Page ? <div className="et-page"><SectionBoundary resetKey={tab}><Page key={tab} /></SectionBoundary></div> : <Overview onGo={go} history={history} />}
    </div>
  );
}
