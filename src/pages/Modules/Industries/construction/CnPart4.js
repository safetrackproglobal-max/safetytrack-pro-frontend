// Construction part 4: site induction, SWMS + pre-task plans, country legal pack, design risk register, mental health,
// fatigue, welfare and accommodation, construction plant proximity, hot work fire watch. Data: /api/cn/* (app.py PART 4).
import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert, Button, Card, Checkbox, Col, Drawer, Empty, Form, Input, InputNumber, List, Modal, Progress, QRCode, Radio, Row, Select, Skeleton, Space, Statistic,
  Switch, Table, Tag, Typography, message,
} from 'antd';
import { MinusCircleOutlined, PlusOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from 'recharts';
import api, { apiGet, apiPost, apiPut } from '../../../../services/api';
import MiningProximity from '../mining/MiningProximity';

const { Text, Paragraph, Title } = Typography;
const err = (e) => e?.data?.error || e?.response?.data?.error || e?.message || 'Something went wrong';
const card = { borderRadius: 12, marginBottom: 12 };
const vals = (form) => form.validateFields().catch(() => null);
const axis = { fontSize: 12, fill: '#55697f' };
const stat = (title, value, danger) => <Card size="small" style={{ borderRadius: 10 }}><Statistic title={title} value={value} valueStyle={{ color: danger && value ? '#cf1322' : undefined }} /></Card>;
const useLoad = (path) => {
  const [d, setD] = useState(null);
  const load = useCallback(() => (path ? apiGet(path).then((r) => setD(r.data)).catch((x) => setD({ error: err(x) })) : Promise.resolve()), [path]);
  useEffect(() => { load(); }, [load]);
  return [d, load];
};
const origin = () => window.location.origin;
const ShareLink = ({ path, title }) => {
  const [open, setOpen] = useState(false);
  const url = `${origin()}${path}`;
  return (
    <>
      <Button size="small" onClick={() => setOpen(true)}>Link / QR</Button>
      <Modal open={open} title={title} footer={null} onCancel={() => setOpen(false)}>
        <Space direction="vertical" align="center" style={{ width: '100%' }}>
          <QRCode value={url} size={220} />
          <Input value={url} readOnly onFocus={(e) => e.target.select()} />
          <Button onClick={() => navigator.clipboard?.writeText(url).then(() => message.success('Copied'))}>Copy link</Button>
          <Text type="secondary" style={{ fontSize: 12 }}>Print the QR at the gate or site office. Workers open it on their phone; no account needed.</Text>
        </Space>
      </Modal>
    </>
  );
};

// ============================================================================ 1. INDUCTION
export const Induction = () => {
  const [d, load] = useLoad('/cn/inductions');
  const [edit, setEdit] = useState(null);
  const [f] = Form.useForm();
  if (!d) return <Skeleton active />;
  if (d.error) return <Alert type="warning" showIcon message={d.error} />;
  const open = (i) => {
    f.resetFields();
    f.setFieldsValue(i ? { ...i, rules: (i.rules || []).join('\n') } : { pass_mark: 80, valid_days: 365, sections: [{ title: 'Emergency arrangements', text: '' }], quiz: [{ q: '', options: ['', ''], answer: 0 }], rules: '' });
    setEdit(i || {});
  };
  const save = async () => {
    const v = await vals(f); if (!v) return;
    const body = { ...v, rules: (v.rules || '').split('\n').map((x) => x.trim()).filter(Boolean), quiz: (v.quiz || []).map((q) => ({ ...q, answer: Number(q.answer || 0) })) };
    try { if (edit.id) await apiPut(`/cn/inductions/${edit.id}`, body); else await apiPost('/cn/inductions', body); setEdit(null); load(); } catch (x) { message.error(err(x)); }
  };
  return (
    <>
      <Alert style={{ marginBottom: 12 }} type="info" showIcon message="Digital site induction"
        description="Workers do the induction on their phone before their first day (in their own language), answer the questions and sign. Passing updates the contractor list, and a gate can refuse contractors without a valid induction." />
      <Card style={card} title="Inductions" extra={d.can_manage && <Button type="primary" icon={<PlusOutlined />} onClick={() => open(null)}>New induction</Button>}>
        <List dataSource={d.inductions} locale={{ emptyText: 'No inductions yet' }} renderItem={(i) => (
          <List.Item actions={[<ShareLink key="q" path={i.public_path} title={i.title} />, d.can_manage && <Button key="e" size="small" onClick={() => open(i)}>Edit</Button>].filter(Boolean)}>
            <List.Item.Meta title={<Space wrap>{i.title}<Tag>v{i.version}</Tag>{!i.active && <Tag>off</Tag>}{i.required_at_gate && <Tag color="blue">required at the gate</Tag>}{i.require_card && <Tag>card checked</Tag>}</Space>}
              description={`${i.quiz.length} questions · pass mark ${i.pass_mark} % · valid ${i.valid_days} days · ${i.stats.passed || 0} passed, ${i.stats.valid || 0} still valid`} />
          </List.Item>)} />
      </Card>
      <Card style={card} title="Recent results">
        <Table size="small" rowKey="id" dataSource={d.recent} pagination={{ pageSize: 15, hideOnSinglePage: true }} scroll={{ x: 680 }}
          columns={[{ title: 'When', dataIndex: 'at', render: (a) => dayjs(a).format('D MMM HH:mm') }, { title: 'Name', dataIndex: 'name' }, { title: 'Company', dataIndex: 'firm' },
            { title: 'Score', render: (_, r) => <Tag color={r.passed ? 'green' : 'red'}>{r.score} %</Tag> }, { title: 'Card', dataIndex: 'card' },
            { title: 'Valid until', dataIndex: 'valid_until' }, { title: 'Contractor list', render: (_, r) => (r.matched ? <Tag color="green">updated</Tag> : <Tag>not on list</Tag>) }]} />
      </Card>
      <Drawer open={!!edit} width={720} title={edit?.id ? 'Edit induction' : 'New induction'} onClose={() => setEdit(null)} extra={<Button type="primary" onClick={save}>Save</Button>}>
        <Form form={f} layout="vertical">
          <Form.Item name="title" label="Title" rules={[{ required: true, min: 3 }]}><Input placeholder="e.g. Tower A site induction" /></Form.Item>
          <Form.Item name="intro" label="Welcome text"><Input.TextArea rows={2} /></Form.Item>
          <Form.Item name="video_url" label="Video link (optional, https)"><Input /></Form.Item>
          <Text strong>Sections</Text>
          <Form.List name="sections">{(fields, { add, remove }) => (<>{fields.map((fl) => (
            <Card key={fl.key} size="small" style={{ marginBottom: 8 }} extra={<MinusCircleOutlined onClick={() => remove(fl.name)} />}>
              <Form.Item name={[fl.name, 'title']} style={{ marginBottom: 6 }}><Input placeholder="Section title (e.g. Emergency, PPE, Hazards on this site)" /></Form.Item>
              <Form.Item name={[fl.name, 'text']} style={{ marginBottom: 0 }}><Input.TextArea rows={3} /></Form.Item>
            </Card>))}<Button icon={<PlusOutlined />} onClick={() => add({ title: '', text: '' })} style={{ marginBottom: 12 }}>Add section</Button></>)}</Form.List>
          <Form.Item name="rules" label="Site rules (one per line)"><Input.TextArea rows={4} /></Form.Item>
          <Text strong>Questions</Text>
          <Form.List name="quiz">{(fields, { add, remove }) => (<>{fields.map((fl) => (
            <Card key={fl.key} size="small" style={{ marginBottom: 8 }} extra={<MinusCircleOutlined onClick={() => remove(fl.name)} />}>
              <Form.Item name={[fl.name, 'q']} style={{ marginBottom: 6 }}><Input placeholder="Question" /></Form.Item>
              <Form.List name={[fl.name, 'options']}>{(of, { add: addO, remove: remO }) => (<>{of.map((o, k) => (
                <Space key={o.key} style={{ display: 'flex', marginBottom: 4 }}><Form.Item name={o.name} noStyle><Input placeholder={`Option ${k + 1}`} style={{ width: 360 }} /></Form.Item>
                  {of.length > 2 && <MinusCircleOutlined onClick={() => remO(o.name)} />}</Space>))}
                {of.length < 6 && <Button size="small" onClick={() => addO('')}>Add option</Button>}</>)}</Form.List>
              <Form.Item name={[fl.name, 'answer']} label="Right answer (option number - 1)" style={{ marginTop: 6, marginBottom: 0 }}><InputNumber min={0} max={5} /></Form.Item>
            </Card>))}<Button icon={<PlusOutlined />} onClick={() => add({ q: '', options: ['', ''], answer: 0 })} style={{ marginBottom: 12 }}>Add question</Button></>)}</Form.List>
          <Row gutter={12}>
            <Col span={8}><Form.Item name="pass_mark" label="Pass mark %"><InputNumber min={50} max={100} style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={8}><Form.Item name="valid_days" label="Valid for (days)"><InputNumber min={1} max={1095} style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={8}><Form.Item name="point_id" label="Gate"><Select allowClear options={d.points.map((p) => ({ value: p.id, label: p.name }))} /></Form.Item></Col>
          </Row>
          <Form.Item name="required_at_gate" valuePropName="checked"><Checkbox>Contractors must pass this induction before signing in at the gate</Checkbox></Form.Item>
          <Form.Item name="require_card" valuePropName="checked"><Checkbox>Ask for a construction safety card (White Card, CSCS, OSHA card...) and its expiry</Checkbox></Form.Item>
          {edit?.id && <Form.Item name="active" valuePropName="checked"><Checkbox>In use</Checkbox></Form.Item>}
        </Form>
      </Drawer>
    </>
  );
};

// ============================================================================ 2. SWMS + PRE-TASK
export const Swms = () => {
  const [d, load] = useLoad('/cn/swms');
  const [pt, loadPt] = useLoad('/cn/pretask');
  const [edit, setEdit] = useState(null);
  const [view, setView] = useState(null);
  const [ptOpen, setPtOpen] = useState(false);
  const [f] = Form.useForm();
  const [pf] = Form.useForm();
  if (!d) return <Skeleton active />;
  if (d.error) return <Alert type="warning" showIcon message={d.error} />;
  const open = async (s) => {
    f.resetFields();
    if (s) { const r = await apiGet(`/cn/swms/${s.id}`); f.setFieldsValue({ ...r.data, review_due: undefined }); setEdit(r.data); } else { f.setFieldsValue({ steps: [{ step: '', hazards: '', controls: '', who: '' }], hrcw: [] }); setEdit({}); }
  };
  const save = async () => {
    const v = await vals(f); if (!v) return;
    try { if (edit.id) await apiPut(`/cn/swms/${edit.id}`, v); else await apiPost('/cn/swms', v); setEdit(null); load(); } catch (x) { message.error(err(x)); }
  };
  const status = async (s, to) => { try { await apiPost(`/cn/swms/${s.id}/status`, { status: to }); load(); } catch (x) { message.error(err(x)); } };
  const savePt = async () => { const v = await vals(pf); if (!v) return; try { await apiPost('/cn/pretask', v); setPtOpen(false); loadPt(); } catch (x) { message.error(err(x)); } };
  const showSign = async (s) => { const r = await apiGet(`/cn/swms/${s.id}`); setView(r.data); };
  return (
    <>
      <Card style={card} title="Safe work method statements (SWMS)" extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => open(null)}>New SWMS</Button>}>
        <Table size="small" rowKey="id" dataSource={d.items} pagination={{ pageSize: 15, hideOnSinglePage: true }} scroll={{ x: 820 }} locale={{ emptyText: <Empty description="No SWMS yet" /> }}
          columns={[
            { title: 'Ref', dataIndex: 'ref', width: 100 },
            { title: 'Work', render: (_, s) => <div><Text strong>{s.title}</Text><div style={{ fontSize: 12, color: '#55697f' }}>{s.firm}{s.hrcw.length ? ` · ${s.hrcw.length} high-risk activities` : ''}</div></div> },
            { title: 'Status', render: (_, s) => <Space wrap><Tag color={s.status === 'approved' ? 'green' : s.status === 'draft' ? 'gold' : 'default'}>{s.status} v{s.version}</Tag>{s.review_overdue && <Tag color="red">review due</Tag>}</Space> },
            { title: 'Signed', render: (_, s) => <Button size="small" type="link" onClick={() => showSign(s)}>{s.signed} worker(s)</Button> },
            { title: '', render: (_, s) => <Space wrap>
              {s.status === 'approved' && <ShareLink path={s.public_path} title={`${s.ref} sign-on`} />}
              {(d.can_manage || s.by === d.me) && <Button size="small" onClick={() => open(s)}>Edit</Button>}
              {d.can_manage && s.status !== 'approved' && <Button size="small" type="primary" onClick={() => status(s, 'approved')}>Approve</Button>}
            </Space> },
          ]} />
        <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 8 }}>{d.source} Changing an approved SWMS makes a new version that must be approved and signed again.</Paragraph>
      </Card>
      <Card style={card} title="Daily pre-task plans" extra={<Button icon={<PlusOutlined />} onClick={() => { pf.resetFields(); setPtOpen(true); }}>New pre-task plan</Button>}>
        {!pt || pt.error ? <Skeleton active /> : (
          <List dataSource={pt.items} locale={{ emptyText: 'No pre-task plans in the last 14 days' }} renderItem={(p) => (
            <List.Item><List.Item.Meta title={<Space wrap>{dayjs(p.day).format('D MMM')}<Text strong>{p.task}</Text>{p.swms && <Tag>{p.swms}</Tag>}</Space>}
              description={<span style={{ fontSize: 12 }}>Lead {p.lead}{p.area ? ` · ${p.area}` : ''} · hazards: {p.hazards} · controls: {p.controls} · briefed: {p.attendees.join(', ')}</span>} /></List.Item>)} />)}
      </Card>
      <Drawer open={!!edit} width={760} title={edit?.id ? `Edit ${edit.ref}` : 'New SWMS'} onClose={() => setEdit(null)} extra={<Button type="primary" onClick={save}>Save</Button>}>
        <Form form={f} layout="vertical">
          <Form.Item name="title" label="Work" rules={[{ required: true, min: 3 }]}><Input /></Form.Item>
          <Row gutter={12}><Col span={12}><Form.Item name="firm" label="Company"><Input /></Form.Item></Col><Col span={12}><Form.Item name="area" label="Area"><Input /></Form.Item></Col></Row>
          <Form.Item name="hrcw" label="High-risk construction work in this job"><Checkbox.Group style={{ display: 'grid', gap: 4 }} options={Object.entries(d.hrcw).map(([k, v]) => ({ value: k, label: v }))} /></Form.Item>
          <Text strong>Steps</Text>
          <Form.List name="steps">{(fields, { add, remove }) => (<>{fields.map((fl, i) => (
            <Card key={fl.key} size="small" title={`Step ${i + 1}`} style={{ marginBottom: 8 }} extra={fields.length > 1 && <MinusCircleOutlined onClick={() => remove(fl.name)} />}>
              <Form.Item name={[fl.name, 'step']} style={{ marginBottom: 6 }}><Input placeholder="What is done" /></Form.Item>
              <Form.Item name={[fl.name, 'hazards']} style={{ marginBottom: 6 }}><Input.TextArea rows={2} placeholder="Hazards" /></Form.Item>
              <Form.Item name={[fl.name, 'controls']} style={{ marginBottom: 6 }}><Input.TextArea rows={2} placeholder="Controls" /></Form.Item>
              <Form.Item name={[fl.name, 'who']} style={{ marginBottom: 0 }}><Input placeholder="Who is responsible" /></Form.Item>
            </Card>))}<Button icon={<PlusOutlined />} onClick={() => add({ step: '', hazards: '', controls: '', who: '' })}>Add step</Button></>)}</Form.List>
          <Form.Item name="ppe" label="PPE" style={{ marginTop: 12 }}><Input /></Form.Item>
          <Row gutter={12}><Col span={12}><Form.Item name="plant" label="Plant and equipment"><Input /></Form.Item></Col><Col span={12}><Form.Item name="permits" label="Permits"><Input /></Form.Item></Col></Row>
        </Form>
      </Drawer>
      <Modal open={!!view} title={view ? `${view.ref} signatures` : ''} footer={null} onCancel={() => setView(null)}>
        {view && <List size="small" dataSource={view.signatures} locale={{ emptyText: 'Nobody has signed yet' }} renderItem={(x) => <List.Item>{x.name}{x.firm ? ` (${x.firm})` : ''} · v{x.version} · {dayjs(x.at).format('D MMM HH:mm')}{x.language && x.language !== 'en' ? ` · ${x.language}` : ''}</List.Item>} />}
      </Modal>
      <Modal open={ptOpen} title="Pre-task plan (crew briefing before work)" onCancel={() => setPtOpen(false)} onOk={savePt} okText="Save" destroyOnClose width={640}>
        {pt && !pt.error && <Form form={pf} layout="vertical">
          <Form.Item name="task" label="Task today" rules={[{ required: true, min: 3 }]}><Input /></Form.Item>
          <Row gutter={12}><Col span={12}><Form.Item name="area" label="Area"><Input /></Form.Item></Col>
            <Col span={12}><Form.Item name="swms_id" label="SWMS"><Select allowClear options={pt.swms.map((s) => ({ value: s.id, label: s.label }))} /></Form.Item></Col></Row>
          <Form.Item name="hazards" label="Hazards today (what is different today?)" rules={[{ required: true, min: 3 }]}><Input.TextArea rows={2} /></Form.Item>
          <Form.Item name="controls" label="Controls" rules={[{ required: true, min: 3 }]}><Input.TextArea rows={2} /></Form.Item>
          <Form.Item name="attendees" label="Crew briefed" rules={[{ required: true }]}><Select mode="tags" options={pt.people.map((p) => ({ value: p.name, label: p.name }))} placeholder="Pick or type names" /></Form.Item>
        </Form>}
      </Modal>
    </>
  );
};

// ============================================================================ 3. LEGAL PACK
export const LegalPack = () => {
  const [d, load] = useLoad('/cn/legal');
  const [edit, setEdit] = useState(null);
  const [item, setItem] = useState(null);
  const [f] = Form.useForm();
  const [itf] = Form.useForm();
  if (!d) return <Skeleton active />;
  if (d.error) return <Alert type="warning" showIcon message={d.error} />;
  const save = async () => {
    const v = await vals(f); if (!v) return;
    const facts = { days: v.days, peak_workers: v.peak_workers, person_days: v.person_days, value: v.value, contractors: v.contractors, high_risk: v.high_risk, height: v.height,
      demolition: v.demolition, accommodation: v.accommodation, public_project: v.public_project };
    try { if (edit.id) await apiPut(`/cn/legal/${edit.id}`, { name: v.name, country: v.country, facts }); else await apiPost('/cn/legal', { name: v.name, country: v.country, facts }); setEdit(null); load(); } catch (x) { message.error(err(x)); }
  };
  const saveItem = async () => { const v = await vals(itf); if (!v) return; try { await apiPost(`/cn/legal/${item.pack}/items/${item.key}`, v); setItem(null); load(); } catch (x) { message.error(err(x)); } };
  return (
    <>
      <Alert style={{ marginBottom: 12 }} type="info" showIcon message="Legal documents per project and country" description={d.note} />
      <Card style={card} title="Projects" extra={d.can_manage && <Button type="primary" icon={<PlusOutlined />} onClick={() => { f.resetFields(); f.setFieldsValue({ country: 'uk', contractors: 1 }); setEdit({}); }}>Add project</Button>}>
        {d.packs.length === 0 && <Empty description="Add a project and choose its country" />}
        {d.packs.map((p) => (
          <Card key={p.id} size="small" style={card} title={<Space wrap><Text strong>{p.name}</Text><Tag>{p.country_name}</Tag></Space>}
            extra={<Space><Progress type="circle" size={36} percent={p.progress.needed ? Math.round((100 * p.progress.done) / p.progress.needed) : 100} />
              {d.can_manage && <Button size="small" onClick={() => { f.setFieldsValue({ name: p.name, country: p.country, ...p.facts }); setEdit(p); }}>Project facts</Button>}</Space>}>
            <Table size="small" rowKey="key" pagination={false} dataSource={p.items} scroll={{ x: 760 }}
              columns={[{ title: 'Requirement', render: (_, x) => <div style={{ opacity: x.applies ? 1 : 0.55 }}><Text strong>{x.title}</Text><div style={{ fontSize: 12, color: '#55697f' }}>{x.who} · {x.law}</div></div> },
                { title: 'Applies', width: 90, render: (_, x) => (x.applies ? <Tag color="blue">yes</Tag> : <Tag>no</Tag>) },
                { title: 'Status', width: 150, render: (_, x) => <Tag color={{ done: 'green', in_progress: 'gold', todo: x.applies ? 'red' : 'default', na: 'default' }[x.status]}>{d.statuses[x.status]}</Tag> },
                { title: 'Reference', render: (_, x) => <span style={{ fontSize: 12 }}>{x.ref || '-'}{x.by ? ` · ${x.by}` : ''}</span> },
                ...(d.can_manage ? [{ title: '', width: 80, render: (_, x) => <Button size="small" onClick={() => { itf.setFieldsValue({ status: x.status, ref: x.ref, note: x.note }); setItem({ pack: p.id, key: x.key, title: x.title }); }}>Update</Button> }] : [])]} />
          </Card>))}
      </Card>
      <Modal open={!!edit} title="Project facts" onCancel={() => setEdit(null)} onOk={save} okText="Save" destroyOnClose width={640}>
        <Form form={f} layout="vertical">
          <Row gutter={12}><Col span={14}><Form.Item name="name" label="Project" rules={[{ required: true, min: 2 }]}><Input /></Form.Item></Col>
            <Col span={10}><Form.Item name="country" label="Country"><Select options={Object.entries(d.countries).map(([k, v]) => ({ value: k, label: v }))} /></Form.Item></Col></Row>
          <Row gutter={12}>
            {[['days', 'Duration (days)'], ['peak_workers', 'Most workers at once'], ['person_days', 'Total person-days'], ['value', 'Contract value (local currency)'], ['contractors', 'Number of contractors']].map(([k, l]) => (
              <Col key={k} xs={12} md={8}><Form.Item name={k} label={l}><InputNumber min={0} style={{ width: '100%' }} /></Form.Item></Col>))}
          </Row>
          {[['high_risk', 'Includes high-risk construction work'], ['height', 'Work at height'], ['demolition', 'Demolition or refurbishment'], ['accommodation', 'Workers housed by the employer'], ['public_project', 'Public sector project']].map(([k, l]) => (
            <Form.Item key={k} name={k} valuePropName="checked" style={{ marginBottom: 4 }}><Checkbox>{l}</Checkbox></Form.Item>))}
        </Form>
      </Modal>
      <Modal open={!!item} title={item?.title} onCancel={() => setItem(null)} onOk={saveItem} okText="Save" destroyOnClose>
        <Form form={itf} layout="vertical">
          <Form.Item name="status" label="Status"><Radio.Group optionType="button" options={Object.entries(d.statuses).map(([k, v]) => ({ value: k, label: v }))} /></Form.Item>
          <Form.Item name="ref" label="Document reference / where it is kept"><Input /></Form.Item>
          <Form.Item name="note" label="Note"><Input /></Form.Item>
        </Form>
      </Modal>
    </>
  );
};

// ============================================================================ 4. DESIGN RISKS
export const DesignRisks = () => {
  const [d, load] = useLoad('/cn/design-risks');
  const [edit, setEdit] = useState(null);
  const [f] = Form.useForm();
  if (!d) return <Skeleton active />;
  if (d.error) return <Alert type="warning" showIcon message={d.error} />;
  const save = async () => { const v = await vals(f); if (!v) return; try { if (edit.id) await apiPut(`/cn/design-risks/${edit.id}`, v); else await apiPost('/cn/design-risks', v); setEdit(null); load(); } catch (x) { message.error(err(x)); } };
  const csv = async () => {
    try { const r = await api.get('/cn/design-risks', { params: { format: 'csv' }, responseType: 'blob' }); const u = URL.createObjectURL(r.data); const a = document.createElement('a'); a.href = u; a.download = 'design-risk-register.csv'; a.click(); URL.revokeObjectURL(u); } catch (x) { message.error(err(x)); }
  };
  return (
    <>
      <Row gutter={[12, 12]} style={{ marginBottom: 12 }}><Col xs={12}>{stat('Open design risks', d.stats.open)}</Col><Col xs={12}>{stat('Residual risks not yet passed on', d.stats.residual_not_passed, true)}</Col></Row>
      <Card style={card} title="Design risk register" extra={<Space>{<Button onClick={csv}>CSV</Button>}{d.can_manage && <Button type="primary" icon={<PlusOutlined />} onClick={() => { f.resetFields(); f.setFieldsValue({ phase: 'construction', status: 'open' }); setEdit({}); }}>Add</Button>}</Space>}>
        <Table size="small" rowKey="id" dataSource={d.items} pagination={{ pageSize: 15, hideOnSinglePage: true }} scroll={{ x: 860 }} locale={{ emptyText: <Empty description="No design risks recorded" /> }}
          columns={[{ title: 'Ref', dataIndex: 'ref', width: 80 }, { title: 'Element', render: (_, r) => <div><Text strong>{r.element}</Text><div style={{ fontSize: 12, color: '#55697f' }}>{r.discipline} · {r.phase_text}</div></div> },
            { title: 'Hazard', dataIndex: 'hazard' }, { title: 'Design action', render: (_, r) => <span>{r.eliminated ? <Tag color="green">eliminated</Tag> : null}{r.design_action}</span> },
            { title: 'For the contractor', dataIndex: 'info_for_contractor' }, { title: 'Status', render: (_, r) => <Space><Tag>{r.status}</Tag>{r.in_hs_file && <Tag color="blue">H&S file</Tag>}</Space> },
            ...(d.can_manage ? [{ title: '', render: (_, r) => <Button size="small" onClick={() => { f.setFieldsValue(r); setEdit(r); }}>Edit</Button> }] : [])]} />
        <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 8 }}>{d.note}</Paragraph>
      </Card>
      <Modal open={!!edit} title={edit?.id ? `Edit ${edit.ref}` : 'Design risk'} onCancel={() => setEdit(null)} onOk={save} okText="Save" destroyOnClose width={680}>
        <Form form={f} layout="vertical">
          <Row gutter={12}><Col span={12}><Form.Item name="element" label="Element / area" rules={[{ required: true, min: 2 }]}><Input /></Form.Item></Col>
            <Col span={6}><Form.Item name="discipline" label="Discipline"><Input /></Form.Item></Col>
            <Col span={6}><Form.Item name="phase" label="Phase"><Select options={Object.entries(d.phases).map(([k, v]) => ({ value: k, label: v }))} /></Form.Item></Col></Row>
          <Form.Item name="hazard" label="Hazard" rules={[{ required: true, min: 5 }]}><Input.TextArea rows={2} /></Form.Item>
          <Form.Item name="design_action" label="What the design does about it"><Input.TextArea rows={2} /></Form.Item>
          <Form.Item name="eliminated" valuePropName="checked"><Checkbox>Risk eliminated by design</Checkbox></Form.Item>
          <Form.Item name="residual" label="Remaining risk"><Input.TextArea rows={2} /></Form.Item>
          <Form.Item name="info_for_contractor" label="Information for the contractor / users / maintainers"><Input.TextArea rows={2} /></Form.Item>
          <Row gutter={12}><Col span={10}><Form.Item name="owner" label="Designer responsible"><Input /></Form.Item></Col>
            <Col span={8}><Form.Item name="status" label="Status"><Select options={Object.entries(d.statuses).map(([k, v]) => ({ value: k, label: v }))} /></Form.Item></Col>
            <Col span={6}><Form.Item name="in_hs_file" valuePropName="checked" label=" "><Checkbox>In H&S file</Checkbox></Form.Item></Col></Row>
        </Form>
      </Modal>
    </>
  );
};

// ============================================================================ 5. MENTAL HEALTH
const MOODS = [[1, 'Very bad'], [2, 'Bad'], [3, 'OK'], [4, 'Good'], [5, 'Very good']];
export const Wellbeing = () => {
  const [d, load] = useLoad('/cn/wellbeing');
  const [mood, setMood] = useState(null);
  const [concerns, setConcerns] = useState([]);
  const [wants, setWants] = useState(false);
  const [contact, setContact] = useState('');
  const [after, setAfter] = useState(null);
  const [sup, setSup] = useState(false);
  const [ra, setRa] = useState(false);
  const [sf] = Form.useForm();
  const [rf] = Form.useForm();
  if (!d) return <Skeleton active />;
  if (d.error) return <Alert type="warning" showIcon message={d.error} />;
  const crisis = d.crisis;
  const send = async () => {
    try { const r = await apiPost('/cn/wellbeing', { mood, concerns, wants_contact: wants, contact }); setAfter(r.data); load(); } catch (x) { message.error(err(x)); }
  };
  const saveSup = async () => { const v = await vals(sf); if (!v) return; try { await apiPost('/cn/peer-supporters', v); setSup(false); load(); } catch (x) { message.error(err(x)); } };
  const saveRa = async () => {
    const v = await vals(rf); if (!v) return;
    const ratings = {};
    Object.keys(d.psycho_hazards).forEach((k) => { if (v[`l_${k}`]) ratings[k] = { level: v[`l_${k}`], controls: v[`c_${k}`] || '' }; });
    try { await apiPost('/cn/psycho', { area: v.area, ratings }); setRa(false); load(); } catch (x) { message.error(err(x)); }
  };
  const crisisLine = crisis.fallback ? <span>Find a free helpline in your country at <a href="https://findahelpline.com" target="_blank" rel="noopener noreferrer">findahelpline.com</a></span>
    : <span>{crisis.name}: <a href={`tel:${crisis.number.replace(/\s/g, '')}`}><b>{crisis.number}</b></a></span>;
  return (
    <>
      <Alert style={{ marginBottom: 12 }} type="warning" showIcon message="If you or someone at work is in danger now, call the emergency number." description={<div>Free, confidential support: {crisisLine}</div>} />
      <Row gutter={[12, 12]}>
        <Col xs={24} lg={12}>
          <Card style={card} title="How are you today?">
            {d.checked_in_today || after ? (
              <div><Paragraph>Thank you for checking in.</Paragraph>{(after?.low) && <Alert type="info" showIcon message="Things seem hard today. You are not alone." description={<div>Talk to a peer supporter below, or {crisisLine}.</div>} />}</div>
            ) : (
              <Space direction="vertical" style={{ width: '100%' }}>
                <Radio.Group value={mood} onChange={(e) => setMood(e.target.value)} optionType="button" buttonStyle="solid" options={MOODS.map(([v, l]) => ({ value: v, label: l }))} />
                <Text type="secondary">Anything on your mind? (optional)</Text>
                <Checkbox.Group value={concerns} onChange={setConcerns} options={Object.entries(d.concerns).map(([k, v]) => ({ value: k, label: v }))} />
                <Checkbox checked={wants} onChange={(e) => setWants(e.target.checked)}>I would like someone to talk to me</Checkbox>
                {wants && <Input value={contact} onChange={(e) => setContact(e.target.value)} placeholder="Your name or phone so a peer supporter can reach you" />}
                <Button type="primary" disabled={!mood} onClick={send}>Send</Button>
                <Text type="secondary" style={{ fontSize: 12 }}>{d.privacy}</Text>
              </Space>)}
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card style={card} title="Peer supporters on site" extra={d.can_manage && <Button size="small" icon={<PlusOutlined />} onClick={() => { sf.resetFields(); setSup(true); }}>Add</Button>}>
            <List size="small" dataSource={d.supporters} locale={{ emptyText: 'No peer supporters named yet' }} renderItem={(s) => (
              <List.Item><List.Item.Meta title={s.name} description={`${s.site || ''}${s.languages ? ` · ${s.languages}` : ''}`} />{s.phone && <a href={`tel:${s.phone.replace(/\s/g, '')}`}>{s.phone}</a>}</List.Item>)} />
          </Card>
        </Col>
      </Row>
      {d.can_manage && d.trend && (
        <>
          <Card style={card} title="Requests to talk" size="small">
            <List size="small" dataSource={d.contact_requests} locale={{ emptyText: 'None' }} renderItem={(r) => (
              <List.Item actions={!r.handled ? [<Button key="h" size="small" onClick={() => apiPost(`/cn/wellbeing/${r.id}/handled`).then(load)}>Contacted</Button>] : [<Tag key="d" color="green">contacted</Tag>]}>
                {r.on} · {r.site || 'site not given'} · <b>{r.contact}</b></List.Item>)} />
          </Card>
          <Card style={card} title="Wellbeing by week (anonymous)">
            <div style={{ width: '100%', height: 220 }}>
              <ResponsiveContainer>
                <BarChart data={d.trend.filter((t) => !t.hidden).map((t) => ({ week: dayjs(t.week).format('D MMM'), mood: t.avg_mood, low: t.low_pct }))} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid stroke="#eef1f5" vertical={false} /><XAxis dataKey="week" tick={axis} /><YAxis domain={[0, 5]} tick={axis} />
                  <RTooltip formatter={(v, n, p) => (n === 'mood' ? [`${v} / 5 (${p.payload.low}% bad days)`, 'Average mood'] : [v, n])} />
                  <Bar dataKey="mood" fill="#2a78d6" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <Paragraph type="secondary" style={{ fontSize: 12 }}>{d.trend.filter((t) => t.hidden).length} week(s) hidden because fewer than 5 people checked in. {d.trend.filter((t) => !t.hidden && t.top_concerns?.length).map((t) => `${dayjs(t.week).format('D MMM')}: ${t.top_concerns.join(', ')}`).join(' · ')}</Paragraph>
          </Card>
          <Card style={card} title="Psychosocial risk assessments" extra={<Button size="small" icon={<PlusOutlined />} onClick={() => { rf.resetFields(); setRa(true); }}>New assessment</Button>}>
            <List size="small" dataSource={d.assessments} locale={{ emptyText: 'None yet' }} renderItem={(a) => (
              <List.Item><List.Item.Meta title={a.area} description={Object.entries(a.ratings).filter(([, v]) => v.level >= 2).map(([k, v]) => `${d.psycho_hazards[k].split(' (')[0]} (${v.level}): ${v.controls}`).join(' · ') || 'No high ratings'} />
                <Text type="secondary" style={{ fontSize: 12 }}>review {a.review_due}</Text></List.Item>)} />
          </Card>
        </>
      )}
      <Modal open={sup} title="Peer supporter" onCancel={() => setSup(false)} onOk={saveSup} okText="Save" destroyOnClose>
        <Form form={sf} layout="vertical"><Form.Item name="name" label="Name" rules={[{ required: true, min: 2 }]}><Input /></Form.Item>
          <Row gutter={12}><Col span={12}><Form.Item name="site" label="Site"><Input /></Form.Item></Col><Col span={12}><Form.Item name="phone" label="Phone"><Input /></Form.Item></Col></Row>
          <Form.Item name="languages" label="Languages"><Input /></Form.Item></Form>
      </Modal>
      <Drawer open={ra} width={680} title="Psychosocial risk assessment" onClose={() => setRa(false)} extra={<Button type="primary" onClick={saveRa}>Save</Button>}>
        <Form form={rf} layout="vertical">
          <Form.Item name="area" label="Work group / site" rules={[{ required: true, min: 2 }]}><Input /></Form.Item>
          {Object.entries(d.psycho_hazards).map(([k, v]) => (
            <Card key={k} size="small" style={{ marginBottom: 6 }}>
              <Text>{v}</Text>
              <Form.Item name={`l_${k}`} style={{ margin: '6px 0' }}><Radio.Group size="small" optionType="button" options={[{ value: 0, label: 'N/A' }, { value: 1, label: 'Low' }, { value: 2, label: 'Medium' }, { value: 3, label: 'High' }]} /></Form.Item>
              <Form.Item name={`c_${k}`} style={{ marginBottom: 0 }}><Input placeholder="Controls (needed for medium and high)" /></Form.Item>
            </Card>))}
        </Form>
      </Drawer>
    </>
  );
};

// ============================================================================ 6. FATIGUE
export const Fatigue = () => {
  const [d, load] = useLoad('/cn/fatigue');
  const [open, setOpen] = useState(false);
  const [f] = Form.useForm();
  if (!d) return <Skeleton active />;
  if (d.error) return <Alert type="warning" showIcon message={d.error} />;
  const save = async () => { const v = await vals(f); if (!v) return; try { await apiPut('/cn/settings4', { fatigue: v }); setOpen(false); load(); } catch (x) { message.error(err(x)); } };
  return (
    <>
      <Row gutter={[12, 12]} style={{ marginBottom: 12 }}><Col xs={12}>{stat('People over a limit', d.flagged, true)}</Col><Col xs={12}>{stat('People signed in (14 days)', d.people.length)}</Col></Row>
      <Card style={card} title="Fatigue from sign-in hours" extra={<Button onClick={() => { f.setFieldsValue(d.rules); setOpen(true); }}>Limits</Button>}>
        <Table size="small" rowKey="key" dataSource={d.people} pagination={{ pageSize: 20, hideOnSinglePage: true }} scroll={{ x: 760 }} locale={{ emptyText: 'No sign-ins in the last 14 days' }}
          columns={[{ title: 'Person', render: (_, p) => <div><Text strong>{p.name}</Text><div style={{ fontSize: 12, color: '#55697f' }}>{p.kind}{p.org ? ` · ${p.org}` : ''}</div></div> },
            { title: 'Last shift', dataIndex: 'last_shift_h', render: (v) => `${v} h` }, { title: 'Last 7 days', dataIndex: 'week_h', render: (v) => `${v} h` },
            { title: 'Days in a row', dataIndex: 'days_in_row' }, { title: 'Rest before shift', dataIndex: 'last_rest_h', render: (v) => (v == null ? '-' : `${v} h`) },
            { title: 'Flags', render: (_, p) => (p.flags.length ? p.flags.map((x) => <Tag key={x} color="orange" style={{ whiteSpace: 'normal' }}>{x}</Tag>) : <Tag color="green">OK</Tag>) }]} />
        <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 8 }}>{d.note}</Paragraph>
      </Card>
      <Modal open={open} title="Fatigue limits" onCancel={() => setOpen(false)} onOk={save} okText="Save" destroyOnClose>
        <Form form={f} layout="vertical"><Row gutter={12}>
          <Col span={12}><Form.Item name="max_shift_h" label="Longest shift (h)"><InputNumber min={6} max={16} style={{ width: '100%' }} /></Form.Item></Col>
          <Col span={12}><Form.Item name="max_week_h" label="Most hours in 7 days"><InputNumber min={30} max={84} style={{ width: '100%' }} /></Form.Item></Col>
          <Col span={12}><Form.Item name="max_days_in_row" label="Most days in a row"><InputNumber min={3} max={21} style={{ width: '100%' }} /></Form.Item></Col>
          <Col span={12}><Form.Item name="min_rest_h" label="Least rest between shifts (h)"><InputNumber min={6} max={14} style={{ width: '100%' }} /></Form.Item></Col>
        </Row></Form>
      </Modal>
    </>
  );
};

// ============================================================================ 7. WELFARE
export const Welfare = () => {
  const [d, load] = useLoad('/cn/welfare');
  const [addCamp, setAddCamp] = useState(false);
  const [insp, setInsp] = useState(null);
  const [ans, setAns] = useState({});
  const [rooms, setRooms] = useState([{ room: '', beds: null, area_m2: null }]);
  const [note, setNote] = useState('');
  const [issues, setIssues] = useState(null);
  const [site, setSite] = useState('');
  const [sAns, setSAns] = useState({});
  const [sNote, setSNote] = useState('');
  const [cf] = Form.useForm();
  if (!d) return <Skeleton active />;
  if (d.error) return <Alert type="warning" showIcon message={d.error} />;
  const saveCamp = async () => { const v = await vals(cf); if (!v) return; try { await apiPost('/cn/camps', v); setAddCamp(false); load(); } catch (x) { message.error(err(x)); } };
  const saveInsp = async () => {
    try {
      const r = await apiPost(`/cn/camps/${insp.id}/inspections`, { answers: ans, rooms: rooms.filter((x) => x.room), note });
      message[r.data.result === 'ok' ? 'success' : 'warning'](r.data.result === 'ok' ? 'Inspection saved' : 'Saved with problems: supervisors alerted'); setInsp(null); load();
    } catch (x) { setIssues(x?.data?.issues || x?.response?.data?.issues || null); message.error(err(x)); }
  };
  const saveSite = async () => { try { await apiPost('/cn/welfare/site-checks', { site, answers: sAns, note: sNote }); message.success('Saved'); setSAns({}); setSNote(''); load(); } catch (x) { message.error(err(x)); } };
  return (
    <>
      <Card style={card} title="Worker accommodation" extra={d.can_manage && <Button type="primary" icon={<PlusOutlined />} onClick={() => { cf.resetFields(); setAddCamp(true); }}>Add accommodation</Button>}>
        <List dataSource={d.camps} locale={{ emptyText: 'No accommodation recorded' }} renderItem={(c) => (
          <List.Item actions={[<Button key="i" size="small" type="primary" onClick={() => { setAns({}); setRooms([{ room: '', beds: null, area_m2: null }]); setNote(''); setIssues(null); setInsp(c); }}>Inspect</Button>]}>
            <List.Item.Meta title={<Space wrap>{c.name}{c.due && <Tag color="gold">inspection due</Tag>}{c.last && <Tag color={c.last.result === 'ok' ? 'green' : 'red'}>{c.last.result}</Tag>}</Space>}
              description={<span style={{ fontSize: 12 }}>{c.location}{c.capacity ? ` · ${c.capacity} beds` : ''}{c.last ? ` · last ${dayjs(c.last.at).format('D MMM')} by ${c.last.by}` : ''}{c.last?.issues?.length ? ` · ${c.last.issues.slice(0, 3).join('; ')}` : ''}</span>} />
          </List.Item>)} />
        <Paragraph type="secondary" style={{ fontSize: 12 }}>{d.camp_note} Current limits: {d.camp_rules.max_per_room} per room, {d.camp_rules.min_m2_per_person} m² per worker.</Paragraph>
      </Card>
      <Card style={card} title="Site welfare check">
        <Input value={site} onChange={(e) => setSite(e.target.value)} placeholder="Site" style={{ maxWidth: 280, marginBottom: 8 }} />
        {d.site_check.map((q) => <div key={q.key}><Checkbox checked={!!sAns[q.key]} onChange={(e) => setSAns({ ...sAns, [q.key]: e.target.checked })}>{q.text}</Checkbox></div>)}
        <Input.TextArea rows={2} value={sNote} onChange={(e) => setSNote(e.target.value)} placeholder="If anything is missing: what and what is being done" style={{ marginTop: 8 }} />
        <Button style={{ marginTop: 8 }} type="primary" disabled={site.trim().length < 2} onClick={saveSite}>Save check</Button>
        {d.site_checks.slice(0, 5).map((c) => <div key={c.id} style={{ fontSize: 12, marginTop: 4 }}><Tag color={c.result === 'ok' ? 'green' : 'red'}>{c.result}</Tag>{c.site} · {dayjs(c.at).format('D MMM HH:mm')} {c.by}{c.note ? ` · ${c.note}` : ''}</div>)}
      </Card>
      <Modal open={addCamp} title="Accommodation" onCancel={() => setAddCamp(false)} onOk={saveCamp} okText="Save" destroyOnClose>
        <Form form={cf} layout="vertical"><Form.Item name="name" label="Name" rules={[{ required: true, min: 2 }]}><Input /></Form.Item>
          <Row gutter={12}><Col span={12}><Form.Item name="location" label="Location"><Input /></Form.Item></Col><Col span={12}><Form.Item name="capacity" label="Beds"><InputNumber min={1} style={{ width: '100%' }} /></Form.Item></Col></Row>
          <Form.Item name="operator" label="Operator"><Input /></Form.Item></Form>
      </Modal>
      <Drawer open={!!insp} width={640} title={insp ? `Inspect ${insp.name}` : ''} onClose={() => setInsp(null)} extra={<Button type="primary" onClick={saveInsp}>Save</Button>}>
        {d.camp_check.map((q) => <div key={q.key} style={{ padding: '3px 0' }}><Checkbox checked={!!ans[q.key]} onChange={(e) => setAns({ ...ans, [q.key]: e.target.checked })}>{q.text}</Checkbox></div>)}
        <Title level={5} style={{ marginTop: 12 }}>Rooms checked</Title>
        {rooms.map((r, i) => (
          <Space key={i} style={{ marginBottom: 6 }} wrap>
            <Input value={r.room} onChange={(e) => setRooms(rooms.map((x, k) => (k === i ? { ...x, room: e.target.value } : x)))} placeholder="Room" style={{ width: 90 }} />
            <InputNumber value={r.beds} onChange={(v) => setRooms(rooms.map((x, k) => (k === i ? { ...x, beds: v } : x)))} placeholder="Workers" min={0} />
            <InputNumber value={r.area_m2} onChange={(v) => setRooms(rooms.map((x, k) => (k === i ? { ...x, area_m2: v } : x)))} placeholder="Floor m²" min={0} />
            {rooms.length > 1 && <MinusCircleOutlined onClick={() => setRooms(rooms.filter((_, k) => k !== i))} />}
          </Space>))}
        <div><Button size="small" icon={<PlusOutlined />} onClick={() => setRooms([...rooms, { room: '', beds: null, area_m2: null }])}>Add room</Button></div>
        {issues && <Alert style={{ marginTop: 10 }} type="error" showIcon message="Problems found" description={<ul style={{ paddingLeft: 18, margin: 0 }}>{issues.map((x) => <li key={x}>{x}</li>)}</ul>} />}
        <Input.TextArea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Actions for any problems (required if anything failed)" style={{ marginTop: 10 }} />
      </Drawer>
    </>
  );
};

// ============================================================================ 8. PLANT
export const Plant = () => (
  <>
    <Alert style={{ marginBottom: 12 }} type="info" showIcon message="Plant and people"
      description="Being struck by plant or vehicles is one of the main causes of construction deaths. Record near misses here, or connect a proximity / collision-avoidance system (dumpers, telehandlers, excavators, rollers, mobile cranes, forklifts). Daily pre-start checks are done from the equipment register QR tag." />
    <MiningProximity industry="construction" />
  </>
);

// ============================================================================ 9. FIRE WATCH
export const FireWatch = () => {
  const [d, load] = useLoad('/cn/fire-watch');
  const [, tick] = useState(0);
  const [start, setStart] = useState(false);
  const [close, setClose] = useState(null);
  const [ans, setAns] = useState({});
  const [f] = Form.useForm();
  useEffect(() => { const t = setInterval(() => tick((x) => x + 1), 15000); const r = setInterval(() => load(), 60000); return () => { clearInterval(t); clearInterval(r); }; }, [load]);
  if (!d) return <Skeleton active />;
  if (d.error) return <Alert type="warning" showIcon message={d.error} />;
  const begin = async () => { const v = await vals(f); if (!v) return; try { await apiPost('/cn/fire-watch', v); setStart(false); load(); } catch (x) { message.error(err(x)); } };
  const end = async (fire) => {
    try { await apiPost(`/cn/fire-watch/${close.id}/close`, fire ? { fire: true, note: 'Fire or smoke found during the watch' } : { answers: ans }); setClose(null); load(); } catch (x) { message.error(err(x)); }
  };
  const left = (x) => Math.max(0, Math.round((dayjs(x.ends_at).valueOf() - Date.now()) / 60000));
  const running = d.items.filter((x) => x.status === 'running');
  return (
    <>
      <Alert style={{ marginBottom: 12 }} type="info" showIcon message="Hot work fire watch" description={d.rule} />
      <Card style={card} title="Running fire watches" extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => { f.resetFields(); f.setFieldsValue({ minutes: d.minutes }); setStart(true); }}>Start fire watch</Button>}>
        <Row gutter={[12, 12]}>
          {running.length === 0 && <Col span={24}><Empty description="No fire watch running" /></Col>}
          {running.map((x) => (
            <Col key={x.id} xs={24} md={12} lg={8}>
              <Card size="small" style={{ borderRadius: 10, borderColor: x.state === 'overdue' ? '#d03b3b' : undefined }}>
                <Text strong>{x.location}</Text>{x.permit && <Tag style={{ marginLeft: 6 }}>{x.permit}</Tag>}
                <Title level={2} style={{ margin: '4px 0' }}>{left(x) > 0 ? `${left(x)} min` : 'Time up'}</Title>
                <Progress percent={Math.round(100 * (1 - left(x) / x.minutes))} showInfo={false} status={x.state === 'overdue' ? 'exception' : 'active'} />
                <Text type="secondary" style={{ fontSize: 12 }}>Watcher {x.watcher} · until {dayjs(x.ends_at).format('HH:mm')}</Text>
                <div style={{ marginTop: 8 }}><Space><Button size="small" type="primary" disabled={left(x) > 0} onClick={() => { setAns({}); setClose(x); }}>Final check</Button>
                  <Button size="small" danger onClick={() => { setClose(x); }}>Fire / smoke</Button></Space></div>
              </Card>
            </Col>))}
        </Row>
      </Card>
      <Card style={card} title="Last 7 days">
        <Table size="small" rowKey="id" dataSource={d.items.filter((x) => x.status !== 'running')} pagination={false} scroll={{ x: 560 }} locale={{ emptyText: 'None' }}
          columns={[{ title: 'Where', dataIndex: 'location' }, { title: 'Permit', dataIndex: 'permit' }, { title: 'Watcher', dataIndex: 'watcher' },
            { title: 'Result', render: (_, x) => <Tag color={x.status === 'fire' ? 'red' : 'green'}>{x.status === 'fire' ? 'fire / smoke' : 'closed'}</Tag> },
            { title: 'Closed', render: (_, x) => `${x.closed_at ? dayjs(x.closed_at).format('D MMM HH:mm') : ''} ${x.closed_by || ''}` }]} />
      </Card>
      <Modal open={start} title="Start fire watch" onCancel={() => setStart(false)} onOk={begin} okText="Start" destroyOnClose>
        <Form form={f} layout="vertical">
          <Form.Item name="location" label="Where" rules={[{ required: true, min: 2 }]}><Input /></Form.Item>
          <Form.Item name="watcher" label="Fire watcher" rules={[{ required: true, min: 2 }]}><Input /></Form.Item>
          <Row gutter={12}><Col span={14}><Form.Item name="permit_id" label="Hot work permit"><Select allowClear options={d.hot_permits.map((p) => ({ value: p.id, label: p.label }))} /></Form.Item></Col>
            <Col span={10}><Form.Item name="minutes" label="Minutes after hot work"><InputNumber min={d.minutes} max={300} style={{ width: '100%' }} /></Form.Item></Col></Row>
        </Form>
      </Modal>
      <Modal open={!!close} title={close ? `Fire watch ${close.location}` : ''} onCancel={() => setClose(null)} footer={[
        <Button key="f" danger onClick={() => end(true)}>Raise fire / smoke alert</Button>,
        <Button key="c" type="primary" disabled={!close || left(close) > 0 || d.end_check.some((q) => !ans[q.key])} onClick={() => end(false)}>Close watch</Button>]}>
        {close && left(close) > 0 && <Alert type="info" showIcon style={{ marginBottom: 8 }} message={`${left(close)} min left before the watch can be closed.`} />}
        {d.end_check.map((q) => <div key={q.key}><Checkbox checked={!!ans[q.key]} onChange={(e) => setAns({ ...ans, [q.key]: e.target.checked })}>{q.text}</Checkbox></div>)}
      </Modal>
    </>
  );
};

