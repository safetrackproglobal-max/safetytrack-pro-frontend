// Chemical part 4 inside HSE > Chemical: task risk assessment (control banding), health checks for exposed workers,
// chemical analytics (charts) and spill kit / eyewash cover at every store.
// Data: /api/chem/assessments, /api/chem/health-checks, /api/chem/analytics, /api/chem/emergency-cover.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert, Button, Card, Col, DatePicker, Descriptions, Drawer, Empty, Form, Input, InputNumber, List, Modal, Radio, Row, Select, Space, Spin,
  Statistic, Table, Tag, Typography, message,
} from 'antd';
import { CheckCircleOutlined, PlusOutlined, ReloadOutlined, WarningOutlined } from '@ant-design/icons';
import { Bar, BarChart, CartesianGrid, Cell, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import dayjs from 'dayjs';
import { apiDelete, apiGet, apiPost, apiPut } from '../../../../services/api';

const { Text, Paragraph, Title } = Typography;
const err = (e) => e?.data?.error || e?.response?.data?.error || e?.message || 'Something went wrong';
const day = (x) => (x ? dayjs(x).format('D MMM YYYY') : '-');
const BAND = { 1: ['green', 'Low'], 2: ['gold', 'Medium'], 3: ['orange', 'High'], 4: ['red', 'Very high'] };
const BandTag = ({ a }) => <Tag color={BAND[a]?.[0]}>{`Approach ${a} - ${BAND[a]?.[1] || ''}`}</Tag>;
const STATUS = { draft: ['default', 'Draft'], approved: ['green', 'Approved'] };

const AMOUNT = [{ value: 'small', label: 'Small', hint: 'grams or millilitres' }, { value: 'medium', label: 'Medium', hint: 'kilograms or litres' },
  { value: 'large', label: 'Large', hint: 'tonnes or cubic metres' }];
const RELEASE = {
  solid: [{ value: 'low', label: 'Low', hint: 'pellets, flakes, waxy: little dust' }, { value: 'medium', label: 'Medium', hint: 'granular or crystalline: dust settles quickly' },
    { value: 'high', label: 'High', hint: 'fine light powder: dust clouds that stay in the air' }],
  liquid: [{ value: 'low', label: 'Low', hint: 'boiling point above 150 °C' }, { value: 'medium', label: 'Medium', hint: 'boiling point 50-150 °C' },
    { value: 'high', label: 'High', hint: 'boiling point below 50 °C' }],
};
const Choice = ({ value, onChange, options }) => (
  <Radio.Group value={value} onChange={(e) => onChange(e.target.value)} optionType="button" buttonStyle="solid">
    {options.map((o) => <Radio.Button key={o.value} value={o.value} title={o.hint}>{o.label}</Radio.Button>)}
  </Radio.Group>
);

// ------------------------------------------------------------------ risk assessment
export const ChemAssessments = ({ register }) => {
  const [rows, setRows] = useState(null);
  const [meta, setMeta] = useState({});
  const [open, setOpen] = useState(null);           // null | 'new' | assessment
  const [detail, setDetail] = useState(null);
  const load = useCallback(() => apiGet('/chem/assessments').then((r) => { setRows(r.data); setMeta(r); }).catch((e) => message.error(err(e))), []);
  useEffect(() => { load(); }, [load]);
  const show = (id) => apiGet(`/chem/assessments/${id}`).then((r) => setDetail(r.data)).catch((e) => message.error(err(e)));
  const approve = (a) => {
    let note = '';
    Modal.confirm({
      title: `Approve "${a.task}"?`, okText: 'Approve',
      content: a.approach === 4 ? (
        <div><Paragraph>Approach 4 needs specialist advice before the work starts. Say what advice was taken:</Paragraph>
          <Input.TextArea rows={3} onChange={(e) => { note = e.target.value; }} placeholder="e.g. Occupational hygienist visit on 12 Dec: closed transfer fitted" /></div>
      ) : 'It becomes the approved assessment for this task, to be reviewed in 6 to 12 months.',
      onOk: () => apiPost(`/chem/assessments/${a.id}/approve`, { note }).then((r) => { message.success('Approved'); setDetail(r.data); load(); })
        .catch((e) => { message.error(err(e)); throw e; }),
    });
  };
  if (!rows) return <Spin />;
  const can = !!meta.can_manage;
  return (
    <div>
      <Space style={{ justifyContent: 'space-between', width: '100%', marginBottom: 12 }} wrap>
        <div>
          <Title level={5} style={{ margin: 0 }}>Chemical risk assessment</Title>
          <Text type="secondary">One assessment per task: the hazard, the amount and how easily it gets into the air give the level of control needed.</Text>
        </div>
        <Space>
          <Button icon={<ReloadOutlined />} onClick={load}>Refresh</Button>
          {can && <Button type="primary" icon={<PlusOutlined />} onClick={() => setOpen('new')}>New assessment</Button>}
        </Space>
      </Space>
      <Table size="small" rowKey="id" dataSource={rows} pagination={{ pageSize: 15 }}
        locale={{ emptyText: <Empty description="No assessments yet. Start with the tasks that use the most hazardous chemicals." /> }}
        columns={[
          { title: 'Task', dataIndex: 'task', render: (t, r) => <a onClick={() => show(r.id)}>{t}</a> },
          { title: 'Chemical', dataIndex: 'substance' },
          { title: 'Location', dataIndex: 'location', render: (t) => t || '-' },
          { title: 'Control level', dataIndex: 'approach', render: (a) => <BandTag a={a} />, sorter: (x, y) => x.approach - y.approach },
          { title: 'Status', dataIndex: 'status', render: (s, r) => <Space size={2}><Tag color={STATUS[s]?.[0]}>{STATUS[s]?.[1] || s}</Tag>{r.review_overdue && <Tag color="red">Review overdue</Tag>}</Space> },
          { title: 'Review', dataIndex: 'review_due', render: day },
        ]} />
      {open && <AssessmentForm register={register} meta={meta} initial={open === 'new' ? null : open}
        onClose={() => setOpen(null)} onSaved={(d) => { setOpen(null); load(); setDetail(d); }} />}
      <Drawer open={!!detail} width={Math.min(760, window.innerWidth)} onClose={() => setDetail(null)} destroyOnClose
        title={detail && <Space wrap>{detail.task}<BandTag a={detail.approach} /><Tag color={STATUS[detail.status]?.[0]}>{STATUS[detail.status]?.[1]}</Tag></Space>}
        extra={detail && can && <Space>
          <Button onClick={() => { setOpen(detail); setDetail(null); }}>Edit</Button>
          {detail.status !== 'approved' && <Button type="primary" icon={<CheckCircleOutlined />} onClick={() => approve(detail)}>Approve</Button>}
        </Space>}>
        {detail && <AssessmentView a={detail} />}
      </Drawer>
    </div>
  );
};

const AssessmentView = ({ a }) => (
  <div>
    {a.review_overdue && <Alert type="error" showIcon style={{ marginBottom: 12 }} message="Review overdue: check the task and the controls again." />}
    <Card size="small" style={{ marginBottom: 12, borderColor: BAND[a.approach]?.[0] === 'red' ? '#ff4d4f' : undefined }}>
      <Text strong>Control approach {a.approach}: {a.approach_name}</Text>
      <List size="small" dataSource={a.controls || []} renderItem={(c) => <List.Item style={{ padding: '4px 0' }}>{c}</List.Item>} />
      {(a.special || []).map((s) => <Alert key={s} type="warning" showIcon icon={<WarningOutlined />} style={{ marginTop: 6 }} message={s} />)}
      <Paragraph type="secondary" style={{ fontSize: 12, margin: '8px 0 0' }}>{a.note}</Paragraph>
    </Card>
    <Descriptions size="small" column={1} bordered items={[
      { key: 'c', label: 'Chemical', children: `${a.substance}${a.cas ? ` (CAS ${a.cas})` : ''}` },
      { key: 'h', label: 'Hazard statements', children: (a.h_codes || []).length ? a.h_codes.map((h) => <Tag key={h}>{h}</Tag>) : 'None recorded: check the SDS' },
      { key: 'g', label: 'Hazard group', children: a.hazard_group },
      { key: 'u', label: 'Use', children: `${a.physical}, ${a.amount} amount, ${a.release} ${a.physical === 'solid' ? 'dustiness' : 'volatility'}`
        + `${a.frequency ? `, ${a.frequency}` : ''}${a.duration ? `, ${a.duration} duration` : ''}${a.people ? `, ${a.people} people` : ''}` },
      { key: 'l', label: 'Location', children: a.location || '-' },
      { key: 'e', label: 'Controls in place', children: <span style={{ whiteSpace: 'pre-wrap' }}>{a.existing_controls || '-'}</span> },
      { key: 'x', label: 'Further controls / notes', children: <span style={{ whiteSpace: 'pre-wrap' }}>{a.extra_controls || '-'}</span> },
      { key: 's', label: 'Health checks needed', children: (a.surveillance_needed || []).length ? a.surveillance_needed.join(', ') : 'None from the hazards' },
      { key: 't', label: 'Training', children: (a.training || []).length ? a.training.map((t) => (
        <div key={t.key}>{t.label}: {t.holders ? <Tag color="green">{t.holders} trained</Tag> : <Tag color="red">nobody trained</Tag>}</div>)) : '-' },
      { key: 'a', label: 'Approved', children: a.approved_at ? `${day(a.approved_at)} by ${a.approved_by || '-'}; review by ${day(a.review_due)}` : 'Not yet' },
    ]} />
  </div>
);

const AssessmentForm = ({ register, meta, initial, onClose, onSaved }) => {
  const [form] = Form.useForm();
  const [band, setBand] = useState(null);
  const [saving, setSaving] = useState(false);
  const timer = useRef(null);
  const physical = Form.useWatch('physical', form) || 'liquid';
  useEffect(() => {
    form.setFieldsValue(initial ? { ...initial, h_codes: (initial.h_codes || []).join(' '), training: initial.training_keys || [], surveillance: initial.surveillance || [] }
      : { physical: 'liquid', amount: 'small', release: 'low', training: ['chemical_handling'] });
  }, [form, initial]);
  const preview = (all) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => apiPost('/chem/assessments/preview', { h_codes: all.h_codes, item_id: all.item_id, physical: all.physical, amount: all.amount, release: all.release })
      .then((r) => { setBand(r.data); if (!all.h_codes && r.data.h_codes?.length) form.setFieldsValue({ h_codes: r.data.h_codes.join(' ') }); }).catch(() => {}), 350);
  };
  useEffect(() => { preview(form.getFieldsValue(true)); }, []);
  const save = async () => {
    const v = await form.validateFields();
    setSaving(true);
    try {
      const r = initial ? await apiPut(`/chem/assessments/${initial.id}`, v) : await apiPost('/chem/assessments', v);
      message.success('Saved'); onSaved(r.data);
    } catch (e) { message.error(err(e)); } finally { setSaving(false); }
  };
  const pickItem = (id) => {
    const it = (register || []).find((x) => x.id === id);
    if (it) form.setFieldsValue({ substance: it.name, location: it.location || form.getFieldValue('location'), h_codes: '' });
    preview(form.getFieldsValue(true));
  };
  return (
    <Drawer open width={Math.min(820, window.innerWidth)} onClose={onClose} title={initial ? 'Edit assessment' : 'New chemical risk assessment'} destroyOnClose
      extra={<Button type="primary" loading={saving} onClick={save}>Save</Button>}>
      <Form form={form} layout="vertical" onValuesChange={(_c, all) => preview(all)}>
        <Row gutter={12}>
          <Col xs={24} md={12}><Form.Item name="task" label="Task" rules={[{ required: true, min: 3 }]}><Input maxLength={200} placeholder="e.g. Decanting acid into wash bottles" /></Form.Item></Col>
          <Col xs={24} md={12}><Form.Item name="item_id" label="Chemical from the register">
            <Select allowClear showSearch optionFilterProp="label" onChange={pickItem}
              options={(register || []).map((x) => ({ value: x.id, label: `${x.name}${x.location ? ` - ${x.location}` : ''}` }))} /></Form.Item></Col>
          <Col xs={24} md={12}><Form.Item name="substance" label="Chemical name" rules={[{ required: true }]}><Input maxLength={200} /></Form.Item></Col>
          <Col xs={24} md={12}><Form.Item name="location" label="Where the task is done"><Input maxLength={160} /></Form.Item></Col>
          <Col span={24}><Form.Item name="h_codes" label="Hazard statements (H codes)" extra="Filled from the current SDS when you pick a register chemical. Type more if needed, e.g. H314 H335.">
            <Input maxLength={400} placeholder="H225 H319 H336" /></Form.Item></Col>
          <Col xs={24} md={8}><Form.Item name="physical" label="Form"><Choice options={[{ value: 'solid', label: 'Solid' }, { value: 'liquid', label: 'Liquid' }, { value: 'gas', label: 'Gas' }]} /></Form.Item></Col>
          <Col xs={24} md={8}><Form.Item name="amount" label="Amount used at one time" extra={AMOUNT.map((a) => `${a.label}: ${a.hint}`).join('; ')}><Choice options={AMOUNT} /></Form.Item></Col>
          {physical !== 'gas' && (
            <Col xs={24} md={8}><Form.Item name="release" label={physical === 'solid' ? 'Dustiness' : 'Volatility'} extra={RELEASE[physical].map((a) => `${a.label}: ${a.hint}`).join('; ')}>
              <Choice options={RELEASE[physical]} /></Form.Item></Col>
          )}
          <Col xs={12} md={8}><Form.Item name="frequency" label="How often"><Select allowClear options={[{ value: 'rare', label: 'Rarely' }, { value: 'weekly', label: 'Weekly' }, { value: 'daily', label: 'Daily' }]} /></Form.Item></Col>
          <Col xs={12} md={8}><Form.Item name="duration" label="How long each time"><Select allowClear options={[{ value: 'short', label: 'Under 15 min' }, { value: 'medium', label: '15 min - 4 h' }, { value: 'long', label: 'Over 4 h' }]} /></Form.Item></Col>
          <Col xs={12} md={8}><Form.Item name="people" label="People doing it"><InputNumber min={0} max={100000} style={{ width: '100%' }} /></Form.Item></Col>
        </Row>
        {band && (
          <Card size="small" style={{ marginBottom: 12, background: '#fafafa' }} title={<Space wrap>Result <BandTag a={band.approach} /><Text type="secondary">hazard group {band.hazard_group}</Text></Space>}>
            <Text strong>{band.approach_name}</Text>
            <ul style={{ margin: '6px 0 0 18px', padding: 0 }}>{band.controls.map((c) => <li key={c}>{c}</li>)}</ul>
            {band.special.map((s) => <Alert key={s} type="warning" showIcon style={{ marginTop: 6 }} message={s} />)}
            {band.surveillance.length > 0 && <Alert type="info" showIcon style={{ marginTop: 6 }} message={`Health checks: ${band.surveillance.join(', ')}`} />}
            <Paragraph type="secondary" style={{ fontSize: 12, margin: '6px 0 0' }}>{band.note}</Paragraph>
          </Card>
        )}
        <Form.Item name="existing_controls" label="Controls in place" extra="Needed before approval for control approach 2 and above.">
          <Input.TextArea rows={3} maxLength={4000} placeholder="e.g. Fume cupboard, nitrile gloves, face shield" /></Form.Item>
        <Form.Item name="extra_controls" label="Further controls needed / notes"><Input.TextArea rows={2} maxLength={4000} /></Form.Item>
        <Row gutter={12}>
          <Col xs={24} md={12}><Form.Item name="training" label="Training people need" extra="From the competence matrix: the assessment shows how many people hold it.">
            <Select mode="multiple" options={(meta.training_types || []).map((t) => ({ value: t.key, label: t.label }))} optionFilterProp="label" /></Form.Item></Col>
          <Col xs={24} md={12}><Form.Item name="surveillance" label="Extra health checks"><Select mode="multiple" options={(meta.health_check_types || []).map((t) => ({ value: t, label: t }))} /></Form.Item></Col>
        </Row>
      </Form>
    </Drawer>
  );
};

// ------------------------------------------------------------------ health checks
const HSTATE = { overdue: ['red', 'Overdue'], due_soon: ['orange', 'Due soon'], ok: ['green', 'In date'] };
const RESULT = { fit: 'Fit', fit_with_restrictions: 'Fit with restrictions', unfit: 'Not fit for this work', referred: 'Referred' };
export const HealthChecks = () => {
  const [d, setD] = useState(null);
  const [denied, setDenied] = useState(false);
  const [add, setAdd] = useState(null);
  const [rec, setRec] = useState(null);
  const [f1] = Form.useForm(); const [f2] = Form.useForm();
  const load = useCallback(() => apiGet('/chem/health-checks').then(setD).catch((e) => { if (e?.status === 403 || e?.response?.status === 403) setDenied(true); else message.error(err(e)); }), []);
  useEffect(() => { load(); }, [load]);
  if (denied) return <Alert type="info" showIcon message="Health checks are visible to safety staff only." />;
  if (!d) return <Spin />;
  const openAdd = (s) => { f1.resetFields(); f1.setFieldsValue({ interval_months: 12, next_due: dayjs().add(30, 'day'), ...s, check_type: s?.check_type || 'Skin check' }); setAdd(s || {}); };
  return (
    <div>
      <Space style={{ justifyContent: 'space-between', width: '100%', marginBottom: 12 }} wrap>
        <div>
          <Title level={5} style={{ margin: 0 }}>Health checks for exposed workers</Title>
          <Text type="secondary">Due dates and outcomes only: medical details stay with the doctor or nurse.</Text>
        </div>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => openAdd(null)}>Add a health check</Button>
      </Space>
      {(d.suggested || []).length > 0 && (
        <Card size="small" title={`Suggested (${d.suggested.length})`} style={{ marginBottom: 12 }}>
          <List size="small" dataSource={d.suggested} renderItem={(s) => (
            <List.Item actions={[<Button key="a" size="small" onClick={() => openAdd({ person: s.person || '', user_id: s.user_id, substance: s.substance, reason: s.reason,
              exposure_id: s.exposure_id, assessment_id: s.assessment_id, check_type: s.check_type })}>Add</Button>]}>
              <span><b>{s.person || 'Everyone doing the task'}</b> - {s.substance}: <Text type="secondary">{s.reason}</Text></span>
            </List.Item>)} />
        </Card>
      )}
      <Table size="small" rowKey="id" dataSource={d.data} pagination={{ pageSize: 15 }} locale={{ emptyText: <Empty description="No health checks yet." /> }}
        columns={[
          { title: 'Person', dataIndex: 'person' }, { title: 'Chemical', dataIndex: 'substance' }, { title: 'Check', dataIndex: 'check_type' },
          { title: 'Next due', dataIndex: 'next_due', render: (t, r) => <Space size={4}>{day(t)}<Tag color={HSTATE[r.state][0]}>{HSTATE[r.state][1]}</Tag></Space>, sorter: (a, b) => a.days - b.days },
          { title: 'Last', key: 'l', render: (_, r) => (r.last_done ? `${day(r.last_done)}: ${RESULT[r.result] || r.result}` : '-') },
          { title: '', key: 'x', render: (_, r) => <Space size={4}>
            <Button size="small" onClick={() => { f2.resetFields(); f2.setFieldsValue({ done_on: dayjs() }); setRec(r); }}>Record</Button>
            <Button size="small" type="text" danger onClick={() => Modal.confirm({ title: 'Remove this health check?', okType: 'danger', onOk: () => apiDelete(`/chem/health-checks/${r.id}`).then(load) })}>Remove</Button>
          </Space> },
        ]} />
      <Modal open={!!add} title="Add a health check" onCancel={() => setAdd(null)} destroyOnClose
        onOk={() => f1.validateFields().then((v) => apiPost('/chem/health-checks', { ...add, ...v, next_due: v.next_due?.format('YYYY-MM-DD') }))
          .then(() => { message.success('Added'); setAdd(null); load(); }).catch((e) => e?.errorFields || message.error(err(e)))}>
        <Form form={f1} layout="vertical">
          <Form.Item name="person" label="Person" rules={[{ required: true }]}><Input maxLength={120} /></Form.Item>
          <Form.Item name="substance" label="Chemical" rules={[{ required: true }]}><Input maxLength={200} /></Form.Item>
          <Form.Item name="check_type" label="Type of check" rules={[{ required: true }]}><Select options={(d.types || []).map((t) => ({ value: t, label: t }))} /></Form.Item>
          <Row gutter={12}>
            <Col span={12}><Form.Item name="next_due" label="Due on" rules={[{ required: true }]}><DatePicker style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={12}><Form.Item name="interval_months" label="Repeat every (months)"><InputNumber min={1} max={60} style={{ width: '100%' }} /></Form.Item></Col>
          </Row>
          <Form.Item name="provider" label="Doctor / clinic (optional)"><Input maxLength={160} /></Form.Item>
          <Form.Item name="reason" label="Why"><Input maxLength={300} /></Form.Item>
        </Form>
      </Modal>
      <Modal open={!!rec} title={rec && `Record the check: ${rec.person}`} onCancel={() => setRec(null)} destroyOnClose
        onOk={() => f2.validateFields().then((v) => apiPut(`/chem/health-checks/${rec.id}`, { done_on: v.done_on.format('YYYY-MM-DD'), result: v.result }))
          .then(() => { message.success('Recorded'); setRec(null); load(); }).catch((e) => e?.errorFields || message.error(err(e)))}>
        <Paragraph type="secondary">Only the outcome is kept here. The next check is set from the repeat interval.</Paragraph>
        <Form form={f2} layout="vertical">
          <Form.Item name="done_on" label="Date of the check" rules={[{ required: true }]}><DatePicker style={{ width: '100%' }} disabledDate={(x) => x && x > dayjs().endOf('day')} /></Form.Item>
          <Form.Item name="result" label="Outcome" rules={[{ required: true }]}><Radio.Group options={Object.entries(RESULT).map(([value, label]) => ({ value, label }))} /></Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

// ------------------------------------------------------------------ analytics
// Colours from one fixed categorical order; status colours (red/amber/green) only for good-bad states, always with a label.
const C = { blue: '#3b6fd4', teal: '#2a9d8f', amber: '#d98e04', red: '#d1495b', green: '#3a9d5d', grey: '#8c8c8c', violet: '#7b61c9' };
const ChartCard = ({ title, hint, children, height = 240 }) => (
  <Card size="small" title={title} extra={hint && <Text type="secondary" style={{ fontSize: 12 }}>{hint}</Text>} style={{ height: '100%' }}>
    <div style={{ width: '100%', height }}><ResponsiveContainer>{children}</ResponsiveContainer></div>
  </Card>
);
const mon = (m) => dayjs(`${m}-01`).format('MMM');
export const ChemAnalytics = () => {
  const [d, setD] = useState(null);
  useEffect(() => { apiGet('/chem/analytics').then((r) => setD(r.data)).catch((e) => message.error(err(e))); }, []);
  if (!d) return <Spin />;
  if (!d.totals) return null;
  const t = d.totals;
  const tiles = [
    ['Chemicals in use', t.chemicals], ['Storage conflicts', t.storage_conflicts, t.storage_conflicts > 0], ['Without an SDS', t.without_sds, t.without_sds > 0],
    ['Low stock', t.low_stock, t.low_stock > 0], ['Expired', t.expired, t.expired > 0],
    ['Assessments approved', `${t.assessments_approved} / ${t.assessments}`], ['Reviews overdue', t.assessments_review_overdue, t.assessments_review_overdue > 0],
    ['Health checks overdue', t.health_overdue, t.health_overdue > 0], ['Stores missing spill kit / eyewash', `${t.places_with_gaps} / ${t.places}`, t.places_with_gaps > 0],
  ];
  const expColour = { Expired: C.red, 'Within 30 days': C.amber, 'Within 90 days': C.blue, Later: C.green, 'No expiry date': C.grey };
  return (
    <div>
      <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
        {tiles.map(([label, v, bad]) => (
          <Col key={label} xs={12} md={8} lg={6} xl={4}><Card size="small"><Statistic title={label} value={v ?? '-'} valueStyle={{ color: bad ? C.red : undefined, fontSize: 22 }} /></Card></Col>
        ))}
      </Row>
      <Row gutter={[12, 12]}>
        <Col xs={24} lg={12}>
          <ChartCard title="Chemicals by hazard type" hint="from SDS H codes">
            <BarChart data={d.hazard_families} layout="vertical" margin={{ left: 30 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#eee" />
              <XAxis type="number" allowDecimals={false} /><YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 12 }} />
              <Tooltip /><Bar isAnimationActive={false} dataKey="count" name="Chemicals" fill={C.blue} radius={[0, 4, 4, 0]} />
            </BarChart>
          </ChartCard>
        </Col>
        <Col xs={24} lg={12}>
          <ChartCard title="Expiry" hint="containers in use">
            <BarChart data={d.expiry}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eee" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} /><YAxis allowDecimals={false} /><Tooltip />
              <Bar isAnimationActive={false} dataKey="count" name="Containers" radius={[4, 4, 0, 0]}>{d.expiry.map((x) => <Cell key={x.name} fill={expColour[x.name]} />)}</Bar>
            </BarChart>
          </ChartCard>
        </Col>
        <Col xs={24} lg={12}>
          <ChartCard title="Exposure results, last 12 months" hint="against the exposure limit">
            <BarChart data={d.exposures_by_month.map((x) => ({ ...x, m: mon(x.month) }))}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eee" />
              <XAxis dataKey="m" /><YAxis allowDecimals={false} /><Tooltip /><Legend formatter={(v) => <span style={{ color: '#434343' }}>{v}</span>} />
              <Bar isAnimationActive={false} dataKey="below" stackId="e" name="Below action level" fill={C.green} />
              <Bar isAnimationActive={false} dataKey="action" stackId="e" name="At action level" fill={C.amber} />
              <Bar isAnimationActive={false} dataKey="over" stackId="e" name="Over the limit" fill={C.red} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ChartCard>
        </Col>
        <Col xs={24} lg={12}>
          <ChartCard title="Spills, last 12 months">
            <BarChart data={d.spills_by_month.map((x) => ({ ...x, m: mon(x.month) }))}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eee" />
              <XAxis dataKey="m" /><YAxis allowDecimals={false} /><Tooltip /><Legend formatter={(v) => <span style={{ color: '#434343' }}>{v}</span>} />
              <Bar isAnimationActive={false} dataKey="small" stackId="s" name="Small" fill={C.teal} />
              <Bar isAnimationActive={false} dataKey="large" stackId="s" name="Large" fill={C.violet} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ChartCard>
        </Col>
        <Col xs={24} lg={12}>
          <ChartCard title="Task assessments by control level" height={200}>
            <BarChart data={d.assessment_bands.map((x) => ({ ...x, name: `${x.approach} ${x.level}` }))}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eee" />
              <XAxis dataKey="name" /><YAxis allowDecimals={false} /><Tooltip />
              <Bar isAnimationActive={false} dataKey="count" name="Assessments" fill={C.blue} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ChartCard>
        </Col>
        <Col xs={24} lg={12}>
          <Card size="small" title="Chemical training (valid certificates)" style={{ height: '100%' }}>
            <List size="small" dataSource={d.training} renderItem={(x) => (
              <List.Item><span>{x.label}</span>{x.holders ? <Tag color="green">{x.holders} people</Tag> : <Tag color="red">nobody</Tag>}</List.Item>)} />
            <Paragraph type="secondary" style={{ fontSize: 12, margin: 0 }}>Add certificates in Competence. Health checks: {d.health_checks.map((h) => `${h.count} ${HSTATE[h.name][1].toLowerCase()}`).join(', ')}.</Paragraph>
          </Card>
        </Col>
      </Row>
      <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 8 }}>Table view: every number above comes from the register, exposure, spill, assessment and health check tabs.</Paragraph>
    </div>
  );
};

// ------------------------------------------------------------------ spill kits and eyewash
const KIT = { spill_kit: 'Spill kit', eyewash: 'Eyewash', shower: 'Emergency shower' };
export const EmergencyCover = () => {
  const [rows, setRows] = useState(null);
  useEffect(() => { apiGet('/chem/emergency-cover').then((r) => setRows(r.data)).catch((e) => message.error(err(e))); }, []);
  if (!rows) return <Spin />;
  const kit = (r, k) => {
    const e = r.equipment[k];
    if (!e) return r.needs.includes(k) ? <Tag color="red">Missing</Tag> : <Text type="secondary">-</Text>;
    return <Space size={4} wrap><Tag color={e.ok ? 'green' : 'orange'}>{e.ok ? 'OK' : e.status !== 'in_service' ? 'Out of service' : e.last_result === 'fail' || e.last_result === 'critical' ? 'Failed check' : 'Check overdue'}</Tag>
      <a href={`/inspections?tab=equipment&tag=${encodeURIComponent(e.tag_no)}`}>{e.tag_no}</a></Space>;
  };
  return (
    <div>
      <Title level={5} style={{ margin: 0 }}>Spill kits and eyewash at each store</Title>
      <Paragraph type="secondary">Every place in the register that holds chemicals, against the spill kits, eyewash stations and showers in the equipment register at the same place.
        Corrosives (H314 / H318) need an eyewash. Add missing equipment in Inspections &gt; Equipment with the same location name.</Paragraph>
      <Table size="small" rowKey="location" dataSource={rows} pagination={false} locale={{ emptyText: <Empty description="No chemicals in the register yet." /> }}
        columns={[
          { title: 'Store / location', dataIndex: 'location', render: (t, r) => <Space wrap>{t}{r.corrosive && <Tag color="volcano">corrosive</Tag>}{r.flammable && <Tag color="orange">flammable</Tag>}</Space> },
          { title: 'Chemicals', dataIndex: 'chemicals' },
          { title: KIT.spill_kit, key: 's', render: (_, r) => kit(r, 'spill_kit') },
          { title: KIT.eyewash, key: 'e', render: (_, r) => kit(r, 'eyewash') },
          { title: KIT.shower, key: 'w', render: (_, r) => kit(r, 'shower') },
          { title: 'Cover', key: 'g', render: (_, r) => (r.gaps.length ? <Tag color="red">{r.gaps.map((g) => KIT[g]).join(', ')} needed</Tag> : <Tag color="green">Covered</Tag>) },
        ]} />
    </div>
  );
};
