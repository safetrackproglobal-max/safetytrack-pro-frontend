// Site check: find problems with a photo / video, fix them before an inspector does, prove the fix with an "after" photo,
// and see how ready each site is for an inspection. Tabs: check | issues | readiness | reports (?tab=...).
import React, { useState } from 'react';
import { useHistory, useLocation } from 'react-router-dom';
import { Drawer } from 'antd';
import { CameraOutlined, CheckSquareOutlined, DashboardOutlined, FileSearchOutlined, MenuOutlined } from '@ant-design/icons';
import HoverNav, { NavList } from '../../components/nav/HoverNav';
import SafetyVisionPanel from '../../components/AI/SafetyVisionPanel';
import FixList from './FixList';
import Readiness from './Readiness';
import PastChecks from './PastChecks';
import '../Modules/environmentalShell.css';
import './siteCheck.css';

const GROUPS = [
  { key: 'check', label: 'New check', icon: <CameraOutlined /> },
  { key: 'issues', label: 'Fix list', icon: <CheckSquareOutlined /> },
  { key: 'readiness', label: 'Inspection readiness', icon: <DashboardOutlined /> },
  { key: 'reports', label: 'Past checks', icon: <FileSearchOutlined /> },
];
const SUB = {
  check: 'Take or upload a site photo or video: only what is wrong or missing is marked, with what to do',
  issues: 'Every problem found, who fixes it and by when. Close each one with an after photo',
  readiness: 'What an inspector would find today, worst first, and the pre-inspection report',
  reports: 'Every photo and video check, with its findings and PDF',
};
const tabOf = (search) => { const t = new URLSearchParams(search).get('tab'); return GROUPS.some((g) => g.key === t) ? t : 'check'; };

export default function SiteCheckPage() {
  const history = useHistory();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const tab = tabOf(location.search);
  const params = new URLSearchParams(location.search);
  const go = (key) => { setMenuOpen(false); if (key !== tab) history.push(key === 'check' ? '/site-check' : `/site-check?tab=${key}`); };
  return (
    <div className="ev sc">
      <div className="ev-head">
        <div className="ev-line">
          <button type="button" className="ev-btn ev-burger" aria-label="Open site check menu" onClick={() => setMenuOpen(true)}><MenuOutlined /></button>
          <div className="ev-title"><h1>Site check</h1><span>{SUB[tab]}</span></div>
        </div>
        <div className="ev-nav"><HoverNav groups={GROUPS} active={tab} onSelect={(g) => go(g.key)} label="Site check sections" /></div>
      </div>
      <Drawer title="Site check" placement="left" open={menuOpen} onClose={() => setMenuOpen(false)} width={300} rootClassName="hn-drawer">
        <NavList groups={GROUPS} active={tab} onSelect={(g) => go(g.key)} label="Site check sections" />
      </Drawer>
      {tab === 'check' && <SafetyVisionPanel place={(params.get('location') || '').slice(0, 200)} onOpenIssues={(rid) => history.push(`/site-check?tab=issues&report=${rid}`)} />}
      {tab === 'issues' && <FixList reportId={params.get('report')} focus={params.get('issue')} />}
      {tab === 'readiness' && <Readiness onOpen={(id) => history.push(`/site-check?tab=issues&issue=${id}`)} />}
      {tab === 'reports' && <PastChecks onOpenIssues={(rid) => history.push(`/site-check?tab=issues&report=${rid}`)} />}
    </div>
  );
}
