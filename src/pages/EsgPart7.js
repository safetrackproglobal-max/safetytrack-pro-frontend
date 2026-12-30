// ESG part 7 (2026-12-28): explanations of changes, narrative preview + approval, reconciliation, ESG data tools (CSV import,
// gaps, owners, factor changes), section sign-off, version compare, materiality year on year, Scope 3 target, board view.
// Data: /api/esg/explanations, /narrative, /reconciliation, /data/import|gaps|template.csv, /owners, /factor-drift, /signoffs,
// /reports/compare, /reports/<id>/certificate.pdf, /materiality/compare, /settings7, /scope3/target, /board (app.py "ESG PART 7").
import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Alert, Button, Card, Col, Empty, Input, InputNumber, Modal, Row, Select, Skeleton, Space, Statistic, Table, Tag, Tooltip, Typography, Upload, message,
} from 'antd';
import { CheckCircleOutlined, CopyOutlined, DownloadOutlined, EditOutlined, RobotOutlined, UploadOutlined } from '@ant-design/icons';
import { apiCall, apiDownload, apiGet, apiPost, apiPut } from '../services/api';
import { needParts } from '../services/replyShape';

const { Text, Paragraph, Title } = Typography;
const err = (e) => e?.data?.error || e?.response?.data?.error || e?.message || 'Something went wrong';
const fmt = (v, d = 2) => (typeof v === 'number' ? v.toLocaleString(undefined, { maximumFractionDigits: d }) : v ?? '-');
const card = { borderRadius: 12, marginBottom: 12 };
export const when = (s) => (s ? new Date(s).toLocaleString() : '-');

export const LastUpdated = ({ at }) => (at ? <Text type="secondary" style={{ fontSize: 12 }}>Last updated {when(at)}</Text> : null);

// ------------------------------------------------------------------ "why did it change?"
export const ExplainModal = ({ year, label, text, onClose, onSaved }) => {
  const [v, setV] = useState(text || '');
  const save = async () => {
    try { await apiPut('/esg/explanations', { year, label, text: v }); message.success('Saved with the report'); onSaved && onSaved(); onClose(); } catch (e) { message.error(err(e)); }
  };
  return (
    <Modal open onCancel={onClose} onOk={save} okText="Save" title={`Why did it change? ${label}`} destroyOnClose>
      <Paragraph type="secondary" style={{ fontSize: 12 }}>Saved with the report narrative: it appears in the PDF under "Why figures changed from last year" and in the assurance pack.</Paragraph>
      <Input.TextArea rows={4} value={v} onChange={(e) => setV(e.target.value)} maxLength={2000} showCount placeholder="e.g. New haul trucks from March; the second shift added 40% more diesel." />
    </Modal>
  );
};

// ------------------------------------------------------------------ narrative: write, preview, edit, approve
const SECS = [['summary', 'Summary'], ['environment', 'Environment'], ['social', 'Social'], ['governance', 'Governance'], ['climate_risk', 'Climate risk']];
export const EsgNarrativeEditor = ({ year, location }) => {
  const [saved, setSaved] = useState(null);
  const [draft, setDraft] = useState(null);
  const [gaps, setGaps] = useState([]);
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => apiGet(`/esg/narrative?year=${year}`).then((r) => setSaved(r.data && r.data.sections ? r.data : null)).catch(() => setSaved(null)), [year]);
  useEffect(() => { setDraft(null); load(); }, [load]);
  const write = async () => {
    setBusy(true);
    try {
      const r = await apiPost('/esg/ai-narrative', { year, location: location || undefined });
      const n = r.data.narrative;
      setDraft({ origin: 'ai', sections: { ...Object.fromEntries(SECS.map(([k]) => [k, n[k] || ''])), priorities: n.priorities || [] } });
      setGaps(n.data_gaps || []);
    } catch (e) { message.error(err(e)); } finally { setBusy(false); }
  };
  const save = async () => {
    try { const r = await apiPut('/esg/narrative', { year, sections: draft.sections, origin: draft.origin }); setSaved(r.data && r.data.sections ? r.data : null); setDraft(null); message.success('Saved as a draft: an approver signs it off'); } catch (e) { message.error(err(e)); }
  };
  const act = async (a) => { try { const r = await apiPost(`/esg/narrative/${a}`, { year }); setSaved(r.data && r.data.sections ? r.data : null); } catch (e) { message.error(err(e)); } };
  const text = (s) => SECS.filter(([k]) => s[k]).map(([k, l]) => `${l}\n${s[k]}`).join('\n\n');
  return (
    <Card size="small" style={card} data-testid="esg-narrative" title={<span><RobotOutlined /> ESG narrative</span>}
      extra={saved && <Tag color={saved.status === 'approved' ? 'green' : 'gold'}>{saved.label}</Tag>}>
      <Paragraph type="secondary" style={{ marginBottom: 8 }}>AI writes a first draft from your figures{location ? ` and the weather at ${location}` : ''}. You read and edit it here; nothing goes into the report until you save it, and it stays marked as a draft until an approver approves it.</Paragraph>
      {!draft && (
        <Space wrap>
          <Button type="primary" loading={busy} onClick={write} icon={<RobotOutlined />}>{saved ? 'Write a new AI draft' : `Write the ${year} narrative with AI`}</Button>
          <Button icon={<EditOutlined />} onClick={() => setDraft({ origin: saved ? 'edited' : 'manual', sections: saved ? { ...saved.sections } : {} })}>{saved ? 'Edit the saved text' : 'Write it myself'}</Button>
          {saved && saved.status !== 'approved' && <Button onClick={() => act('approve')} icon={<CheckCircleOutlined />}>Approve for the report</Button>}
          {saved && saved.status === 'approved' && <Button onClick={() => act('unapprove')}>Withdraw approval</Button>}
          {saved && <Button icon={<CopyOutlined />} onClick={() => { navigator.clipboard?.writeText(text(saved.sections)); message.success('Copied'); }}>Copy</Button>}
        </Space>
      )}
      {draft && (
        <div style={{ marginTop: 10 }} data-testid="narr-preview">
          <Alert type="info" showIcon style={{ marginBottom: 8 }} message={draft.origin === 'ai' ? 'Preview of the AI draft: edit it before saving.' : 'Edit the text, then save.'} />
          {SECS.map(([k, l]) => (
            <div key={k} style={{ marginBottom: 8 }}><Text strong>{l}</Text>
              <Input.TextArea autoSize={{ minRows: 2, maxRows: 10 }} value={draft.sections[k] || ''} maxLength={6000}
                onChange={(e) => setDraft({ ...draft, origin: draft.origin === 'ai' ? 'edited' : draft.origin, sections: { ...draft.sections, [k]: e.target.value } })} /></div>
          ))}
          {gaps.length > 0 && <Alert type="warning" showIcon style={{ marginBottom: 8 }} message="Data gaps the AI found" description={<ul style={{ margin: 0, paddingLeft: 16 }}>{gaps.map((g) => <li key={g}>{g}</li>)}</ul>} />}
          <Space><Button type="primary" onClick={save}>Save to the report (draft)</Button><Button onClick={() => setDraft(null)}>Discard</Button></Space>
        </div>
      )}
      {!draft && saved && (
        <div style={{ marginTop: 12 }}>
          {SECS.filter(([k]) => saved.sections[k]).map(([k, l]) => <div key={k} style={{ marginBottom: 8 }}><Text strong>{l}</Text><Paragraph style={{ marginBottom: 0, whiteSpace: 'pre-wrap' }}>{saved.sections[k]}</Paragraph></div>)}
          <Text type="secondary" style={{ fontSize: 12 }}>Saved by {saved.updated_by || '-'} {when(saved.updated_at)}{saved.approved_at ? ` · approved by ${saved.approved_by} ${when(saved.approved_at)}` : ''}</Text>
        </div>
      )}
    </Card>
  );
};

// ------------------------------------------------------------------ reconciliation
const RST = { ok: ['green', 'Matches'], check: ['red', 'Check'], explained: ['blue', 'Explained'], no_control: ['default', 'No control total'] };
export const EsgReconciliation = ({ year, locked }) => {
  const [d, setD] = useState(null);
  const [edit, setEdit] = useState(null);
  const load = useCallback(() => apiGet(`/esg/reconciliation?year=${year}`).then((r) => setD(r.data)).catch((e) => setD({ error: err(e) })), [year]);
  useEffect(() => { setD(null); load(); }, [load]);
  const save = async () => {
    try { const r = await apiPut('/esg/reconciliation', { year, key: edit.key, value: edit.value, source: edit.source, explanation: edit.explanation }); setD(r.data); setEdit(null); message.success('Saved'); } catch (e) { message.error(err(e)); }
  };
  if (!d) return <Skeleton active />;
  if (d.error || !Array.isArray(d.lines)) return <Alert type="warning" showIcon message={d.error || 'Not available right now.'} />;
  return (
    <Card style={card} title="Reconciliation: recorded vs independent totals" data-testid="esg-recon">
      <Paragraph type="secondary" style={{ fontSize: 12 }}>{d.note}</Paragraph>
      <Table size="small" rowKey="key" pagination={false} dataSource={d.lines} scroll={{ x: 900 }} locale={{ emptyText: <Empty description="No GHG entries, hours or waste for this year yet" /> }}
        columns={[
          { title: 'Line', dataIndex: 'name', render: (v, r) => <div><Text strong>{v}</Text><div><Text type="secondary" style={{ fontSize: 12 }}>Recorded in {r.recorded_in}</Text></div></div> },
          { title: 'Recorded', render: (_, r) => (r.recorded == null ? '-' : `${fmt(r.recorded)} ${r.unit}`) },
          { title: 'Control total', render: (_, r) => (r.control == null ? <Text type="secondary">{r.control_what}</Text> : <div>{fmt(r.control)} {r.unit}<div><Text type="secondary" style={{ fontSize: 12 }}>{r.control_source}</Text></div></div>) },
          { title: 'Difference', render: (_, r) => (r.difference_pct == null ? '-' : <Text type={r.state === 'check' ? 'danger' : undefined}>{r.difference_pct > 0 ? '+' : ''}{r.difference_pct}%</Text>) },
          { title: 'State', render: (_, r) => <div><Tag color={RST[r.state][0]}>{RST[r.state][1]}</Tag>{r.explanation && <div><Text type="secondary" style={{ fontSize: 12 }}>{r.explanation}</Text></div>}</div> },
          { title: '', render: (_, r) => !locked && <Button size="small" onClick={() => setEdit({ key: r.key, name: r.name, unit: r.unit, value: r.control, source: r.control_source || '', explanation: r.explanation || '', what: r.control_what })}>{r.control == null ? 'Enter total' : 'Edit'}</Button> },
        ]} />
      <Text type="secondary" style={{ fontSize: 12 }}>Tolerance: {d.tolerance_pct}% (change it in ESG settings).</Text>
      <Modal open={!!edit} title={edit ? `Control total: ${edit.name}` : ''} onCancel={() => setEdit(null)} onOk={save} okText="Save">
        {edit && <>
          <Paragraph type="secondary" style={{ fontSize: 12 }}>{edit.what}</Paragraph>
          <InputNumber style={{ width: '100%', marginBottom: 8 }} min={0} value={edit.value} onChange={(v) => setEdit({ ...edit, value: v })} addonAfter={edit.unit} placeholder="Total from the independent source" />
          <Input style={{ marginBottom: 8 }} value={edit.source} onChange={(e) => setEdit({ ...edit, source: e.target.value })} maxLength={300} placeholder="Where it comes from (e.g. fuel invoices Jan-Dec, payroll report)" />
          <Input.TextArea rows={2} value={edit.explanation} onChange={(e) => setEdit({ ...edit, explanation: e.target.value })} maxLength={1000} placeholder="Explanation of any difference (stock change, contractors' fuel...)" />
        </>}
      </Modal>
    </Card>
  );
};

// ------------------------------------------------------------------ ESG data tools
export const EsgImport = ({ year, onDone }) => {
  const [open, setOpen] = useState(false);
  const [csv, setCsv] = useState('');
  const [res, setRes] = useState(null);
  const run = async (commit) => {
    try { const r = await apiPost('/esg/data/import', { csv, commit }); setRes(r); if (commit && r.saved) { message.success(`${r.saved} readings imported`); setOpen(false); setCsv(''); setRes(null); onDone && onDone(); } } catch (e) { message.error(err(e)); }
  };
  const bad = (res?.rows || []).filter((r) => !r.ok);
  return (
    <>
      <Button icon={<UploadOutlined />} onClick={() => setOpen(true)} data-testid="esg-import">Bulk import (CSV)</Button>
      <Modal open={open} width={760} title="Import readings from a CSV file" onCancel={() => setOpen(false)} footer={[
        <Button key="t" icon={<DownloadOutlined />} onClick={() => apiDownload('/esg/data/template.csv', 'esg-data-template.csv').catch((e) => message.error(err(e)))}>Template</Button>,
        <Button key="c" onClick={() => run(false)} disabled={!csv}>Check the file</Button>,
        <Button key="s" type="primary" disabled={!res || bad.length > 0 || !res.valid} onClick={() => run(true)}>Import {res?.valid || ''} rows</Button>]}>
        <Paragraph type="secondary" style={{ fontSize: 12 }}>Columns: metric_key, period (YYYY-MM), value, site, evidence, notes. Every row is checked like a manual entry, evidence included. Nothing is saved until every row is valid.</Paragraph>
        <Upload accept=".csv,text/csv" showUploadList={false} beforeUpload={(f) => { f.text().then((t) => { setCsv(t); setRes(null); }); return false; }}><Button icon={<UploadOutlined />}>Choose a CSV file</Button></Upload>
        {csv && <Text type="secondary" style={{ marginLeft: 8 }}>{csv.split('\n').length - 1} lines loaded</Text>}
        {res && <>
          <Alert style={{ margin: '10px 0' }} type={bad.length ? 'error' : 'success'} showIcon message={bad.length ? `${bad.length} row(s) to fix` : `${res.valid} rows ready to import`} />
          <Table size="small" rowKey="row" pagination={{ pageSize: 8, hideOnSinglePage: true }} dataSource={res.rows}
            columns={[{ title: 'Row', dataIndex: 'row', width: 60 }, { title: 'Result', render: (_, r) => (r.ok ? <span><Tag color="green">ok</Tag>{r.label} {r.period}: {fmt(r.value)}{r.warning && <Text type="warning"> {r.warning}</Text>}</span> : <span><Tag color="red">fix</Tag>{r.error}</span>) }]} />
        </>}
      </Modal>
    </>
  );
};

export const EsgGaps = ({ year }) => {
  const [g, setG] = useState(null);
  useEffect(() => { apiGet(`/esg/data/gaps?year=${year}`).then((r) => setG(r.data)).catch(() => setG([])); }, [year]);
  if (!Array.isArray(g)) return null;
  return (
    <Card size="small" style={card} title={`Missing months (${g.length})`} data-testid="esg-gaps">
      {!g.length ? <Text type="secondary">No gaps: every figure added up over the year has a reading for each month so far.</Text>
        : g.map((x) => <div key={x.metric_key} style={{ padding: '3px 0' }}><Text strong>{x.label}</Text>: <Text type="danger">{x.missing_names.join(', ')}</Text>{!x.readings && <Text type="secondary"> (owner set, no readings yet)</Text>}</div>)}
    </Card>
  );
};

export const EsgOwners = ({ catalogue }) => {
  const [o, setO] = useState({});
  const [people, setPeople] = useState([]);
  useEffect(() => { apiGet('/esg/owners').then((r) => setO(r.data || {})).catch(() => {}); apiGet('/inspections/people').then((r) => setPeople(r.data || [])).catch(() => {}); }, []);
  const set = async (k, v) => { try { const r = await apiPut('/esg/owners', { metric_key: k, owner_id: v || null }); setO(r.data); } catch (e) { message.error(err(e)); } };
  return (
    <Card size="small" style={card} title="Who enters each figure" data-testid="esg-owners">
      <Paragraph type="secondary" style={{ fontSize: 12 }}>The owner gets a reminder after the 5th of each month when last month's reading is missing.</Paragraph>
      <Row gutter={[8, 6]}>{(catalogue || []).filter((c) => c.agg === 'sum').map((c) => (
        <Col xs={24} md={12} key={c.key}><div style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Text style={{ flex: 1, fontSize: 13 }}>{c.label}</Text>
          <Select size="small" style={{ width: 180 }} allowClear showSearch optionFilterProp="label" placeholder="No owner" value={o[c.key]?.owner_id}
            onChange={(v) => set(c.key, v)} options={people.map((p) => ({ value: p.id, label: p.name }))} /></div></Col>))}</Row>
    </Card>
  );
};

export const EsgFactorDrift = ({ year }) => {
  const [d, setD] = useState(null);
  useEffect(() => { apiGet(`/esg/factor-drift?year=${year}`).then((r) => setD(r.data)).catch(() => setD(null)); }, [year]);
  if (!d || !Array.isArray(d.sources) || !d.sources.length) return null;
  return (
    <Card size="small" style={card} title="Emission factor changes" data-testid="esg-drift">
      <Paragraph type="secondary" style={{ fontSize: 12 }}>{d.note}</Paragraph>
      <Table size="small" rowKey="source_key" pagination={false} dataSource={d.sources}
        columns={[{ title: 'Source', dataIndex: 'source' }, { title: 'Entries', dataIndex: 'entries' }, { title: 'Factor used', render: (_, r) => r.used_factors.join(', ') },
          { title: 'Current factor', render: (_, r) => <span>{r.current_factor}<div><Text type="secondary" style={{ fontSize: 11 }}>{r.current_source}</Text></div></span> },
          { title: 't CO2e now', dataIndex: 't_now', render: (v) => fmt(v, 1) }, { title: 'With current factor', dataIndex: 't_with_current', render: (v) => fmt(v, 1) },
          { title: 'Change', dataIndex: 'change_t', render: (v) => `${v > 0 ? '+' : ''}${fmt(v, 1)} t` }]} />
    </Card>
  );
};

// ------------------------------------------------------------------ versions: sign-off, compare
export const EsgSignoffs = ({ year, locked }) => {
  const [d, setD] = useState(null);
  const load = useCallback(() => apiGet(`/esg/signoffs?year=${year}`).then((r) => setD(r.data)).catch(() => setD([])), [year]);
  useEffect(() => { load(); }, [load]);
  const act = async (section, on) => {
    try { const r = on ? await apiPost('/esg/signoffs', { year, section }) : await apiDeleteBody('/esg/signoffs', { year, section }); setD(r.data); } catch (e) { message.error(err(e)); }
  };
  if (!Array.isArray(d)) return null;
  return (
    <Card size="small" style={card} title={`Section sign-off ${year} (${d.filter((s) => s.signed).length} of ${d.length})`} data-testid="esg-signoffs">
      <Paragraph type="secondary" style={{ fontSize: 12 }}>The person responsible for each section confirms the figures before the version goes for approval. Each sign-off is in the change log.</Paragraph>
      {d.map((s) => (
        <div key={s.section} style={{ display: 'flex', gap: 8, alignItems: 'center', padding: '4px 0' }}>
          <Text style={{ flex: 1 }}>{s.name}</Text>
          {s.signed ? <Text type="success"><CheckCircleOutlined /> {s.by}, {when(s.at)}</Text> : <Tag>not signed</Tag>}
          {!locked && (s.signed ? <Button size="small" onClick={() => act(s.section, false)}>Withdraw</Button> : <Button size="small" type="primary" onClick={() => act(s.section, true)}>Sign off</Button>)}
        </div>))}
    </Card>
  );
};
const apiDeleteBody = (path, body) => apiCall('DELETE', path, body);

export const EsgCompare = ({ versions }) => {
  const frozen = (versions || []).filter((v) => v.snapshot_hash);
  const [a, setA] = useState(frozen[1]?.id);
  const [b, setB] = useState(frozen[0]?.id);
  const [d, setD] = useState(null);
  if (frozen.length < 2) return null;
  const run = async () => { try { const r = await apiGet(`/esg/reports/compare?a=${a}&b=${b}`); setD(r.data); } catch (e) { message.error(err(e)); } };
  const opts = frozen.map((v) => ({ value: v.id, label: `Version ${v.version} (${v.status_text})` }));
  return (
    <Card size="small" style={card} title="Compare versions" data-testid="esg-compare">
      <Space wrap><Select style={{ width: 220 }} value={a} onChange={setA} options={opts} /><Text>with</Text><Select style={{ width: 220 }} value={b} onChange={setB} options={opts} /><Button type="primary" onClick={run} disabled={!a || !b || a === b}>Compare</Button></Space>
      {d && <Table style={{ marginTop: 10 }} size="small" rowKey="label" pagination={{ pageSize: 12, hideOnSinglePage: true }} dataSource={d.rows}
        rowClassName={(r) => (r.change !== 'same' ? 'esg-changed' : '')}
        columns={[{ title: 'Figure', dataIndex: 'label' }, { title: `v${d.a.version}`, render: (_, r) => fmt(r.a) }, { title: `v${d.b.version}`, render: (_, r) => <Text strong={r.change !== 'same'}>{fmt(r.b)}</Text> },
          { title: 'Change', render: (_, r) => (r.change === 'same' ? <Text type="secondary">same</Text> : <Tag color={r.change === 'changed' ? 'orange' : 'blue'}>{r.change}{r.pct != null ? ` ${r.pct > 0 ? '+' : ''}${r.pct}%` : ''}</Tag>) }]} />}
      {d && <Text type="secondary" style={{ fontSize: 12 }}>{d.changed} figure(s) differ.</Text>}
    </Card>
  );
};

// ------------------------------------------------------------------ materiality year on year
const MCH = { new: ['red', 'Newly material'], removed: ['blue', 'No longer material'], same: ['default', 'No change'], not_assessed: ['default', 'Not assessed both years'] };
export const EsgMaterialityCompare = ({ year }) => {
  const [d, setD] = useState(null);
  useEffect(() => { apiGet(`/esg/materiality/compare?year=${year}`).then((r) => setD(r.data)).catch(() => setD(null)); }, [year]);
  if (!d || !Array.isArray(d.rows)) return null;
  return (
    <Card size="small" style={card} title={`Materiality: ${year - 1} to ${year}`} data-testid="esg-mat-compare">
      <Table size="small" rowKey="topic" pagination={false} dataSource={d.rows}
        columns={[{ title: 'Topic', render: (_, r) => <span><Text strong>{r.topic}</Text> {r.name}</span> },
          { title: String(year - 1), render: (_, r) => (r.last_scores ? `impact ${fmt(r.last_scores.impact, 1)} · financial ${fmt(r.last_scores.financial, 1)}${r.last_threshold ? ` (threshold ${r.last_threshold})` : ''}` : '-') },
          { title: String(year), render: (_, r) => (r.scores ? `impact ${fmt(r.scores.impact, 1)} · financial ${fmt(r.scores.financial, 1)}${r.threshold ? ` (threshold ${r.threshold})` : ''}` : '-') },
          { title: 'Change', render: (_, r) => <Tag color={MCH[r.change][0]}>{MCH[r.change][1]}</Tag> }]} />
    </Card>
  );
};

// ------------------------------------------------------------------ Scope 3 target
export const EsgScope3Target = () => {
  const [d, setD] = useState(undefined);
  useEffect(() => { apiGet('/esg/scope3/target').then((r) => setD(r.data)).catch(() => setD(null)); }, []);
  if (d === undefined) return null;
  if (!d || d.base_t === undefined) return <Alert style={card} type="info" showIcon message="No Scope 3 target set" description="Set a Scope 3 target (base year, target year, % cut) in ESG settings to track it here (IFRS S2 targets, ESRS E1-4)." />;
  return (
    <Card size="small" style={card} title={`Scope 3 target: -${d.target_pct}% by ${d.target_year} (base ${d.base_year})`} data-testid="esg-s3-target">
      <Row gutter={12}>
        <Col xs={12} md={6}><Statistic title={`Base ${d.base_year}`} value={d.base_t} suffix="t" /></Col>
        <Col xs={12} md={6}><Statistic title={`Goal ${d.target_year}`} value={d.goal_t} suffix="t" /></Col>
        <Col xs={12} md={6}><Statistic title={`Latest ${d.latest_year || '-'}`} value={d.latest_t ?? '-'} suffix={d.latest_t != null ? 't' : ''} /></Col>
        <Col xs={12} md={6}>{d.on_track == null ? <Statistic title="On track" value="-" /> : <Statistic title={`Straight line ${d.latest_year}: ${fmt(d.on_line_t)} t`} value={d.on_track ? 'On track' : 'Behind'} valueStyle={{ color: d.on_track ? '#389e0d' : '#cf1322', fontSize: 18 }} />}</Col>
      </Row>
      <Text type="secondary" style={{ fontSize: 12 }}>{d.note} <Link to="/esg?tab=materiality">See climate on the materiality heatmap</Link>.</Text>
    </Card>
  );
};

// ------------------------------------------------------------------ board read-only page (/esg-board)
export const EsgBoardPage = () => {
  const [d, setD] = useState(undefined);
  const [year, setYear] = useState(null);
  useEffect(() => { apiGet(`/esg/board${year ? `?year=${year}` : ''}`).then((r) => setD(r.data ? needParts(r.data, 'status_text', 'year', 'years', 'metrics') : null)).catch((e) => setD({ error: err(e) })); }, [year]);
  if (d === undefined) return <div style={{ padding: 16 }}><Skeleton active /></div>;
  if (!d || d.error) return <div style={{ padding: 16, maxWidth: 900, margin: '0 auto' }}><Card><Empty description={d?.error || 'No ESG version has been frozen yet.'} /></Card></div>;
  const mats = (d.materiality?.topics || []).filter((t) => t.material);
  const draft = d.status !== 'published';
  return (
    <div style={{ padding: 16, maxWidth: 960, margin: '0 auto', position: 'relative' }} data-testid="esg-board">
      {draft && <div aria-hidden style={{ position: 'fixed', top: '40%', left: 0, right: 0, textAlign: 'center', fontSize: 96, fontWeight: 800, color: 'rgba(207,19,34,0.07)', transform: 'rotate(-18deg)', pointerEvents: 'none', zIndex: 0 }}>{d.status_text.toUpperCase()}</div>}
      <Space wrap style={{ justifyContent: 'space-between', width: '100%' }}>
        <div><Text type="secondary">{d.company} · board view (read only)</Text><Title level={2} style={{ margin: '2px 0' }}>ESG performance {d.year}</Title></div>
        <Select value={d.year} onChange={setYear} style={{ width: 110 }} options={(d.years || []).map((y) => ({ value: y, label: y }))} />
      </Space>
      <Space wrap style={{ marginBottom: 8 }}><Tag color={draft ? 'gold' : 'green'}>Version {d.version}: {d.status_text}</Tag>{d.approved_by && <Text type="secondary">Approved by {d.approved_by} {when(d.approved_at)}</Text>}<Text type="secondary">Completeness {d.completeness_pct}%</Text></Space>
      <Alert type={d.fingerprint_ok ? 'success' : 'error'} showIcon message={d.fingerprint_ok ? 'Figures match the frozen version' : 'Figures do not match the frozen version: ask the ESG lead'}
        description={<span style={{ fontSize: 12, wordBreak: 'break-all' }}>Fingerprint (SHA-256): {d.snapshot_hash}. A SHA-256 fingerprint of the frozen figures: any change to a figure would change it.</span>} />
      {d.narrative?.sections?.summary && <Card size="small" style={{ marginTop: 12 }} title={<span>Summary {d.narrative.status !== 'approved' && <Tag color="gold">draft</Tag>}</span>}><Paragraph style={{ whiteSpace: 'pre-wrap', margin: 0 }}>{d.narrative.sections.summary}</Paragraph></Card>}
      {mats.length > 0 && <Card size="small" title="Material topics" style={{ marginTop: 12 }}>{mats.map((t) => <div key={t.topic}><b>{t.topic}</b> {t.name} <Text type="secondary">(impact {fmt(t.impact, 1)}, financial {fmt(t.financial, 1)})</Text></div>)}</Card>}
      {['E', 'S', 'G'].map((p) => {
        const rows = d.metrics.filter((m) => m.pillar === p);
        return rows.length ? <Card key={p} size="small" style={{ marginTop: 12 }} title={{ E: 'Environment', S: 'Social', G: 'Governance' }[p]}>
          {rows.map((m) => <div key={m.label} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '5px 0', borderBottom: '1px solid #f0f0f0' }}>
            <span>{m.label}<br /><Text type="secondary" style={{ fontSize: 11 }}>{m.code}</Text></span>
            <span style={{ whiteSpace: 'nowrap' }}>{m.measured ? <b>{fmt(m.value)} <Text type="secondary">{m.unit}</Text></b> : <Text type="secondary">not measured</Text>}</span></div>)}</Card> : null;
      })}
      <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 12 }}>{d.note}</Paragraph>
    </div>
  );
};

// ------------------------------------------------------------------ decarbonisation templates
export const PROJECT_TEMPLATES = [
  { key: 'biofuel', label: 'Diesel to biofuel blend', match: /diesel/i, category: 'fuel_switch', hint: 'Set the % cut to the share of fossil diesel replaced (for example B20 = 20%). Report biogenic CO2 separately.' },
  { key: 'solar', label: 'Solar PV', match: /electric|grid/i, category: 'solar', hint: 'Set the % of grid electricity the panels will supply (from the installer\'s yield estimate).' },
  { key: 'led', label: 'LED lighting', match: /electric|grid/i, category: 'efficiency', hint: 'Set the % of electricity used for lighting that LEDs save (from your lighting survey).' },
  { key: 'fleet', label: 'Fleet electrification', match: /diesel|petrol/i, category: 'fleet_electric', hint: 'Set the % of fleet fuel replaced; add the extra electricity as a separate line if it is large.' },
  { key: 'refrigerant', label: 'Refrigerant change (low-GWP)', match: /refrigerant|r-?\d/i, category: 'refrigerant', hint: 'Set the % of refrigerant leakage emissions removed by the new gas.' },
];

export const CopyHint = ({ text }) => <Tooltip title={text}><Text type="secondary" style={{ fontSize: 12, borderBottom: '1px dotted #8c8c8c', cursor: 'help' }}>Why we ask</Text></Tooltip>;
