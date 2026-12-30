// AI HSE project planner: list of projects, project details form, and the project itself (components/planner/ProjectView.js)
import React, { useCallback, useEffect, useState } from 'react';
import { Link, useHistory, useLocation } from 'react-router-dom';
import { Alert, Button, DatePicker, Form, Input, InputNumber, Modal, Popconfirm, Select, Skeleton, Tag, message } from 'antd';
import { CheckOutlined, DeleteOutlined, LockOutlined, PlusOutlined, ProjectOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { plannerService } from '../services/plannerService';
import { errorText } from '../services/siteSafetyService';
import { needParts } from '../services/replyShape';
import ProjectView from '../components/planner/ProjectView';
import './projectPlanner.css';

const INDUSTRIES = ['Construction', 'Oil and gas', 'Mining', 'Manufacturing', 'Chemical', 'Power and energy', 'Water and wastewater', 'Transport and logistics', 'Maritime and ports', 'Aviation', 'Healthcare', 'Agriculture', 'Telecom', 'Facilities management', 'Other'];

function Details({ open, initial, languages, onClose, onSaved }) {
  const [form] = Form.useForm();
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!open) return;
    form.resetFields();
    if (initial) form.setFieldsValue({ ...initial, dates: initial.start_date ? [dayjs(initial.start_date), initial.end_date ? dayjs(initial.end_date) : null] : null });
  }, [open, initial]); // eslint-disable-line
  const save = async () => {
    const { dates, ...v } = await form.validateFields();
    const body = { ...v, workforce: v.workforce ?? null, start_date: dates?.[0]?.format('YYYY-MM-DD') || null, end_date: dates?.[1]?.format('YYYY-MM-DD') || null };
    setBusy(true);
    try { onSaved(initial ? await plannerService.save(initial.id, body) : await plannerService.create(body)); } catch (e) { message.error(errorText(e)); }
    setBusy(false);
  };
  return (
    <Modal open={open} onCancel={onClose} onOk={save} confirmLoading={busy} okText={initial ? 'Save' : 'Create the project'} title={initial ? 'Project details' : 'New project'} width={680} destroyOnClose>
      <Form form={form} layout="vertical" initialValues={{ language: 'English' }}>
        <Form.Item name="name" label="Project name" rules={[{ required: true, min: 3, message: 'Give the project a name' }]}><Input maxLength={200} placeholder="Tank farm refurbishment, phase 2" /></Form.Item>
        <div className="hp-form">
          <Form.Item name="client" label="Client"><Input maxLength={200} /></Form.Item>
          <Form.Item name="industry" label="Industry"><Select allowClear showSearch options={INDUSTRIES.map((x) => ({ value: x, label: x }))} /></Form.Item>
          <Form.Item name="country" label="Country" extra="Used for the legal points to verify"><Input maxLength={80} /></Form.Item>
          <Form.Item name="location" label="Site or city"><Input maxLength={200} /></Form.Item>
          <Form.Item name="dates" label="Start and end"><DatePicker.RangePicker allowEmpty={[true, true]} style={{ width: '100%' }} /></Form.Item>
          <Form.Item name="workforce" label="Workers at the peak" extra="Used for the PPE quantities"><InputNumber min={1} max={100000} precision={0} style={{ width: '100%' }} /></Form.Item>
          <Form.Item name="project_type" label="Type of work"><Input maxLength={200} placeholder="Tank repair, road, high-rise, shutdown" /></Form.Item>
          <Form.Item name="language" label="Language of the plan and documents"><Select showSearch options={languages.map((x) => ({ value: x, label: x }))} /></Form.Item>
          <Form.Item name="currency" label="Currency for the PPE budget"><Input maxLength={10} placeholder="QAR" /></Form.Item>
        </div>
        <Form.Item name="standards" label="Client or company standards to follow"><Input maxLength={500} placeholder="Client HSE specification, company golden rules" /></Form.Item>
      </Form>
    </Modal>
  );
}

export default function ProjectPlannerPage() {
  const history = useHistory();
  const { search } = useLocation();
  const id = Number(new URLSearchParams(search).get('id')) || null;
  const [meta, setMeta] = useState(null);
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState('');
  const [form, setForm] = useState(null);           // { initial?, done }
  const loadMeta = useCallback(async () => {
    try { const m = await plannerService.meta(); needParts(m, 'kinds', 'sections', 'allowance', 'provider', 'languages', 'types', 'formats', 'company'); setMeta(m); } catch (e) { setErr(errorText(e, 'The planner could not be loaded.')); }
  }, []);
  const load = useCallback(async () => { try { const r = await plannerService.list(); setRows(Array.isArray(r) ? r : []); } catch (e) { setErr(errorText(e, 'The projects could not be loaded.')); } }, []);
  useEffect(() => { loadMeta(); }, [loadMeta]);
  useEffect(() => { if (!id) load(); }, [id, load]);
  const go = (n) => history.push(n ? `/project-planner?id=${n}` : '/project-planner');
  if (err) return <div className="hp-page"><Alert type="error" showIcon message={err} /></div>;
  if (!meta || (!id && !rows)) return <div className="hp-page"><Skeleton active paragraph={{ rows: 8 }} /></div>;
  const a = meta.allowance;
  const onCompany = (company) => setMeta((m) => ({ ...m, company }));
  const left = (k) => Math.max(0, a[k].limit - a[k].used);
  return (
    <div className="hp-page" data-testid="project-planner">
      {id ? <ProjectView key={id} id={id} meta={meta} refreshMeta={loadMeta} onCompany={onCompany} onBack={() => go(null)} onEdit={(p, setP) => setForm({ initial: p, done: setP })} /> : (
        <>
          <header className="hp-hero">
            <div><h1>HSE project planner</h1><p>Upload your scope of work. Get the HSE plan from mobilisation to close-out, PPE with quantities, and every document the project needs.</p>
              {meta.pro ? <Button type="primary" size="large" icon={<PlusOutlined />} onClick={() => setForm({ done: (p) => go(p.id) })}>New project</Button>
                : <Link to="/subscription"><Button type="primary" size="large" icon={<LockOutlined />}>Get the Pro plan</Button></Link>}</div>
            {meta.pro && <dl><div><dt>Plans left this month</dt><dd>{left('plan')} of {a.plan.limit}</dd></div><div><dt>Documents left</dt><dd>{left('document')} of {a.document.limit}</dd></div><div><dt>Questions left</dt><dd>{left('ask')} of {a.ask.limit}</dd></div><div><dt>AI in use</dt><dd>{meta.provider.name}</dd></div></dl>}
          </header>
          {!meta.pro && (
            <section className="hp-card" data-testid="planner-locked"><h2>Part of the Pro plan and higher</h2>
              <p>{rows.length ? 'Your earlier projects stay here to read and download. To plan and write again, choose the Pro plan or higher.' : 'With Pro you get, for every project:'}</p>
              <ul className="hp-ticks">{['The full HSE plan from your scope of work, with timeline, risks and controls', 'PPE with quantities and a budget at your prices', 'Any document in Word, PDF, Excel or PowerPoint, with your company details and logo', 'A Word-like editor, versions, and saving to Document management', `${meta.kinds.length - 1} ready document types, or describe your own`].map((x) => <li key={x}><CheckOutlined /> {x}</li>)}</ul></section>
          )}
          {rows.length === 0 ? (
            <ol className="hp-steps"><li><b>Tell us about the project</b>Name, place, dates and number of workers.</li><li><b>Add the scope</b>PDF, Word, Excel or your own words.</li><li><b>Get the plan</b>Phases, risks, PPE, permits, training and more. Change any line.</li><li><b>Get the documents</b>HSE plan, method statements, checklists, or any document you describe.</li></ol>
          ) : (
            <div className="hp-list">{rows.map((p) => (
              <article key={p.id}><button type="button" onClick={() => go(p.id)}><ProjectOutlined /><span><b>{p.name}</b><small>{[p.client, p.location, p.country].filter(Boolean).join(', ') || 'No client or place yet'}</small></span></button>
                <div>{p.job.status === 'working' ? <Tag color="blue">Writing the plan</Tag> : p.has_plan ? <Tag color="green">Plan ready</Tag> : <Tag>No plan yet</Tag>}<Tag>{p.document_count} document{p.document_count === 1 ? '' : 's'}</Tag>
                  <Popconfirm title="Delete this project, its files and its documents?" description="This cannot be undone." okText="Delete" okButtonProps={{ danger: true }} onConfirm={async () => { try { await plannerService.remove(p.id); load(); } catch (e) { message.error(errorText(e)); } }}><Button type="text" size="small" icon={<DeleteOutlined />} aria-label={`Delete ${p.name}`} /></Popconfirm></div></article>))}</div>
          )}
        </>
      )}
      <Details open={!!form} initial={form?.initial} languages={meta.languages} onClose={() => setForm(null)} onSaved={(p) => { const f = form; setForm(null); f.done(p); }} />
    </div>
  );
}
