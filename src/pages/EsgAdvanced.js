// Advanced ESG: report versions with approvals and a tamper-evident change log, source-record drill-down, one figure ->
// many frameworks, the company's own extra ESG data, double materiality, climate projections per site, and the
// decarbonisation planner (abatement cost, pathway against the target, carbon cost). Data: /api/esg/* (app.py ADVANCED ESG).
// Colours: Okabe-Ito, fixed order, one axis per chart.
import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert, Button, Card, Col, DatePicker, Drawer, Empty, Form, Input, InputNumber, List, Modal, Popconfirm, Row, Select, Skeleton, Slider,
  Space, Statistic, Switch, Table, Tag, Tooltip as AntTip, Typography, Upload, message,
} from 'antd';
import dayjs from 'dayjs';
import { useHistory } from 'react-router-dom';
import { EsgCompare, EsgFactorDrift, EsgGaps, EsgImport, EsgMaterialityCompare, EsgOwners, EsgSignoffs, LastUpdated, PROJECT_TEMPLATES } from './EsgPart7';
import { CheckCircleOutlined, DeleteOutlined, EditOutlined, FileExcelOutlined, FilePdfOutlined, LockOutlined, PaperClipOutlined, PlusOutlined, RobotOutlined, SafetyCertificateOutlined, UploadOutlined } from '@ant-design/icons';
import {
  Bar, BarChart, CartesianGrid, LabelList, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis, ZAxis,
} from 'recharts';
import { apiDelete, apiDownload, apiGet, apiPost, apiPut, apiUpload } from '../services/api';

const { Text, Paragraph, Title } = Typography;
const err = (e) => e?.data?.error || e?.response?.data?.error || e?.message || 'Something went wrong';
const C = ['#0072B2', '#E69F00', '#009E73', '#CC79A7', '#56B4E9', '#D55E00'];
const axis = { fontSize: 12, fill: '#55697f' };
const grid = <CartesianGrid stroke="#eef2f6" vertical={false} />;
const fmt = (v, d = 2) => (typeof v === 'number' ? v.toLocaleString(undefined, { maximumFractionDigits: d }) : v ?? '-');
const STATUS_COLOR = { draft: 'default', in_review: 'gold', approved: 'blue', published: 'green' };
const FW_COLOR = { GRI: 'green', 'IFRS S2': 'blue', ESRS: 'purple', TCFD: 'cyan', SASB: 'orange' };
const when = (s) => (s ? new Date(s).toLocaleString() : '-');
const card = { borderRadius: 12, marginBottom: 12 };

// ------------------------------------------------------------------ drill-down to source records
export const EsgTraceDrawer = ({ year, label, onClose }) => {
  const [t, setT] = useState(null);
  const [e, setE] = useState('');
  useEffect(() => {
    if (!label) return;
    setT(null); setE('');
    apiGet(`/esg/trace?year=${year}&label=${encodeURIComponent(label)}`).then((r) => setT(r.data)).catch((x) => setE(err(x)));
  }, [year, label]);
  return (
    <Drawer open={!!label} onClose={onClose} width={Math.min(1000, window.innerWidth)} title={`Source records: ${label || ''} (${year})`} destroyOnClose>
      {e && <Alert type="info" showIcon message={e} />}
      {!t && !e && <Skeleton active />}
      {t && (
        <>
          <Paragraph type="secondary">{t.count} record{t.count === 1 ? '' : 's'} behind this figure.{t.note ? ` ${t.note}` : ''}</Paragraph>
          <Table size="small" pagination={{ pageSize: 50, hideOnSinglePage: true }} scroll={{ x: 900 }} rowKey={(_, i) => i}
            dataSource={t.rows.map((r) => Object.fromEntries(t.columns.map((c, i) => [c, r[i]])))}
            columns={t.columns.map((c) => ({ title: c, dataIndex: c, render: (v) => (typeof v === 'number' ? fmt(v, 3) : String(v ?? '')) }))} />
        </>
      )}
    </Drawer>
  );
};

// ------------------------------------------------------------------ versions, approvals, change log
export const EsgVersions = ({ year, onChanged, locked }) => {
  const [d, setD] = useState(null);
  const [log, setLog] = useState(null);
  const [logWhat, setLogWhat] = useState('all');
  const [logQ, setLogQ] = useState('');
  const [ver, setVer] = useState(null);
  const [ask, setAsk] = useState(null); // { id, action, title, need }
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => {
    apiGet(`/esg/reports?year=${year}`).then((r) => setD(r.data)).catch((x) => setD({ error: err(x) }));
    apiGet('/esg/audit-log').then((r) => setLog(r.data)).catch(() => setLog([]));
  }, [year]);
  useEffect(() => { setD(null); setVer(null); load(); }, [load]);
  const act = async (id, action, body = {}) => {
    setBusy(true);
    try {
      if (action === 'new') await apiPost('/esg/reports', { year, ...body });
      else await apiPost(`/esg/reports/${id}/${action}`, body);
      message.success({ new: 'New version started', submit: 'Sent for review: figures frozen', approve: 'Approved', reject: 'Sent back', publish: 'Published: the year is locked' }[action]);
      setAsk(null); setNote(''); load(); onChanged && onChanged();
    } catch (x) { message.error(err(x)); } finally { setBusy(false); }
  };
  const verify = async () => {
    try {
      const r = await apiGet('/esg/verify');
      setVer(r.data);
    } catch (x) { message.error(err(x)); }
  };
  const pack = async (id) => { try { await apiDownload(`/esg/assurance-pack.xlsx?${id ? `version=${id}` : `year=${year}`}`, `esg-assurance-pack-${year}.xlsx`); } catch (x) { message.error(err(x)); } };
  if (!d) return <Skeleton active />;
  if (d.error) return <Alert type="warning" showIcon message={d.error} />;
  const open = d.versions.find((v) => ['draft', 'in_review', 'approved'].includes(v.status));
  const published = d.versions.find((v) => v.status === 'published');
  return (
    <>
      <Card style={card} title={<Space><SafetyCertificateOutlined />Report versions for {year}</Space>}
        extra={<Space wrap>
          {!open && <Button type="primary" icon={<PlusOutlined />} onClick={() => (published ? setAsk({ action: 'new', title: `Restate the ${year} report`, need: 'What is being corrected, and why?' }) : act(null, 'new'))}>
            {published ? 'Start a restatement' : 'Start the report'}</Button>}
          <Button icon={<FileExcelOutlined />} onClick={() => pack(published?.id || (open && open.snapshot_hash ? open.id : null))}>Assurance pack</Button>
          <Button icon={<CheckCircleOutlined />} onClick={verify}>Check integrity</Button>
        </Space>}>
        {d.locked && <Alert style={{ marginBottom: 10 }} type="info" showIcon icon={<LockOutlined />} message={`${year} is published: its GHG and ESG data is locked.`}
          description="Corrections go through a restatement: a new version with a reason, reviewed and approved again." />}
        {ver && <Alert style={{ marginBottom: 10 }} closable onClose={() => setVer(null)} type={ver.ok ? 'success' : 'error'} showIcon
          message={ver.ok ? `All hashes match: ${ver.versions_checked} report versions and ${ver.log_entries_checked} change-log entries checked.` : 'Integrity problems found'}
          description={ver.ok ? ver.how : <ul style={{ margin: 0, paddingLeft: 16 }}>{ver.problems.map((p) => <li key={p}>{p}</li>)}</ul>} />}
        {d.changes_since_published && d.changes_since_published.changes.length > 0 && (
          <Alert style={{ marginBottom: 10 }} type="warning" showIcon message={`${d.changes_since_published.changes.length} figure(s) differ from published version ${d.changes_since_published.version}`}
            description={<ul style={{ margin: 0, paddingLeft: 16 }}>{d.changes_since_published.changes.slice(0, 8).map((c) => (
              <li key={c.label}>{c.label}: {c.published == null ? 'not measured' : fmt(c.published)} → {c.now == null ? 'not measured' : fmt(c.now)}</li>))}</ul>} />
        )}
        {d.versions.length === 0 ? <Empty description={`No ${year} report version yet. Start one when the data is complete.`} /> : (
          <List dataSource={d.versions} renderItem={(v) => (
            <List.Item actions={[
              v.snapshot_hash && <Button key="x" onClick={() => apiDownload(`/esg/esrs-xbrl?version=${v.id}&download=1`, `esrs-${year}-v${v.version}.xhtml`).catch((x) => message.error(err(x)))}>ESRS XBRL</Button>,
              ['approved', 'published'].includes(v.status) && <Button key="cert" onClick={() => apiDownload(`/esg/reports/${v.id}/certificate.pdf`, `esg-${year}-v${v.version}-approval-record.pdf`).catch((x) => message.error(err(x)))}>Approval record</Button>,
              v.snapshot_hash && <Button key="pdf" icon={<FilePdfOutlined />} onClick={() => apiDownload(`/esg/export?version=${v.id}`, `esg-report-${year}-v${v.version}.pdf`).catch((x) => message.error(err(x)))}>PDF</Button>,
              v.status === 'draft' && <Button key="s" type="primary" loading={busy} onClick={() => act(v.id, 'submit')}>Send for review</Button>,
              v.status === 'in_review' && d.can_approve && <Button key="a" type="primary" loading={busy} onClick={() => setAsk({ id: v.id, action: 'approve', title: 'Approve the report', need: 'Approval note (what you checked). Required if the data checks found errors or you are the only approver.' })}>Approve</Button>,
              ['in_review', 'approved'].includes(v.status) && d.can_approve && <Button key="r" loading={busy} onClick={() => setAsk({ id: v.id, action: 'reject', title: 'Send back to draft', need: 'What needs to change?' })}>Send back</Button>,
              v.status === 'approved' && d.can_approve && <Popconfirm key="p" title="Publish? The year's GHG and ESG data will be locked." onConfirm={() => act(v.id, 'publish')}><Button type="primary">Publish</Button></Popconfirm>,
            ].filter(Boolean)}>
              <List.Item.Meta
                title={<Space wrap>Version {v.version}<Tag color={STATUS_COLOR[v.status]}>{v.status_text}</Tag>{v.self_approved && <Tag color="orange">only approver in company</Tag>}</Space>}
                description={<div style={{ fontSize: 12 }}>
                  {v.reason && <div><Text strong>Restatement: </Text>{v.reason}</div>}
                  {v.review_comment && <div><Text type="warning">Sent back: {v.review_comment}</Text></div>}
                  <div>Started by {v.created_by || '-'} {when(v.created_at)}{v.submitted_at && <> · submitted by {v.submitted_by} {when(v.submitted_at)}</>}
                    {v.approved_at && <> · approved by {v.approved_by} {when(v.approved_at)}</>}{v.published_at && <> · published {when(v.published_at)}</>}</div>
                  {v.approval_note && <div>Approval note: {v.approval_note}</div>}
                  {v.snapshot_hash && <div><Text type="secondary" copyable={{ text: v.snapshot_hash }}>Figures hash {v.snapshot_hash.slice(0, 16)}…</Text>
                    {v.record_hash && <Text type="secondary"> · approval hash {v.record_hash.slice(0, 16)}…</Text>}</div>}
                </div>} />
            </List.Item>)} />
        )}
        <Paragraph type="secondary" style={{ fontSize: 12, margin: '8px 0 0' }}>{d.rule}</Paragraph>
      </Card>
      <EsgSignoffs year={year} locked={locked} />
      <EsgCompare versions={d.versions} />
      <Card style={card} title="Change log (append-only)" extra={<Space wrap><Select size="small" style={{ width: 170 }} value={logWhat} onChange={setLogWhat}
          options={[{ value: 'all', label: 'Everything' }, ...[...new Set((log || []).map((r) => r.entity))].map((x) => ({ value: x, label: x.replace('_', ' ') }))]} />
        <Input.Search size="small" allowClear placeholder="Search text or hash" style={{ width: 200 }} onSearch={setLogQ} onChange={(e) => !e.target.value && setLogQ('')} /><Text type="secondary" style={{ fontSize: 12 }}>Latest 300</Text></Space>}>
        {!log ? <Skeleton active /> : log.length === 0 ? <Empty description="No changes recorded yet" /> : (
          <Table size="small" rowKey="id" dataSource={log.filter((r) => (logWhat === 'all' || r.entity === logWhat) && (!logQ || `${r.summary} ${r.hash} ${r.by}`.toLowerCase().includes(logQ.toLowerCase())))} pagination={{ pageSize: 15, hideOnSinglePage: true }} scroll={{ x: 800 }}
            expandable={{ rowExpandable: (r) => !!(r.before || r.after), expandedRowRender: (r) => (
              <Row gutter={12}><Col span={12}><Text strong>Before</Text><pre style={{ fontSize: 11, whiteSpace: 'pre-wrap' }}>{r.before ? JSON.stringify(r.before, null, 1) : '-'}</pre></Col>
                <Col span={12}><Text strong>After</Text><pre style={{ fontSize: 11, whiteSpace: 'pre-wrap' }}>{r.after ? JSON.stringify(r.after, null, 1) : '-'}</pre></Col></Row>) }}
            columns={[
              { title: 'When', dataIndex: 'at', width: 170, render: when },
              { title: 'Who', dataIndex: 'by', width: 150 },
              { title: 'What', dataIndex: 'entity', width: 120, render: (x) => <Tag>{x.replace('_', ' ')}</Tag> },
              { title: 'Action', dataIndex: 'action', width: 90 },
              { title: 'Summary', dataIndex: 'summary' },
              { title: 'Hash', dataIndex: 'hash', width: 110, render: (h) => <Text type="secondary" style={{ fontFamily: 'monospace', fontSize: 11 }}>{h}</Text> },
            ]} />
        )}
      </Card>
      <Modal open={!!ask} title={ask?.title} onCancel={() => { setAsk(null); setNote(''); }} confirmLoading={busy} okText="Confirm"
        onOk={() => (ask.action === 'new' ? act(null, 'new', { reason: note }) : act(ask.id, ask.action, { note }))}>
        <Paragraph>{ask?.need}</Paragraph>
        <Input.TextArea rows={4} value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} showCount />
      </Modal>
    </>
  );
};

// ------------------------------------------------------------------ frameworks
const STD_LINK = { GRI: 'https://www.globalreporting.org/standards/download-the-standards/', 'IFRS S2': 'https://www.ifrs.org/issued-standards/ifrs-sustainability-standards-navigator/ifrs-s2-climate-related-disclosures/',
  ESRS: 'https://eur-lex.europa.eu/eli/reg_del/2023/2772/oj', SASB: 'https://sasb.ifrs.org/standards/download/', TCFD: 'https://www.fsb-tcfd.org/recommendations/' };
export const EsgFrameworks = ({ year, onTrace, hist, lastUpdated, onLei }) => {
  const [d, setD] = useState(null);
  const [fw, setFw] = useState('GRI');
  const [cmp, setCmp] = useState(false);
  useEffect(() => { setD(null); apiGet(`/esg/frameworks?year=${year}`).then((r) => setD(r.data)).catch((x) => setD({ error: err(x) })); }, [year]);
  if (!d) return <Skeleton active />;
  if (d.error) return <Alert type="warning" showIcon message={d.error} />;
  const fws = Object.keys(d.index);
  const cur = d.index[fw] || d.index[fws[0]];
  const cover = fws.map((k) => ({ k, full: d.index[k].full, partly: d.index[k].reported - d.index[k].full, missing: d.index[k].total - d.index[k].reported }));
  return (
    <>
      <Card style={card} title="One entry, every framework" extra={<LastUpdated at={lastUpdated} />}>
        <Row gutter={16}>
          <Col xs={24} lg={10}>
            <div style={{ width: '100%', height: 220 }}>
              <ResponsiveContainer><BarChart data={cover} layout="vertical" margin={{ top: 4, right: 12, left: 8, bottom: 0 }} onClick={(e) => { if (e?.activeLabel) { setFw(e.activeLabel); setCmp(false); } }} style={{ cursor: 'pointer' }}>
                <CartesianGrid stroke="#eef2f6" horizontal={false} /><XAxis type="number" tick={axis} allowDecimals={false} /><YAxis type="category" dataKey="k" tick={axis} width={64} />
                <Tooltip /><Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar isAnimationActive={false} dataKey="full" name="Reported in full" stackId="c" fill={C[2]} />
                <Bar isAnimationActive={false} dataKey="partly" name="Partly (framework asks more)" stackId="c" fill={C[1]} />
                <Bar isAnimationActive={false} dataKey="missing" name="Data missing" stackId="c" fill="#d9d9d9" radius={[0, 4, 4, 0]} />
              </BarChart></ResponsiveContainer>
            </div>
            <Text type="secondary" style={{ fontSize: 12 }}>Click a bar to see its disclosures. Disclosures per framework that your figures feed. {d.sasb_name ? `SASB: ${d.sasb_name}.` : 'SASB: set your industry in ESG settings.'}</Text>
          </Col>
          <Col xs={24} lg={14}>
            <Table size="small" rowKey="label" pagination={{ pageSize: 8, hideOnSinglePage: true }} dataSource={d.metrics.filter((m) => m.frameworks.length)}
              columns={[
                { title: 'Figure (entered once)', dataIndex: 'label', render: (l) => <Button type="link" size="small" style={{ padding: 0, whiteSpace: 'normal', textAlign: 'left' }} onClick={() => onTrace(l)}>{l}</Button> },
                { title: 'Feeds', render: (_, m) => <Space size={[2, 4]} wrap>{m.frameworks.map((c) => (
                  <AntTip key={c.framework + c.code} title={c.note || 'Reported in full'}><Tag color={FW_COLOR[c.framework]} style={{ borderStyle: c.level === 'full' ? 'solid' : 'dashed' }}>{c.code}</Tag></AntTip>))}</Space> },
              ]} />
          </Col>
        </Row>
      </Card>
      <EsgXbrl year={year} onLei={onLei} />
      <Card style={card} data-testid="content-index" title={cmp ? 'Compare frameworks' : `Content index: ${cur.name}`} extra={<Space wrap><Switch checked={cmp} onChange={setCmp} /> <Text>Compare frameworks</Text>
        {!cmp && <Select value={fw in d.index ? fw : fws[0]} onChange={setFw} style={{ width: 150 }} options={fws.map((k) => ({ value: k, label: `${k} (${d.index[k].pct}%)` }))} />}<LastUpdated at={lastUpdated} /></Space>}>
        {cmp ? (
          <Table size="small" rowKey="label" pagination={{ pageSize: 15, hideOnSinglePage: true }} scroll={{ x: 900 }} dataSource={d.metrics.filter((m) => m.frameworks.length)}
            columns={[{ title: 'Figure', dataIndex: 'label' }, { title: String(year), render: (_, m) => (m.measured ? fmt(m.value) : <Tag color="gold">not measured</Tag>) },
              ...['GRI', 'IFRS S2', 'ESRS'].map((f) => ({ title: f, render: (_, m) => { const cs = m.frameworks.filter((c) => c.framework === f);
                return cs.length ? <Space size={2} wrap>{cs.map((c) => <AntTip key={c.code} title={c.note || 'Related disclosure'}><Tag color={!m.measured ? 'red' : c.level === 'full' ? 'green' : 'gold'}>{c.code} · {!m.measured ? 'omitted' : c.level === 'full' ? 'reported' : 'partly'}</Tag></AntTip>)}</Space> : <Text type="secondary">-</Text>; } }))]} />
        ) : (
        <Table size="small" rowKey={(r, i) => r.code + i} pagination={false} scroll={{ x: 1000 }} dataSource={cur.rows}
          columns={[
            { title: 'Disclosure', dataIndex: 'code', width: 190 },
            { title: 'Figure', dataIndex: 'figure', render: (l) => <Button type="link" size="small" style={{ padding: 0, whiteSpace: 'normal', textAlign: 'left' }} onClick={() => onTrace(l)}>{l}</Button> },
            { title: 'Value', render: (_, r) => (r.measured ? <Text strong>{fmt(r.value)} <Text type="secondary">{r.unit}</Text></Text> : <Tag color="gold">not measured</Tag>) },
            { title: String(year - 1), render: (_, r) => { const v = hist?.values?.[r.figure]?.[String(year - 1)]; return v == null ? <Text type="secondary">-</Text> : <Text type="secondary">{fmt(v)}</Text>; } },
            { title: String(year - 2), render: (_, r) => { const v = hist?.values?.[r.figure]?.[String(year - 2)]; return v == null ? <Text type="secondary">-</Text> : <Text type="secondary">{fmt(v)}</Text>; } },
            { title: 'Status', dataIndex: 'status', width: 170, render: (s, r) => <Tag color={!r.measured ? 'red' : r.level === 'full' ? 'green' : 'gold'}>{s}</Tag> },
            { title: 'What the framework asks in addition', dataIndex: 'note', render: (n) => (n ? <a href={STD_LINK[fw.split(' ')[0] === 'IFRS' ? 'IFRS S2' : fw.split(' ')[0]] || STD_LINK.GRI} target="_blank" rel="noreferrer" style={{ fontSize: 12, color: '#55697f' }} title="Open the official standard">{n} ↗</a> : '') },
          ]} />)}
        <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 8 }}>{d.note} Notes link to the official standard (GRI, IFRS, EUR-Lex).</Paragraph>
      </Card>
    </>
  );
};

// ------------------------------------------------------------------ ESRS Inline XBRL
export const EsgXbrl = ({ year, onLei }) => {
  const history = useHistory();
  const [tax, setTax] = useState(null);
  const [d, setD] = useState(null);
  const [vers, setVers] = useState([]);
  useEffect(() => { apiGet(`/esg/reports?year=${year}`).then((r) => setVers((r.data?.versions || []).filter((v) => ['approved', 'published'].includes(v.status)))).catch(() => setVers([])); }, [year]);
  useEffect(() => { setD(null); apiGet(`/esg/esrs-xbrl?year=${year}${tax ? `&taxonomy=${tax}` : ''}`).then((r) => { setD(r.data); if (!tax) setTax(r.data.taxonomy); }).catch((x) => setD({ error: err(x) })); }, [year, tax]);
  if (!d) return <Skeleton active />;
  if (d.error) return <Alert type="warning" showIcon message={d.error} />;
  const t = d.taxonomies.find((x) => x.key === d.taxonomy);
  return (
    <Card style={card} title={<span>ESRS digital report (Inline XBRL) <AntTip title="Inline XBRL is a normal web page (XHTML) with hidden tags on each figure, so software can read the numbers. EU rules (ESEF) require sustainability statements in this format."><Text type="secondary" style={{ fontSize: 12, borderBottom: '1px dotted #8c8c8c', cursor: 'help' }}>What is Inline XBRL?</Text></AntTip></span>} data-testid="esrs-xbrl"
      extra={<Space wrap><Select value={d.taxonomy} onChange={setTax} style={{ width: 280 }} options={d.taxonomies.map((x) => ({ value: x.key, label: `${x.name}${x.status === 'draft' ? ' - draft' : ''}` }))} />
        <Button onClick={() => apiDownload(`/esg/esrs-xbrl?year=${year}&taxonomy=${d.taxonomy}&download=1`, `esrs-${year}-draft.xhtml`).catch((x) => message.error(err(x)))}>Download draft (live figures)</Button>
        {vers.map((v) => <Button key={v.id} type="primary" onClick={() => apiDownload(`/esg/esrs-xbrl?version=${v.id}&taxonomy=${d.taxonomy}&download=1`, `esrs-${year}-v${v.version}.xhtml`).catch((x) => message.error(err(x)))}>Download XBRL (approved v{v.version})</Button>)}
        <Button icon={<FilePdfOutlined />} onClick={() => apiDownload(`/esg/esrs-xbrl/validation.pdf?${vers[0] ? `version=${vers[0].id}` : `year=${year}`}&taxonomy=${d.taxonomy}`, `esrs-${year}-validation.pdf`).catch((x) => message.error(err(x)))}>Validation report (PDF)</Button></Space>}>
      {!vers.length && <Alert style={{ marginBottom: 8 }} type="info" showIcon message="Approve a version (Versions & audit) to download the XBRL file you file." />}
      {!d.lei_valid && <Alert style={{ marginBottom: 8 }} type="warning" showIcon message="No valid LEI in ESG settings" description="The file names your company by a SafeTrackPro reference until you add your Legal Entity Identifier (LEI). This blocks a filing."
        action={onLei && <Button size="small" type="primary" onClick={onLei}>Go to ESG settings</Button>} />}
      {t?.status === 'draft' && <Alert style={{ marginBottom: 8 }} type="info" showIcon message="This is EFRAG's draft taxonomy for the revised ESRS. Use Set 1 2024 for filings until it is final." />}
      <Row gutter={16}>
        <Col xs={24} lg={14}>
          <Text strong>{d.tagged.length} figures tagged</Text>
          <Table size="small" rowKey="concept" pagination={{ pageSize: 8, hideOnSinglePage: true }} scroll={{ x: 600 }} dataSource={d.tagged}
            columns={[{ title: 'ESRS', dataIndex: 'esrs', width: 70 }, { title: 'Figure', dataIndex: 'figure' }, { title: 'Value', dataIndex: 'value', render: (v, r) => `${fmt(v)}${r.kind === 'pct' ? ' %' : ''}` },
              { title: 'XBRL element', dataIndex: 'concept', render: (c) => <Text style={{ fontSize: 11, wordBreak: 'break-all' }}>{c}</Text> }]} />
        </Col>
        <Col xs={24} lg={10}>
          <Text strong>Not tagged ({d.untagged.length})</Text>
          <List size="small" dataSource={d.untagged} renderItem={(u) => <List.Item actions={u.reason === 'Not measured.' ? [<Button key="f" size="small" onClick={() => history.push('/esg?tab=data')}>Fix</Button>] : []}>
            <div><Text>{u.figure}</Text><div><AntTip title={u.reason === 'Not measured.' ? 'No records behind this figure yet, so there is no value to tag. Add the data and it is tagged automatically.' : u.reason}><Text type="secondary" style={{ fontSize: 12, cursor: 'help' }}>{u.reason} <a>Why?</a></Text></AntTip></div></div></List.Item>} />
        </Col>
      </Row>
      <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 8 }}>{d.note} For an approved version, use the ESRS XBRL button on the Versions &amp; audit tab.</Paragraph>
    </Card>
  );
};

// ------------------------------------------------------------------ the company's own ESG data
export const EsgData = ({ year, onChanged }) => {
  const [d, setD] = useState(null);
  const [edit, setEdit] = useState(null);
  const [form] = Form.useForm();
  const load = useCallback(() => apiGet(`/esg/data?year=${year}`).then((r) => setD(r.data)).catch((x) => setD({ error: err(x) })), [year]);
  useEffect(() => { setD(null); load(); }, [load]);
  const save = async () => {
    const v = await form.validateFields();
    try {
      if (edit.id) await apiPut(`/esg/data/${edit.id}`, v); else await apiPost('/esg/data', v);
      message.success('Saved'); setEdit(null); load(); onChanged && onChanged();
    } catch (x) { message.error(err(x)); }
  };
  const del = async (id) => { try { await apiDelete(`/esg/data/${id}`); load(); onChanged && onChanged(); } catch (x) { message.error(err(x)); } };
  const attach = async (id, file) => {
    const fd = new FormData(); fd.append('file', file);
    try { await apiUpload(`/esg/data/${id}/evidence-file`, fd); message.success('Evidence attached'); load(); } catch (x) { message.error(err(x)); }
    return false;
  };
  const [gapsOnly, setGapsOnly] = useState(() => new URLSearchParams(window.location.search).get('gaps') === '1');
  if (!d) return <Skeleton active />;
  if (d.error) return <Alert type="warning" showIcon message={d.error} />;
  const cat = Object.fromEntries(d.catalogue.map((c) => [c.key, c]));
  return (
    <>
    <EsgFactorDrift year={year} />
    <Card style={card} title="ESG data you measure yourself" extra={<Space wrap><Switch checked={gapsOnly} onChange={setGapsOnly} /><Text>Show missing months</Text>{!d.locked && <EsgImport year={year} onDone={() => { load(); onChanged && onChanged(); }} />}{!d.locked && <Button type="primary" icon={<PlusOutlined />} onClick={() => { form.resetFields(); form.setFieldsValue({ period: `${year}-${String(Math.min(12, new Date().getFullYear() === year ? new Date().getMonth() + 1 : 12)).padStart(2, '0')}` }); setEdit({}); }}>Add a reading</Button>}</Space>}>
      {gapsOnly && <EsgGaps year={year} />}
      {d.locked && <Alert type="info" showIcon icon={<LockOutlined />} style={{ marginBottom: 10 }} message={`${year} is published and locked. Start a restatement to change it.`} />}
      <Paragraph type="secondary" style={{ fontSize: 12 }}>Energy, water, land, people and governance figures from meters, invoices and HR. Each reading needs its evidence (meter, invoice or document number): auditors ask for it. A figure joins the ESG report once you enter it. Land disturbed and rehabilitated can come from <a href="/environmental-management?tab=satellite">Satellite monitoring</a> (Environmental).</Paragraph>
      <Table size="small" rowKey="id" dataSource={d.rows} pagination={{ pageSize: 20, hideOnSinglePage: true }} scroll={{ x: 900 }} locale={{ emptyText: <Empty description="No readings for this year yet" /> }}
        columns={[
          { title: 'Month', dataIndex: 'period', width: 90 },
          { title: 'Figure', dataIndex: 'label' },
          { title: 'Value', render: (_, r) => <Text strong>{fmt(r.value, 3)} <Text type="secondary">{cat[r.metric_key]?.unit}</Text></Text> },
          { title: 'Site', dataIndex: 'site', width: 120 },
          { title: 'Evidence', dataIndex: 'evidence', render: (v, r) => <div>{v}{r.has_file
            ? <div><Button type="link" size="small" style={{ padding: 0 }} icon={<PaperClipOutlined />} onClick={() => apiDownload(`/esg/data/${r.id}/evidence-file`, `evidence-${r.id}`).catch((x) => message.error(err(x)))}>Open file</Button></div>
            : !d.locked && <div><Upload accept="application/pdf,image/png,image/jpeg" showUploadList={false} beforeUpload={(f) => attach(r.id, f)}><Button type="link" size="small" style={{ padding: 0 }} icon={<UploadOutlined />}>Attach invoice / photo</Button></Upload></div>}</div> },
          { title: 'By', dataIndex: 'by', width: 150, render: (v, r) => <div>{v}<div><Text type="secondary" style={{ fontSize: 11 }}>Entered {r.created_at ? dayjs(r.created_at).format('D MMM YYYY HH:mm') : '-'}</Text></div></div> },
          { title: '', width: 90, render: (_, r) => !d.locked && <Space>
            <Button size="small" icon={<EditOutlined />} onClick={() => { form.setFieldsValue(r); setEdit(r); }} aria-label="Edit" />
            <Popconfirm title="Delete this reading? The change log keeps a record." onConfirm={() => del(r.id)}><Button size="small" danger icon={<DeleteOutlined />} aria-label="Delete" /></Popconfirm></Space> },
        ]} />
      <Modal open={!!edit} title={edit?.id ? 'Edit reading' : 'Add a reading'} onCancel={() => setEdit(null)} onOk={save} okText="Save" destroyOnClose>
        <Form form={form} layout="vertical">
          <Form.Item name="metric_key" label="Figure" rules={[{ required: true }]}>
            <Select showSearch optionFilterProp="label" options={['E', 'S', 'G'].map((p) => ({ label: { E: 'Environment', S: 'Social', G: 'Governance' }[p],
              options: d.catalogue.filter((c) => c.pillar === p).map((c) => ({ value: c.key, label: `${c.label} (${c.unit})` })) }))} />
          </Form.Item>
          <Form.Item noStyle shouldUpdate={(a, b) => a.metric_key !== b.metric_key}>{({ getFieldValue }) => { const c = cat[getFieldValue('metric_key')]; return c ? (
            <div style={{ marginTop: -12, marginBottom: 12 }}><Space size={[2, 4]} wrap>{c.frameworks.map((f) => <Tag key={f.code} color={FW_COLOR[f.framework]}>{f.code}</Tag>)}</Space>
              <div><Text type="secondary" style={{ fontSize: 12 }}>{c.agg === 'sum' ? 'Added up over the year.' : 'The latest reading of the year is reported.'}</Text></div></div>) : null; }}</Form.Item>
          <Row gutter={12}>
            <Col span={12}><Form.Item name="period" label="Month (YYYY-MM)" rules={[{ required: true, pattern: /^\d{4}-\d{2}/, message: 'YYYY-MM' }]}><Input placeholder="2026-06" /></Form.Item></Col>
            <Col span={12}><Form.Item name="value" label="Value" rules={[{ required: true }]}><InputNumber min={0} style={{ width: '100%' }} /></Form.Item></Col>
          </Row>
          <Form.Item name="site" label="Site (optional)"><Input maxLength={160} /></Form.Item>
          <Form.Item name="evidence" label="Evidence" rules={[{ required: true, min: 4, message: 'Meter, invoice or document number' }]}><Input maxLength={300} placeholder="e.g. Water meter WM-02 reading sheet, invoice 4471" /></Form.Item>
          <Form.Item name="notes" label="Notes"><Input.TextArea rows={2} maxLength={500} /></Form.Item>
        </Form>
      </Modal>
    </Card>
    <EsgOwners catalogue={d.catalogue} />
    </>
  );
};

// ------------------------------------------------------------------ double materiality
const SCORE = [1, 2, 3, 4, 5].map((n) => ({ value: n, label: String(n) }));
export const EsgMateriality = ({ year }) => {
  const [d, setD] = useState(null);
  const [edit, setEdit] = useState(null);
  const [drafts, setDrafts] = useState({});
  const [aiBusy, setAiBusy] = useState(false);
  const [form] = Form.useForm();
  const load = useCallback(() => apiGet(`/esg/materiality?year=${year}`).then((r) => setD(r.data)).catch((x) => setD({ error: err(x) })), [year]);
  useEffect(() => { setD(null); load(); }, [load]);
  const save = async () => {
    const v = await form.validateFields();
    try { await apiPut('/esg/materiality', { ...v, assessed_on: v.assessed_on ? v.assessed_on.format('YYYY-MM-DD') : null, year, topic: edit.topic }); message.success('Saved'); setEdit(null); load(); } catch (x) { message.error(err(x)); }
  };
  const ai = async () => {
    setAiBusy(true);
    try {
      const r = await apiPost('/esg/materiality/ai-draft', { year });
      setDrafts(Object.fromEntries(r.data.drafts.map((x) => [x.topic, x])));
      message.success('Draft ready: open a topic to use it');
    } catch (x) { message.error(err(x)); } finally { setAiBusy(false); }
  };
  if (!d) return <Skeleton active />;
  if (d.error) return <Alert type="warning" showIcon message={d.error} />;
  const pts = d.topics.filter((t) => t.assessed).map((t) => ({ x: t.impact_score || 0, y: t.financial_score || 0, z: 1, name: `${t.topic} ${t.name}`, topic: t.topic, material: t.material }));
  const sig = { strong: ['red', 'Strong signal'], some: ['gold', 'Some signal'], none: ['default', 'No signal in records'] };
  return (
    <>
      <Card style={card} title="Double materiality assessment" extra={<Button icon={<RobotOutlined />} loading={aiBusy} onClick={ai}>AI draft from my records</Button>}>
        <Row gutter={16}>
          <Col xs={24} lg={10}>
            {pts.length === 0 ? <Empty description="Score a topic to place it on the matrix" /> : (
              <div style={{ width: '100%', height: 300 }}>
                <ResponsiveContainer><ScatterChart margin={{ top: 10, right: 16, left: 0, bottom: 18 }}>
                  <CartesianGrid stroke="#eef2f6" />
                  <XAxis type="number" dataKey="x" domain={[0, 5]} ticks={[0, 1, 2, 3, 4, 5]} tick={axis} label={{ value: 'Impact on people and environment', position: 'bottom', offset: 0, fontSize: 12, fill: '#55697f' }} />
                  <YAxis type="number" dataKey="y" domain={[0, 5]} ticks={[0, 1, 2, 3, 4, 5]} tick={axis} width={40} label={{ value: 'Financial effect', angle: -90, position: 'insideLeft', fontSize: 12, fill: '#55697f' }} />
                  <ZAxis dataKey="z" range={[140, 140]} />
                  <ReferenceLine x={d.threshold} stroke="#8c8c8c" strokeDasharray="4 4" /><ReferenceLine y={d.threshold} stroke="#8c8c8c" strokeDasharray="4 4" />
                  <Tooltip cursor={false} content={({ payload }) => (payload && payload[0] ? <div style={{ background: '#fff', border: '1px solid #ddd', padding: 6, fontSize: 12 }}>
                    <b>{payload[0].payload.name}</b><br />Impact {payload[0].payload.x} · Financial {payload[0].payload.y}<br />{payload[0].payload.material ? 'Material' : 'Not material'}</div> : null)} />
                  <Scatter isAnimationActive={false} data={pts.filter((p) => p.material)} name="Material" fill={C[5]} stroke="#fff" strokeWidth={2}><LabelList dataKey="topic" position="top" fontSize={11} /></Scatter>
                  <Scatter isAnimationActive={false} data={pts.filter((p) => !p.material)} name="Not material" fill={C[0]} stroke="#fff" strokeWidth={2}><LabelList dataKey="topic" position="top" fontSize={11} /></Scatter>
                  <Legend verticalAlign="top" wrapperStyle={{ fontSize: 12 }} />
                </ScatterChart></ResponsiveContainer>
              </div>)}
            {pts.length > 0 && (
              <div style={{ fontSize: 12, margin: '4px 0 6px' }} data-testid="mat-legend">
                <div><Text type="secondary">Dashed lines: materiality threshold {d.threshold}. </Text><Text strong>Why this matters: </Text><Text>topics at or above the threshold on either axis are material and are the topics included in your report.</Text></div>
                <div><Text type="secondary">Scores come from: </Text>{[['management', 'management assessment'], ['stakeholders', 'stakeholder input'], ['both', 'both'], [null, 'not recorded']].map(([k, l]) => {
                  const n = d.topics.filter((t) => t.assessed && (t.score_basis || null) === k).length;
                  return n ? <Tag key={l}>{l}: {n}</Tag> : null;
                })}</div>
                {d.topics.some((t) => !t.assessed) && <div><Text type="secondary">Not scored yet: {d.topics.filter((t) => !t.assessed).map((t) => t.topic).join(', ')}</Text></div>}
              </div>
            )}
            <Text type="secondary" style={{ fontSize: 12 }}>{d.rule}</Text>
            {d.threshold_note && <div style={{ fontSize: 12, marginTop: 6 }}><Text type="secondary">Threshold {d.threshold} (recommended {d.recommended_threshold}). {d.threshold_note}</Text>
              {d.threshold !== d.recommended_threshold && <div><Text type={d.threshold_reason ? 'secondary' : 'warning'}>{d.threshold_reason ? `Reason: ${d.threshold_reason}` : 'Record the reason for this threshold in ESG settings.'}</Text></div>}</div>}
          </Col>
          <Col xs={24} lg={14}>
            <List size="small" dataSource={d.topics} renderItem={(t) => (
              <List.Item actions={[<Button key="e" size="small" type={t.assessed ? 'default' : 'primary'} onClick={() => {
                const dr = drafts[t.topic] || {};
                form.setFieldsValue({ impact_type: 'actual', impact_sign: 'negative', ...t, assessed_on: t.assessed_on ? dayjs(t.assessed_on) : null, impacts: t.impacts || dr.impacts, risks: t.risks || dr.risks, opportunities: t.opportunities || dr.opportunities });
                setEdit(t);
              }}>{t.assessed ? 'Edit' : 'Assess'}</Button>]}>
                <List.Item.Meta title={<Space wrap><Text strong>{t.topic}</Text>{t.name}
                  {t.assessed ? <Tag color={t.material ? 'red' : 'default'}>{t.material ? `Material${t.impact_material && t.financial_material ? ' (both)' : t.impact_material ? ' (impact)' : ' (financial)'}` : 'Not material'}</Tag> : <Tag>Not assessed</Tag>}
                  {t.last_year_material != null && t.assessed && t.last_year_material !== t.material && <Tag color="purple">changed since last year</Tag>}
                  {drafts[t.topic] && <Tag icon={<RobotOutlined />} color="blue">AI draft</Tag>}</Space>}
                  description={<div style={{ fontSize: 12 }}><Tag color={sig[t.evidence?.signal || 'none'][0]}>{sig[t.evidence?.signal || 'none'][1]}</Tag>
                    {t.assessed && <Text type="secondary">{t.assessor ? `by ${t.assessor}` : ''}{t.assessed_on ? ` on ${t.assessed_on}` : ''}{t.stakeholder_score ? ` · stakeholder score ${t.stakeholder_score}` : ''}</Text>}
                    {(t.evidence?.items || []).length > 0 && <details style={{ marginTop: 2 }}><summary style={{ cursor: 'pointer', color: '#1677ff' }}>Why is this a {t.evidence?.signal === 'strong' ? 'strong' : 'weak'} signal?</summary>
                      {(t.evidence?.items || []).map((i) => <div key={i.text}>• {i.link ? <a href={i.link}>{i.text}</a> : i.text}</div>)}</details>}
                    {t.no_signal_note && <div><Text type="warning">{t.no_signal_note}</Text></div>}</div>} />
              </List.Item>)} />
          </Col>
        </Row>
      </Card>
      <EsgMaterialityCompare year={year} />
      <Modal open={!!edit} width={720} title={edit ? `${edit.topic} ${edit.name}` : ''} onCancel={() => setEdit(null)} onOk={save} okText="Save" destroyOnClose>
        <Form form={form} layout="vertical">
          {edit && drafts[edit.topic]?.questions?.length > 0 && <Alert style={{ marginBottom: 10 }} type="info" showIcon message="Questions to answer" description={<ul style={{ margin: 0, paddingLeft: 16 }}>{drafts[edit.topic].questions.map((q) => <li key={q}>{q}</li>)}</ul>} />}
          <Row gutter={12}>
            <Col span={12}><Form.Item name="impact_type" label="Impact"><Select options={[{ value: 'actual', label: 'Actual (happening now)' }, { value: 'potential', label: 'Potential (could happen)' }]} /></Form.Item></Col>
            <Col span={12}><Form.Item name="impact_sign" label="Direction"><Select options={[{ value: 'negative', label: 'Negative' }, { value: 'positive', label: 'Positive' }]} /></Form.Item></Col>
          </Row>
          <Text strong>Impact materiality (1 low - 5 high)</Text>
          <Row gutter={12}>
            <Col span={6}><Form.Item name="scale" label="Scale"><Select allowClear options={SCORE} /></Form.Item></Col>
            <Col span={6}><Form.Item name="scope" label="Scope (how widespread)"><Select allowClear options={SCORE} /></Form.Item></Col>
            <Col span={6}><Form.Item noStyle shouldUpdate>{({ getFieldValue }) => <Form.Item name="irremediable" label="Hard to remedy"><Select allowClear disabled={getFieldValue('impact_sign') === 'positive'} options={SCORE} /></Form.Item>}</Form.Item></Col>
            <Col span={6}><Form.Item name="likelihood" label="Likelihood"><Select allowClear options={SCORE} /></Form.Item></Col>
          </Row>
          <Text strong>Financial materiality (1 low - 5 high)</Text>
          <Row gutter={12}>
            <Col span={12}><Form.Item name="fin_magnitude" label="Size of the financial effect"><Select allowClear options={SCORE} /></Form.Item></Col>
            <Col span={12}><Form.Item name="fin_likelihood" label="Likelihood"><Select allowClear options={SCORE} /></Form.Item></Col>
          </Row>
          <Form.Item name="impacts" label="Impacts on people and environment"><Input.TextArea rows={2} maxLength={3000} /></Form.Item>
          <Form.Item name="risks" label="Risks to the company"><Input.TextArea rows={2} maxLength={3000} /></Form.Item>
          <Form.Item name="opportunities" label="Opportunities"><Input.TextArea rows={2} maxLength={3000} /></Form.Item>
          <Row gutter={12}>
            <Col span={8}><Form.Item name="stakeholder_score" label="Stakeholder input score (1-5)" tooltip="ESRS asks how stakeholders were engaged: the score from surveys, interviews or worker input."><Select allowClear options={SCORE} /></Form.Item></Col>
            <Col span={8}><Form.Item name="assessor" label="Assessed by"><Input maxLength={160} /></Form.Item></Col>
            <Col span={8}><Form.Item name="assessed_on" label="Assessment date"><DatePicker style={{ width: '100%' }} /></Form.Item></Col>
          </Row>
          <Form.Item name="score_basis" label="Scores come from"><Select allowClear options={[{ value: 'management', label: 'Management assessment' }, { value: 'stakeholders', label: 'Stakeholder input (survey, interviews, workers)' }, { value: 'both', label: 'Both' }]} /></Form.Item>
          <Form.Item name="rationale" label="Why this score (stakeholders consulted, sources)"><Input.TextArea rows={2} maxLength={3000} /></Form.Item>
        </Form>
      </Modal>
    </>
  );
};

// ------------------------------------------------------------------ climate projections
const LVC = { high: 'red', moderate: 'gold', low: 'green' };
export const EsgClimateOutlook = ({ onSettings }) => {
  const [sites, setSites] = useState(null);
  const [i, setI] = useState(0);
  const [d, setD] = useState(null);
  const [e, setE] = useState('');
  useEffect(() => { apiGet('/esg/settings').then((r) => setSites(r.data.climate_sites || [])).catch(() => setSites([])); }, []);
  useEffect(() => {
    if (!sites || !sites.length) return;
    setD(null); setE('');
    apiGet(`/esg/climate-projection?site=${i}`).then((r) => setD(r.data)).catch((x) => setE(err(x)));
  }, [sites, i]);
  if (!sites) return <Skeleton active />;
  if (!sites.length) return <Card style={card}><Empty description="Add your sites and their coordinates to see climate projections for each one."><Button type="primary" onClick={onSettings}>Add sites</Button></Empty></Card>;
  const E = d?.indicators?.ensemble;
  const W = d?.windows || [];
  const bars = (k) => W.map((w) => ({ w, v: E?.[w]?.[k]?.median, lo: E?.[w]?.[k]?.min, hi: E?.[w]?.[k]?.max }));
  const tip = (unit) => ({ payload }) => (payload && payload[0] ? <div style={{ background: '#fff', border: '1px solid #ddd', padding: 6, fontSize: 12 }}>
    <b>{payload[0].payload.w}</b><br />Median of models: {fmt(payload[0].payload.v, 1)} {unit}<br />Models range: {fmt(payload[0].payload.lo, 1)} - {fmt(payload[0].payload.hi, 1)}</div> : null);
  return (
    <Card style={card} title="Climate outlook for your sites (to 2050)" extra={<Select value={i} onChange={setI} style={{ width: 200 }} options={sites.map((s, k) => ({ value: k, label: s.name }))} />}>
      {e && <Alert type="warning" showIcon message={e} />}
      {!d && !e && <Skeleton active />}
      {d && (
        <>
          <Row gutter={[12, 12]}>
            {d.signals.map((s) => (
              <Col xs={24} md={12} key={s.key}><Card size="small" style={{ borderRadius: 10, height: '100%' }}>
                <Space><Tag color={LVC[s.level]}>{s.level}</Tag><Text strong>{s.risk}</Text></Space>
                <div style={{ marginTop: 6 }}>{s.text}</div>
                <Text type="secondary" style={{ fontSize: 12 }}>{s.so_what}</Text>
              </Card></Col>))}
          </Row>
          <Row gutter={[12, 12]} style={{ marginTop: 12 }}>
            <Col xs={24} md={12}><Card size="small" title="Hot days a year (model median)" style={{ borderRadius: 10 }}>
              <div style={{ width: '100%', height: 220 }}><ResponsiveContainer><BarChart data={bars('hot_days')} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
                {grid}<XAxis dataKey="w" tick={axis} /><YAxis tick={axis} width={40} /><Tooltip content={tip('days')} cursor={{ fill: '#f5f7fa' }} />
                <Bar isAnimationActive={false} dataKey="v" name="Hot days" fill={C[5]} radius={[4, 4, 0, 0]}><LabelList dataKey="v" position="top" fontSize={11} formatter={(v) => fmt(v, 0)} /></Bar>
              </BarChart></ResponsiveContainer></div>
              <Text type="secondary" style={{ fontSize: 12 }}>Days hotter than the hottest 10% of days in 1995-2014 at this site.</Text>
            </Card></Col>
            <Col xs={24} md={12}><Card size="small" title="Wettest day of the year, mm (model median)" style={{ borderRadius: 10 }}>
              <div style={{ width: '100%', height: 220 }}><ResponsiveContainer><BarChart data={bars('max_1day_rain_mm')} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
                {grid}<XAxis dataKey="w" tick={axis} /><YAxis tick={axis} width={40} /><Tooltip content={tip('mm')} cursor={{ fill: '#f5f7fa' }} />
                <Bar isAnimationActive={false} dataKey="v" name="Wettest day" fill={C[0]} radius={[4, 4, 0, 0]}><LabelList dataKey="v" position="top" fontSize={11} formatter={(v) => fmt(v, 0)} /></Bar>
              </BarChart></ResponsiveContainer></div>
              <Text type="secondary" style={{ fontSize: 12 }}>Average of each year's wettest day: drainage, pits and slopes are designed for it.</Text>
            </Card></Col>
          </Row>
          {d.heat_incidents_2y != null && <Paragraph style={{ marginTop: 10 }}>Heat-related incidents in your records in the last 2 years: <Text strong>{d.heat_incidents_2y}</Text>.</Paragraph>}
          <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 6 }}>{d.method} Supports: {d.frameworks.join('; ')}.</Paragraph>
          <Paragraph type="secondary" style={{ fontSize: 12, margin: 0 }}>{d.attribution}</Paragraph>
        </>
      )}
    </Card>
  );
};

// ------------------------------------------------------------------ decarbonisation planner
const Macc = ({ projects, cur }) => {
  const ps = projects.filter((p) => p.in_plan && p.abatement_t > 0 && p.mac_per_t != null).sort((a, b) => a.mac_per_t - b.mac_per_t);
  if (!ps.length) return <Empty description="Add projects to see the abatement cost curve" image={Empty.PRESENTED_IMAGE_SIMPLE} />;
  if (ps.every((p) => p.mac_per_t === 0)) return <Empty description="Enter the capital and running costs of the projects to see what each tonne cut costs." image={Empty.PRESENTED_IMAGE_SIMPLE} />;
  const W = 640, H = 240, L = 64, B = 34, T = 12;
  const tot = ps.reduce((s, p) => s + p.abatement_t, 0);
  const lo = Math.min(0, ...ps.map((p) => p.mac_per_t)), hi = Math.max(0, ...ps.map((p) => p.mac_per_t));
  const y = (v) => T + (hi - v) / ((hi - lo) || 1) * (H - T - B);
  let x0 = L;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto' }} role="img" aria-label="Marginal abatement cost curve">
      <line x1={L} x2={W - 8} y1={y(0)} y2={y(0)} stroke="#8c8c8c" />
      <text x={L - 6} y={y(hi) + 4} textAnchor="end" fontSize="11" fill="#55697f">{fmt(hi, 0)}</text>
      <text x={L - 6} y={y(0) + 4} textAnchor="end" fontSize="11" fill="#55697f">0</text>
      {lo < 0 && <text x={L - 6} y={y(lo) + 4} textAnchor="end" fontSize="11" fill="#55697f">{fmt(lo, 0)}</text>}
      <text x={12} y={H / 2} fontSize="11" fill="#55697f" transform={`rotate(-90 12 ${H / 2})`} textAnchor="middle">{cur} per t CO2e</text>
      <text x={(L + W) / 2} y={H - 6} fontSize="11" fill="#55697f" textAnchor="middle">t CO2e cut a year (width) · {fmt(tot, 0)} t in total</text>
      {ps.map((p, k) => {
        const w = Math.max(3, (p.abatement_t / tot) * (W - 8 - L) - 2);
        const top = Math.min(y(0), y(p.mac_per_t)), h = Math.max(1, Math.abs(y(p.mac_per_t) - y(0)));
        const el = (
          <g key={p.id}>
            <title>{`${p.name}: ${fmt(p.abatement_t, 1)} t/yr at ${fmt(p.mac_per_t, 0)} ${cur}/t`}</title>
            <rect x={x0} y={top} width={w} height={h} rx={3} fill={p.mac_per_t < 0 ? C[2] : C[1]} stroke="#fff" strokeWidth={2} />
            {w > 46 && <text x={x0 + w / 2} y={p.mac_per_t < 0 ? top + h + 12 : top - 4} fontSize="10" textAnchor="middle" fill="#17324d">{p.name.slice(0, Math.floor(w / 6))}</text>}
          </g>);
        x0 += w + 2;
        return el;
      })}
    </svg>
  );
};

export const EsgPlan = ({ onSettings }) => {
  const [d, setD] = useState(null);
  const [ideas, setIdeas] = useState(false);
  const [edit, setEdit] = useState(null);
  const [k, setK] = useState(100);
  const [hint, setHint] = useState(null);
  const [people, setPeople] = useState([]);
  const [form] = Form.useForm();
  const load = useCallback(() => apiGet(`/esg/plan${ideas ? '?ideas=1' : ''}`).then((r) => setD(r.data)).catch((x) => setD({ error: err(x) })), [ideas]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { apiGet('/inspections/people').then((r) => setPeople(r.data || [])).catch(() => setPeople([])); }, []);
  const save = async () => {
    const v = await form.validateFields();
    if (v.mode === 'fixed') { delete v.source_key; delete v.reduction_pct; } else { delete v.fixed_t; delete v.fixed_scope; }
    try {
      if (edit.id) await apiPut(`/esg/projects/${edit.id}`, v); else await apiPost('/esg/projects', v);
      message.success('Saved'); setEdit(null); load();
    } catch (x) { message.error(err(x)); }
  };
  const del = async (id) => { try { await apiDelete(`/esg/projects/${id}`); load(); } catch (x) { message.error(err(x)); } };
  if (!d) return <Skeleton active />;
  if (d.error) return <Alert type="warning" showIcon message={d.error} />;
  if (!d.baseline) return <Card style={card}><Empty description={d.note} /></Card>;
  const cur = d.currency;
  const path = d.path.map((p) => ({ ...p, y: String(p.year) }));
  const hasTarget = path.some((p) => p.target_t != null);
  const t = d.target;
  const none = !d.projects.filter((p) => p.in_plan).length;
  const tmpl = (x) => {
    const src = d.baseline.sources.find((s) => x.match.test(`${s.key} ${s.label}`));
    form.resetFields();
    form.setFieldsValue({ name: x.label, category: x.category, mode: 'source', source_key: src?.key, status: 'idea', start_year: new Date().getFullYear() + 1, life_years: 10, capex: 0, opex_change: 0 });
    setHint(x.hint + (src ? '' : ' No matching source in your baseline: choose one, or use a fixed tonnage.')); setEdit({});
  };
  return (
    <>
      {none && <Alert style={card} type="info" showIcon message="No projects in the plan yet" description="Add a project to see the annual reduction and the carbon cost avoided. Start from a template below or add your own." />}
      {t && t.gap_t != null && !t.met && <Alert style={card} type="warning" showIcon message={`Target gap ${fmt(Math.abs(t.gap_t), 1)} t CO2e in ${t.target_year}`} description="Add projects to close the gap." action={<Button size="small" type="primary" onClick={() => { form.resetFields(); form.setFieldsValue({ mode: 'source', status: 'idea', category: 'other', start_year: new Date().getFullYear() + 1, life_years: 10, capex: 0, opex_change: 0 }); setHint(null); setEdit({}); }}>Add a project</Button>} />}
      <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
        <Col xs={12} md={6}><Card size="small" style={{ borderRadius: 10 }}><Statistic title={`Baseline ${d.baseline.year} (t CO2e)`} value={d.baseline.sources.reduce((s, x) => s + x.t, 0)} precision={1} /></Card></Col>
        <Col xs={12} md={6}><Card size="small" style={{ borderRadius: 10 }}><Statistic title={`Cut a year by ${d.end_year}`} value={path[path.length - 1].bau_t - path[path.length - 1].with_projects_t} precision={1} suffix="t" />{none && <Text type="secondary" style={{ fontSize: 12 }}>No projects yet</Text>}</Card></Col>
        <Col xs={12} md={6}><Card size="small" style={{ borderRadius: 10 }}>{t && t.gap_t != null
          ? <Statistic title={`Target ${t.target_year}: ${t.met ? 'met' : 'gap'}`} value={Math.abs(t.gap_t)} precision={1} suffix="t" valueStyle={{ color: t.met ? '#389e0d' : '#cf1322' }} />
          : <Statistic title="Target" value={t?.note || 'Not set'} valueStyle={{ fontSize: 14 }} />}</Card></Col>
        <Col xs={12} md={6}><Card size="small" style={{ borderRadius: 10 }}><Statistic title={`Carbon cost avoided to ${d.end_year}`} value={(d.carbon.bau_total - d.carbon.with_total) * k / 100} precision={0} prefix={cur} />{none ? <Text type="secondary" style={{ fontSize: 12 }}>Add projects to see savings</Text> : !d.carbon.prices.length ? <Text type="secondary" style={{ fontSize: 12 }}>Enter a carbon price</Text> : k !== 100 ? <Text type="secondary" style={{ fontSize: 12 }}>at {k}% of your price</Text> : null}</Card></Col>
      </Row>
      <Row gutter={[12, 12]}>
        <Col xs={24} lg={12}><Card size="small" title="Emissions pathway (t CO2e, target scopes)" style={{ borderRadius: 10, height: '100%' }}>
          <div style={{ width: '100%', height: 250 }}><ResponsiveContainer><LineChart data={path} margin={{ top: 6, right: 12, left: 0, bottom: 0 }}>
            {grid}<XAxis dataKey="y" tick={axis} /><YAxis tick={axis} width={52} /><Tooltip formatter={(v) => fmt(v, 1)} /><Legend wrapperStyle={{ fontSize: 12 }} />
            <Line isAnimationActive={false} dataKey="bau_t" name="Business as usual" stroke={C[1]} strokeWidth={2} dot={false} />
            <Line isAnimationActive={false} dataKey="with_projects_t" name="With projects" stroke={C[0]} strokeWidth={2} dot={false} />
            {hasTarget && <Line isAnimationActive={false} dataKey="target_t" name="Target path" stroke={C[2]} strokeWidth={2} strokeDasharray="5 4" dot={false} />}
          </LineChart></ResponsiveContainer></div>
        </Card></Col>
        <Col xs={24} lg={12}><Card size="small" title={`Carbon cost a year (${cur})`} style={{ borderRadius: 10, height: '100%' }} extra={<Button size="small" onClick={onSettings}>Carbon price</Button>}>
          {d.carbon.prices.length === 0 ? <Empty description="Enter the carbon price that applies to you (law or internal price) to see the cost." image={Empty.PRESENTED_IMAGE_SIMPLE} /> : (<>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }} data-testid="whatif"><Text style={{ fontSize: 12, whiteSpace: 'nowrap' }}>What if the price is {k}% of yours</Text><Slider style={{ flex: 1 }} min={0} max={300} step={10} value={k} onChange={setK} /></div>
            <div style={{ width: '100%', height: 230 }}><ResponsiveContainer><BarChart data={path.map((p) => ({ ...p, bau_carbon_cost: p.bau_carbon_cost * k / 100, with_projects_carbon_cost: p.with_projects_carbon_cost * k / 100 }))} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
              {grid}<XAxis dataKey="y" tick={axis} /><YAxis tick={axis} width={64} /><Tooltip formatter={(v) => `${cur} ${fmt(v, 0)}`} /><Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar isAnimationActive={false} dataKey="bau_carbon_cost" name="Business as usual" fill={C[1]} radius={[4, 4, 0, 0]} />
              <Bar isAnimationActive={false} dataKey="with_projects_carbon_cost" name="With projects" fill={C[0]} radius={[4, 4, 0, 0]} />
            </BarChart></ResponsiveContainer></div></>)}
        </Card></Col>
      </Row>
      <Card size="small" style={{ ...card, marginTop: 12 }} title="Start from a template" data-testid="plan-templates"><Space wrap>{PROJECT_TEMPLATES.map((x) => <Button key={x.key} onClick={() => tmpl(x)}>{x.label}</Button>)}</Space>
        <div><Text type="secondary" style={{ fontSize: 12 }}>A template fills in the type and the source it cuts. You enter the % cut and the costs from your own quotes.</Text></div></Card>
      <Card style={{ ...card, marginTop: 12 }} title="Projects" extra={<Space><Switch checked={ideas} onChange={setIdeas} /> <Text>Include ideas</Text>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => { form.resetFields(); form.setFieldsValue({ mode: 'source', status: 'idea', category: 'other', start_year: new Date().getFullYear() + 1, life_years: 10, capex: 0, opex_change: 0 }); setEdit({}); }}>Add project</Button></Space>}>
        <Row gutter={16}>
          <Col xs={24} xl={{ span: 18, offset: 3 }}><Text strong>Marginal abatement cost curve</Text><Macc projects={d.projects} cur={cur} />
            <Text type="secondary" style={{ fontSize: 12 }}>Width = tonnes cut a year, height = cost per tonne. Green bars save money, orange bars cost money. Cheapest first; ideas only when included.</Text></Col>
          <Col xs={24} style={{ marginTop: 12 }}>
            <Table size="small" rowKey="id" dataSource={d.projects} pagination={false} scroll={{ x: 760 }} locale={{ emptyText: <Empty description="No projects yet" /> }}
              columns={[
                { title: 'Project', dataIndex: 'name', render: (n, p) => <div><Text strong>{n}</Text><div><Tag>{p.status}</Tag>{!p.in_plan && <Tag color="default">not in plan</Tag>}</div>
                  <Text type="secondary" style={{ fontSize: 12 }}>{p.source_label ? `cuts ${p.reduction_pct}% of ${p.source_label}` : `${fmt(p.fixed_t)} t a year (scope ${p.fixed_scope})`} from {p.start_year}</Text></div> },
                { title: 't CO2e a year', dataIndex: 'abatement_t', render: (v) => fmt(v, 1) },
                { title: `Cost per t (${cur})`, dataIndex: 'mac_per_t', render: (v) => (v == null ? '-' : <Text type={v < 0 ? 'success' : undefined}>{fmt(v, 0)}</Text>) },
                { title: `NPV (${cur})`, dataIndex: 'npv', render: (v) => <Text type={v >= 0 ? 'success' : 'danger'}>{fmt(v, 0)}</Text> },
                { title: 'Payback', dataIndex: 'payback_years', render: (v, p) => (p.no_capex ? 'no capital cost' : v ? `${v} y` : 'not within life') },
                { title: '', width: 80, render: (_, p) => <Space>
                  <Button size="small" icon={<EditOutlined />} aria-label="Edit" onClick={() => { form.setFieldsValue({ ...p, mode: p.fixed_t ? 'fixed' : 'source' }); setEdit(p); }} />
                  <Popconfirm title="Delete this project?" onConfirm={() => del(p.id)}><Button size="small" danger icon={<DeleteOutlined />} aria-label="Delete" /></Popconfirm></Space> },
              ]} />
          </Col>
        </Row>
        <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 10 }}><Text strong>Assumptions: </Text>{d.assumptions.join(' ')} <Button type="link" size="small" style={{ padding: 0 }} onClick={onSettings}>Change the discount rate, growth or carbon price</Button></Paragraph>
      </Card>
      <Modal open={!!edit} width={680} title={edit?.id ? 'Edit project' : 'Add project'} onCancel={() => setEdit(null)} onOk={save} okText="Save" destroyOnClose>
        {hint && <Alert style={{ marginBottom: 10 }} type="info" showIcon message={hint} />}
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="Project" rules={[{ required: true, min: 3 }]}><Input maxLength={160} placeholder="e.g. 2 MW solar PV at the plant" /></Form.Item>
          <Row gutter={12}>
            <Col span={12}><Form.Item name="category" label="Type"><Select options={d.categories.map((c) => ({ value: c.key, label: c.label }))} /></Form.Item></Col>
            <Col span={12}><Form.Item name="status" label="Status"><Select options={d.statuses.map((s) => ({ value: s, label: s.replace('_', ' ') }))} /></Form.Item></Col>
          </Row>
          <Form.Item name="mode" label="What it cuts"><Select options={[{ value: 'source', label: 'A % of one emission source in my inventory' }, { value: 'fixed', label: 'A fixed tonnage a year' }]} /></Form.Item>
          <Form.Item noStyle shouldUpdate={(a, b) => a.mode !== b.mode}>{({ getFieldValue }) => (getFieldValue('mode') === 'fixed' ? (
            <Row gutter={12}><Col span={12}><Form.Item name="fixed_t" label="t CO2e cut a year" rules={[{ required: true }]}><InputNumber min={0.001} style={{ width: '100%' }} /></Form.Item></Col>
              <Col span={12}><Form.Item name="fixed_scope" label="Scope"><Select options={[1, 2, 3].map((s) => ({ value: s, label: `Scope ${s}` }))} /></Form.Item></Col></Row>
          ) : (
            <Row gutter={12}><Col span={16}><Form.Item name="source_key" label={`Source (baseline ${d.baseline.year})`} rules={[{ required: true }]}>
              <Select options={d.baseline.sources.map((s) => ({ value: s.key, label: `${s.label} · scope ${s.scope} · ${fmt(s.t, 1)} t` }))} /></Form.Item></Col>
              <Col span={8}><Form.Item name="reduction_pct" label="% cut" rules={[{ required: true }]}><InputNumber min={0.1} max={100} style={{ width: '100%' }} /></Form.Item></Col></Row>
          ))}</Form.Item>
          <Row gutter={12}>
            <Col span={12}><Form.Item name="capex" label={`Capital cost (${cur})`}><InputNumber min={0} style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={12}><Form.Item name="opex_change" label={`Running cost change a year (${cur}, saving = negative)`}><InputNumber style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={12}><Form.Item name="start_year" label="First full year" rules={[{ required: true }]}><InputNumber min={2000} max={2050} style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={12}><Form.Item name="life_years" label="Life (years)"><InputNumber min={1} max={50} style={{ width: '100%' }} /></Form.Item></Col>
          </Row>
          <Form.Item name="owner_id" label="Owner"><Select allowClear showSearch optionFilterProp="label" options={people.map((p) => ({ value: p.id, label: p.name }))} /></Form.Item>
          <Form.Item name="notes" label="Notes (quote, supplier, assumptions)"><Input.TextArea rows={2} maxLength={1000} /></Form.Item>
        </Form>
      </Modal>
    </>
  );
};

// ------------------------------------------------------------------ settings
export const EsgSettings = ({ open, onClose, focus }) => {
  const [form] = Form.useForm();
  const [form7] = Form.useForm();
  const [d, setD] = useState(null);
  const [grid, setGrid] = useState([]);
  useEffect(() => { if (open) apiGet('/esg/settings').then((r) => { setD(r.data); form.setFieldsValue(r.data); }).catch((x) => message.error(err(x))); }, [open, form]);
  useEffect(() => { if (open) apiGet('/esg/settings7').then((r) => { form7.setFieldsValue(r.data); setGrid(r.grid_sources || []); }).catch(() => {}); }, [open, form7]);
  useEffect(() => { if (open && focus === 'lei' && d) setTimeout(() => { const el = document.getElementById('esg-lei'); if (el) { el.scrollIntoView({ block: 'center' }); el.focus(); } }, 300); }, [open, focus, d]);
  const save = async () => {
    const v = await form.validateFields();
    v.carbon_prices = (v.carbon_prices || []).filter((p) => p && p.year && p.price != null);
    v.climate_sites = (v.climate_sites || []).filter((s) => s && s.name);
    const v7 = await form7.validateFields().catch(() => null);
    if (!v7) return;
    try { await apiPut('/esg/settings', v); await apiPut('/esg/settings7', v7); message.success('Settings saved'); onClose(true); } catch (x) { message.error(err(x)); }
  };
  return (
    <Drawer open={open} onClose={() => onClose(false)} width={Math.min(620, window.innerWidth)} title="ESG settings" destroyOnClose
      extra={<Button type="primary" onClick={save}>Save</Button>}>
      {!d ? <Skeleton active /> : (
        <Form form={form} layout="vertical">
          <Title level={5}>Reporting</Title>
          <Row gutter={12}>
            <Col span={12}><Form.Item name="sasb_industry" label={`SASB industry (detected: ${d.sasb_detected || 'none'})`} tooltip="Why we ask: SASB sets industry-specific metrics; the industry decides which SASB codes your figures are mapped to.">
              <Select options={[{ value: '', label: 'Detect from company industry' }, { value: 'mining', label: 'Metals & Mining' }, { value: 'construction', label: 'Engineering & Construction' },
                { value: 'oil_gas', label: 'Oil & Gas E&P' }, { value: 'none', label: 'None' }]} /></Form.Item></Col>
            <Col span={12}><Form.Item name="materiality_threshold" label="Materiality threshold (1-5)"><InputNumber min={1} max={5} step={0.5} style={{ width: '100%' }} /></Form.Item></Col>
          </Row>
          <Row gutter={12}>
            <Col span={12}><Form.Item name="lei" label="Legal Entity Identifier (LEI)" tooltip="Why we ask: the XBRL file must name your company by its LEI (20 characters, look it up at gleif.org). Without it the file cannot be filed." rules={[{ pattern: /^[A-Za-z0-9]{20}$/, message: '20 letters and digits' }]}><Input id="esg-lei" maxLength={20} /></Form.Item></Col>
            <Col span={12}><Form.Item name="esrs_taxonomy" label="ESRS XBRL taxonomy"><Select options={[{ value: 'set1_2024', label: 'ESRS Set 1 (2024, final)' }, { value: 'revised_2026_draft', label: 'Revised ESRS (2026 draft)' }]} /></Form.Item></Col>
          </Row>
          <Title level={5}>Sites for climate projections</Title>
          <Form.List name="climate_sites">{(fields, { add, remove }) => (<>
            {fields.map((f) => (<Row gutter={8} key={f.key}>
              <Col span={9}><Form.Item {...f} name={[f.name, 'name']} rules={[{ required: true }]}><Input placeholder="Site name" /></Form.Item></Col>
              <Col span={6}><Form.Item {...f} name={[f.name, 'lat']} rules={[{ required: true }]}><InputNumber placeholder="Latitude" min={-90} max={90} style={{ width: '100%' }} /></Form.Item></Col>
              <Col span={6}><Form.Item {...f} name={[f.name, 'lon']} rules={[{ required: true }]}><InputNumber placeholder="Longitude" min={-180} max={180} style={{ width: '100%' }} /></Form.Item></Col>
              <Col span={3}><Button danger icon={<DeleteOutlined />} onClick={() => remove(f.name)} aria-label="Remove site" /></Col></Row>))}
            {fields.length < 10 && <Button icon={<PlusOutlined />} onClick={() => add()}>Add site</Button>}</>)}</Form.List>
          <Title level={5} style={{ marginTop: 16 }}>Money</Title>
          <Row gutter={12}>
            <Col span={8}><Form.Item name="currency" label="Currency" rules={[{ pattern: /^[A-Za-z]{3}$/, message: '3 letters' }]}><Input maxLength={3} /></Form.Item></Col>
            <Col span={8}><Form.Item name="discount_rate" label="Discount rate %" tooltip="Why we ask: future savings and costs are discounted to today's money for the project NPV. Use your company's cost of capital or hurdle rate."><InputNumber min={0} max={50} style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={8}><Form.Item name="bau_growth_pct" label="Emissions growth % a year"><InputNumber min={-20} max={50} style={{ width: '100%' }} /></Form.Item></Col>
          </Row>
          <Title level={5}>Carbon price that applies to you</Title>
          <Paragraph type="secondary" style={{ fontSize: 12 }}>Enter the tax or trading price from your country's law, or your company's internal carbon price. Nothing is assumed.</Paragraph>
          <Paragraph type="secondary" style={{ fontSize: 12 }}>Each price applies from its year (effective from), so earlier years are not priced with a later price.</Paragraph>
          <Form.List name="carbon_prices">{(fields, { add, remove }) => (<>
            {fields.map((f) => (<Row gutter={8} key={f.key}>
              <Col span={10}><Form.Item {...f} name={[f.name, 'year']}><InputNumber placeholder="From year" min={2000} max={2100} style={{ width: '100%' }} /></Form.Item></Col>
              <Col span={11}><Form.Item {...f} name={[f.name, 'price']}><InputNumber placeholder="Price per t CO2e" min={0} style={{ width: '100%' }} /></Form.Item></Col>
              <Col span={3}><Button danger icon={<DeleteOutlined />} onClick={() => remove(f.name)} aria-label="Remove price" /></Col></Row>))}
            <Button icon={<PlusOutlined />} onClick={() => add()}>Add price</Button></>)}</Form.List>
          <Form.Item name="carbon_price_source" label="Where the price comes from" style={{ marginTop: 12 }}><Input maxLength={300} placeholder="e.g. Carbon Tax Act, or board decision on internal carbon price" /></Form.Item>
          <Row gutter={12}>
            <Col span={12}><Form.Item name="carbon_scopes" label="Scopes taxed" tooltip="Which emissions your carbon price applies to: choose Scopes 1 and 2, or 1, 2 and 3 for an internal price on all of them."><Select options={[{ value: '1', label: 'Scope 1' }, { value: '12', label: 'Scopes 1 and 2' }, { value: '123', label: 'Scopes 1, 2 and 3' }]} /></Form.Item></Col>
            <Col span={12}><Form.Item name="carbon_liable_pct" label="Share of those emissions taxed %"><InputNumber min={0} max={100} style={{ width: '100%' }} /></Form.Item></Col>
          </Row>
        </Form>
      )}
      {d && (
        <Form form={form7} layout="vertical" data-testid="esg-settings7">
          <Title level={5} style={{ marginTop: 16 }}>Checks and thresholds</Title>
          <Form.Item name="threshold_reason" label="Why this materiality threshold" tooltip="Needed when you do not use the midpoint (3 on 1-5)."><Input.TextArea rows={2} maxLength={1000} /></Form.Item>
          <Row gutter={12}>
            <Col span={12}><Form.Item name="recalc_threshold_pct" label="Base-year recalculation threshold %" tooltip="GHG Protocol: recalculate the base year when changes (acquisitions, method, errors) pass this share. 5% is common."><InputNumber min={0} max={50} style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={12}><Form.Item name="recon_tolerance_pct" label="Reconciliation tolerance %"><InputNumber min={0} max={50} style={{ width: '100%' }} /></Form.Item></Col>
          </Row>
          <Title level={5}>Scope 3 target</Title>
          <Row gutter={12}>
            <Col span={8}><Form.Item name="s3_target_pct" label="Cut %"><InputNumber min={0} max={100} style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={8}><Form.Item name="s3_base_year" label="Base year"><InputNumber min={2000} max={2100} style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={8}><Form.Item name="s3_target_year" label="Target year"><InputNumber min={2000} max={2100} style={{ width: '100%' }} /></Form.Item></Col>
          </Row>
          <Title level={5}>Grid electricity factor</Title>
          <Form.Item name="grid_country" label="Country of your grid electricity"><Input maxLength={60} placeholder="e.g. Ghana" /></Form.Item>
          <Paragraph type="secondary" style={{ fontSize: 12 }}>SafeTrackPro does not bundle grid factors. Take the factor for your country from one of these sources and enter it with its source in the GHG inventory (custom factor) or as the residual mix on the Scope 2 tab:</Paragraph>
          <ul style={{ fontSize: 12, paddingLeft: 18 }}>{grid.map((g) => <li key={g.name}>{g.url ? <a href={g.url} target="_blank" rel="noreferrer">{g.name}</a> : g.name}</li>)}</ul>
        </Form>
      )}
    </Drawer>
  );
};
