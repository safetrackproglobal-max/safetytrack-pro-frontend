// Construction controls for the "focus four" killers and the people side: openings / edges and rescue plans, permit to
// dig with overhead line clearance, traffic plan + daily check, silica (OSHA Table 1) and hand-arm vibration, the
// subcontractor scorecard and project safety KPIs. Data: /api/cn/* (app.py CONSTRUCTION PART 2). Charts: Okabe-Ito.
import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert, Button, Card, Checkbox, Col, DatePicker, Empty, Form, Input, InputNumber, List, Modal, Progress, Radio, Row, Select, Skeleton, Space, Statistic, Switch, Table, Tag,
  Typography, message,
} from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { useHistory } from 'react-router-dom';
import dayjs from 'dayjs';
import { Bar, BarChart, CartesianGrid, Legend, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { apiGet, apiPost, apiPut } from '../../../../services/api';

const { Text, Paragraph } = Typography;
const err = (e) => e?.data?.error || e?.response?.data?.error || e?.message || 'Something went wrong';
const card = { borderRadius: 12, marginBottom: 12 };
const ST = { red: 'red', amber: 'gold', green: 'green', closed: 'default' };
const axis = { fontSize: 12, fill: '#55697f' };
const useLoad = (path) => {
  const [d, setD] = useState(null);
  const load = useCallback(() => apiGet(path).then((r) => setD(r.data)).catch((x) => setD({ error: err(x) })), [path]);
  useEffect(() => { load(); }, [load]);
  return [d, load];
};
const YesNo = ({ q, value, onChange, na }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, padding: '4px 0', borderBottom: '1px solid #f0f0f0' }}>
    <Text style={{ flex: 1 }}>{q.text}</Text>
    <Radio.Group size="small" value={value} onChange={(e) => onChange(e.target.value)} optionType="button" buttonStyle="solid"
      options={[{ label: 'Yes', value: 'yes' }, { label: 'No', value: 'no' }, ...(na ? [{ label: 'N/A', value: 'na' }] : [])]} />
  </div>
);

// ------------------------------------------------------------------ falls
export const Falls = () => {
  const [d, load] = useLoad('/cn/falls');
  const [add, setAdd] = useState(false);
  const [plan, setPlan] = useState(null);
  const [chk, setChk] = useState(null);
  const [ans, setAns] = useState({});
  const [note, setNote] = useState('');
  const [f] = Form.useForm();
  const [pf] = Form.useForm();
  if (!d) return <Skeleton active />;
  if (d.error) return <Alert type="warning" showIcon message={d.error} />;
  const s = d.stats;
  const saveOpening = async () => { const v = await f.validateFields(); try { await apiPost('/cn/openings', v); setAdd(false); load(); } catch (x) { message.error(err(x)); } };
  const savePlan = async () => {
    const v = await pf.validateFields();
    const body = { ...v, last_drill: v.last_drill ? v.last_drill.format('YYYY-MM-DD') : null };
    try { if (plan.id) await apiPut(`/cn/rescue-plans/${plan.id}`, body); else await apiPost('/cn/rescue-plans', body); setPlan(null); load(); } catch (x) { message.error(err(x)); }
  };
  const doCheck = async () => { try { await apiPost(`/cn/openings/${chk.id}/check`, { answers: ans, note }); setChk(null); load(); } catch (x) { message.error(err(x)); } };
  const close = async (o) => { try { await apiPut(`/cn/openings/${o.id}`, { ...o, status: 'closed' }); load(); } catch (x) { message.error(err(x)); } };
  return (
    <>
      {s.no_rescue_plan && <Alert style={{ marginBottom: 12 }} type="error" showIcon message={`${s.work_at_height_permits} work-at-height permit(s) live and no rescue plan`} description="Write a rescue plan before anyone works in a harness." />}
      <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
        <Col xs={12} md={6}><Card size="small" style={{ borderRadius: 10 }}><Statistic title="Open openings / edges" value={s.open} /></Card></Col>
        <Col xs={12} md={6}><Card size="small" style={{ borderRadius: 10 }}><Statistic title="Unprotected or failed" value={s.red} valueStyle={{ color: s.red ? '#cf1322' : undefined }} /></Card></Col>
        <Col xs={12} md={6}><Card size="small" style={{ borderRadius: 10 }}><Statistic title="Check due this shift" value={s.due} valueStyle={{ color: s.due ? '#d48806' : undefined }} /></Card></Col>
        <Col xs={12} md={6}><Card size="small" style={{ borderRadius: 10 }}><Statistic title="Active rescue plans" value={s.active_plans} /></Card></Col>
      </Row>
      <Card style={card} title="Openings and edges" extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => { f.resetFields(); f.setFieldsValue({ kind: 'hole', protection: 'cover' }); setAdd(true); }}>Add</Button>}>
        <Table size="small" rowKey="id" dataSource={d.openings} pagination={{ pageSize: 15, hideOnSinglePage: true }} scroll={{ x: 760 }} locale={{ emptyText: <Empty description="No openings recorded" /> }}
          columns={[
            { title: 'Ref', dataIndex: 'ref', width: 80 },
            { title: 'Where', render: (_, o) => <div><Text strong>{o.location}</Text><div><Text type="secondary" style={{ fontSize: 12 }}>{o.kind_text}{o.size ? ` · ${o.size}` : ''}</Text></div></div> },
            { title: 'Protection', dataIndex: 'protection_text' },
            { title: 'State', render: (_, o) => <Tag color={ST[o.state]}>{o.state_text}</Tag> },
            { title: 'Last check', render: (_, o) => (o.last_check ? `${dayjs(o.last_check.at).format('D MMM HH:mm')} ${o.last_check.by || ''}` : '-') },
            { title: '', render: (_, o) => o.status === 'open' && <Space>
              {o.protection !== 'none' && <Button size="small" type="primary" onClick={() => { setAns({}); setNote(''); setChk(o); }}>Check</Button>}
              <Button size="small" onClick={() => close(o)}>Closed</Button></Space> },
          ]} />
        <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 8 }}>{d.rule}</Paragraph>
      </Card>
      <Card style={card} title="Rescue plans for work in harnesses" extra={<Button icon={<PlusOutlined />} onClick={() => { pf.resetFields(); pf.setFieldsValue({ method: 'descent', target_minutes: 10 }); setPlan({}); }}>Add plan</Button>}>
        <List dataSource={d.rescue_plans} locale={{ emptyText: 'No rescue plans' }} renderItem={(p) => (
          <List.Item actions={[<Button key="e" size="small" onClick={() => { pf.setFieldsValue({ ...p, last_drill: p.last_drill ? dayjs(p.last_drill) : null }); setPlan(p); }}>Edit</Button>]}>
            <List.Item.Meta title={<Space wrap>{p.title}{!p.active && <Tag>retired</Tag>}{p.drill_due && p.active && <Tag color="gold">drill due</Tag>}</Space>}
              description={<span style={{ fontSize: 12 }}>{p.area} · {p.method_text} · reach the person within {p.target_minutes} min · rescuers: {p.rescuers} · kit: {p.equipment}</span>} />
          </List.Item>)} />
      </Card>
      <Modal open={add} title="Opening or edge" onCancel={() => setAdd(false)} onOk={saveOpening} okText="Save" destroyOnClose>
        <Form form={f} layout="vertical">
          <Form.Item name="location" label="Where" rules={[{ required: true, min: 3 }]}><Input placeholder="e.g. Level 3, riser by grid C4" /></Form.Item>
          <Row gutter={12}>
            <Col span={12}><Form.Item name="kind" label="Type"><Select options={Object.entries(d.kinds).map(([k, v]) => ({ value: k, label: v }))} /></Form.Item></Col>
            <Col span={12}><Form.Item name="protection" label="Protection"><Select options={Object.entries(d.protections).map(([k, v]) => ({ value: k, label: v }))} /></Form.Item></Col>
          </Row>
          <Form.Item name="size" label="Size"><Input placeholder="e.g. 1.2 x 0.8 m" /></Form.Item>
        </Form>
      </Modal>
      <Modal open={!!chk} title={chk ? `Check ${chk.ref}: ${chk.location}` : ''} onCancel={() => setChk(null)} onOk={doCheck} okText="Save check" destroyOnClose>
        {chk && chk.questions.map((q) => <YesNo key={q.key} q={q} value={ans[q.key]} onChange={(v) => setAns({ ...ans, [q.key]: v })} />)}
        <Input.TextArea style={{ marginTop: 8 }} rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="If anything is wrong: what is wrong and what was done" />
      </Modal>
      <Modal open={!!plan} title="Rescue plan" onCancel={() => setPlan(null)} onOk={savePlan} okText="Save" destroyOnClose>
        <Form form={pf} layout="vertical">
          <Form.Item name="title" label="Plan" rules={[{ required: true, min: 3 }]}><Input /></Form.Item>
          <Form.Item name="area" label="Area / task covered" rules={[{ required: true, min: 3 }]}><Input /></Form.Item>
          <Row gutter={12}>
            <Col span={12}><Form.Item name="method" label="Rescue method"><Select options={Object.entries(d.methods).map(([k, v]) => ({ value: k, label: v }))} /></Form.Item></Col>
            <Col span={12}><Form.Item name="target_minutes" label="Reach the person within (min)" rules={[{ required: true }]}><InputNumber min={1} max={60} style={{ width: '100%' }} /></Form.Item></Col>
          </Row>
          <Form.Item name="equipment" label="Rescue equipment and where it is" rules={[{ required: true, min: 3 }]}><Input /></Form.Item>
          <Form.Item name="rescuers" label="Trained rescuers" rules={[{ required: true, min: 3 }]}><Input /></Form.Item>
          <Row gutter={12}>
            <Col span={12}><Form.Item name="last_drill" label="Last rescue drill"><DatePicker style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={12}><Form.Item name="active" label="Active" valuePropName="checked" initialValue><Switch /></Form.Item></Col>
          </Row>
        </Form>
      </Modal>
    </>
  );
};

// ------------------------------------------------------------------ permit to dig
export const DigPermits = () => {
  const [d, load] = useLoad('/cn/dig-permits');
  const [edit, setEdit] = useState(null);
  const [f] = Form.useForm();
  if (!d) return <Skeleton active />;
  if (d.error) return <Alert type="warning" showIcon message={d.error} />;
  const save = async () => {
    const v = await f.validateFields();
    const body = { ...v, scan_on: v.scan_on ? v.scan_on.format('YYYY-MM-DD') : null };
    try { if (edit.id) await apiPut(`/cn/dig-permits/${edit.id}`, body); else await apiPost('/cn/dig-permits', body); setEdit(null); load(); } catch (x) { message.error(err(x)); }
  };
  const act = async (p, a, body = {}) => {
    try { await apiPost(`/cn/dig-permits/${p.id}/${a}`, body); message.success(a === 'issue' ? 'Permit issued' : 'Done'); load(); } catch (x) {
      const probs = x?.data?.problems || x?.response?.data?.problems;
      if (probs) Modal.warning({ title: 'Not ready to issue', content: <ul>{probs.map((q) => <li key={q}>{q}</li>)}</ul> }); else message.error(err(x));
    }
  };
  const SC = { draft: 'default', issued: 'green', expired: 'orange', closed: 'blue', cancelled: 'default' };
  return (
    <>
      <Card style={card} title="Permits to dig" extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => { f.resetFields(); f.setFieldsValue({ hand_dig_m: 0.5, services: [] }); setEdit({}); }}>New permit</Button>}>
        <Table size="small" rowKey="id" dataSource={d.permits} pagination={{ pageSize: 15, hideOnSinglePage: true }} scroll={{ x: 800 }} locale={{ emptyText: <Empty description="No permits yet" /> }}
          columns={[
            { title: 'Ref', dataIndex: 'ref', width: 90 },
            { title: 'Where / work', render: (_, p) => <div><Text strong>{p.location}</Text><div><Text type="secondary" style={{ fontSize: 12 }}>{p.work}</Text></div></div> },
            { title: 'Services', render: (_, p) => <Space size={2} wrap>{p.services.map((s, i) => <Tag key={i} color={s.marked ? 'green' : 'red'}>{d.services[s.type]}</Tag>)}</Space> },
            { title: 'Overhead line', render: (_, p) => (p.overhead ? `${p.ohl_kv ?? '?'} kV · keep ${p.ohl_clear_m ?? '?'} m (min ${p.ohl_min_m ?? '-'} m)` : '-') },
            { title: 'Status', render: (_, p) => <div><Tag color={SC[p.status]}>{p.status}</Tag>{p.valid_to && p.status === 'issued' && <div style={{ fontSize: 11 }}>until {dayjs(p.valid_to).format('D MMM HH:mm')}</div>}
              {p.problems?.length > 0 && <div style={{ fontSize: 11 }}><Text type="warning">{p.problems.length} to fix</Text></div>}</div> },
            { title: '', render: (_, p) => <Space>
              {p.status === 'draft' && <Button size="small" onClick={() => { f.setFieldsValue({ ...p, scan_on: p.scan_on ? dayjs(p.scan_on) : null }); setEdit(p); }}>Edit</Button>}
              {p.status === 'draft' && <Button size="small" type="primary" onClick={() => act(p, 'issue', { hours: 24 })}>Issue (24 h)</Button>}
              {['issued', 'expired'].includes(p.status) && <Button size="small" onClick={() => act(p, 'close')}>Close</Button>}</Space> },
          ]} />
        <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 8 }}>{d.rule}</Paragraph>
      </Card>
      <Card size="small" style={card} title="Overhead power lines: minimum clearance (OSHA 1926.1408 Table A)">
        <Space wrap>{d.table_a.map((t) => <Tag key={t.up_to_kv}>up to {t.up_to_kv} kV: {t.min_m} m ({t.min_ft})</Tag>)}<Tag>over 1000 kV: set by the utility owner</Tag></Space>
      </Card>
      <Modal open={!!edit} width={720} title={edit?.id ? `Edit ${edit.ref}` : 'New permit to dig'} onCancel={() => setEdit(null)} onOk={save} okText="Save draft" destroyOnClose>
        <Form form={f} layout="vertical">
          <Row gutter={12}>
            <Col span={12}><Form.Item name="location" label="Where" rules={[{ required: true, min: 3 }]}><Input /></Form.Item></Col>
            <Col span={12}><Form.Item name="excavation_id" label="Excavation (register)"><Select allowClear options={d.excavations.map((x) => ({ value: x.id, label: `${x.ref} ${x.location}` }))} /></Form.Item></Col>
            <Col span={16}><Form.Item name="work" label="Work" rules={[{ required: true, min: 3 }]}><Input placeholder="e.g. Drainage trench, piling, post holes" /></Form.Item></Col>
            <Col span={8}><Form.Item name="depth_m" label="Depth (m)"><InputNumber min={0} max={100} style={{ width: '100%' }} /></Form.Item></Col>
          </Row>
          <Row gutter={12}>
            <Col span={8}><Form.Item name="drawings_checked" valuePropName="checked"><Checkbox>Service drawings checked</Checkbox></Form.Item></Col>
            <Col span={16}><Form.Item name="drawings_ref" label="Drawings"><Input placeholder="Utility drawings / references" /></Form.Item></Col>
            <Col span={8}><Form.Item name="scan_done" valuePropName="checked"><Checkbox>Scanned with a locator</Checkbox></Form.Item></Col>
            <Col span={8}><Form.Item name="scan_by" label="Scanned by"><Input /></Form.Item></Col>
            <Col span={8}><Form.Item name="scan_on" label="Scan date"><DatePicker style={{ width: '100%' }} /></Form.Item></Col>
          </Row>
          <Text strong>Services found</Text>
          <Form.List name="services">{(fields, { add, remove }) => (<>
            {fields.map((fl) => (<Row gutter={8} key={fl.key}>
              <Col span={8}><Form.Item name={[fl.name, 'type']}><Select options={Object.entries(d.services).map(([k, v]) => ({ value: k, label: v }))} /></Form.Item></Col>
              <Col span={5}><Form.Item name={[fl.name, 'depth_m']}><InputNumber placeholder="depth m" style={{ width: '100%' }} /></Form.Item></Col>
              <Col span={7}><Form.Item name={[fl.name, 'marked']} valuePropName="checked"><Checkbox>Marked on the ground</Checkbox></Form.Item></Col>
              <Col span={4}><Button size="small" onClick={() => remove(fl.name)}>Remove</Button></Col></Row>))}
            <Button size="small" icon={<PlusOutlined />} onClick={() => add({ type: 'electric' })} style={{ marginBottom: 12 }}>Add service</Button></>)}</Form.List>
          <Form.Item name="hand_dig_m" label="Hand-dig within (m) of any service"><InputNumber min={0.3} max={10} step={0.1} style={{ width: 160 }} /></Form.Item>
          <Form.Item name="overhead" valuePropName="checked"><Checkbox>Overhead power lines nearby</Checkbox></Form.Item>
          <Form.Item noStyle shouldUpdate={(a, b) => a.overhead !== b.overhead}>{({ getFieldValue }) => getFieldValue('overhead') && (
            <Row gutter={12}>
              <Col span={8}><Form.Item name="ohl_kv" label="Voltage (kV)"><InputNumber min={0} style={{ width: '100%' }} /></Form.Item></Col>
              <Col span={8}><Form.Item name="ohl_clear_m" label="Keep plant away (m)"><InputNumber min={0} style={{ width: '100%' }} /></Form.Item></Col>
              <Col span={8}><Form.Item name="ohl_barriers" valuePropName="checked" label=" "><Checkbox>Barriers / goal posts up</Checkbox></Form.Item></Col>
            </Row>)}</Form.Item>
          <Row gutter={12}>
            <Col span={12}><Form.Item name="receiver" label="Person in charge of the digging"><Input /></Form.Item></Col>
            <Col span={12}><Form.Item name="notes" label="Notes"><Input /></Form.Item></Col>
          </Row>
        </Form>
      </Modal>
    </>
  );
};

// ------------------------------------------------------------------ traffic
export const Traffic = () => {
  const [d, load] = useLoad('/cn/traffic');
  const [edit, setEdit] = useState(null);
  const [chk, setChk] = useState(null);
  const [ans, setAns] = useState({});
  const [note, setNote] = useState('');
  const [f] = Form.useForm();
  if (!d) return <Skeleton active />;
  if (d.error) return <Alert type="warning" showIcon message={d.error} />;
  const save = async () => {
    const v = await f.validateFields();
    try { await apiPost('/cn/traffic', { ...v, id: edit.id, reviewed_on: v.reviewed_on ? v.reviewed_on.format('YYYY-MM-DD') : null }); setEdit(null); load(); } catch (x) { message.error(err(x)); }
  };
  const doCheck = async () => { try { await apiPost(`/cn/traffic/${chk.id}/check`, { answers: ans, note }); setChk(null); load(); } catch (x) { message.error(err(x)); } };
  const TS = { ok: ['green', 'Checked today'], fail: ['red', 'Failed today'], due: ['gold', 'Not checked today'], none: ['gold', 'Never checked'] };
  return (
    <Card style={card} title="Traffic management" extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => { f.resetFields(); f.setFieldsValue({ speed_kmh: 10, reviewed_on: dayjs() }); setEdit({}); }}>New plan</Button>}>
      <List dataSource={d.plans} locale={{ emptyText: 'No traffic plans' }} renderItem={(p) => (
        <List.Item actions={[<Button key="c" size="small" type="primary" onClick={() => { setAns({}); setNote(''); setChk(p); }}>Daily check</Button>,
          <Button key="e" size="small" onClick={() => { f.setFieldsValue({ ...p, reviewed_on: dayjs(p.reviewed_on) }); setEdit(p); }}>Edit</Button>]}>
          <List.Item.Meta title={<Space wrap>{p.site}<Tag color={TS[p.today][0]}>{TS[p.today][1]}</Tag>{p.review_due && <Tag color="gold">review due</Tag>}</Space>}
            description={<span style={{ fontSize: 12 }}>{p.speed_kmh} km/h · {p.segregated ? 'people and plant separated' : 'not fully separated'}{p.one_way ? ' · one-way' : ''} · reversing: {p.reversing}
              {p.last_check?.note ? ` · last note: ${p.last_check.note}` : ''}</span>} />
        </List.Item>)} />
      <Paragraph type="secondary" style={{ fontSize: 12 }}>{d.rule}</Paragraph>
      <Modal open={!!edit} title="Traffic plan" onCancel={() => setEdit(null)} onOk={save} okText="Save" destroyOnClose>
        <Form form={f} layout="vertical">
          <Form.Item name="site" label="Site" rules={[{ required: true, min: 2 }]}><Input /></Form.Item>
          <Row gutter={12}>
            <Col span={8}><Form.Item name="speed_kmh" label="Speed limit (km/h)"><InputNumber min={1} max={80} style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={8}><Form.Item name="segregated" valuePropName="checked" label=" "><Checkbox>People and plant separated</Checkbox></Form.Item></Col>
            <Col span={8}><Form.Item name="one_way" valuePropName="checked" label=" "><Checkbox>One-way system</Checkbox></Form.Item></Col>
          </Row>
          <Form.Item name="reversing" label="How reversing is controlled" rules={[{ required: true, min: 3 }]}><Input placeholder="e.g. banksman + cameras; no-reverse turning circle" /></Form.Item>
          <Form.Item name="crossings" label="Crossing points"><Input /></Form.Item>
          <Form.Item name="exclusion_zones" label="Exclusion zones"><Input.TextArea rows={2} /></Form.Item>
          <Form.Item name="deliveries" label="Delivery procedure"><Input.TextArea rows={2} /></Form.Item>
          <Form.Item name="reviewed_on" label="Plan reviewed on"><DatePicker /></Form.Item>
        </Form>
      </Modal>
      <Modal open={!!chk} title={chk ? `Daily traffic check: ${chk.site}` : ''} onCancel={() => setChk(null)} onOk={doCheck} okText="Save check" destroyOnClose>
        {d.questions.map((q) => <YesNo key={q.key} q={q} na value={ans[q.key]} onChange={(v) => setAns({ ...ans, [q.key]: v })} />)}
        <Input.TextArea style={{ marginTop: 8 }} rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="If anything is wrong: what and what was done" />
      </Modal>
    </Card>
  );
};

// ------------------------------------------------------------------ health: silica + vibration
const PersonSelect = ({ people, value, onChange }) => {
  const [typed, setTyped] = useState('');
  const opts = people.map((p) => ({ value: p.key, label: `${p.name}${p.kind === 'contractor' ? ' (contractor)' : ''}` }));
  if (typed && !people.some((p) => p.name.toLowerCase() === typed.toLowerCase())) opts.unshift({ value: `typed:${typed}`, label: `Not in the lists: "${typed}"` });
  return <Select showSearch value={value} onChange={onChange} onSearch={setTyped} filterOption={(i, o) => o.value.startsWith('typed:') || o.label.toLowerCase().includes(i.toLowerCase())}
    placeholder="Pick the worker" options={opts} style={{ width: '100%' }} />;
};
const personBody = (v) => (String(v || '').startsWith('typed:') ? { worker: v.slice(6) } : { person: v });
const SIL_TAG = { ok: ['green', 'OK'], respirator: ['red', 'Respirator'], not_table1: ['red', 'Not Table 1'], assessed: ['blue', 'Assessed'] };

export const Health = () => {
  const history = useHistory();
  const [d, load] = useLoad('/cn/health');
  const [sf] = Form.useForm();
  const [vf] = Form.useForm();
  const [tf] = Form.useForm();
  const [tool, setTool] = useState(false);
  const [assess, setAssess] = useState(null);
  const [ref, setRef] = useState('');
  const vPerson = Form.useWatch('person', vf);
  const vTool = Form.useWatch('equipment_id', vf);
  if (!d) return <Skeleton active />;
  if (d.error) return <Alert type="warning" showIcon message={d.error} />;
  const S = d.silica;
  const V = d.vibration;
  const addSil = async () => {
    const v = await sf.validateFields();
    try {
      const r = await apiPost('/cn/silica', { ...v, ...personBody(v.person), person: personBody(v.person).person });
      if (r.data.compliant && r.data.fit_test !== 'missing') message.success(r.data.required_apf ? `OK: respirator APF ${r.data.required_apf} required` : 'OK: no respirator required');
      else message.warning(r.data.issue);
      sf.resetFields(['task', 'control', 'hours']); load();
    } catch (x) { message.error(err(x)); }
  };
  const addUse = async () => {
    const v = await vf.validateFields();
    try {
      const r = await apiPost('/cn/vibration/uses', { equipment_id: v.equipment_id, minutes: v.minutes, ...personBody(v.person) });
      (r.data.state === 'ok' ? message.success : r.data.state === 'above_eav' ? message.warning : message.error)(`A(8) ${r.data.a8} m/s² · ${r.data.points} points · ${r.data.minutes_left_elv} min left on this tool before the limit`);
      vf.resetFields(['minutes']); load();
    } catch (x) { message.error(err(x)); }
  };
  const setVal = async () => { const v = await tf.validateFields(); try { await apiPost('/cn/vibration/tools', v); setTool(false); load(); } catch (x) { message.error(err(x)); } };
  const saveAssess = async () => { try { await apiPut(`/cn/silica/${assess.id}`, { assessment_ref: ref }); setAssess(null); setRef(''); load(); } catch (x) { message.error(err(x)); } };
  const hav = V.workers.map((w) => ({ worker: w.worker, a8: w.a8 }));
  // time left today for the picked person on the picked tool
  const tl = V.tools.find((t) => t.id === vTool);
  const wToday = V.workers.find((w) => w.person === vPerson);
  const sum = wToday ? wToday.sum : 0;
  const left = (lim) => (tl ? Math.max(0, Math.round(((lim * lim * 8 - sum) / (tl.magnitude * tl.magnitude)) * 60)) : null);
  return (
    <>
      <Card style={card} title="Silica: OSHA Table 1 task log" data-testid="silica"
        extra={<Button size="small" onClick={() => history.push('/hse-management/industry/mining?tab=exposure')}>Exposure sampling</Button>}>
        <Form form={sf} layout="vertical" initialValues={{ environment: 'outdoors', respirator_apf: 0 }}>
          <Row gutter={8}>
            <Col xs={24} md={8}><Form.Item name="person" label="Worker" rules={[{ required: true }]}><PersonSelect people={d.people} /></Form.Item></Col>
            <Col xs={24} md={10}><Form.Item name="task" label="Table 1 task" rules={[{ required: true }]}><Select showSearch optionFilterProp="label" options={S.tasks.map((t) => ({ value: t.key, label: t.name }))} /></Form.Item></Col>
            <Col xs={24} md={6}><Form.Item name="environment" label="Where"><Select options={[{ value: 'outdoors', label: 'Outdoors' }, { value: 'indoors', label: 'Indoors / enclosed' }]} /></Form.Item></Col>
          </Row>
          <Row gutter={8}>
            <Col xs={24} md={12}><Form.Item noStyle shouldUpdate={(a, b) => a.task !== b.task}>{({ getFieldValue }) => {
              const t = S.tasks.find((x) => x.key === getFieldValue('task'));
              return <Form.Item name="control" label="Control used"><Select allowClear placeholder="Not a Table 1 control" optionLabelProp="short"
                options={(t?.controls || []).map((c) => ({ value: c.key, short: c.text.length > 60 ? `${c.text.slice(0, 60)}…` : c.text, label: <div style={{ whiteSpace: 'normal' }}>{c.text}</div> }))} /></Form.Item>;
            }}</Form.Item></Col>
            <Col xs={8} md={4}><Form.Item name="hours" label="Hours" rules={[{ required: true }]}><InputNumber min={0.1} max={16} style={{ width: '100%' }} /></Form.Item></Col>
            <Col xs={16} md={5}><Form.Item name="respirator_apf" label="Respirator worn (APF)"><Select options={[0, 10, 25, 50, 1000].map((v) => ({ value: v, label: v ? `APF ${v}` : 'None' }))} /></Form.Item></Col>
            <Col xs={24} md={3}><Form.Item label=" "><Button type="primary" block onClick={addSil}>Log task</Button></Form.Item></Col>
          </Row>
        </Form>
        <Space wrap>
          {S.medical_surveillance.length > 0 && <Alert type="warning" showIcon message={`Medical surveillance required: ${S.medical_surveillance.map((m) => `${m.worker} (${m.days} respirator days)`).join(', ')}`} />}
          {S.fit_missing > 0 && <Alert type="warning" showIcon message={`${S.fit_missing} task(s) by people with no in-date respirator fit test: add "Respirator fit test" in Competence.`} />}
        </Space>
        <Table style={{ marginTop: 10 }} size="small" rowKey="id" dataSource={S.log} pagination={{ pageSize: 10, hideOnSinglePage: true }} scroll={{ x: 900 }}
          columns={[
            { title: 'Day', dataIndex: 'day', width: 96 }, { title: 'Worker', dataIndex: 'worker', width: 130 }, { title: 'Task', dataIndex: 'task_text' },
            { title: 'Hours (day)', width: 90, render: (_, r) => `${r.hours} (${r.day_total_hours})` },
            { title: 'Respirator', width: 130, render: (_, r) => (r.required_apf == null ? '-' : `needs ${r.required_apf ? `APF ${r.required_apf}` : 'none'} · worn ${r.respirator_apf ? `APF ${r.respirator_apf}` : 'none'}`) },
            { title: 'Result', render: (_, r) => <div><Tag color={SIL_TAG[r.state][0]}>{SIL_TAG[r.state][1]}</Tag>{r.fit_test === 'missing' && <Tag color="orange">no fit test</Tag>}
              {r.issue && <div style={{ fontSize: 12, marginTop: 2 }}><Text type={r.compliant ? 'secondary' : 'danger'}>{r.issue}</Text></div>}
              {r.state === 'not_table1' && <Button size="small" style={{ marginTop: 4 }} onClick={() => { setRef(''); setAssess(r); }}>Record assessment</Button>}</div> },
          ]} />
        <Paragraph type="secondary" style={{ fontSize: 12 }}>{S.rule}</Paragraph>
        <Modal open={!!assess} title="Exposure assessment for a task outside Table 1" onCancel={() => setAssess(null)} onOk={saveAssess} okText="Save" destroyOnClose>
          {assess && <Paragraph>{assess.worker}: {assess.task_text}, {assess.day}</Paragraph>}
          <Input value={ref} onChange={(e) => setRef(e.target.value)} placeholder="Sample number / report / objective data reference and result" />
        </Modal>
      </Card>
      <Card style={card} title="Hand-arm vibration" data-testid="vibration" extra={<Space><Button size="small" onClick={() => history.push('/inspections?tab=equipment')}>Equipment register</Button>
        <Button size="small" icon={<PlusOutlined />} onClick={() => { tf.resetFields(); setTool(true); }}>Set a tool's vibration</Button></Space>}>
        <Row gutter={16}>
          <Col xs={24} lg={12}>
            <Table size="small" rowKey="id" dataSource={V.tools} pagination={false} locale={{ emptyText: 'Set the vibration value of your breakers, grinders and drills (from the equipment register).' }}
              columns={[{ title: 'Tool', dataIndex: 'name' }, { title: 'm/s²', dataIndex: 'magnitude' },
                { title: 'To action value', dataIndex: 'minutes_to_eav', render: (m) => `${Math.floor(m / 60)} h ${m % 60} min` },
                { title: 'To limit', dataIndex: 'minutes_to_elv', render: (m) => `${Math.floor(m / 60)} h ${m % 60} min` }]} />
            <Form form={vf} layout="vertical" style={{ marginTop: 10 }}>
              <Row gutter={8}>
                <Col xs={24} md={10}><Form.Item name="person" label="Worker" rules={[{ required: true }]}><PersonSelect people={d.people} /></Form.Item></Col>
                <Col xs={24} md={8}><Form.Item name="equipment_id" label="Tool" rules={[{ required: true }]}><Select options={V.tools.map((t) => ({ value: t.id, label: t.name }))} /></Form.Item></Col>
                <Col xs={12} md={6}><Form.Item name="minutes" label="Trigger min" rules={[{ required: true }]}><InputNumber min={1} max={960} style={{ width: '100%' }} /></Form.Item></Col>
              </Row>
              {tl && vPerson && <Alert style={{ marginBottom: 8 }} type={left(5) === 0 ? 'error' : left(2.5) === 0 ? 'warning' : 'info'} showIcon data-testid="time-left"
                message={`Today on ${tl.name}: ${left(2.5)} min left before the action value, ${left(5)} min before the limit`} />}
              <Button type="primary" onClick={addUse}>Log use</Button>
            </Form>
          </Col>
          <Col xs={24} lg={12}>
            <Text strong>Exposure A(8) on {V.day}, m/s²</Text>
            {hav.length === 0 ? <Empty description="No use logged on this day" image={Empty.PRESENTED_IMAGE_SIMPLE} /> : (
              <div style={{ width: '100%', height: 220 }} data-testid="hav-chart"><ResponsiveContainer><BarChart data={hav} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="#eef2f6" vertical={false} /><XAxis dataKey="worker" tick={axis} /><YAxis tick={axis} width={36} domain={[0, (max) => Math.max(6, Math.ceil(max))]} /><Tooltip formatter={(v) => `${v} m/s²`} /><Legend wrapperStyle={{ fontSize: 12 }} />
                <ReferenceLine y={2.5} stroke="#E69F00" strokeDasharray="4 4" label={{ value: 'action 2.5', fontSize: 11, fill: '#8c6d00', position: 'insideTopRight' }} />
                <ReferenceLine y={5} stroke="#D55E00" strokeDasharray="4 4" label={{ value: 'limit 5', fontSize: 11, fill: '#a33', position: 'insideTopRight' }} />
                <Bar isAnimationActive={false} dataKey="a8" name="A(8)" fill="#0072B2" radius={[4, 4, 0, 0]} />
              </BarChart></ResponsiveContainer></div>)}
            {V.workers.filter((w) => w.state !== 'ok').map((w) => <Alert key={w.person} style={{ marginTop: 6 }} type={w.state === 'above_elv' ? 'error' : 'warning'} showIcon
              message={`${w.worker}: A(8) ${w.a8} m/s² (${w.points} points) ${w.state === 'above_elv' ? 'above the limit: stop vibrating work today' : 'above the action value: reduce and manage exposure'}`} />)}
          </Col>
        </Row>
        <Text strong style={{ display: 'block', marginTop: 12 }}>Last 90 days</Text>
        <Table size="small" rowKey="person" dataSource={V.history} pagination={{ pageSize: 8, hideOnSinglePage: true }} locale={{ emptyText: 'No vibration use logged yet' }}
          columns={[{ title: 'Worker', dataIndex: 'worker' }, { title: 'Days logged', dataIndex: 'days' }, { title: 'Days above action value', dataIndex: 'above_eav', render: (v) => (v ? <Tag color="gold">{v}</Tag> : 0) },
            { title: 'Days above limit', dataIndex: 'above_elv', render: (v) => (v ? <Tag color="red">{v}</Tag> : 0) }, { title: 'Highest A(8)', dataIndex: 'max_a8' }, { title: 'Last day', dataIndex: 'last_day' },
            { title: '', render: (_, h) => (h.above_eav ? <Tag color="purple">health surveillance</Tag> : null) }]} />
        <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 8 }}>{V.rule}</Paragraph>
        <Modal open={tool} title="Vibration value of a tool" onCancel={() => setTool(false)} onOk={setVal} okText="Save" destroyOnClose>
          <Form form={tf} layout="vertical">
            <Form.Item name="equipment_id" label="Tool (equipment register)" rules={[{ required: true }]} extra="Not in the list? Add it in the equipment register first.">
              <Select showSearch optionFilterProp="label" options={V.equipment.map((e) => ({ value: e.id, label: `${e.name}${e.has_value ? ' (value set)' : ''}` }))} /></Form.Item>
            <Form.Item name="magnitude" label="Vibration magnitude (m/s²)" rules={[{ required: true }]}><InputNumber min={0.1} max={50} step={0.1} style={{ width: '100%' }} /></Form.Item>
            <Form.Item name="source" label="Where the value comes from" rules={[{ required: true, min: 3 }]}><Input placeholder="Manufacturer declared + uncertainty, or measured in use" /></Form.Item>
          </Form>
        </Modal>
      </Card>
    </>
  );
};

// ------------------------------------------------------------------ subcontractors
export const Subcontractors = () => {
  const [d, load] = useLoad('/cn/subcontractors');
  const [ev, setEv] = useState(false);
  const [f] = Form.useForm();
  if (!d) return <Skeleton active />;
  if (d.error) return <Alert type="warning" showIcon message={d.error} />;
  const save = async () => { const v = await f.validateFields(); try { await apiPost('/cn/subcontractors/events', { ...v, day: v.day ? v.day.format('YYYY-MM-DD') : undefined }); setEv(false); load(); } catch (x) { message.error(err(x)); } };
  return (
    <Card style={card} title={`Subcontractor safety scorecard (last ${d.days} days)`} extra={<Button icon={<PlusOutlined />} onClick={() => { f.resetFields(); setEv(true); }}>Record event</Button>}>
      <Table size="small" rowKey="firm_id" dataSource={d.scorecard} pagination={false} scroll={{ x: 820 }} locale={{ emptyText: 'Add subcontractors in Contractors' }}
        columns={[
          { title: 'Subcontractor', render: (_, s) => <div><Text strong>{s.name}</Text><div><Text type="secondary" style={{ fontSize: 12 }}>{s.trade || ''} · {s.status}</Text></div></div> },
          { title: 'Score', dataIndex: 'score', width: 160, render: (v, s) => <Progress percent={v} size="small" strokeColor={s.band === 'green' ? '#009E73' : s.band === 'amber' ? '#E69F00' : '#D55E00'} format={(p) => `${p}`} /> },
          { title: 'Inductions', render: (_, s) => `${s.inductions_valid}/${s.workers}` },
          { title: 'Documents', render: (_, s) => `${s.documents_valid}/${s.documents}` },
          { title: 'Site hours', dataIndex: 'site_hours' },
          { title: 'Not signed out', dataIndex: 'not_signed_out' },
          { title: 'Events', render: (_, s) => <Space size={2} wrap>{Object.entries(s.events).map(([k, n]) => <Tag key={k}>{d.event_kinds[k]}: {n}</Tag>)}</Space> },
        ]} />
      <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 8 }}>{d.rule}</Paragraph>
      <Modal open={ev} title="Safety event for a subcontractor" onCancel={() => setEv(false)} onOk={save} okText="Save" destroyOnClose>
        <Form form={f} layout="vertical">
          <Form.Item name="firm_id" label="Subcontractor" rules={[{ required: true }]}><Select options={d.scorecard.map((s) => ({ value: s.firm_id, label: s.name }))} /></Form.Item>
          <Form.Item name="kind" label="What happened" rules={[{ required: true }]}><Select options={Object.entries(d.event_kinds).map(([k, v]) => ({ value: k, label: v }))} /></Form.Item>
          <Form.Item name="day" label="Day"><DatePicker /></Form.Item>
          <Form.Item name="note" label="Details" rules={[{ required: true, min: 5 }]}><Input.TextArea rows={2} /></Form.Item>
        </Form>
      </Modal>
    </Card>
  );
};

// ------------------------------------------------------------------ project KPIs
export const ProjectKpis = () => {
  const [d] = useLoad('/cn/projects/kpis');
  if (!d) return <Skeleton active />;
  if (d.error) return <Alert type="warning" showIcon message={d.error} />;
  const chart = d.projects.filter((p) => p.trir != null).map((p) => ({ name: p.name, trir: p.trir }));
  return (
    <Card style={card} title={`Project safety KPIs (${d.from} to ${d.to})`}>
      {chart.length > 0 && (
        <div style={{ width: '100%', height: 220, marginBottom: 12 }}><ResponsiveContainer><BarChart data={chart} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid stroke="#eef2f6" vertical={false} /><XAxis dataKey="name" tick={axis} /><YAxis tick={axis} width={36} /><Tooltip /><Legend wrapperStyle={{ fontSize: 12 }} />
          <Bar isAnimationActive={false} dataKey="trir" name="TRIR (per 200,000 hours)" fill="#0072B2" radius={[4, 4, 0, 0]} />
        </BarChart></ResponsiveContainer></div>)}
      <Table size="small" rowKey={(r) => r.project_id ?? 'none'} dataSource={d.projects} pagination={false} scroll={{ x: 900 }} locale={{ emptyText: 'No projects yet' }}
        columns={[
          { title: 'Project', render: (_, p) => <div><Text strong>{p.name}</Text>{p.number && <div><Text type="secondary" style={{ fontSize: 12 }}>{p.number} · {p.status}</Text></div>}</div> },
          { title: 'Hours', dataIndex: 'hours', render: (v) => v.toLocaleString() },
          { title: 'Recordable', dataIndex: 'recordable' }, { title: 'Lost time', dataIndex: 'lost_time' },
          { title: 'TRIR', dataIndex: 'trir', render: (v) => (v == null ? '-' : v) }, { title: 'LTIFR', dataIndex: 'ltifr', render: (v) => (v == null ? '-' : v) },
          { title: 'Near misses', dataIndex: 'near_misses' }, { title: 'Unclassified', dataIndex: 'unclassified', render: (v) => (v ? <Tag color="gold">{v}</Tag> : 0) },
          { title: 'Observations', dataIndex: 'observations' }, { title: 'Training', dataIndex: 'training' }, { title: 'Signed diary days', dataIndex: 'diary_days' },
        ]} />
      <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 8 }}>{d.rule}</Paragraph>
    </Card>
  );
};
