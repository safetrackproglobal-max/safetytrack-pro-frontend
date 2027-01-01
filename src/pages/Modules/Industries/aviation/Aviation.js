// Aviation safety management system (HSE > Aviation): SMS readiness by ICAO element, occurrence and hazard reports,
// hazard register on the ICAO 5 x 5 matrix, safety performance indicators with alert levels, SMS set-up.
// Backend: /api/aviation/sms/*.
import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert, Button, Card, Checkbox, DatePicker, Drawer, Input, InputNumber, Progress, Select, Space, Switch, Table, Tag, Typography, message,
} from 'antd';
import {
  CheckCircleFilled, ExclamationCircleFilled, CloseCircleFilled, QuestionCircleFilled, PlusOutlined, AlertOutlined, AuditOutlined, LineChartOutlined,
  SafetyCertificateOutlined, SettingOutlined,
} from '@ant-design/icons';
import OpRegister from '../../../../components/registers/OpRegister';
import dayjs from 'dayjs';
import { useHistory, useLocation } from 'react-router-dom';
import api from '../../../../services/api';

const { Text, Paragraph } = Typography;
const errOf = (e, d) => (e && e.response && e.response.data && e.response.data.error) || d;
const ST = {
  ok: [<CheckCircleFilled key="i" style={{ color: '#0aac23' }} />, 'In place'],
  attention: [<ExclamationCircleFilled key="i" style={{ color: '#d97706' }} />, 'Needs attention'],
  missing: [<CloseCircleFilled key="i" style={{ color: '#dc3c3d' }} />, 'Missing'],
  manual: [<QuestionCircleFilled key="i" style={{ color: '#6b7280' }} />, 'Check yourself'],
};
const TOL = { intolerable: ['#dc3c3d', 'Intolerable'], tolerable: ['#fbb315', 'Tolerable'], acceptable: ['#0aac23', 'Acceptable'] };
const CLASS_COLOR = { accident: 'red', serious_incident: 'volcano', incident: 'orange', occurrence: 'blue', hazard: 'purple' };

function useMeta() {
  const [m, setM] = useState(null);
  useEffect(() => { api.get('/aviation/sms/meta').then((r) => setM(r.data)).catch(() => message.error('Could not load the SMS lists.')); }, []);
  return m;
}

const TolTag = ({ idx, tol }) => (idx ? <Tag color={TOL[tol][0]} style={{ color: tol === 'tolerable' ? '#0b0b0b' : '#fff' }}>{idx} · {TOL[tol][1]}</Tag> : null);

function Readiness() {
  const [d, setD] = useState(null);
  const history = useHistory();
  const location = useLocation();
  useEffect(() => { api.get('/aviation/sms/overview').then((r) => setD(r.data)).catch(() => message.error('Could not load the SMS readiness.')); }, []);
  if (!d) return <Card loading />;
  const open = (link) => (link.startsWith('/') ? history.push(link) : history.replace({ pathname: location.pathname, search: `?tab=${link}` }));
  return (
    <Card title={`SMS readiness: ${d.ok} of ${d.total} ICAO elements in place`}>
      <Progress percent={Math.round((100 * d.ok) / d.total)} strokeColor="#0aac23" style={{ maxWidth: 420 }} />
      <Space wrap style={{ margin: '8px 0' }}>
        <Tag>{d.counts.reports_90d} reports in 90 days</Tag><Tag>{d.counts.open_reports} open reports</Tag>
        {d.counts.mandatory_not_sent > 0 && <Tag color="red">{d.counts.mandatory_not_sent} mandatory reports not sent to the authority</Tag>}
        <Tag>{d.counts.open_hazards} open hazards</Tag>{d.counts.intolerable > 0 && <Tag color="red">{d.counts.intolerable} intolerable</Tag>}
      </Space>
      <Paragraph type="secondary">{d.note}</Paragraph>
      <Table size="small" rowKey="element" pagination={false} dataSource={d.elements}
        columns={[{ title: 'Element', dataIndex: 'element', width: 80 }, { title: 'Requirement', dataIndex: 'title' },
          { title: 'State', key: 's', width: 170, render: (_, r) => <span>{ST[r.state][0]} {ST[r.state][1]}</span> },
          { title: 'Evidence', dataIndex: 'evidence' }, { title: '', key: 'l', width: 80, render: (_, r) => <Button size="small" onClick={() => open(r.link)}>Open</Button> }]} />
    </Card>
  );
}

function Reports({ meta }) {
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState(null);
  const [assess, setAssess] = useState(null);
  const [hazards, setHazards] = useState([]);
  const load = useCallback(() => {
    api.get('/aviation/sms/reports').then((r) => setRows(r.data.data)).catch(() => message.error('Could not load reports.'));
    api.get('/aviation/sms/hazards').then((r) => setHazards(r.data.data)).catch(() => {});
  }, []);
  useEffect(() => { load(); }, [load]);
  const send = async () => {
    try { const r = await api.post('/aviation/sms/reports', form); message.success(r.data.message); setForm(null); load(); } catch (e) { message.error(errOf(e, 'Could not send the report.')); }
  };
  const save = async () => {
    try { await api.put(`/aviation/sms/reports/${assess.id}`, assess); message.success('Saved'); setAssess(null); load(); } catch (e) { message.error(errOf(e, 'Could not save.')); }
  };
  if (!meta) return <Card loading />;
  return (
    <Card title="Safety reports (occurrences and hazards)" extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => setForm({ classification: 'occurrence', category: 'OTHR' })}>Report</Button>}>
      <Paragraph type="secondary">Anyone can report an occurrence or a hazard. Choose "confidential" and only the safety manager sees your name; choose "anonymous" and no name is kept at all. Accidents and serious incidents are flagged for mandatory reporting to the authority.</Paragraph>
      <Table size="small" rowKey="id" pagination={{ pageSize: 20 }} dataSource={rows} scroll={{ x: true }} locale={{ emptyText: 'No reports yet' }}
        columns={[
          { title: 'Ref', dataIndex: 'ref', width: 90 },
          { title: 'When', key: 'w', width: 150, render: (_, r) => new Date(r.occurred_at).toLocaleString() },
          { title: 'Type', key: 'c', render: (_, r) => <span><Tag color={CLASS_COLOR[r.classification]}>{meta.classes[r.classification]}</Tag><Tag>{r.category}</Tag></span> },
          { title: 'What', key: 't', render: (_, r) => <span><b>{r.title}</b>{r.location ? <div><Text type="secondary">{r.location}{r.aircraft ? ` · ${r.aircraft}` : ''}</Text></div> : null}</span> },
          { title: 'Reporter', dataIndex: 'reporter', width: 120 },
          { title: 'Status', key: 's', width: 170, render: (_, r) => <span><Tag>{meta.statuses[r.status]}</Tag>{r.reportable && !r.reported_to_authority_on ? <Tag color="red">to authority</Tag> : null}{r.capa_id ? <Tag>CAPA #{r.capa_id}</Tag> : null}</span> },
          ...(meta.can_edit ? [{ title: '', key: 'x', width: 80, render: (_, r) => <Button size="small" onClick={() => setAssess({ ...r })}>Assess</Button> }] : [])]} />
      <Drawer open={!!form} onClose={() => setForm(null)} width={560} title="Safety report" extra={<Button type="primary" onClick={send}>Send</Button>}>
        {form && (
          <Space direction="vertical" style={{ width: '100%' }}>
            <Select value={form.classification} onChange={(v) => setForm({ ...form, classification: v })} options={Object.entries(meta.classes).map(([k, l]) => ({ value: k, label: l }))} aria-label="Classification" />
            <Select showSearch optionFilterProp="label" value={form.category} onChange={(v) => setForm({ ...form, category: v })} options={Object.entries(meta.categories).map(([k, l]) => ({ value: k, label: `${k} · ${l}` }))} aria-label="Category" />
            <Select allowClear placeholder="Phase" value={form.phase} onChange={(v) => setForm({ ...form, phase: v })} options={Object.entries(meta.phases).map(([k, l]) => ({ value: k, label: l }))} />
            <Input placeholder="Short title" value={form.title || ''} onChange={(e) => setForm({ ...form, title: e.target.value })} aria-label="Report title" />
            <Input.TextArea rows={4} placeholder="What happened, or what is the hazard?" value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} aria-label="Report description" />
            <Space wrap>
              <Input placeholder="Location (e.g. DGAA stand 7)" value={form.location || ''} onChange={(e) => setForm({ ...form, location: e.target.value })} />
              <Input placeholder="Aircraft (registration / type)" value={form.aircraft || ''} onChange={(e) => setForm({ ...form, aircraft: e.target.value })} />
            </Space>
            <DatePicker showTime placeholder="When (leave empty for now)" value={form.occurred_at ? dayjs(form.occurred_at) : null} onChange={(v) => setForm({ ...form, occurred_at: v ? v.format('YYYY-MM-DDTHH:mm:ss') : null })} />
            <Input.TextArea rows={2} placeholder="What was done straight away" value={form.immediate_action || ''} onChange={(e) => setForm({ ...form, immediate_action: e.target.value })} />
            <Checkbox checked={!!form.confidential} disabled={!!form.anonymous} onChange={(e) => setForm({ ...form, confidential: e.target.checked })}>Confidential (only the safety manager sees my name)</Checkbox>
            <Checkbox checked={!!form.anonymous} onChange={(e) => setForm({ ...form, anonymous: e.target.checked, confidential: false })}>Anonymous (my name is not kept)</Checkbox>
          </Space>
        )}
      </Drawer>
      <Drawer open={!!assess} onClose={() => setAssess(null)} width={620} title={assess ? `${assess.ref}: ${assess.title}` : ''} extra={<Button type="primary" onClick={save}>Save</Button>}>
        {assess && (
          <Space direction="vertical" style={{ width: '100%' }}>
            <Paragraph>{assess.description}</Paragraph>
            <Space wrap>
              <Select style={{ width: 200 }} value={assess.classification} onChange={(v) => setAssess({ ...assess, classification: v })} options={Object.entries(meta.classes).map(([k, l]) => ({ value: k, label: l }))} />
              <Select style={{ width: 260 }} showSearch optionFilterProp="label" value={assess.category} onChange={(v) => setAssess({ ...assess, category: v })} options={Object.entries(meta.categories).map(([k, l]) => ({ value: k, label: `${k} · ${l}` }))} />
              <Select style={{ width: 160 }} value={assess.status} onChange={(v) => setAssess({ ...assess, status: v })} options={Object.entries(meta.statuses).map(([k, l]) => ({ value: k, label: l }))} aria-label="Status" />
            </Space>
            <Select allowClear placeholder="Link to a hazard in the register" value={assess.hazard_id || undefined} onChange={(v) => setAssess({ ...assess, hazard_id: v || null })} options={hazards.map((h) => ({ value: h.id, label: `${h.ref} ${h.title}` }))} />
            <Input.TextArea rows={3} placeholder="Findings and causes" value={assess.findings || ''} onChange={(e) => setAssess({ ...assess, findings: e.target.value })} />
            <Space><Switch checked={!!assess.reportable} onChange={(v) => setAssess({ ...assess, reportable: v })} /><Text>Mandatory report to the authority</Text></Space>
            {assess.reportable && (
              <Space wrap>
                <DatePicker placeholder="Reported to the authority on" value={assess.reported_to_authority_on ? dayjs(assess.reported_to_authority_on) : null} onChange={(v) => setAssess({ ...assess, reported_to_authority_on: v ? v.format('YYYY-MM-DD') : null })} />
                <Input placeholder="Authority reference" value={assess.authority_ref || ''} onChange={(e) => setAssess({ ...assess, authority_ref: e.target.value })} />
              </Space>
            )}
            {!assess.capa_id && (
              <Space wrap><Checkbox checked={!!assess.raise_action} onChange={(e) => setAssess({ ...assess, raise_action: e.target.checked })}>Track the corrective action in CAPA</Checkbox>
                {assess.raise_action && <Select style={{ width: 200 }} placeholder="Owner" value={assess.owner_id} onChange={(v) => setAssess({ ...assess, owner_id: v })} options={meta.people.map((p) => ({ value: p.id, label: p.name }))} />}</Space>
            )}
          </Space>
        )}
      </Drawer>
    </Card>
  );
}

function Matrix({ meta }) {
  return (
    <table style={{ borderCollapse: 'separate', borderSpacing: 2, fontSize: 12 }} aria-label="ICAO risk matrix">
      <thead><tr><th style={{ textAlign: 'left', padding: 4 }}>Probability \ Severity</th>{'ABCDE'.split('').map((s) => <th key={s} style={{ padding: 4 }}>{s} {meta.severity[s]}</th>)}</tr></thead>
      <tbody>{meta.matrix.map((row) => (
        <tr key={row.probability}><td style={{ padding: 4 }}>{row.probability} {row.label}</td>
          {row.cells.map((c) => <td key={c.index} title={`${c.index}: ${TOL[c.tolerability][1]}`} style={{ padding: '6px 10px', textAlign: 'center', borderRadius: 4, background: TOL[c.tolerability][0], color: c.tolerability === 'tolerable' ? '#0b0b0b' : '#fff' }}>{c.index}</td>)}</tr>
      ))}</tbody>
    </table>
  );
}

function Hazards({ meta }) {
  const [rows, setRows] = useState([]);
  const [draft, setDraft] = useState(null);
  const load = useCallback(() => api.get('/aviation/sms/hazards').then((r) => setRows(r.data.data)).catch(() => message.error('Could not load the hazard register.')), []);
  useEffect(() => { load(); }, [load]);
  const save = async () => {
    try { if (draft.id) await api.put(`/aviation/sms/hazards/${draft.id}`, draft); else await api.post('/aviation/sms/hazards', draft); setDraft(null); load(); }
    catch (e) { message.error(errOf(e, 'Could not save.')); }
  };
  if (!meta) return <Card loading />;
  return (
    <Card title="Hazard register (ICAO risk matrix)" extra={meta.can_edit && <Button type="primary" icon={<PlusOutlined />} onClick={() => setDraft({ probability: 3, severity: 'C' })}>Add hazard</Button>}>
      <Matrix meta={meta} />
      <Paragraph type="secondary" style={{ marginTop: 8 }}>Intolerable risks must have mitigations recorded and cannot be closed until the residual rating is lower.</Paragraph>
      <Table size="small" rowKey="id" pagination={{ pageSize: 20 }} dataSource={rows} locale={{ emptyText: 'No hazards yet' }}
        columns={[{ title: 'Ref', dataIndex: 'ref', width: 80 }, { title: 'Hazard', key: 't', render: (_, h) => <span><b>{h.title}</b>{h.area ? <div><Text type="secondary">{h.area}</Text></div> : null}</span> },
          { title: 'Risk', key: 'r', render: (_, h) => <TolTag idx={h.index} tol={h.tolerability} /> },
          { title: 'Residual', key: 'rr', render: (_, h) => (h.residual_index ? <TolTag idx={h.residual_index} tol={h.residual_tolerability} /> : <Text type="secondary">not rated</Text>) },
          { title: 'Mitigations', dataIndex: 'mitigations' }, { title: 'Reports', dataIndex: 'reports', width: 80 }, { title: 'Status', dataIndex: 'status', width: 100 },
          ...(meta.can_edit ? [{ title: '', key: 'x', width: 70, render: (_, h) => <Button size="small" onClick={() => setDraft({ ...h })}>Edit</Button> }] : [])]} />
      <Drawer open={!!draft} onClose={() => setDraft(null)} width={560} title={draft && draft.id ? `Edit ${draft.ref}` : 'Add hazard'} extra={<Button type="primary" onClick={save}>Save</Button>}>
        {draft && (
          <Space direction="vertical" style={{ width: '100%' }}>
            <Input placeholder="Hazard (e.g. birds near runway 21 at dusk)" value={draft.title || ''} onChange={(e) => setDraft({ ...draft, title: e.target.value })} aria-label="Hazard title" />
            <Input placeholder="Area" value={draft.area || ''} onChange={(e) => setDraft({ ...draft, area: e.target.value })} />
            <Input.TextArea rows={2} placeholder="Worst credible consequence" value={draft.consequence || ''} onChange={(e) => setDraft({ ...draft, consequence: e.target.value })} />
            <Space wrap>
              <Select style={{ width: 200 }} value={draft.probability} onChange={(v) => setDraft({ ...draft, probability: v })} options={[5, 4, 3, 2, 1].map((p) => ({ value: p, label: `${p} ${meta.probability[p]}` }))} aria-label="Probability" />
              <Select style={{ width: 200 }} value={draft.severity} onChange={(v) => setDraft({ ...draft, severity: v })} options={'ABCDE'.split('').map((s) => ({ value: s, label: `${s} ${meta.severity[s]}` }))} aria-label="Severity" />
            </Space>
            <Input.TextArea rows={3} placeholder="Mitigations" value={draft.mitigations || ''} onChange={(e) => setDraft({ ...draft, mitigations: e.target.value })} aria-label="Mitigations" />
            <Text strong>Residual risk after mitigations</Text>
            <Space wrap>
              <Select allowClear style={{ width: 200 }} placeholder="Probability" value={draft.residual_probability || undefined} onChange={(v) => setDraft({ ...draft, residual_probability: v || null })} options={[5, 4, 3, 2, 1].map((p) => ({ value: p, label: `${p} ${meta.probability[p]}` }))} />
              <Select allowClear style={{ width: 200 }} placeholder="Severity" value={draft.residual_severity || undefined} onChange={(v) => setDraft({ ...draft, residual_severity: v || null })} options={'ABCDE'.split('').map((s) => ({ value: s, label: `${s} ${meta.severity[s]}` }))} />
            </Space>
            <Select allowClear placeholder="Owner" value={draft.owner_id || undefined} onChange={(v) => setDraft({ ...draft, owner_id: v || null })} options={meta.people.map((p) => ({ value: p.id, label: p.name }))} />
            {draft.id && <Select value={draft.status} onChange={(v) => setDraft({ ...draft, status: v })} options={[{ value: 'open', label: 'Open' }, { value: 'monitoring', label: 'Monitoring' }, { value: 'closed', label: 'Closed' }]} />}
          </Space>
        )}
      </Drawer>
    </Card>
  );
}

// one indicator: monthly rate (slot-1 blue), dashed target, alert levels 1-3 labelled at the right; hover shows the month
function SpiChart({ spi }) {
  const [hov, setHov] = useState(null);
  const pts = spi.series.filter((x) => x.rate != null);
  if (pts.length < 2) return <Text type="secondary">Enter at least two months to see the trend.</Text>;
  const W = 620; const H = 200; const L = 44; const R = 70; const T = 10; const B = 26;
  const vals = [...pts.map((x) => x.rate), spi.target, ...(spi.alerts ? [spi.alerts.level3] : [])].filter((v) => v != null);
  const max = Math.max(...vals) * 1.1 || 1;
  const X = (i) => L + (i / (pts.length - 1)) * (W - L - R);
  const Y = (v) => T + (1 - v / max) * (H - T - B);
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)} ${Y(p.rate).toFixed(1)}`).join(' ');
  const refs = [];
  if (spi.target != null) refs.push({ v: spi.target, label: 'Target', color: '#666', dash: '5 4' });
  if (spi.alerts) [1, 2, 3].forEach((lv) => refs.push({ v: spi.alerts[`level${lv}`], label: `Alert ${lv}`, color: ['#fbb315', '#f18a59', '#dc3c3d'][lv - 1], dash: '2 3' }));
  return (
    <div style={{ position: 'relative', maxWidth: W }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`${spi.name}: monthly rate per ${spi.per} ${spi.exposure_label}`} onMouseLeave={() => setHov(null)}>
        {[0, 0.5, 1].map((f) => <g key={f}><line x1={L} x2={W - R} y1={Y(max * f)} y2={Y(max * f)} stroke="#eee" /><text x={L - 6} y={Y(max * f) + 4} fontSize="11" textAnchor="end" fill="#666">{(max * f).toFixed(2)}</text></g>)}
        {refs.map((r) => <g key={r.label}><line x1={L} x2={W - R} y1={Y(r.v)} y2={Y(r.v)} stroke={r.color} strokeDasharray={r.dash} strokeWidth="1.5" /><text x={W - R + 4} y={Y(r.v) + 4} fontSize="11" fill="#191919">{r.label}</text></g>)}
        <path d={line} fill="none" stroke="#257de0" strokeWidth="2" />
        {pts.map((p, i) => (
          <g key={p.month} onMouseEnter={() => setHov({ p, i })}>
            <circle cx={X(i)} cy={Y(p.rate)} r="10" fill="transparent" />
            <circle cx={X(i)} cy={Y(p.rate)} r="4" fill={p.alert ? ['#257de0', '#fbb315', '#f18a59', '#dc3c3d'][p.alert] : '#257de0'} stroke="#fff" strokeWidth="2" />
          </g>
        ))}
        {[0, pts.length - 1].map((i) => <text key={i} x={X(i)} y={H - 6} fontSize="11" textAnchor={i ? 'end' : 'start'} fill="#666">{pts[i].month.slice(0, 7)}</text>)}
      </svg>
      {hov && <div style={{ position: 'absolute', top: 4, left: `${Math.min(75, (X(hov.i) / W) * 100)}%`, background: '#fff', border: '1px solid #e5e7eb', borderRadius: 6, padding: '4px 8px', fontSize: 12, pointerEvents: 'none' }}>
        <b>{hov.p.month.slice(0, 7)}</b><br />Rate {hov.p.rate} per {spi.per} ({hov.p.count} in {hov.p.exposure} {spi.exposure_label}){hov.p.alert ? <><br />Alert level {hov.p.alert}</> : null}</div>}
    </div>
  );
}

function Spis({ meta }) {
  const [rows, setRows] = useState([]);
  const [draft, setDraft] = useState(null);
  const [val, setVal] = useState({});
  const [tables, setTables] = useState({});
  const load = useCallback(() => api.get('/aviation/sms/spis').then((r) => setRows(r.data.data)).catch(() => message.error('Could not load indicators.')), []);
  useEffect(() => { load(); }, [load]);
  const add = async () => { try { await api.post('/aviation/sms/spis', draft); setDraft(null); load(); } catch (e) { message.error(errOf(e, 'Could not save.')); } };
  const enter = async (s) => {
    const v = val[s.id] || {};
    try { await api.post(`/aviation/sms/spis/${s.id}/values`, v); setVal({ ...val, [s.id]: {} }); load(); } catch (e) { message.error(errOf(e, 'Could not save the value.')); }
  };
  if (!meta) return <Card loading />;
  return (
    <Card title="Safety performance indicators" extra={meta.can_edit && <Button type="primary" icon={<PlusOutlined />} onClick={() => setDraft({ per: 1000, exposure_label: 'movements', baseline_months: 12, lower_better: true })}>Add indicator</Button>}>
      <Paragraph type="secondary">Each indicator is a monthly rate, for example a count per 1,000 movements, flights or hours. Alert levels sit at the baseline mean plus 1, 2 and 3 standard deviations. Counts can come from the safety reports of one category automatically.</Paragraph>
      {rows.length === 0 && <Alert type="info" showIcon message="No indicators yet." />}
      {rows.map((s) => (
        <Card key={s.id} size="small" style={{ marginBottom: 12 }} title={s.name}
          extra={<Space>{s.latest && <Tag color={s.latest.alert ? ['blue', 'gold', 'orange', 'red'][s.latest.alert] : 'green'}>{s.latest.alert ? `Alert level ${s.latest.alert}` : 'Within alert levels'}</Tag>}
            {s.meets_target != null && <Tag color={s.meets_target ? 'green' : 'red'}>{s.meets_target ? 'Meets target' : 'Misses target'}</Tag>}
            <Button size="small" onClick={() => setTables({ ...tables, [s.id]: !tables[s.id] })}>{tables[s.id] ? 'Chart' : 'Table'}</Button></Space>}>
          {tables[s.id]
            ? <Table size="small" rowKey="month" pagination={false} dataSource={[...s.series].reverse()} columns={[{ title: 'Month', dataIndex: 'month', render: (m) => m.slice(0, 7) }, { title: 'Count', dataIndex: 'count' }, { title: s.exposure_label, dataIndex: 'exposure' }, { title: `Rate per ${s.per}`, dataIndex: 'rate' }, { title: 'Alert', dataIndex: 'alert', render: (a) => (a ? `Level ${a}` : '-') }]} />
            : <SpiChart spi={s} />}
          {s.alerts && <Text type="secondary" style={{ fontSize: 12 }}>Baseline mean {s.alerts.mean}, SD {s.alerts.sd}. {s.source_category ? `Counts from ${s.source_category} reports.` : ''}</Text>}
          {meta.can_edit && (
            <Space wrap style={{ marginTop: 8 }}>
              <DatePicker picker="month" placeholder="Month" value={val[s.id]?.month ? dayjs(val[s.id].month) : null} onChange={(v) => setVal({ ...val, [s.id]: { ...val[s.id], month: v ? v.format('YYYY-MM') : null } })} />
              <InputNumber placeholder={s.source_category ? 'Count (empty = from reports)' : 'Count'} style={{ width: 210 }} value={val[s.id]?.count} onChange={(v) => setVal({ ...val, [s.id]: { ...val[s.id], count: v } })} />
              <InputNumber placeholder={s.exposure_label} style={{ width: 160 }} value={val[s.id]?.exposure} onChange={(v) => setVal({ ...val, [s.id]: { ...val[s.id], exposure: v } })} />
              <Button onClick={() => enter(s)} disabled={!val[s.id]?.month}>Save month</Button>
            </Space>
          )}
        </Card>
      ))}
      <Drawer open={!!draft} onClose={() => setDraft(null)} width={520} title="Add indicator" extra={<Button type="primary" onClick={add}>Save</Button>}>
        {draft && (
          <Space direction="vertical" style={{ width: '100%' }}>
            <Input placeholder="e.g. Runway incursions per 10,000 movements" value={draft.name || ''} onChange={(e) => setDraft({ ...draft, name: e.target.value })} aria-label="Indicator name" />
            <Space wrap>
              <InputNumber addonBefore="Per" min={1} value={draft.per} onChange={(v) => setDraft({ ...draft, per: v })} />
              <Input addonBefore="of" value={draft.exposure_label} onChange={(e) => setDraft({ ...draft, exposure_label: e.target.value })} style={{ width: 220 }} />
            </Space>
            <Select allowClear placeholder="Count automatically from reports of category (optional)" value={draft.source_category} onChange={(v) => setDraft({ ...draft, source_category: v })} options={Object.entries(meta.categories).map(([k, l]) => ({ value: k, label: `${k} · ${l}` }))} />
            <Space wrap>
              <InputNumber addonBefore="Target" value={draft.target} onChange={(v) => setDraft({ ...draft, target: v })} />
              <InputNumber addonBefore="Baseline months" min={3} max={36} value={draft.baseline_months} onChange={(v) => setDraft({ ...draft, baseline_months: v })} />
            </Space>
            <Space><Switch checked={draft.lower_better} onChange={(v) => setDraft({ ...draft, lower_better: v })} /><Text>Lower is better</Text></Space>
          </Space>
        )}
      </Drawer>
    </Card>
  );
}

function Setup({ meta }) {
  const [s, setS] = useState(null);
  useEffect(() => { api.get('/aviation/sms/settings').then((r) => setS(r.data.data)).catch(() => message.error('Could not load the SMS set-up.')); }, []);
  const save = async () => { try { const r = await api.put('/aviation/sms/settings', s); setS(r.data.data); message.success('Saved'); } catch (e) { message.error(errOf(e, 'Could not save.')); } };
  if (!s || !meta) return <Card loading />;
  const f = (k) => (e) => setS({ ...s, [k]: e && e.target ? e.target.value : e });
  const dis = !meta.can_edit;
  return (
    <Card title="SMS set-up (policy and accountabilities)">
      <Space direction="vertical" style={{ width: '100%', maxWidth: 640 }}>
        <Select disabled={dis} placeholder="Type of organisation" value={s.operator_type || undefined} onChange={f('operator_type')} options={Object.entries(meta.operators).map(([k, l]) => ({ value: k, label: l }))} />
        <Input disabled={dis} addonBefore="Authority" placeholder="Your civil aviation authority" value={s.authority || ''} onChange={f('authority')} />
        <Input disabled={dis} addonBefore="Accountable executive" value={s.accountable_exec || ''} onChange={f('accountable_exec')} aria-label="Accountable executive" />
        <Select disabled={dis} allowClear placeholder="Safety manager (sees confidential reporters)" value={s.safety_manager_id || undefined} onChange={f('safety_manager_id')} options={meta.people.map((p) => ({ value: p.id, label: p.name }))} />
        <Input disabled={dis} addonBefore="SMS manual" value={s.manual_title || ''} onChange={f('manual_title')} />
        <Space wrap>
          <Input disabled={dis} addonBefore="Safety policy" value={s.policy_title || ''} onChange={f('policy_title')} style={{ width: 360 }} />
          <DatePicker disabled={dis} placeholder="Signed on" value={s.policy_signed_on ? dayjs(s.policy_signed_on) : null} onChange={(v) => setS({ ...s, policy_signed_on: v ? v.format('YYYY-MM-DD') : null })} />
        </Space>
        <Input disabled={dis} addonBefore="Emergency response plan" value={s.erp_title || ''} onChange={f('erp_title')} />
        <Input.TextArea disabled={dis} rows={3} placeholder="Safety objectives" value={s.objectives || ''} onChange={f('objectives')} />
        <Text type="secondary" style={{ fontSize: 12 }}>Keep the manual, policy and ERP documents themselves in Document control; record here which approved versions are in force.</Text>
        {!dis && <Button type="primary" onClick={save}>Save</Button>}
      </Space>
    </Card>
  );
}

function Tab({ which }) {
  const meta = useMeta();
  if (which === 'sms-reports') return <Reports meta={meta} />;
  if (which === 'sms-hazards') return <Hazards meta={meta} />;
  if (which === 'sms-spis') return <Spis meta={meta} />;
  if (which === 'sms-setup') return <Setup meta={meta} />;
  return <Readiness />;
}

export const useAviationTabs = (enabled) => (enabled ? [
  { key: 'pilots', label: 'Pilot currency', children: <OpRegister reg="flight" /> },
  { key: 'tools-control', label: 'Tool control', children: <OpRegister reg="tool" /> },
  { key: 'sms', label: <span><SafetyCertificateOutlined /> SMS readiness</span>, children: <Tab which="sms" /> },
  { key: 'sms-reports', label: <span><AlertOutlined /> Safety reports</span>, children: <Tab which="sms-reports" /> },
  { key: 'sms-hazards', label: <span><AuditOutlined /> Hazard register</span>, children: <Tab which="sms-hazards" /> },
  { key: 'sms-spis', label: <span><LineChartOutlined /> Safety performance</span>, children: <Tab which="sms-spis" /> },
  { key: 'sms-setup', label: <span><SettingOutlined /> SMS set-up</span>, children: <Tab which="sms-setup" /> },
] : []);

