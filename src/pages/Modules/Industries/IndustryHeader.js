// Header for one HSE industry page: back, industry name and section, find a section, switch industry, Ready Check;
// second line: the industry's sections as hover dropdowns (HoverNav). Phones get a drawer with the same sections.
import React, { useState } from 'react';
import { useHistory } from 'react-router-dom';
import { Button, Drawer, Dropdown } from 'antd';
import { ArrowLeftOutlined, DownOutlined, MenuUnfoldOutlined, SafetyCertificateOutlined, SearchOutlined } from '@ant-design/icons';
import HoverNav, { NavList } from '../../../components/nav/HoverNav';
import './IndustryHeader.css';

const flat = (groups) => groups.flatMap((g) => (g.items && g.items.length ? g.items.map((x) => ({ ...x, group: g.label })) : [{ ...g, group: '' }]));
const text = (v) => (typeof v === 'string' ? v : '');

export default function IndustryHeader({ industry, cfg, industries, groups, active, onSelect, icon }) {
  const history = useHistory();
  const [menu, setMenu] = useState(false);
  const [find, setFind] = useState('');
  const [findOpen, setFindOpen] = useState(false);
  const all = flat(groups);
  const current = all.find((x) => x.key === active);
  const term = find.trim().toLowerCase();
  const found = term.length < 2 ? [] : all.filter((x) => `${text(x.label)} ${text(x.hint)} ${x.group}`.toLowerCase().includes(term)).slice(0, 8);
  const pick = (item) => {
    setMenu(false);
    if (item.to) history.push(item.to); else onSelect(item.key);
  };
  const switchItems = Object.entries(industries).map(([k, v]) => ({ key: k, label: v.name, disabled: k === industry }));
  return (
    <header className="ih-head" style={{ '--ih-c': cfg.color }}>
      <div className="ih-line1">
        <button type="button" className="ih-icon ih-burger" aria-label="Open sections menu" onClick={() => setMenu(true)}><MenuUnfoldOutlined /></button>
        <button type="button" className="ih-icon ih-back" aria-label="Back to HSE" title="Back to HSE" onClick={() => history.push('/hse-management')}><ArrowLeftOutlined /></button>
        <span className="ih-logo" aria-hidden="true">{icon}</span>
        <div className="ih-title">
          <span>HSE / {cfg.name}{current?.group ? ` / ${current.group}` : ''}</span>
          <h1>{current ? current.label : 'Overview'}</h1>
        </div>
        <form className="ih-find" role="search" onSubmit={(e) => { e.preventDefault(); if (found[0]) { pick(found[0]); setFind(''); setFindOpen(false); } }}
          onFocus={() => setFindOpen(true)} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setFindOpen(false); }}>
          <SearchOutlined />
          <input value={find} onChange={(e) => { setFind(e.target.value); setFindOpen(true); }} onKeyDown={(e) => { if (e.key === 'Escape') setFindOpen(false); }}
            placeholder="Find a section or tool" aria-label={`Find a ${cfg.name} section or tool`} />
          {findOpen && term.length > 1 && (
            <div className="ih-found">
              {found.map((f) => (
                <button key={f.key} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => { setFindOpen(false); setFind(''); pick(f); }}>
                  {f.icon}<span>{text(f.label) || f.key}<small>{[f.group, f.hint].filter(Boolean).join(' · ')}</small></span>
                </button>
              ))}
              {!found.length && <p>Nothing found.</p>}
            </div>
          )}
        </form>
        <div className="ih-actions">
          <Dropdown trigger={['click']} placement="bottomRight" menu={{ items: switchItems, onClick: ({ key }) => history.push(`/hse-management/industry/${key}`) }}>
            <button type="button" className="ih-switch" aria-label="Switch industry">{cfg.name} <DownOutlined /></button>
          </Dropdown>
          <button type="button" className="ih-btn" onClick={() => history.push('/ready-check')}><SafetyCertificateOutlined /><span>Ready Check</span></button>
        </div>
      </div>
      <div className="ih-line2">
        <HoverNav groups={groups} active={active} onSelect={(item) => { if (!item.to) onSelect(item.key); }} label={`${cfg.name} sections`} />
      </div>
      <Drawer title={`${cfg.name} HSE`} placement="left" open={menu} onClose={() => setMenu(false)} width={300} rootClassName="hn-drawer">
        <NavList groups={groups} active={active} onSelect={(item) => { setMenu(false); if (!item.to) onSelect(item.key); }} label={`${cfg.name} sections`} />
        <div className="ih-menu-ind">
          {Object.entries(industries).filter(([k]) => k !== industry).map(([k, v]) => (
            <Button key={k} size="small" onClick={() => { setMenu(false); history.push(`/hse-management/industry/${k}`); }}>{v.name}</Button>
          ))}
        </div>
        <Button block icon={<ArrowLeftOutlined />} onClick={() => { setMenu(false); history.push('/hse-management'); }} style={{ marginTop: 14, height: 44 }}>Back to HSE</Button>
      </Drawer>
    </header>
  );
}
