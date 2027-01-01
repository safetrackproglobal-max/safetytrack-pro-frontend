// Chemical safety part 5: overview of what needs doing, store layout planner, container QR labels, usage log and the
// phone scan page. Everything comes from the company's own register, SDS sheets, waste log, spills and exposure results.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useHistory, useParams } from 'react-router-dom';
import {
  Alert, Button, Card, Col, DatePicker, Empty, Form, Input, InputNumber, List, Modal, Radio, Row, Select, Space, Spin, Statistic, Table, Tag, Typography, message,
} from 'antd';
import {
  AimOutlined, AlertOutlined, AppstoreOutlined, CheckCircleOutlined, FilePdfOutlined, HistoryOutlined, QrcodeOutlined, ReloadOutlined, WarningOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { apiDownload, apiGet, apiPost } from '../../../../services/api';
import { ScanExtras } from './ChemicalPart6';

const { Text, Paragraph, Title } = Typography;
const err = (e) => e?.data?.error || e?.response?.data?.error || e?.message || 'Something went wrong';
const LEVEL = { red: ['#cf1322', '#fff1f0', 'Act now'], amber: ['#ad6800', '#fffbe6', 'This week'], info: ['#1d39c4', '#f0f5ff', 'Good to know'] };
// hazard family colours (categorical, fixed order; labels always shown beside them)
const FAM = {
  Explosive: '#7b2cbf', Flammable: '#d1495b', Oxidiser: '#e07a1f', 'Gas under pressure': '#3b6fd4', Corrosive: '#5c5c5c',
  'Acute toxic': '#111111', 'Health hazard': '#8e3b8e', 'Harmful / irritant': '#d98e04', Environment: '#2a9d8f', 'No hazard data': '#bfbfbf',
};
const CAB = { explosive: '#7b2cbf', water: '#0b7285', gas: '#3b6fd4', flammable: '#d1495b', oxidiser: '#e07a1f', corrosive: '#5c5c5c', toxic: '#111111',
  health: '#8e3b8e', environment: '#2a9d8f', general: '#d98e04', none: '#bfbfbf' };
const KIND = { use: 'Used', receive: 'Received', open: 'Opened', count: 'Stock count', move: 'Moved', dispose: 'Disposed' };
const fmt = (n) => (n == null ? '-' : Number(n).toLocaleString(undefined, { maximumFractionDigits: 3 }));
const when = (x) => (x ? dayjs(x).format('D MMM, HH:mm') : '');
const pdf = (path, name) => {
  const hide = message.loading('Preparing the PDF...', 0);
  apiDownload(path, name).catch((e) => message.error(err(e))).finally(hide);
};

// ------------------------------------------------------------------ raise a CAPA from an overview item
const RaiseCapa = ({ src, onClose, onDone }) => {
  const [form] = Form.useForm();
  const [people, setPeople] = useState([]);
  const history = useHistory();
  useEffect(() => {
    apiGet('/inspections/people').then((r) => setPeople(r.data || [])).catch(() => {});
    form.setFieldsValue({ title: src.title, due_date: dayjs().add(14, 'day'), priority: 'high' });
  }, [src, form]);
  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    try {
      const r = await apiPost('/capa', { ...v, due_date: v.due_date.format('YYYY-MM-DD'), source_type: src.source_type, source_id: src.source_id });
      message.success(`${r.data.number || 'CAPA'} raised`); onDone && onDone(); onClose(); history.push(`/capa?open=${r.data.id}`);
    } catch (e) { message.error(err(e)); }
  };
  return (
    <Modal open onCancel={onClose} onOk={save} okText="Raise CAPA" title="Raise a corrective action" destroyOnClose>
      <Paragraph type="secondary" style={{ fontSize: 12 }}>From: {src.label}. The record's details become the problem statement{src.source_type === 'chem_exposure' ? ' (the exposure group is named, not the person)' : ''}.</Paragraph>
      <Form form={form} layout="vertical">
        <Form.Item name="title" label="What needs fixing" rules={[{ required: true, min: 5 }]}><Input maxLength={255} /></Form.Item>
        <Form.Item name="owner_id" label="Owner" rules={[{ required: true }]}><Select showSearch optionFilterProp="label" options={people.map((p) => ({ value: p.id, label: p.name }))} /></Form.Item>
        <Row gutter={10}>
          <Col span={12}><Form.Item name="due_date" label="Due" rules={[{ required: true }]}><DatePicker style={{ width: '100%' }} /></Form.Item></Col>
          <Col span={12}><Form.Item name="priority" label="Priority"><Select options={['critical', 'high', 'medium', 'low'].map((x) => ({ value: x, label: x }))} /></Form.Item></Col>
        </Row>
      </Form>
    </Modal>
  );
};

const FamilyBar = ({ families }) => {
  const total = Object.values(families || {}).reduce((a, b) => a + b, 0) || 1;
  return (
    <div style={{ display: 'flex', height: 8, borderRadius: 4, overflow: 'hidden', gap: 2, background: '#fff' }}>
      {Object.entries(families || {}).map(([k, v]) => <div key={k} title={`${k}: ${v}`} style={{ width: `${(100 * v) / total}%`, background: FAM[k] || '#bfbfbf' }} />)}
    </div>
  );
};

// ------------------------------------------------------------------ overview
export const ChemOverview = ({ onTab }) => {
  const [d, setD] = useState(null);
  const [capa, setCapa] = useState(null);
  const history = useHistory();
  const load = useCallback(() => { apiGet('/chem/overview').then((r) => setD(r.data)).catch((e) => { message.error(err(e)); setD({ error: true }); }); }, []);
  useEffect(() => { load(); }, [load]);
  if (!d) return <Card style={{ borderRadius: 12, marginBottom: 16 }}><Spin /></Card>;
  if (d.error || !d.totals) return null;            // an unexpected reply must not take the whole chemical page down
  const t = d.totals;
  const tiles = [
    ['Chemicals in use', t.chemicals, `${t.containers} containers in ${t.stores} place(s)`],
    ['Safety data sheets', t.with_sds_pct == null ? '-' : `${t.with_sds_pct}%`, 'of chemicals have one', t.with_sds_pct != null && t.with_sds_pct < 100],
    ['Stored together, can react', t.conflicts, t.serious_conflicts ? `${t.serious_conflicts} serious` : 'pairs in the same place', t.serious_conflicts > 0],
    ['Open spills', t.open_spills, 'not closed yet', t.open_spills > 0],
    ['Over the exposure limit', t.over_limit, 'results in 6 months', t.over_limit > 0],
    ['Containers with a QR label', t.labelled, 'scan to record use'],
  ];
  const famTotal = d.families.reduce((a, b) => a + b.count, 0) || 1;
  return (
    <div data-testid="chem-overview" style={{ marginBottom: 16 }}>
      <Card style={{ borderRadius: 14, marginBottom: 12, background: 'linear-gradient(135deg,#e6fffb 0%,#ffffff 60%)', borderColor: '#b5f5ec' }}>
        <Row gutter={[16, 12]} align="middle">
          <Col xs={24} lg={8}>
            <Title level={4} style={{ margin: 0 }}>Chemical control</Title>
            <Paragraph type="secondary" style={{ margin: '4px 0 10px' }}>
              {t.red ? <><Text strong style={{ color: LEVEL.red[0] }}>{t.red} thing(s) to act on now</Text>{t.amber ? `, ${t.amber} this week` : ''}.</>
                : t.amber ? `Nothing urgent. ${t.amber} thing(s) to do this week.` : 'Nothing needs doing right now.'} Worked out from your register, SDS sheets, waste log, spills and exposure results.
            </Paragraph>
            <Space wrap>
              <Button icon={<AppstoreOutlined />} onClick={() => onTab('storeplan')}>Store planner</Button>
              <Button icon={<QrcodeOutlined />} onClick={() => onTab('labels')}>QR labels</Button>
              {d.can_manage && <Button icon={<FilePdfOutlined />} onClick={() => pdf('/chem/responder-pack.pdf', 'chemical-emergency-information.pdf')}>Responder pack</Button>}
              <Button icon={<ReloadOutlined />} onClick={load} aria-label="Refresh" />
            </Space>
          </Col>
          <Col xs={24} lg={16}>
            <Row gutter={[10, 10]}>
              {tiles.map(([label, v, sub, bad]) => (
                <Col key={label} xs={12} md={8}>
                  <div style={{ background: '#fff', border: '1px solid #f0f0f0', borderRadius: 10, padding: '8px 12px', height: '100%' }}>
                    <Statistic title={label} value={v ?? '-'} valueStyle={{ fontSize: 22, color: bad ? '#cf1322' : undefined }} />
                    <Text type="secondary" style={{ fontSize: 12 }}>{sub}</Text>
                  </div>
                </Col>
              ))}
            </Row>
          </Col>
        </Row>
      </Card>
      <Row gutter={[12, 12]}>
        <Col xs={24} xl={14}>
          <Card size="small" title={<span><AlertOutlined /> What needs doing</span>} style={{ borderRadius: 12, height: '100%' }}>
            {!d.attention.length ? <Empty image={<CheckCircleOutlined style={{ fontSize: 40, color: '#389e0d' }} />} description="All clear: nothing from the chemical records needs doing." /> : (
              <List dataSource={d.attention} renderItem={(a) => (
                <List.Item style={{ alignItems: 'flex-start' }} actions={[
                  <Button key="o" size="small" onClick={() => onTab(a.tab)}>Open</Button>,
                ]}>
                  <div style={{ borderLeft: `4px solid ${LEVEL[a.level][0]}`, paddingLeft: 10, width: '100%' }}>
                    <Space size={6} wrap><Tag color={a.level === 'red' ? 'red' : a.level === 'amber' ? 'gold' : 'blue'}>{LEVEL[a.level][2]}</Tag><Text strong>{a.title}</Text></Space>
                    {a.sub && <div><Text type="secondary" style={{ fontSize: 12 }}>{a.sub}</Text></div>}
                    {!!a.capa?.length && (
                      <Space wrap size={4} style={{ marginTop: 4 }}>
                        {a.capa.map((c) => <Button key={`${c.source_type}${c.source_id}`} size="small" type="dashed" icon={<AimOutlined />} onClick={() => setCapa(c)}>CAPA: {c.label}</Button>)}
                      </Space>
                    )}
                  </div>
                </List.Item>
              )} />
            )}
          </Card>
        </Col>
        <Col xs={24} xl={10}>
          <Card size="small" title="Hazard profile" extra={<Text type="secondary" style={{ fontSize: 12 }}>from SDS H codes</Text>} style={{ borderRadius: 12, marginBottom: 12 }}>
            {!d.families.length ? <Empty description="No chemicals in use" /> : d.families.map((f) => (
              <div key={f.name} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                <span style={{ width: 10, height: 10, borderRadius: 2, background: FAM[f.name] || '#bfbfbf', flex: 'none' }} />
                <Text style={{ width: 130, fontSize: 13 }}>{f.name}</Text>
                <div style={{ flex: 1, background: '#f5f5f5', borderRadius: 4, height: 10 }}>
                  <div style={{ width: `${(100 * f.count) / famTotal}%`, minWidth: 4, height: 10, borderRadius: 4, background: FAM[f.name] || '#bfbfbf' }} />
                </div>
                <Text strong style={{ width: 28, textAlign: 'right' }}>{f.count}</Text>
              </div>
            ))}
          </Card>
          <Card size="small" title={<span><HistoryOutlined /> Recent container activity</span>} style={{ borderRadius: 12, marginBottom: 12 }}>
            {!d.activity.length ? <Text type="secondary">Nothing yet. Print QR labels and scan a container to record use.</Text> : (
              <List size="small" dataSource={d.activity.slice(0, 6)} renderItem={(m) => (
                <List.Item style={{ padding: '4px 0' }}>
                  <Text style={{ fontSize: 13 }}><Tag>{m.kind_name}</Tag>{m.item}{m.amount != null ? ` ${fmt(m.amount)} ${m.unit || ''}` : ''}{m.to_location ? ` to ${m.to_location}` : ''}
                    <Text type="secondary"> {m.by ? `by ${m.by}, ` : ''}{when(m.at)}{m.via === 'scan' ? ' (scan)' : ''}</Text></Text>
                </List.Item>
              )} />
            )}
          </Card>
          <Card size="small" title="Hazardous waste collected this year" style={{ borderRadius: 12 }}
            extra={<Button type="link" size="small" onClick={() => history.push('/esg?tab=data')}>ESG data</Button>}>
            {!d.waste_collected_this_year.length ? <Text type="secondary">No collections recorded this year.</Text>
              : <Space wrap>{d.waste_collected_this_year.map((w) => <Statistic key={w.unit} value={w.quantity} suffix={w.unit} valueStyle={{ fontSize: 20 }} />)}</Space>}
            <div><Text type="secondary" style={{ fontSize: 12 }}>{d.esg_note}</Text></div>
          </Card>
        </Col>
      </Row>
      {!!d.stores.length && (
        <Card size="small" title="Stores and places" style={{ borderRadius: 12, marginTop: 12 }} extra={<Text type="secondary" style={{ fontSize: 12 }}>bar = hazard mix</Text>}>
          <Row gutter={[10, 10]}>
            {d.stores.map((s) => (
              <Col key={s.location} xs={24} sm={12} lg={8} xl={6}>
                <div role="button" tabIndex={0} onClick={() => onTab('storeplan', s.location)} onKeyDown={(e) => e.key === 'Enter' && onTab('storeplan', s.location)}
                  style={{ border: `1px solid ${s.worst >= 3 ? '#ffa39e' : '#f0f0f0'}`, borderRadius: 10, padding: 10, cursor: 'pointer', background: s.worst >= 3 ? '#fff1f0' : '#fff' }}>
                  <Text strong>{s.location}</Text>
                  <div><Text type="secondary" style={{ fontSize: 12 }}>{s.chemicals} chemical(s), {s.containers} container(s)</Text></div>
                  <div style={{ margin: '6px 0' }}><FamilyBar families={s.families} /></div>
                  <Space size={4} wrap>
                    {s.conflicts ? <Tag color={s.worst >= 3 ? 'red' : 'gold'} icon={<WarningOutlined />}>{s.conflicts} reacting pair(s)</Tag> : <Tag color="green">No reacting pairs</Tag>}
                    {s.gaps.map((g) => <Tag key={g} color="orange">No {g.replace('_', ' ')}</Tag>)}
                    {!!s.waste_open && <Tag>{s.waste_open} waste container(s)</Tag>}
                  </Space>
                </div>
              </Col>
            ))}
          </Row>
          <Space wrap size={[12, 4]} style={{ marginTop: 10 }}>
            {Object.entries(FAM).map(([k, c]) => <Space key={k} size={4}><span style={{ width: 10, height: 10, borderRadius: 2, background: c, display: 'inline-block' }} /><Text style={{ fontSize: 12 }}>{k}</Text></Space>)}
          </Space>
        </Card>
      )}
      {capa && <RaiseCapa src={capa} onClose={() => setCapa(null)} onDone={load} />}
    </div>
  );
};

// ------------------------------------------------------------------ store planner
export const StorePlanner = ({ register }) => {
  const [locs, setLocs] = useState([]);
  const [mode, setMode] = useState('store');
  const [loc, setLoc] = useState(() => new URLSearchParams(window.location.search).get('store') || null);
  const [pick, setPick] = useState([]);
  const [label, setLabel] = useState('New store');
  const [plan, setPlan] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { apiGet('/chem/store-plan').then((r) => { setLocs(r.data.locations || []); }).catch((e) => message.error(err(e))); }, []);
  useEffect(() => {
    if (mode !== 'store' || !loc) return;
    setBusy(true);
    apiGet(`/chem/store-plan?location=${encodeURIComponent(loc)}`).then((r) => setPlan(r.data.plan)).catch((e) => { message.error(err(e)); setPlan(null); }).finally(() => setBusy(false));
  }, [mode, loc]);
  const planNew = async () => {
    setBusy(true);
    try { setPlan((await apiPost('/chem/store-plan', { item_ids: pick, label })).data.plan); } catch (e) { message.error(err(e)); } finally { setBusy(false); }
  };
  const items = (register || []).filter((i) => i.status === 'in_use');
  return (
    <div data-testid="store-planner">
      <Card size="small" style={{ borderRadius: 12, marginBottom: 12 }}>
        <Paragraph style={{ marginBottom: 8 }}>
          The planner puts each chemical in the right kind of cabinet and splits a cabinet when two chemicals in it can react. It uses the EPA compatibility chart and the hazard types in your SDS sheets.
        </Paragraph>
        <Space wrap>
          <Radio.Group value={mode} onChange={(e) => { setMode(e.target.value); setPlan(null); }} optionType="button"
            options={[{ value: 'store', label: 'An existing store' }, { value: 'new', label: 'Plan a new store' }]} />
          {mode === 'store' ? (
            <Select style={{ minWidth: 240 }} placeholder="Choose a store" value={loc} onChange={setLoc}
              options={locs.map((l) => ({ value: l.location, label: `${l.location} (${l.chemicals})` }))} />
          ) : (
            <>
              <Input style={{ width: 180 }} value={label} onChange={(e) => setLabel(e.target.value)} maxLength={120} aria-label="Store name" />
              <Select mode="multiple" style={{ minWidth: 320 }} placeholder="Chemicals going into it" value={pick} onChange={setPick} optionFilterProp="label"
                options={items.map((i) => ({ value: i.id, label: `${i.name}${i.location ? ` (${i.location})` : ''}` }))} maxTagCount={4} />
              <Button type="primary" disabled={!pick.length} onClick={planNew}>Plan it</Button>
            </>
          )}
          {plan && mode === 'store' && <Button icon={<QrcodeOutlined />} onClick={() => pdf(`/chem/labels.pdf?location=${encodeURIComponent(plan.label)}`, `labels-${plan.label}.pdf`)}>QR labels for this store</Button>}
        </Space>
      </Card>
      {busy && <Spin />}
      {!busy && !plan && <Empty description={mode === 'store' ? 'Choose a store to see how to lay it out.' : 'Choose the chemicals for the new store.'} />}
      {!busy && plan && (
        <>
          {plan.pairs_together_now > 0 && mode === 'store' && (
            <Alert type="warning" showIcon style={{ marginBottom: 12 }} message={`${plan.pairs_together_now} pair(s) in ${plan.label} can react and are kept in the same place now.`}
              description="Move them into the cabinets below, or keep them apart with distance, a wall or separate spill trays." />
          )}
          <Row gutter={[12, 12]}>
            {plan.cabinets.map((c) => (
              <Col key={c.key} xs={24} md={12} xl={8}>
                <div style={{ border: '1px solid #f0f0f0', borderTop: `6px solid ${CAB[c.type] || '#bfbfbf'}`, borderRadius: 10, padding: 12, height: '100%', background: '#fff' }} data-testid="cabinet">
                  <Text strong style={{ fontSize: 15 }}>{c.name}</Text>
                  <div><Text type="secondary" style={{ fontSize: 12 }}>{c.advice}</Text></div>
                  {c.split_reason && <div><Text style={{ fontSize: 12, color: '#ad6800' }}>{c.split_reason}</Text></div>}
                  <div style={{ marginTop: 8, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                    {c.items.map((i) => (
                      <div key={i.id} style={{ border: '1px solid #e8e8e8', borderRadius: 6, padding: '4px 6px', background: '#fafafa' }}>
                        <Text style={{ fontSize: 12 }} strong>{i.name}</Text>
                        <div><Text type="secondary" style={{ fontSize: 12 }}>{i.quantity != null ? `${fmt(i.quantity)} ${i.unit || ''}` : ''}{mode === 'new' && i.location ? ` · now: ${i.location}` : ''}</Text></div>
                        <div>{i.families.slice(0, 2).map((f) => <Tag key={f} style={{ fontSize: 12, marginInlineEnd: 2, padding: '0 4px', lineHeight: '16px' }}>{f}</Tag>)}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </Col>
            ))}
          </Row>
          {!!plan.check_first.length && (
            <Alert style={{ marginTop: 12 }} type="info" showIcon message="Check these first" description={plan.check_first.map((c) => `${c.name}: ${c.why}`).join(' ')} />
          )}
          {!!plan.keep_apart.length && (
            <Card size="small" title="Do not put these cabinets side by side" style={{ borderRadius: 12, marginTop: 12 }}>
              <List size="small" dataSource={plan.keep_apart} renderItem={(k) => <List.Item><Text strong>{k.a}</Text>&nbsp;and&nbsp;<Text strong>{k.b}</Text><Text type="secondary">: {k.why.join('; ')}</Text></List.Item>} />
            </Card>
          )}
          {!!plan.pairs.length && (
            <Card size="small" title={`Pairs that react (${plan.pairs.length})`} style={{ borderRadius: 12, marginTop: 12 }}>
              <Table size="small" rowKey={(p) => `${p.a.id}-${p.b.id}`} pagination={{ pageSize: 8, hideOnSinglePage: true }} dataSource={plan.pairs} scroll={{ x: 560 }} columns={[
                { title: 'Chemicals', render: (p) => `${p.a.name} + ${p.b.name}` },
                { title: 'How bad', dataIndex: 'severity', width: 110, render: (s) => <Tag color={s >= 3 ? 'red' : 'gold'}>{s >= 5 ? 'Water reactive' : s >= 3 ? 'Serious' : 'Hazardous'}</Tag> },
                { title: 'What can happen', dataIndex: 'why', render: (w) => w.join('; ') },
                ...(mode === 'store' ? [{ title: 'Together now', dataIndex: 'together_now', width: 110, render: (x) => (x ? <Tag color="red">Yes</Tag> : 'No') }] : []),
              ]} />
            </Card>
          )}
          <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 10 }}>{plan.note}</Paragraph>
        </>
      )}
    </div>
  );
};

// ------------------------------------------------------------------ container labels
export const ContainerLabels = ({ register }) => {
  const [sel, setSel] = useState([]);
  const [size, setSize] = useState('medium');
  const [copies, setCopies] = useState(1);
  const [q, setQ] = useState('');
  const [where, setWhere] = useState(null);
  const rows = useMemo(() => (register || []).filter((i) => i.status === 'in_use')
    .filter((i) => (!where || i.location === where) && (!q || `${i.name} ${i.cas || ''}`.toLowerCase().includes(q.toLowerCase()))), [register, q, where]);
  const locs = [...new Set((register || []).filter((i) => i.status === 'in_use' && i.location).map((i) => i.location))].sort();
  return (
    <div data-testid="container-labels">
      <Alert type="info" showIcon style={{ marginBottom: 12 }} message="QR labels for containers"
        description="Stick one on each container. Scanning it with a phone camera opens the container: record what was used, received, opened or counted, or move it. A move next to a chemical it can react with is stopped and the reason shown. The label is for tracking only: the supplier's GHS label stays on the container." />
      <Space wrap style={{ marginBottom: 12 }}>
        <Input.Search allowClear placeholder="Search name or CAS" style={{ width: 220 }} onChange={(e) => setQ(e.target.value)} />
        <Select allowClear placeholder="All places" style={{ width: 200 }} value={where} onChange={setWhere} options={locs.map((l) => ({ value: l, label: l }))} />
        <Radio.Group value={size} onChange={(e) => setSize(e.target.value)} optionType="button" options={[{ value: 'medium', label: '8 per page' }, { value: 'small', label: '21 per page' }]} />
        <InputNumber min={1} max={20} value={copies} onChange={(v) => setCopies(v || 1)} addonBefore="Copies" style={{ width: 140 }} />
        <Button type="primary" icon={<QrcodeOutlined />} disabled={!sel.length}
          onClick={() => pdf(`/chem/labels.pdf?ids=${sel.join(',')}&size=${size}&copies=${copies}`, 'chemical-container-labels.pdf')}>Print {sel.length || ''} label(s)</Button>
      </Space>
      <Table size="small" rowKey="id" dataSource={rows} pagination={{ pageSize: 15, hideOnSinglePage: true }} scroll={{ x: 560 }}
        rowSelection={{ selectedRowKeys: sel, onChange: setSel, preserveSelectedRowKeys: true }} columns={[
          { title: 'Chemical', dataIndex: 'name' }, { title: 'CAS', dataIndex: 'cas', render: (c) => c || '-' },
          { title: 'Place', dataIndex: 'location', render: (l) => l || '-' },
          { title: 'Stock', render: (i) => (i.quantity != null ? `${fmt(i.quantity)} ${i.unit || ''}` : '-') },
        ]} />
    </div>
  );
};

// ------------------------------------------------------------------ record + log (item drawer and scan page)
const RecordForm = ({ unit, kinds, onSubmit, busy }) => {
  const [kind, setKind] = useState(kinds[0]);
  const [amount, setAmount] = useState(null);
  const [to, setTo] = useState('');
  const [note, setNote] = useState('');
  const [containers, setContainers] = useState(null);
  const needAmount = ['use', 'receive', 'count'].includes(kind);
  const send = () => onSubmit({ kind, amount, to_location: to, note, containers }, () => { setAmount(null); setNote(''); setTo(''); });
  return (
    <div>
      <Radio.Group value={kind} onChange={(e) => setKind(e.target.value)} buttonStyle="solid" style={{ marginBottom: 8, display: 'flex', flexWrap: 'wrap', gap: 4 }}>
        {kinds.map((k) => <Radio.Button key={k} value={k}>{KIND[k]}</Radio.Button>)}
      </Radio.Group>
      {needAmount && <InputNumber min={0} value={amount} onChange={setAmount} addonAfter={unit || 'units'} style={{ width: '100%', marginBottom: 8 }} size="large"
        placeholder={kind === 'count' ? 'Amount counted now' : kind === 'use' ? 'Amount used' : 'Amount received'} />}
      {kind === 'receive' && <InputNumber min={0} max={10000} value={containers} onChange={setContainers} addonBefore="New containers" style={{ width: '100%', marginBottom: 8 }} />}
      {kind === 'move' && <Input value={to} onChange={(e) => setTo(e.target.value)} placeholder="New place, e.g. Lab 2 flammable cabinet" maxLength={160} style={{ marginBottom: 8 }} size="large" />}
      <Input.TextArea value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={500} placeholder={kind === 'dispose' ? 'How it was disposed of (required)' : 'Note (optional)'} style={{ marginBottom: 8 }} />
      <Button type="primary" block size="large" loading={busy} onClick={send} disabled={needAmount && amount == null}>Save</Button>
    </div>
  );
};

const useRecorder = (path, onSaved) => {
  const [busy, setBusy] = useState(false);
  const submit = async (v, reset, confirm = false, confirmLimit = false) => {
    setBusy(true);
    try {
      const r = await apiPost(path, { ...v, confirm, confirm_limit: confirmLimit });
      (r.data.warnings || []).forEach((w) => message.warning(w, 6));
      message.success('Saved'); reset(); onSaved(r.data);
    } catch (e) {
      const d = e?.data || e?.response?.data || {};
      if (d.code === 'CONFLICT') {
        Modal.confirm({
          title: 'Stop: it can react with chemicals there', okText: 'Move anyway', okButtonProps: { danger: true },
          content: (<div><Paragraph>{d.error}</Paragraph><ul>{(d.conflicts || []).map((c) => <li key={c.name}><b>{c.name}</b>: {c.why.join('; ')}</li>)}</ul>
            <Paragraph type="secondary">To move it anyway, write in the note how they are kept apart (cabinet, distance, spill trays), then press Move anyway.</Paragraph></div>),
          onOk: () => submit(v, reset, true, confirmLimit),
        });
      } else if (d.code === 'LIMIT') {
        Modal.confirm({
          title: 'This takes the store over its quantity limit', okText: 'Move anyway', okButtonProps: { danger: true },
          content: (<div><Paragraph>{d.error}</Paragraph><Paragraph type="secondary">To move it anyway, write in the note why and for how long, then press Move anyway.</Paragraph></div>),
          onOk: () => submit(v, reset, confirm, true),
        });
      } else message.error(err(e));
    } finally { setBusy(false); }
  };
  return { busy, submit };
};

const MoveList = ({ moves }) => (
  <List size="small" dataSource={moves} locale={{ emptyText: 'Nothing recorded yet' }} renderItem={(m) => (
    <List.Item style={{ padding: '4px 0' }}>
      <div>
        <Text style={{ fontSize: 13 }}><Tag>{m.kind_name}</Tag>{m.amount != null ? `${fmt(m.amount)} ${m.unit || ''}` : ''}{m.to_location ? ` to ${m.to_location}` : ''}
          {m.qty_after != null && m.kind !== 'move' ? <Text type="secondary"> (now {fmt(m.qty_after)})</Text> : null}</Text>
        <div><Text type="secondary" style={{ fontSize: 12 }}>{m.by || 'Someone'}, {when(m.at)}{m.via === 'scan' ? ', by scan' : ''}{m.note ? `: ${m.note}` : ''}</Text></div>
      </div>
    </List.Item>
  )} />
);

export const UsageLog = ({ item, canManage, onChanged }) => {
  const [d, setD] = useState(null);
  const load = useCallback(() => { apiGet(`/chem/items/${item.id}/movements`).then((r) => setD(r.data)).catch(() => setD({ movements: [] })); }, [item.id]);
  useEffect(() => { load(); }, [load]);
  const rec = useRecorder(`/chem/items/${item.id}/movements`, () => { load(); onChanged && onChanged(); });
  if (item.status !== 'in_use' && !d?.movements?.length) return null;
  return (
    <Card size="small" title={<span><HistoryOutlined /> Use and stock</span>} style={{ borderRadius: 10, marginTop: 16 }} data-testid="usage-log"
      extra={canManage && <Button size="small" icon={<QrcodeOutlined />} onClick={() => pdf(`/chem/labels.pdf?ids=${item.id}`, `label-${item.name}.pdf`)}>QR label</Button>}>
      {d && d.used_30_days > 0 && (
        <Paragraph style={{ marginBottom: 8 }}>Used in the last 30 days: <b>{fmt(d.used_30_days)} {d.unit || ''}</b>
          {d.days_left != null && <> · at this rate the stock lasts about <b>{d.days_left} day(s)</b></>}</Paragraph>
      )}
      {item.status === 'in_use' && <RecordForm unit={item.unit} kinds={['use', 'receive', 'count', 'open', 'move', ...(canManage ? ['dispose'] : [])]} busy={rec.busy} onSubmit={rec.submit} />}
      <div style={{ marginTop: 10 }}>{d ? <MoveList moves={d.movements.slice(0, 10)} /> : <Spin />}</div>
    </Card>
  );
};

// ------------------------------------------------------------------ phone scan page (/chem/c/:token)
export const ChemScanPage = () => {
  const { token } = useParams();
  const history = useHistory();
  const [d, setD] = useState(null);
  const [e, setE] = useState(null);
  const signedIn = !!(localStorage.getItem('authToken') || localStorage.getItem('token') || localStorage.getItem('jwtToken'));
  const load = useCallback(() => {
    apiGet(`/chem/c/${encodeURIComponent(token)}`).then((r) => { setD(r.data); setE(null); }).catch((x) => setE({ status: x?.status || x?.response?.status, text: err(x) }));
  }, [token]);
  useEffect(() => { if (signedIn) load(); }, [load, signedIn]);
  const rec = useRecorder(`/chem/c/${encodeURIComponent(token)}/record`, (p) => setD(p));
  const login = () => { sessionStorage.setItem('st_after_login', `/chem/c/${token}`); history.push('/login'); };
  const wrap = (children) => <div style={{ maxWidth: 520, margin: '0 auto', padding: 12 }}>{children}</div>;
  if (!signedIn || e?.status === 401) {
    return wrap(<Card style={{ borderRadius: 14, marginTop: 24 }}><Title level={4}>Chemical container</Title>
      <Paragraph>Sign in to see this container and record what you use. The label belongs to a company account.</Paragraph>
      <Button type="primary" size="large" block onClick={login}>Sign in</Button></Card>);
  }
  if (e) return wrap(<Alert style={{ marginTop: 24 }} type="error" showIcon message={e.text} />);
  if (!d) return wrap(<Spin style={{ marginTop: 40 }} />);
  const it = d.item;
  return wrap(
    <div data-testid="chem-scan">
      <Card style={{ borderRadius: 14, marginBottom: 12 }} bodyStyle={{ padding: 14 }}>
        <Text type="secondary" style={{ fontSize: 12 }}>Container C-{String(it.id).padStart(6, '0')}</Text>
        <Title level={3} style={{ margin: '2px 0' }}>{it.name}</Title>
        <Text type="secondary">{[it.cas && `CAS ${it.cas}`, d.un && `UN ${d.un}`, it.location].filter(Boolean).join(' · ')}</Text>
        {!!d.pictograms.length && (
          <div style={{ display: 'flex', gap: 6, margin: '10px 0' }}>
            {d.pictograms.map((p) => <img key={p} src={`/ghs/${p}.svg`} alt={p} width={52} height={52} />)}
          </div>
        )}
        {d.signal && <Tag color={String(d.signal).toLowerCase() === 'danger' ? 'red' : 'gold'} style={{ fontSize: 14, padding: '2px 10px' }}>{String(d.signal).toUpperCase()}</Tag>}
        <Statistic style={{ marginTop: 8 }} title="In stock" value={it.quantity == null ? 'Not known' : fmt(it.quantity)} suffix={it.quantity == null ? '' : it.unit} />
      </Card>
      {d.do_not_use && <Alert type="error" showIcon style={{ marginBottom: 12 }} message="Do not use" description={d.do_not_use} />}
      {(it.issues || []).filter((x) => x.kind !== 'peroxide_high' && !(x.kind === 'low_stock' && (d.low_stock || d.reorder))).map((x) => <Alert key={x.kind} type={x.level === 'high' ? 'error' : 'warning'} showIcon style={{ marginBottom: 8 }} message={x.text} />)}
      <ScanExtras d={d} token={token} onChanged={load} />
      {it.status === 'in_use' ? (
        <Card title="Record" size="small" style={{ borderRadius: 14, marginBottom: 12 }}>
          <RecordForm unit={it.unit} kinds={['use', 'receive', 'count', 'open', 'move', ...(d.can_manage ? ['dispose'] : [])]} busy={rec.busy} onSubmit={rec.submit} />
        </Card>
      ) : <Alert type="info" showIcon style={{ marginBottom: 12 }} message="This container is no longer in use." />}
      {!!d.hazards.length && (
        <Card title="Hazards" size="small" style={{ borderRadius: 14, marginBottom: 12 }}>
          {d.hazards.map((h) => <div key={h.code} style={{ marginBottom: 4 }}><Text strong>{h.code}</Text> <Text>{h.text}</Text></div>)}
          <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 6, marginBottom: 0 }}>Read the safety data sheet before use.</Paragraph>
        </Card>
      )}
      <Space wrap style={{ marginBottom: 12 }}>
        <Button onClick={() => history.push(d.links.spill)} icon={<AlertOutlined />}>Spill? What to do</Button>
        {it.has_sds && <Button onClick={() => history.push(d.links.sds)}>Safety data sheet</Button>}
        <Button onClick={() => history.push(d.links.item)}>Open in the register</Button>
      </Space>
      <Card title="History" size="small" style={{ borderRadius: 14 }}><MoveList moves={d.movements} /></Card>
    </div>,
  );
};

export default ChemOverview;
