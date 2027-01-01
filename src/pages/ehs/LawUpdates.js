// New and changed law from official public sources, and the calendar of legal dates. Data: /api/legal/updates, /api/legal/calendar.
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Checkbox, Drawer, Empty, Input, Select, Skeleton, Space, Tag, Typography, message } from 'antd';
import { SettingOutlined } from '@ant-design/icons';
import { apiGet, apiPost, apiPut } from '../../services/api';
import { errText } from './common';
import '../../components/registers/OpRegister.css';

const { Text, Paragraph } = Typography;
const fmt = (d) => new Date(`${d}T12:00:00`).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' });

function Choose({ d, onClose, onSaved }) {
  const [v, setV] = useState({ sources: d.prefs.sources, topics: d.prefs.topics.length || d.prefs.sources.length ? d.prefs.topics : Object.keys(d.topics).slice(0, 4), words: d.prefs.words });
  const [busy, setBusy] = useState(false); const [bad, setBad] = useState('');
  const save = async () => { setBusy(true); setBad(''); try { onSaved(await apiPut('/legal/updates', v)); } catch (e) { setBad(errText(e)); } setBusy(false); };
  return (
    <Drawer open onClose={onClose} width={Math.min(560, window.innerWidth)} title="What do you want to follow?" footer={<>{bad && <Alert type="error" showIcon message={bad} style={{ marginBottom: 8 }} />}<Space><Button type="primary" loading={busy} onClick={save}>Save</Button><Button onClick={onClose}>Cancel</Button></Space></>}>
      <div className="op-label">Official sources</div>
      <Checkbox.Group className="op-many" value={v.sources} onChange={(sources) => setV({ ...v, sources })} options={Object.entries(d.sources).map(([value, s]) => ({ value, label: s.name === s.country ? s.name : `${s.country}: ${s.name}` }))} />
      <Paragraph type="secondary" style={{ marginTop: 8 }}>Is your country not here? There is no open source we can read yet. Add its laws to the register yourself.</Paragraph>
      <div className="op-label" style={{ marginTop: 18 }}>Subjects</div>
      <Checkbox.Group className="op-many" value={v.topics} onChange={(topics) => setV({ ...v, topics })} options={Object.entries(d.topics).map(([value, label]) => ({ value, label }))} />
      <label className="op-label" style={{ marginTop: 18 }} htmlFor="law-words">Always show texts with these words</label>
      <Select id="law-words" mode="tags" open={false} suffixIcon={null} style={{ width: '100%' }} tokenSeparators={[',']} placeholder="For example: 1910.134, asbestos" value={v.words} onChange={(words) => setV({ ...v, words })} />
    </Drawer>);
}

export function LawUpdates({ onRegister }) {
  const [d, setD] = useState(null); const [bad, setBad] = useState(''); const [set, setSet] = useState(false); const [q, setQ] = useState(''); const [show, setShow] = useState('new'); const [busy, setBusy] = useState(0); const [n, setN] = useState(20); const [reading, setReading] = useState(false);
  const load = useCallback(async () => { try { setD(await apiGet('/legal/updates')); setBad(''); } catch (e) { setBad(errText(e)); } }, []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { if (!reading) return undefined; const a = setTimeout(load, 15000); const b = setTimeout(() => { load(); setReading(false); }, 45000); return () => { clearTimeout(a); clearTimeout(b); }; }, [reading, load]);
  if (bad) return <Alert type="error" showIcon message={bad} action={<Button onClick={load}>Try again</Button>} />;
  if (!d) return <Skeleton active />;
  const on = d.prefs.sources.length > 0;
  const mark = async (x, applies) => { setBusy(x.id); try { await apiPost(`/legal/updates/${x.id}/mark`, { applies }); message.success(applies ? 'Added to your legal register' : 'Marked as not for you'); await load(); if (applies && onRegister) onRegister(); } catch (e) { message.error(errText(e)); } setBusy(0); };
  const rows = d.data.filter((x) => (show === 'all' || (show === 'new' ? !x.mark : x.mark && x.mark.applies)) && (!q || `${x.title} ${x.reference} ${x.summary}`.toLowerCase().includes(q.toLowerCase())));
  const down = Object.entries(d.state).filter(([, s]) => s.error).map(([k]) => d.sources[k].name);
  return (
    <div data-testid="law-updates">
      <div className="op-top"><p className="op-intro">New and proposed laws from the official publications. You decide if a text applies to you. This is not legal advice.</p>{d.can_manage && <Button type={on ? 'default' : 'primary'} icon={<SettingOutlined />} onClick={() => setSet(true)}>{on ? 'Change what we follow' : 'Choose what to follow'}</Button>}</div>
      {reading && <Alert type="info" showIcon style={{ marginBottom: 12 }} message="We are reading the official sources now. New texts appear here within a minute." />}
      {down.length > 0 && <Alert type="warning" showIcon style={{ marginBottom: 12 }} message={`We could not read ${down.join(' and ')} at the last try. We try again every hour.`} />}
      {!on ? <Empty description={d.can_manage ? 'Choose the countries and subjects you want to follow. We look twice a day and tell the HSE team about new texts.' : 'Your HSE team has not chosen what to follow yet.'} /> : <>
        <div className="op-tools"><Select aria-label="Which texts" value={show} onChange={setShow} style={{ width: 190 }} options={[{ value: 'new', label: 'To look at' }, { value: 'yes', label: 'Applies to us' }, { value: 'all', label: 'All' }]} /><Input allowClear placeholder="Search" aria-label="Search in the texts" style={{ maxWidth: 300 }} value={q} onChange={(e) => setQ(e.target.value)} /></div>
        {!rows.length && !reading && <Empty description="Nothing here now." />}
        {rows.slice(0, n).map((x) => (
          <div key={x.id} className={`op-card ${x.kind === 'proposed' ? '' : 'op-soon'}`} style={{ marginBottom: 10 }}>
            <div className="op-head"><a href={x.url} target="_blank" rel="noopener noreferrer" className="op-title"><b>{x.title}</b></a><Tag color={x.kind === 'proposed' ? 'default' : 'gold'}>{x.kind === 'proposed' ? 'Proposal' : 'Law'}</Tag></div>
            <div className="op-facts"><span>{x.source_name}, {fmt(x.published)}</span>{x.reference && <span>{x.reference}</span>}{x.effective && <span>In force: {fmt(x.effective)}</span>}{x.comment_by && <span>Comments until {fmt(x.comment_by)}</span>}</div>
            {x.summary && <Paragraph style={{ margin: '8px 0 0' }} ellipsis={{ rows: 2, expandable: true, symbol: 'more' }}>{x.summary}</Paragraph>}
            {d.can_manage && (!x.mark ? <Space wrap className="op-acts"><Button size="small" type="primary" ghost loading={busy === x.id} onClick={() => mark(x, true)}>Applies to us</Button><Button size="small" disabled={busy === x.id} onClick={() => mark(x, false)}>Not for us</Button></Space>
              : <Space wrap className="op-acts"><Text type="secondary">{x.mark.applies ? 'In your legal register' : 'Not for us'}</Text><Button size="small" type="link" disabled={busy === x.id} onClick={() => mark(x, !x.mark.applies)}>Change</Button></Space>)}
          </div>))}
        {rows.length > n && <Button onClick={() => setN(n + 40)}>Show more ({rows.length - n})</Button>}
      </>}
      {set && <Choose d={d} onClose={() => setSet(false)} onSaved={(r) => { setSet(false); setReading(!!r.reading); load(); }} />}
    </div>);
}

const KIND = { evaluation: ['blue', 'Evaluation'], filing: ['purple', 'Yearly report'], force: ['gold', 'New law'], comment: ['default', 'Comments'] };
export function LegalCalendar() {
  const [d, setD] = useState(null); const [bad, setBad] = useState('');
  const load = useCallback(() => apiGet('/legal/calendar').then((r) => { setD(r); setBad(''); }).catch((e) => setBad(errText(e))), []);
  useEffect(() => { load(); }, [load]);
  if (bad) return <Alert type="error" showIcon message={bad} action={<Button onClick={load}>Try again</Button>} />;
  if (!d) return <Skeleton active />;
  const months = {}; d.data.forEach((x) => { const k = x.days < 0 ? 'Overdue' : new Date(`${x.date}T12:00:00`).toLocaleDateString([], { month: 'long', year: 'numeric' }); (months[k] = months[k] || []).push(x); });
  return (
    <div data-testid="legal-calendar"><p className="op-intro">The next 12 months: evaluations from your register, laws that come into force, and yearly reports. Check each date with the authority.</p>
      {!d.data.length && <Empty description="No dates yet. Evaluate your requirements, or choose what to follow under Law updates." />}
      {Object.entries(months).map(([m, xs]) => <section key={m}><h3 className="op-h" style={{ margin: '18px 0 8px', fontSize: 17 }}>{m}</h3>{xs.map((x, i) => (
        <div key={i} className={`op-card ${x.days < 0 ? 'op-stop' : x.days <= 30 ? 'op-soon' : ''}`} style={{ marginBottom: 8 }}><div className="op-head"><b>{fmt(x.date)}: {x.url ? <a href={x.url} target="_blank" rel="noopener noreferrer">{x.title}</a> : x.title}</b><Tag color={KIND[x.kind][0]}>{KIND[x.kind][1]}</Tag></div>
          <div className="op-facts"><span>{x.text}</span><span>{x.days < 0 ? `${-x.days} days late` : x.days === 0 ? 'Today' : `In ${x.days} day${x.days === 1 ? '' : 's'}`}</span></div></div>))}</section>)}
    </div>);
}
