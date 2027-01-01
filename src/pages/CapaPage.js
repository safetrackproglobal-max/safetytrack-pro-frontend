// CAPA & actions: one tracker for every open action in the platform, the CAPA cycle (problem -> 5 whys / root cause ->
// corrective + preventive action -> done with evidence -> effectiveness check by someone else) and repeat problems.
// Audit ready button: one PDF audit pack / ZIP export from the modules the user picks. Data: /api/capa/*, /api/audit-pack*.
import { WorkOrderLine } from '../components/enterprise/Connections';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useHistory, useLocation } from 'react-router-dom';
import {
  Alert, Button, Card, Col, DatePicker, Descriptions, Drawer, Empty, Form, Input, InputNumber, Modal, Radio, Row, Select, Skeleton, Space,
  Statistic, Steps, Switch, Table, Tabs, Tag, Timeline, Typography, message,
} from 'antd';
import { AimOutlined, CheckCircleOutlined, PlusOutlined, ReloadOutlined, RetweetOutlined, ShareAltOutlined, ToolOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import capaService, { capaErr } from '../services/capaService';
import AuditReadyButton from '../components/audit/AuditReadyModal';
import ShareRecord from '../components/audit/ShareRecord';

const { Title, Text, Paragraph } = Typography;
const PRIO = { critical: 'red', high: 'orange', medium: 'gold', low: 'default' };
const STATE = {
  overdue: ['red', 'Overdue'], open: ['blue', 'Open'], awaiting_check: ['cyan', 'Done, check later'], check_due: ['purple', 'Check due'],
  closed: ['green', 'Closed: effective'], cancelled: ['default', 'Cancelled'],
};
const CATS = { people: 'People (skills, fatigue, behaviour)', method: 'Method (procedure, planning)', equipment: 'Equipment (design, maintenance)',
  material: 'Material', environment: 'Environment (weather, layout, light)', management: 'Management (supervision, resources, pressure)', design: 'Design' };
const MANUAL_SOURCES = [['audit', 'Audit finding'], ['management_review', 'Management review'], ['observation', 'Observation'], ['complaint', 'Complaint'], ['other', 'Other']];
const fmtD = (d) => (d ? dayjs(d).format('D MMM YYYY') : '');
const StateTag = ({ s }) => { const [c, l] = STATE[s] || ['default', s]; return <Tag color={c}>{l}</Tag>; };

// ------------------------------------------------------------------ raise a CAPA
const RaiseModal = ({ open, preset, people, onClose, onDone }) => {
  const [form] = Form.useForm();
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (open) {
      form.resetFields();
      form.setFieldsValue({ title: preset?.title || '', priority: preset?.priority || 'medium', due_date: dayjs().add(preset?.priority === 'critical' ? 7 : 14, 'day'),
        source_type: preset?.source_type || 'audit' });
    }
  }, [open, preset, form]);
  const submit = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    setBusy(true);
    try {
      const r = await capaService.create({ ...v, due_date: v.due_date.format('YYYY-MM-DD'), source_type: preset?.source_type || v.source_type,
        source_id: preset?.source_id, source_key: preset?.source_key });
      message.success(`${r.data.number} raised`); onDone(r.data.id);
    } catch (e) { message.error(capaErr(e)); } finally { setBusy(false); }
  };
  return (
    <Modal open={open} onCancel={onClose} onOk={submit} confirmLoading={busy} okText="Raise CAPA" title="Raise a CAPA" width={640} destroyOnClose>
      {preset?.from && <Alert type="info" showIcon style={{ marginBottom: 12 }} message={`From: ${preset.from}`} description="The problem text is filled from the record; add to it if you know more." />}
      <Form form={form} layout="vertical">
        <Form.Item name="title" label="What needs fixing (short title)" rules={[{ required: true, min: 5, message: 'At least 5 characters' }]}><Input maxLength={255} /></Form.Item>
        {!preset?.source_type && (
          <Form.Item name="source_type" label="Where it came from"><Select options={MANUAL_SOURCES.map(([value, label]) => ({ value, label }))} /></Form.Item>
        )}
        <Form.Item name="problem" label="The problem: what happened or was found, where and when"
          rules={preset?.source_type ? [] : [{ required: true, min: 10, message: 'Describe the problem (10+ characters)' }]}>
          <Input.TextArea rows={3} maxLength={4000} placeholder={preset?.source_type ? 'Optional: filled from the record' : ''} />
        </Form.Item>
        <Form.Item name="containment" label="Containment done now (optional)"><Input.TextArea rows={2} maxLength={2000} placeholder="e.g. area barricaded, machine locked out" /></Form.Item>
        <Row gutter={12}>
          <Col xs={24} md={10}><Form.Item name="owner_id" label="Owner" rules={[{ required: true, message: 'Choose the owner' }]}>
            <Select showSearch optionFilterProp="label" options={people.map((p) => ({ value: p.id, label: p.name }))} /></Form.Item></Col>
          <Col xs={12} md={7}><Form.Item name="due_date" label="Due" rules={[{ required: true }]}><DatePicker style={{ width: '100%' }} disabledDate={(d) => d.isBefore(dayjs(), 'day')} /></Form.Item></Col>
          <Col xs={12} md={7}><Form.Item name="priority" label="Priority"><Select options={['critical', 'high', 'medium', 'low'].map((p) => ({ value: p, label: p }))} /></Form.Item></Col>
        </Row>
        <Form.Item name="action_type" label="Type" initialValue="corrective">
          <Radio.Group options={[{ value: 'corrective', label: 'Corrective (it happened)' }, { value: 'preventive', label: 'Preventive (it could happen)' }]} />
        </Form.Item>
      </Form>
    </Modal>
  );
};

// ------------------------------------------------------------------ 5 whys editor
const WhyEditor = ({ value = [], onChange, disabled }) => {
  const list = value.length ? value : [''];
  const set = (i, v) => { const n = [...list]; n[i] = v; onChange(n); };
  return (
    <div>
      {list.map((w, i) => (
        <div key={i} style={{ display: 'flex', gap: 6, marginBottom: 6, alignItems: 'center' }}>
          <Tag color="blue" style={{ minWidth: 62, textAlign: 'center' }}>Why {i + 1}</Tag>
          <Input value={w} disabled={disabled} maxLength={400} onChange={(e) => set(i, e.target.value)}
            placeholder={i === 0 ? 'Why did the problem happen?' : `Why did that happen? (${i + 1})`} />
          {!disabled && list.length > 1 && <Button size="small" onClick={() => onChange(list.filter((_, j) => j !== i))}>Remove</Button>}
        </div>
      ))}
      {!disabled && list.length < 7 && <Button size="small" icon={<PlusOutlined />} onClick={() => onChange([...list, ''])}>Ask why again</Button>}
    </div>
  );
};

// ------------------------------------------------------------------ one CAPA
const CapaDrawer = ({ id, people, onClose, onChanged }) => {
  const history = useHistory();
  const [c, setC] = useState(null);
  const [meta, setMeta] = useState({ can_manage: false, me: null });
  const [plan, setPlan] = useState({});
  const [doneNote, setDoneNote] = useState('');
  const [check, setCheck] = useState({ result: null, note: '', early_reason: '' });
  const [cancelNote, setCancelNote] = useState('');
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => {
    capaService.get(id).then((r) => {
      setC(r.data); setMeta({ can_manage: r.can_manage, me: r.me });
      setPlan({ problem: r.data.problem || '', containment: r.data.containment || '', why_chain: r.data.why_chain || [], root_cause: r.data.root_cause || '',
        root_cause_category: r.data.root_cause_category || undefined, preventive_action: r.data.preventive_action || '', check_criteria: r.data.check_criteria || '',
        check_after_days: r.data.check_after_days ?? 30 });
    }).catch((e) => { message.error(capaErr(e)); onClose(); });
  }, [id, onClose]);
  useEffect(() => { load(); }, [load]);
  const act = async (payload, ok) => {
    setBusy(true);
    try { const r = await capaService.act(id, payload); setC(r.data); message.success(ok); onChanged(); load(); return true; } catch (e) { message.error(capaErr(e)); return false; } finally { setBusy(false); }
  };
  if (!c) return <Drawer open onClose={onClose} width={720} title="CAPA"><Skeleton active /></Drawer>;
  const owner = meta.me === c.owner_id;
  const canEdit = (meta.can_manage || owner) && !['completed', 'verified', 'cancelled'].includes(c.status);
  const closed = ['verified', 'cancelled'].includes(c.status);
  const step = c.status === 'verified' ? 4 : c.status === 'completed' ? 3 : c.has_root_cause && c.preventive_action ? 2 : c.has_root_cause ? 1 : 0;
  const early = c.check_due && dayjs(c.check_due).isAfter(dayjs(), 'day');
  const setP = (k) => (e) => setPlan((p) => ({ ...p, [k]: e?.target ? e.target.value : e }));
  return (
    <Drawer open onClose={onClose} width={760} title={<span>{c.number} <StateTag s={c.state} /> <Tag color={PRIO[c.priority]}>{c.priority}</Tag>{c.cycles > 1 && <Tag color="volcano">cycle {c.cycles}</Tag>}</span>}>
      <Title level={5} style={{ marginTop: 0 }}>{c.title}</Title>
      <WorkOrderLine capa={c.id} />
      <Descriptions size="small" column={{ xs: 1, md: 3 }} style={{ marginBottom: 12 }}>
        <Descriptions.Item label="Owner">{c.owner || '-'}</Descriptions.Item>
        <Descriptions.Item label="Due">{fmtD(c.due_date)}</Descriptions.Item>
        <Descriptions.Item label="From">{c.source}{c.link && !c.link.startsWith('/capa') && <Button type="link" size="small" onClick={() => history.push(c.link)}>open</Button>}</Descriptions.Item>
      </Descriptions>
      <Steps size="small" current={step} style={{ marginBottom: 16 }}
        items={[{ title: 'Problem' }, { title: 'Root cause' }, { title: 'Actions' }, { title: 'Done' }, { title: 'Effective' }]} />
      {c.cycles > 1 && c.status !== 'verified' && <Alert type="warning" showIcon style={{ marginBottom: 12 }} message="The last fix did not work"
        description="The effectiveness check failed, so the root cause was probably not the real one. Ask why again." />}

      <Card size="small" title="1. Problem and containment" style={{ marginBottom: 12, borderRadius: 12 }}>
        <Text type="secondary">Problem</Text>
        <Input.TextArea rows={3} value={plan.problem} disabled={!canEdit} onChange={setP('problem')} maxLength={4000} style={{ marginBottom: 8 }} />
        <Text type="secondary">Containment (what was done straight away)</Text>
        <Input.TextArea rows={2} value={plan.containment} disabled={!canEdit} onChange={setP('containment')} maxLength={2000} />
      </Card>
      <Card size="small" title="2. Root cause (5 whys)" style={{ marginBottom: 12, borderRadius: 12 }}
        extra={c.priority === 'critical' || c.priority === 'high' ? <Text type="secondary">3 whys or more needed</Text> : null}>
        <WhyEditor value={plan.why_chain} disabled={!canEdit} onChange={setP('why_chain')} />
        <Row gutter={8} style={{ marginTop: 8 }}>
          <Col xs={24} md={9}><Select style={{ width: '100%' }} placeholder="Kind of cause" value={plan.root_cause_category} disabled={!canEdit} onChange={setP('root_cause_category')}
            options={Object.entries(CATS).map(([value, label]) => ({ value, label }))} /></Col>
          <Col xs={24} md={15}><Input.TextArea rows={2} value={plan.root_cause} disabled={!canEdit} onChange={setP('root_cause')} maxLength={3000}
            placeholder="The root cause: the last why you can still act on" /></Col>
        </Row>
      </Card>
      <Card size="small" title="3. Actions and how you will know it worked" style={{ marginBottom: 12, borderRadius: 12 }}>
        <Text type="secondary">Preventive action (removes the root cause so it cannot happen again)</Text>
        <Input.TextArea rows={2} value={plan.preventive_action} disabled={!canEdit} onChange={setP('preventive_action')} maxLength={3000} style={{ marginBottom: 8 }} />
        <Text type="secondary">Effectiveness check: what will show the fix worked</Text>
        <Input.TextArea rows={2} value={plan.check_criteria} disabled={!canEdit} onChange={setP('check_criteria')} maxLength={1000}
          placeholder="e.g. no repeat near misses at Dock 2 for 30 days; next 4 inspections pass this item" style={{ marginBottom: 8 }} />
        <Space wrap>
          <Text type="secondary">Check after</Text>
          <InputNumber min={0} max={365} value={plan.check_after_days} disabled={!canEdit} onChange={setP('check_after_days')} /> <Text type="secondary">days</Text>
          {canEdit && <Button type="primary" loading={busy} onClick={() => act({ action: 'plan', ...plan, why_chain: (plan.why_chain || []).filter((w) => w.trim()) }, 'Saved')}>Save plan</Button>}
          {canEdit && c.status !== 'in_progress' && <Button onClick={() => act({ action: 'start' }, 'Started')}>Start work</Button>}
        </Space>
      </Card>
      {canEdit && (
        <Card size="small" title="4. Mark done" style={{ marginBottom: 12, borderRadius: 12 }}>
          <Input.TextArea rows={2} value={doneNote} onChange={(e) => setDoneNote(e.target.value)} maxLength={2000} placeholder="What was done, and where the evidence is (photo, record, document)" />
          <Button style={{ marginTop: 8 }} type="primary" ghost icon={<CheckCircleOutlined />} loading={busy}
            onClick={async () => { if (await act({ action: 'done', note: doneNote }, 'Marked done')) setDoneNote(''); }}>Mark done</Button>
        </Card>
      )}
      {c.status === 'completed' && (
        <Card size="small" title="5. Effectiveness check" style={{ marginBottom: 12, borderRadius: 12 }}>
          <Paragraph><Text type="secondary">Done by {c.done_by} on {fmtD(c.done_at)}:</Text> {c.done_note}</Paragraph>
          <Paragraph><Text type="secondary">Check due {fmtD(c.check_due)}. Criteria:</Text> {c.check_criteria}</Paragraph>
          {meta.can_manage ? (
            <>
              <Radio.Group value={check.result} onChange={(e) => setCheck((x) => ({ ...x, result: e.target.value }))}
                options={[{ value: 'effective', label: 'It worked: close' }, { value: 'not_effective', label: 'It did not work: reopen' }]} />
              <Input.TextArea rows={2} style={{ marginTop: 8 }} value={check.note} onChange={(e) => setCheck((x) => ({ ...x, note: e.target.value }))}
                placeholder="What you checked: records, site visit, repeat events" maxLength={2000} />
              {early && <Input style={{ marginTop: 8 }} value={check.early_reason} onChange={(e) => setCheck((x) => ({ ...x, early_reason: e.target.value }))}
                placeholder={`Checking before ${fmtD(c.check_due)}? Say why (e.g. a repeat event happened)`} maxLength={300} />}
              <Button style={{ marginTop: 8 }} type="primary" loading={busy} disabled={!check.result} onClick={() => act({ action: 'check', ...check }, 'Checked')}>Record the check</Button>
            </>
          ) : <Text type="secondary">A supervisor will check whether it worked.</Text>}
        </Card>
      )}
      {c.check_result && (
        <Alert style={{ marginBottom: 12 }} type={c.check_result === 'effective' ? 'success' : 'error'} showIcon
          message={c.check_result === 'effective' ? `Checked effective by ${c.checked_by} on ${fmtD(c.checked_at)}` : `Last check: not effective (${fmtD(c.checked_at)})`}
          description={c.check_note} />
      )}
      {meta.can_manage && !closed && (
        <Space.Compact style={{ width: '100%', marginBottom: 12 }}>
          <Input value={cancelNote} onChange={(e) => setCancelNote(e.target.value)} placeholder="Cancel: say why (duplicate, raised in error...)" maxLength={1000} />
          <Button danger onClick={() => act({ action: 'cancel', note: cancelNote }, 'Cancelled')}>Cancel CAPA</Button>
        </Space.Compact>
      )}
      <Card size="small" title="History" style={{ borderRadius: 12 }}>
        <Timeline items={(c.history || []).slice().reverse().map((h) => ({ children: <span><Text type="secondary">{dayjs(h.at + 'Z').format('D MMM HH:mm')} {h.by}:</Text> {h.what}</span> }))} />
      </Card>
    </Drawer>
  );
};

// ------------------------------------------------------------------ tabs
const Tracker = ({ refreshKey, onOpen, onRaise, canManage }) => {
  const history = useHistory();
  const [d, setD] = useState(null);
  const [mine, setMine] = useState(false);
  const [mod, setMod] = useState('all');
  const [st, setSt] = useState('all');
  useEffect(() => { setD(null); capaService.tracker(mine).then(setD).catch((e) => { message.error(capaErr(e)); setD({ data: [], summary: {} }); }); }, [mine, refreshKey]);
  if (!d) return <Skeleton active />;
  const rows = (d.data || []).filter((i) => (mod === 'all' || i.module === mod) && (st === 'all' || i.state === st));
  const s = d.summary || {};
  const open = (i) => (i.kind === 'capa' ? onOpen(i.id) : history.push(i.link));
  return (
    <>
      <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
        {[['Open actions', s.open, '#1677ff'], ['Overdue', s.overdue, '#cf1322'], ['Due this week', s.due_week, '#d48806'], ['Effectiveness checks due', s.checks_due, '#722ed1'], ['No owner', s.no_owner, '#8c8c8c']]
          .map(([t, v, col]) => <Col xs={12} md={8} xl={4} key={t}><Card size="small" style={{ borderRadius: 12 }}><Statistic title={t} value={v || 0} valueStyle={{ color: col }} /></Card></Col>)}
      </Row>
      {s.by_owner?.length > 0 && (
        <Card size="small" style={{ borderRadius: 12, marginBottom: 12 }} title="Workload by owner">
          <Space wrap>{s.by_owner.map((o) => <Tag key={o.owner} color={o.overdue ? 'red' : 'blue'}>{o.owner}: {o.open} open{o.overdue ? `, ${o.overdue} overdue` : ''}</Tag>)}</Space>
        </Card>
      )}
      <Space wrap style={{ marginBottom: 8 }}>
        <Select value={mod} onChange={setMod} style={{ minWidth: 200 }} options={[{ value: 'all', label: 'All modules' }, ...Object.keys(s.by_module || {}).map((m) => ({ value: m, label: `${m} (${s.by_module[m]})` }))]} />
        <Select value={st} onChange={setSt} style={{ minWidth: 170 }} options={[{ value: 'all', label: 'Any state' }, ...Object.entries(STATE).slice(0, 4).map(([value, [, label]]) => ({ value, label }))]} />
        <Space><Switch aria-label="Show only my actions" checked={mine} onChange={setMine} /> <Text>Only mine</Text></Space>
      </Space>
      <Table size="small" rowKey="key" dataSource={rows} pagination={{ pageSize: 25 }} scroll={{ x: 760 }}
        locale={{ emptyText: <Empty description="No open actions. Nice." /> }}
        onRow={(i) => ({ onClick: () => open(i), style: { cursor: 'pointer' } })}
        columns={[
          { title: 'Module', dataIndex: 'module', width: 150, render: (m) => <Tag>{m}</Tag> },
          { title: 'Action', dataIndex: 'title' },
          { title: 'Owner', dataIndex: 'owner', width: 140, render: (o) => o || <Text type="secondary">no owner</Text> },
          { title: 'Due', dataIndex: 'due', width: 110, render: fmtD },
          { title: 'Priority', dataIndex: 'priority', width: 90, render: (p) => <Tag color={PRIO[p]}>{p}</Tag> },
          { title: 'State', dataIndex: 'state', width: 140, render: (x) => <StateTag s={x} /> },
          ...(canManage ? [{ title: '', width: 110, render: (_, i) => (i.can_raise ? (
            <Button size="small" onClick={(e) => { e.stopPropagation(); onRaise({ source_type: i.kind, source_id: i.id, title: i.title.slice(0, 200), priority: i.priority, from: `${i.module}: ${i.title}` }); }}>Raise CAPA</Button>
          ) : null) }] : []),
        ]} />
    </>
  );
};

const CapaList = ({ refreshKey, onOpen }) => {
  const [state, setState] = useState('open');
  const [d, setD] = useState(null);
  useEffect(() => { setD(null); capaService.list(state).then(setD).catch((e) => { message.error(capaErr(e)); setD({ data: [], stats: {} }); }); }, [state, refreshKey]);
  if (!d) return <Skeleton active />;
  const s = d.stats || {};
  return (
    <>
      <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
        <Col xs={12} md={6}><Card size="small" style={{ borderRadius: 12 }}><Statistic title="Closed as effective" value={s.closed || 0} valueStyle={{ color: '#389e0d' }} /></Card></Col>
        <Col xs={12} md={6}><Card size="small" style={{ borderRadius: 12 }}><Statistic title="Fixes that worked first time" value={s.effective_pct ?? '-'} suffix={s.effective_pct != null ? '%' : ''} /></Card></Col>
        <Col xs={12} md={6}><Card size="small" style={{ borderRadius: 12 }}><Statistic title="Effectiveness checks done" value={s.checked || 0} /></Card></Col>
        <Col xs={12} md={6}><Card size="small" style={{ borderRadius: 12 }}><Statistic title="Reopened (fix did not work)" value={s.reopened || 0} valueStyle={{ color: s.reopened ? '#cf1322' : undefined }} /></Card></Col>
      </Row>
      <Radio.Group value={state} onChange={(e) => setState(e.target.value)} optionType="button" style={{ marginBottom: 8 }}
        options={[{ value: 'open', label: 'Open' }, { value: 'closed', label: 'Closed' }, { value: 'all', label: 'All' }]} />
      <Table size="small" rowKey="id" dataSource={d.data || []} pagination={{ pageSize: 25 }} scroll={{ x: 760 }}
        onRow={(c) => ({ onClick: () => onOpen(c.id), style: { cursor: 'pointer' } })} locale={{ emptyText: <Empty description="No CAPAs here" /> }}
        columns={[
          { title: 'Number', dataIndex: 'number', width: 170 },
          { title: 'Title', dataIndex: 'title' },
          { title: 'From', dataIndex: 'source', width: 150 },
          { title: 'Owner', dataIndex: 'owner', width: 140 },
          { title: 'Due', dataIndex: 'due_date', width: 110, render: fmtD },
          { title: 'Root cause', dataIndex: 'has_root_cause', width: 100, render: (v) => (v ? <Tag color="green">found</Tag> : <Tag>not yet</Tag>) },
          { title: 'State', dataIndex: 'state', width: 150, render: (x, c) => <span><StateTag s={x} />{c.cycles > 1 && <Tag color="volcano">x{c.cycles}</Tag>}</span> },
        ]} />
    </>
  );
};

const Repeats = ({ refreshKey, onOpen, onRaise, canManage }) => {
  const history = useHistory();
  const [d, setD] = useState(null);
  useEffect(() => { setD(null); capaService.recurring().then(setD).catch((e) => { message.error(capaErr(e)); setD({ groups: [] }); }); }, [refreshKey]);
  if (!d) return <Skeleton active />;
  return (
    <>
      <Alert type="info" showIcon style={{ marginBottom: 12 }} message="The same problem coming back means its cause was never removed." description={d.note} />
      {(d.groups || []).length === 0 ? <Card style={{ borderRadius: 12 }}><Empty description={`No repeat problems in the last ${d.days || 90} days`} /></Card> : (
        <Row gutter={[12, 12]}>
          {d.groups.map((g) => (
            <Col xs={24} lg={12} key={g.key}>
              <Card size="small" style={{ borderRadius: 12, borderColor: g.came_back ? '#ff4d4f' : undefined }}
                title={<span><RetweetOutlined /> {g.title}</span>} extra={<Tag color={g.came_back ? 'red' : 'orange'}>{g.count} times</Tag>}>
                {g.came_back && <Alert type="error" showIcon style={{ marginBottom: 8 }} message={`Came back ${g.came_back.since} time(s) after a CAPA was closed as effective on ${fmtD(g.came_back.closed)}`}
                  action={<Button size="small" onClick={() => onOpen(g.came_back.capa_id)}>Open that CAPA</Button>} />}
                <Text type="secondary">Last: {fmtD(g.last)}</Text>
                <ul style={{ margin: '6px 0', paddingLeft: 18 }}>{g.examples.map((x) => <li key={x}>{x}</li>)}</ul>
                <Space>
                  <Button size="small" onClick={() => history.push(g.link)}>See the records</Button>
                  {g.open_capa ? <Button size="small" type="primary" ghost onClick={() => onOpen(g.open_capa.id)}>Open {g.open_capa.number}</Button>
                    : canManage && <Button size="small" type="primary" onClick={() => onRaise({ source_type: g.kind, source_key: g.key, title: g.title.slice(0, 200), priority: g.came_back ? 'high' : 'medium', from: g.title })}>Raise CAPA</Button>}
                </Space>
              </Card>
            </Col>
          ))}
        </Row>
      )}
    </>
  );
};

// ------------------------------------------------------------------ page
const CapaPage = () => {
  const location = useLocation();
  const history = useHistory();
  const params = useMemo(() => new URLSearchParams(location.search), [location.search]);
  const tab = params.get('tab') || 'tracker';
  const openId = params.get('open');
  const [people, setPeople] = useState([]);
  const [canManage, setCanManage] = useState(false);
  const [noCompany, setNoCompany] = useState(false);
  const [raise, setRaise] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  useEffect(() => {
    capaService.people().then((r) => setPeople(r.data || [])).catch(() => {});
    capaService.tracker().then((r) => setCanManage(!!r.can_manage)).catch((e) => { if (e?.status === 403) setNoCompany(true); });
  }, []);
  const setParam = (k, v) => { const p = new URLSearchParams(location.search); if (v) p.set(k, v); else p.delete(k); history.replace({ search: p.toString() }); };
  const onOpen = (id) => setParam('open', id);
  const closeDrawer = useCallback(() => {
    const p = new URLSearchParams(location.search); p.delete('open'); history.replace({ search: p.toString() }); setRefreshKey((k) => k + 1);
  }, [location.search, history]);
  if (noCompany) {
    return <div style={{ padding: 16, maxWidth: 900, margin: '0 auto' }}><Card style={{ borderRadius: 16 }}><Empty description="CAPA is set up per company, and this account does not belong to a company." /></Card></div>;
  }
  const items = [
    { key: 'tracker', label: <span><ToolOutlined /> All actions</span>, children: <Tracker refreshKey={refreshKey} onOpen={onOpen} onRaise={setRaise} canManage={canManage} /> },
    { key: 'capa', label: <span><AimOutlined /> CAPA</span>, children: <CapaList refreshKey={refreshKey} onOpen={onOpen} /> },
    { key: 'repeats', label: <span><RetweetOutlined /> Repeat problems</span>, children: <Repeats refreshKey={refreshKey} onOpen={onOpen} onRaise={setRaise} canManage={canManage} /> },
    ...(canManage ? [{ key: 'share', label: <span><ShareAltOutlined /> Share with clients</span>, children: <ShareRecord /> }] : []),
  ];
  return (
    <div style={{ padding: 16, maxWidth: 1400, margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
        <div>
          <Title level={3} style={{ margin: 0 }}>CAPA & actions</Title>
          <Text type="secondary">Every open action in one place. Find the root cause, fix it, then prove the fix worked.</Text>
        </div>
        <Space wrap>
          <Button icon={<ReloadOutlined />} onClick={() => setRefreshKey((k) => k + 1)}>Refresh</Button>
          {canManage && <Button icon={<PlusOutlined />} onClick={() => setRaise({})}>Raise CAPA</Button>}
          {canManage && <AuditReadyButton type="primary" />}
        </Space>
      </div>
      <Tabs activeKey={items.some((i) => i.key === tab) ? tab : 'tracker'} onChange={(k) => setParam('tab', k)} items={items} />
      <RaiseModal open={!!raise} preset={raise && raise.source_type ? raise : (raise && raise.from ? raise : null)} people={people}
        onClose={() => setRaise(null)} onDone={(id) => { setRaise(null); setRefreshKey((k) => k + 1); onOpen(id); }} />
      {openId && /^\d+$/.test(openId) && <CapaDrawer key={openId} id={Number(openId)} people={people} onClose={closeDrawer} onChanged={() => setRefreshKey((k) => k + 1)} />}
    </div>
  );
};

export default CapaPage;
