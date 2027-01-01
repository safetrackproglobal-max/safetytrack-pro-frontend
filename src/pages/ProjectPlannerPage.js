// AI HSE project planner: list of projects, project details form, and the project itself (components/planner/ProjectView.js)
import React, { useCallback, useEffect, useState } from 'react';
import { Link, useHistory, useLocation } from 'react-router-dom';
import { Alert, Button, Checkbox, DatePicker, Form, Input, InputNumber, Modal, Popconfirm, Select, Skeleton, Table, Tabs, Tag, message } from 'antd';
import { AppstoreOutlined, CheckOutlined, DeleteOutlined, ImportOutlined, LockOutlined, PlusOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { plannerService } from '../services/plannerService';
import { errorText } from '../services/siteSafetyService';
import { needParts } from '../services/replyShape';
import { isOffline } from '../services/readyCheckService';
import { kept } from '../services/plannerOffline';
import { nice } from '../components/planner/planUtil';
import ProjectView from '../components/planner/ProjectView';
import { ImportProject } from '../components/planner/ImportProject';
import Portfolio from '../components/planner/Portfolio';
import Templates from '../components/planner/Templates';
import './projectPlanner.css';

const INDUSTRIES = ['Construction', 'Oil and gas', 'Mining', 'Manufacturing', 'Chemical', 'Power and energy', 'Water and wastewater', 'Transport and logistics', 'Maritime and ports', 'Aviation', 'Healthcare', 'Agriculture', 'Telecom', 'Facilities management', 'Other'];

const STATE = { draft: ['default', 'No plan yet'], review: ['orange', 'Plan to review'], ready: ['cyan', 'Ready to start'], active: ['blue', 'Running'], closed: ['green', 'Closed'] };

function Details({ open, initial, languages, places, onClose, onSaved }) {
  const [form] = Form.useForm();
  const [busy, setBusy] = useState(false);
  const [found, setFound] = useState([]);
  const [use, setUse] = useState([]);
  const about = [Form.useWatch('name', form), Form.useWatch('project_type', form), Form.useWatch('industry', form)].filter(Boolean).join(' ');
  useEffect(() => {
    if (!open || initial || about.length < 4) { setFound([]); return undefined; }
    let on = true;
    const t = setTimeout(() => plannerService.lessons(about).then((r) => on && setFound(Array.isArray(r) ? r.slice(0, 6) : [])).catch(() => {}), 500);
    return () => { on = false; clearTimeout(t); };
  }, [open, initial, about]);
  useEffect(() => {
    if (!open) return;
    form.resetFields(); setUse([]);
    if (initial) form.setFieldsValue({ ...initial, place_key: initial.place_key || '', dates: initial.start_date ? [dayjs(initial.start_date), initial.end_date ? dayjs(initial.end_date) : null] : null });
  }, [open, initial]); // eslint-disable-line
  const save = async () => {
    const got = await form.validateFields().catch(() => null);
    if (!got) return;
    const { dates, ...v } = got;
    const body = { ...v, workforce: v.workforce ?? null, start_date: dates?.[0]?.format('YYYY-MM-DD') || null, end_date: dates?.[1]?.format('YYYY-MM-DD') || null };
    if (!initial && use.length) body.lessons_used = use.map(({ text, project }) => ({ text, project }));
    setBusy(true);
    try { onSaved(initial ? await plannerService.save(initial.id, body) : await plannerService.create(body)); } catch (e) { message.error(errorText(e)); }
    setBusy(false);
  };
  return (
    <Modal open={open} onCancel={onClose} onOk={save} confirmLoading={busy} okText={initial ? 'Save' : 'Create the project'} title={initial ? 'Project details' : 'New project'} width={680} destroyOnClose>
      <Form form={form} layout="vertical" initialValues={{ language: 'English', place_key: '' }}>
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
          {places.length > 0 && <Form.Item name="place_key" label="Weather and ground warnings from" extra="A place of Flood planning or Satellite monitoring"><Select options={[{ value: '', label: 'Find it from the site name' }, ...places.map((x) => ({ value: x.key, label: x.name })), { value: 'none', label: 'No warnings' }]} /></Form.Item>}
          <Form.Item name="currency" label="Currency for the PPE budget"><Input maxLength={10} placeholder="QAR" /></Form.Item>
        </div>
        <Form.Item name="standards" label="Client or company standards to follow"><Input maxLength={500} placeholder="Client HSE specification, company golden rules" /></Form.Item>
        {found.length > 0 && <section data-testid="planner-form-lessons"><span className="hp-label">Lessons from your earlier projects. Tick what matters for this one.</span>
          {found.map((x) => <div key={x.text} className="hp-lesson"><Checkbox checked={use.some((y) => y.text === x.text)} onChange={(e) => setUse(e.target.checked ? [...use, x] : use.filter((y) => y.text !== x.text))}>{x.text}</Checkbox><small>{x.project}</small></div>)}</section>}
      </Form>
    </Modal>
  );
}

export default function ProjectPlannerPage() {
  const history = useHistory();
  const { search } = useLocation();
  const id = Number(new URLSearchParams(search).get('id')) || null;
  const view = new URLSearchParams(search).get('view') === 'overview' ? 'overview' : 'list';
  const [meta, setMeta] = useState(null);
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState('');
  const [form, setForm] = useState(null);           // { initial?, done }
  const [state, setState] = useState('all');
  const [bring, setBring] = useState(new URLSearchParams(search).get('import') === '1');
  const [ready, setReady] = useState(new URLSearchParams(search).get('template') === '1');
  const loadMeta = useCallback(async () => {
    try { const m = await plannerService.meta(); needParts(m, 'kinds', 'sections', 'allowance', 'provider', 'languages', 'types', 'formats', 'company'); setMeta(m); } catch (e) {
      const copy = isOffline(e) && id ? await kept(id) : null;
      if (copy?.meta) setMeta(copy.meta); else setErr(errorText(e, 'The planner could not be loaded.'));
    }
  }, [id]);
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
              {meta.pro ? <><Button type="primary" size="large" icon={<PlusOutlined />} onClick={() => setForm({ done: (p) => go(p.id) })}>New project</Button><Button size="large" ghost icon={<ImportOutlined />} style={{ marginInlineStart: 10 }} onClick={() => setBring(true)}>Import a project</Button><Button size="large" ghost icon={<AppstoreOutlined />} style={{ marginInlineStart: 10 }} onClick={() => setReady(true)}>Start from a template</Button></>
                : <Link to="/subscription"><Button type="primary" size="large" icon={<LockOutlined />}>Get the Pro plan</Button></Link>}</div>
            {meta.pro && <dl><div><dt>Plans left this month</dt><dd>{left('plan')} of {a.plan.limit}</dd></div><div><dt>Documents left</dt><dd>{left('document')} of {a.document.limit}</dd></div><div><dt>Questions left</dt><dd>{left('ask')} of {a.ask.limit}</dd></div><div><dt>Plan without AI</dt><dd>No limit</dd></div></dl>}
          </header>
          {!meta.pro && (
            <section className="hp-card" data-testid="planner-locked"><h2>Part of the Pro plan and higher</h2>
              <p>{rows.length ? 'Your earlier projects stay here to read and download. To plan and write again, choose the Pro plan or higher.' : 'With Pro you get, for every project:'}</p>
              <ul className="hp-ticks">{['The full HSE plan from your scope of work, with timeline, risks and controls', 'PPE with quantities and a budget at your prices', 'Any document in Word, PDF, Excel or PowerPoint, with your company details and logo', 'A Word-like editor, versions, and saving to Document management', `${meta.kinds.length - 1} ready document types, or describe your own`].map((x) => <li key={x}><CheckOutlined /> {x}</li>)}</ul></section>
          )}
          {rows.length > 0 && <Tabs activeKey={view} onChange={(k) => history.push(k === 'overview' ? '/project-planner?view=overview' : '/project-planner')} items={[{ key: 'list', label: `Projects (${rows.length})` }, { key: 'overview', label: 'Overview of all' }]} />}
          {rows.length > 0 && view === 'overview' ? <Portfolio onNew={meta.pro ? () => setForm({ done: (p) => go(p.id) }) : null} /> : rows.length === 0 ? (
            <ol className="hp-steps"><li><b>Tell us about the project</b>Name, place, dates and number of workers.</li><li><b>Add the scope</b>PDF, Word, PowerPoint, Excel or your own words. Or import the whole project at once, or start from a template.</li><li><b>Get the plan</b>Phases, risks, PPE, permits, training and more, written with AI or by you. Change any line.</li><li><b>Get the documents</b>HSE plan, method statements, checklists, or any document you describe.</li></ol>
          ) : (
            <section className="hp-sec" data-testid="planner-list"><div className="hp-sec-head"><h3>Your projects ({rows.length})</h3><Select value={state} onChange={setState} style={{ width: 170 }} aria-label="Which projects" options={[{ value: 'all', label: 'All projects' }, ...Object.entries(STATE).map(([value, [, label]]) => ({ value, label }))]} /></div>
              <Table rowKey="id" className="hp-projects" dataSource={rows.filter((p) => state === 'all' || p.state === state)} pagination={{ pageSize: 25, hideOnSinglePage: true }} scroll={{ x: 1080 }} columns={[
                { title: 'Project', width: 250, sorter: (x, y) => x.name.localeCompare(y.name), render: (_, p) => <><button type="button" className="hp-linkish" onClick={() => go(p.id)}><b>{p.name}</b></button>{p.client && <small>{p.client}</small>}</> },
                { title: 'Site', width: 130, render: (_, p) => p.location || '' }, { title: 'Country', width: 100, dataIndex: 'country' },
                { title: 'Status', width: 130, render: (_, p) => (p.job.status === 'working' ? <Tag color="blue">Writing the plan</Tag> : <Tag color={(STATE[p.state] || STATE.draft)[0]}>{(STATE[p.state] || STATE.draft)[1]}</Tag>) },
                { title: 'Progress', width: 150, sorter: (x, y) => (x.actual ?? -1) - (y.actual ?? -1), render: (_, p) => (p.actual === null || p.actual === undefined ? <span className="hp-dim">Not started</span> : <><b>{p.actual}%</b> <small style={{ display: 'inline' }}>{p.planned}% planned</small><i className="hp-meter" aria-hidden="true"><em style={{ width: `${p.actual}%` }} /><u style={{ insetInlineStart: `${p.planned}%` }} /></i></>) },
                { title: 'Days to go', width: 100, sorter: (x, y) => (x.days_to_go ?? 1e6) - (y.days_to_go ?? 1e6), render: (_, p) => (p.days_to_go === null || p.days_to_go === undefined ? '' : p.days_to_go < 0 ? <Tag color="red">{-p.days_to_go} over</Tag> : p.days_to_go) },
                { title: 'High risks', width: 90, render: (_, p) => (p.high_risks === null || p.high_risks === undefined ? '' : p.high_risks ? <Tag color="red">{p.high_risks} open</Tag> : 'None') }, { title: 'Marked blocked', width: 90, render: (_, p) => (p.blocked === null || p.blocked === undefined ? '' : p.blocked ? <Link to={`/project-planner?id=${p.id}&tab=site&show=blocked`}><Tag color="red">{p.blocked}</Tag></Link> : 'None') },
                { title: 'Last change', width: 110, sorter: (x, y) => String(x.updated_at).localeCompare(String(y.updated_at)), render: (_, p) => nice(p.updated_at) },
                { title: '', width: 46, render: (_, p) => <Popconfirm title="Delete this project, its files and its documents?" description="This cannot be undone." okText="Delete" okButtonProps={{ danger: true }} onConfirm={async () => { try { await plannerService.remove(p.id); load(); } catch (e) { message.error(errorText(e), 7); } }}><Button type="text" size="small" icon={<DeleteOutlined />} aria-label={`Delete ${p.name}`} /></Popconfirm> }]} /></section>
          )}
        </>
      )}
      <ImportProject open={bring && !id && meta.pro} maxFiles={meta.max_files} onClose={() => setBring(false)} onDone={(n, file) => { setBring(false); loadMeta(); history.push(`/project-planner?id=${n}${file ? `&tab=site&bring=${file}` : ''}`); }} />
      <Templates open={ready && !id && meta.pro} onClose={() => setReady(false)} onDone={(n) => { setReady(false); go(n); }} />
      <Details open={!!form} initial={form?.initial} languages={meta.languages} places={meta.places || []} onClose={() => setForm(null)} onSaved={(p) => { const f = form; setForm(null); f.done(p); }} />
    </div>
  );
}
