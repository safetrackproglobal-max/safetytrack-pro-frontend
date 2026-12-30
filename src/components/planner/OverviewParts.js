// Blocks of the planner overview: start without AI, text of the summary, targets, client requirements, document register, lessons, review and reviewers.
import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Button, Checkbox, Form, Input, InputNumber, Modal, Select, Space, Table, Tag, message } from 'antd';
import { DeleteOutlined, EditOutlined, PlusOutlined, SearchOutlined } from '@ant-design/icons';
import { Link } from 'react-router-dom';
import { plannerService } from '../../services/plannerService';
import { errorText } from '../../services/siteSafetyService';
import { nice, when } from './planUtil';

const useRun = (onProject) => {
  const [busy, setBusy] = useState(false);
  const run = async (fn, ok) => { setBusy(true); try { onProject(await fn()); if (ok) message.success(ok); return true; } catch (e) { message.error(errorText(e), 8); return false; } finally { setBusy(false); } };
  return [busy, run];
};

export function OwnPlan({ p, pro, onProject }) {
  const [busy, run] = useRun(onProject);
  return (
    <section className="hp-card" data-testid="planner-own"><h3>Or start without AI</h3><p>Fill in the plan yourself. Every table, the PPE quantities, the daily work, the reports and the audit trail work the same way. The AI is only used when you ask for it.</p>
      <Space wrap><Button disabled={!pro || busy} onClick={() => run(() => plannerService.ownPlan(p.id, 'starter'), 'The general frame is ready to change')}>Start from a general frame</Button><Button disabled={!pro || busy} onClick={() => run(() => plannerService.ownPlan(p.id, 'empty'), 'Empty plan ready')}>Start empty</Button></Space>
      <p className="hp-dim">The general frame has common phases, risks, permits and PPE. Change every line to fit your site.</p></section>
  );
}

export function EditAbout({ open, onClose, p, onProject }) {
  const [form] = Form.useForm(); const [busy, run] = useRun(onProject);
  useEffect(() => { if (open) form.setFieldsValue({ summary: p.plan.summary, key_risks: p.plan.key_risks.join('\n'), assumptions: p.plan.assumptions.join('\n'), reason: '' }); }, [open]); // eslint-disable-line
  const lines = (t) => String(t || '').split('\n').map((x) => x.trim()).filter(Boolean);
  const ok = async () => { const v = await form.validateFields().catch(() => null); if (!v) return; if (await run(() => plannerService.saveSection(p.id, 'about', { summary: v.summary || '', key_risks: lines(v.key_risks), assumptions: lines(v.assumptions), reason: v.reason }), 'Saved')) onClose(); };
  return (
    <Modal open={open} title="Change the summary" okText="Save" confirmLoading={busy} onCancel={onClose} onOk={ok} width={680} forceRender><Form form={form} layout="vertical">
      <Form.Item name="summary" label="Summary"><Input.TextArea autoSize={{ minRows: 3, maxRows: 10 }} maxLength={3000} /></Form.Item>
      <Form.Item name="key_risks" label="What could kill or seriously injure someone (one per line)"><Input.TextArea autoSize={{ minRows: 3, maxRows: 10 }} /></Form.Item>
      <Form.Item name="assumptions" label="Assumptions (one per line)"><Input.TextArea autoSize={{ minRows: 3, maxRows: 10 }} /></Form.Item>
      <Form.Item name="reason" label="Reason for this change (optional)"><Input maxLength={300} /></Form.Item></Form></Modal>
  );
}

const MARK = { ok: ['green', 'On target'], off: ['red', 'Off target'], none: ['default', 'No target or no records'] };
export function Objectives({ p, site, meta, onProject, onSaved }) {
  const [rows, setRows] = useState(null); const [busy, run] = useRun(onProject);
  const live = site?.started_on ? site.objectives || [] : null;
  const info = Object.fromEntries((meta.objectives || []).map((o) => [o.key, o]));
  const list = live || (p.objectives || []).map((o) => ({ ...(info[o.key] || {}), ...o, value: undefined, basis: info[o.key]?.source || 'Filled in by hand', state: 'none' }));
  const left = (meta.objectives || []).filter((o) => !(rows || []).some((r) => r.key === o.key));
  const put = (i, v) => setRows(rows.map((r, n) => (n === i ? { ...r, ...v } : r)));
  const num = (v, unit) => `${Number(v).toLocaleString(undefined, { maximumFractionDigits: 2 })}${unit === '%' ? '%' : unit ? ` ${unit}` : ''}`;
  const save = async () => { if (await run(() => plannerService.objectives(p.id, rows.map(({ key, target, label, unit, better, value }) => (info[key] ? { key, target } : { key, label, unit, better, target, value }))), 'Targets saved')) { setRows(null); onSaved(); } };
  return (
    <section className="hp-card" data-testid="planner-objectives"><div className="hp-sec-head"><div><h3>HSE targets</h3><p>{live ? 'Results come from the records of this project.' : 'Results appear when the project has started.'}</p></div><Button icon={<EditOutlined />} onClick={() => setRows((p.objectives || []).map((o) => ({ ...o })))}>Change targets</Button></div>
      <Table rowKey="key" size="small" pagination={false} dataSource={list} scroll={{ x: 640 }} columns={[{ title: 'Measure', dataIndex: 'label', width: 240 }, { title: 'Target', width: 110, render: (_, o) => (o.target === null || o.target === undefined ? 'None set' : `${o.better === 'down' ? 'at most' : 'at least'} ${num(o.target, o.unit)}`) },
        { title: 'Result', width: 100, render: (_, o) => (o.value === null || o.value === undefined ? <span className="hp-dim">Not recorded</span> : <b>{num(o.value, o.unit)}</b>) }, { title: 'State', width: 150, render: (_, o) => <Tag color={MARK[o.state]?.[0]}>{MARK[o.state]?.[1]}</Tag> }, { title: 'Where it comes from', dataIndex: 'basis', width: 220 }]} />
      <Modal open={!!rows} title="HSE targets" okText="Save" confirmLoading={busy} onCancel={() => setRows(null)} onOk={save} width={720}>
        {(rows || []).map((r, i) => <div key={r.key || i} className="hp-goal">{info[r.key] ? <div><b>{info[r.key].label}</b><small>{info[r.key].source}</small></div> : <div><Input value={r.label} maxLength={160} placeholder="Your own measure" aria-label="Measure" onChange={(e) => put(i, { label: e.target.value })} />
          <div className="hp-daybar" style={{ margin: '6px 0 0' }}><Input value={r.unit} maxLength={20} placeholder="Unit" aria-label="Unit" style={{ width: 80 }} onChange={(e) => put(i, { unit: e.target.value })} /><Select value={r.better || 'up'} aria-label="Which is better" style={{ width: 140 }} onChange={(better) => put(i, { better })} options={[{ value: 'up', label: 'More is better' }, { value: 'down', label: 'Less is better' }]} /><InputNumber min={0} value={r.value} placeholder="Result" aria-label="Result" onChange={(value) => put(i, { value })} /></div></div>}
          <InputNumber min={0} value={r.target} placeholder="Target" aria-label={`Target: ${info[r.key]?.label || r.label || 'own measure'}`} addonAfter={info[r.key]?.unit || undefined} onChange={(target) => put(i, { target })} style={{ width: 130 }} /><Button type="text" icon={<DeleteOutlined />} aria-label="Remove this target" onClick={() => setRows(rows.filter((_, n) => n !== i))} /></div>)}
        <Space wrap style={{ marginTop: 10 }}>{left.length > 0 && <Select value={null} placeholder="Add a measure" style={{ width: 300, maxWidth: '100%' }} aria-label="Add a measure" onChange={(key) => setRows([...rows, { key, target: info[key].usual }])} options={left.map((o) => ({ value: o.key, label: o.label }))} />}<Button icon={<PlusOutlined />} onClick={() => setRows([...rows, { key: `new${rows.length}${Date.now()}`, label: '', unit: '', better: 'up', target: null, value: null }])}>Your own measure</Button></Space>
        <p className="hp-dim">Injury rates need the hours in the daily log. With few hours one case changes the rate a lot, so read them together with the number of cases.</p>
      </Modal></section>
  );
}

const MET = { open: ['default', 'To decide'], met: ['green', 'Met'], gap: ['red', 'Not met'] }; const COVER = { yes: ['green', 'Covered in the plan'], partly: ['orange', 'Partly covered'], no: ['red', 'Not in the plan'] };
export function ClientRules({ p, pro, onProject }) {
  const cr = p.client_rules || { items: [] }; const [busy, run] = useRun(onProject); const [edit, setEdit] = useState(null); const [url, setUrl] = useState(cr.spec_url || '');
  useEffect(() => { setUrl(cr.spec_url || ''); }, [cr.spec_url]);
  const put = (items, ok, link = cr.spec_url || '') => run(() => plannerService.clientRules(p.id, { items, spec_url: link }), ok);
  const working = p.messages.some((m) => m.job.status === 'working');
  const ask = (mode) => run(() => plannerService.readRules(p.id, mode), mode === 'find' ? 'The planner reads your scope files. The list fills in about a minute.' : 'The planner checks the plan. Results appear in about a minute.');
  const saveOne = async () => { const items = edit.id ? cr.items.map((x) => (x.id === edit.id ? edit : x)) : [...cr.items, edit]; if (await put(items, 'Saved')) setEdit(null); };
  return (
    <section className="hp-card" data-testid="planner-rules"><h3>What the client requires ({cr.items.length})</h3>
      <p>Upload the client's HSE specification with your scope files, or type the requirements. You decide what is met. The planner can compare the plan with the list.</p>
      <Space wrap style={{ marginBottom: 10 }}><Button icon={<PlusOutlined />} onClick={() => setEdit({ text: '', source: '', status: 'open', note: '' })}>Add a requirement</Button><Button icon={<SearchOutlined />} disabled={!pro || working || busy} onClick={() => ask('find')}>Find them in my files</Button><Button disabled={!pro || working || busy || !cr.items.length || !p.plan} onClick={() => ask('check')}>Check the plan against them</Button></Space>
      <p className="hp-dim">Finding and checking use one of your monthly questions each. The AI can miss a requirement, so compare with the original.{cr.checked_at ? ` Last check: ${when(cr.checked_at)}.` : ''}</p>
      {cr.items.map((x) => <div key={x.id} className="hp-rec"><div>{x.text}<small>{[x.source, x.note].filter(Boolean).join('. ')}{x.ai && <> <Tag color={COVER[x.ai.covered][0]}>AI check: {COVER[x.ai.covered][1]}</Tag>{x.ai.gap || x.ai.where}</>}</small></div>
        <Select size="small" value={x.status} style={{ width: 106 }} aria-label={`State: ${x.text}`} onChange={(status) => put(cr.items.map((y) => (y.id === x.id ? { ...y, status } : y)))} options={Object.entries(MET).map(([value, [, label]]) => ({ value, label }))} /><Button size="small" type="text" icon={<EditOutlined />} aria-label={`Change: ${x.text}`} onClick={() => setEdit({ ...x })} /></div>)}
      <label className="hp-label" htmlFor="hp-spec">Link to the client's specification</label><Space.Compact style={{ width: '100%', maxWidth: 620 }}><Input id="hp-spec" value={url} maxLength={500} placeholder="https://" onChange={(e) => setUrl(e.target.value)} /><Button disabled={url === (cr.spec_url || '')} loading={busy} onClick={() => put(cr.items, 'Link saved', url.trim())}>Save</Button></Space.Compact>
      {cr.spec_url && <p><a href={cr.spec_url} target="_blank" rel="noopener noreferrer nofollow">Open the client's specification</a></p>}
      <Modal open={!!edit} title="Client requirement" okText="Save" confirmLoading={busy} okButtonProps={{ disabled: !edit?.text.trim() }} onCancel={() => setEdit(null)} onOk={saveOne}>{edit && <>
        <label className="hp-label" htmlFor="hp-r1">Requirement</label><Input.TextArea id="hp-r1" value={edit.text} maxLength={600} autoSize={{ minRows: 2, maxRows: 8 }} onChange={(e) => setEdit({ ...edit, text: e.target.value })} /><label className="hp-label" htmlFor="hp-r2">Where it is written</label><Input id="hp-r2" value={edit.source} maxLength={200} onChange={(e) => setEdit({ ...edit, source: e.target.value })} placeholder="Document and page" />
        <label className="hp-label" htmlFor="hp-r3">Note</label><Input id="hp-r3" value={edit.note} maxLength={500} onChange={(e) => setEdit({ ...edit, note: e.target.value })} />{edit.id && <Button danger type="link" style={{ paddingInlineStart: 0, marginTop: 10 }} onClick={async () => { if (await put(cr.items.filter((x) => x.id !== edit.id), 'Removed')) setEdit(null); }}>Remove this requirement</Button>}</>}</Modal></section>
  );
}

const PART = [['Project HSE plan', ['hse_plan']], ['Method statements', ['method_statement', 'swms']], ['Risk assessments', ['risk_assessment', 'jsa', 'coshh']], ['Permit to work plan', ['permit_plan']], ['Close-out report', ['closeout']]];
const docState = (d) => (d.job?.status === 'working' ? ['blue', 'Being written'] : ['published', 'effective'].includes(d.dm_status) ? ['green', 'Published'] : d.dm_status === 'approved' ? ['green', 'Approved'] : d.reviewed_by ? ['green', 'Reviewed'] : ['orange', 'Draft']);
export function Register({ p, openDoc, toDocs }) {
  const rows = PART.map(([label, kinds]) => ({ label, docs: p.documents.filter((d) => kinds.includes(d.kind)) }));
  const known = PART.flatMap((x) => x[1]); const other = p.documents.filter((d) => !known.includes(d.kind)).length;
  return (
    <section className="hp-card" data-testid="planner-register"><div className="hp-sec-head"><h3>Document register</h3><Button onClick={toDocs}>All documents ({p.documents.length})</Button></div>
      {rows.map((r) => <div key={r.label} className="hp-reg"><b>{r.label}</b><div>{r.docs.length ? r.docs.map((d) => { const [c, l] = docState(d); return <button type="button" key={d.id} className="hp-linkish" onClick={() => openDoc(d.id)}>{d.title}, version {d.version} <Tag color={c}>{l}</Tag></button>; }) : <span className="hp-dim">Not written yet</span>}</div></div>)}
      {other > 0 && <p className="hp-dim">{other} other document{other === 1 ? '' : 's'} in the Documents tab. "Published" is read from Document management.</p>}</section>
  );
}

export function LessonsUsed({ p, onProject, locked }) {
  const [found, setFound] = useState([]); const [busy, run] = useRun(onProject); const used = useMemo(() => p.lessons_used || [], [p.lessons_used]);
  useEffect(() => { let on = true; plannerService.lessons([p.name, p.project_type, p.industry].filter(Boolean).join(' '), p.id).then((r) => on && setFound(Array.isArray(r) ? r : [])).catch(() => {}); return () => { on = false; }; }, [p.id, p.name, p.project_type, p.industry]);
  if (!found.length && !used.length) return null;
  const has = (x) => used.some((y) => y.text === x.text); const save = (v) => run(() => plannerService.save(p.id, { lessons_used: v.map(({ text, project }) => ({ text, project })) }));
  const list = [...used.filter((x) => !found.some((y) => y.text === x.text)), ...found];
  return (
    <section className="hp-card" data-testid="planner-old-lessons"><h3>Lessons from your earlier projects</h3><p>Written by your own company when it closed other projects. Tick what matters here: the planner uses it in the plan and the documents.</p>
      {list.slice(0, 12).map((x) => <div key={x.text} className="hp-lesson"><Checkbox checked={has(x)} disabled={busy || locked} onChange={(e) => save(e.target.checked ? [...used, x] : used.filter((y) => y.text !== x.text))}>{x.text}</Checkbox><small>{x.project}</small></div>)}</section>
  );
}

export function ReviewDialog({ open, onClose, p, meta, onProject }) {
  const [form] = Form.useForm(); const [busy, run] = useRun(onProject);
  useEffect(() => { if (open) { form.resetFields(); form.setFieldsValue({ role: meta.my_role }); } }, [open]); // eslint-disable-line
  const certs = meta.certificates || [];
  const ok = async () => { const v = await form.validateFields().catch(() => null); if (!v) return; if (await run(() => plannerService.review(p.id, { reviewed: true, confirm: true, role: v.role, qualification: v.qualification?.[0] || '', version: p.plan_version }), 'Your review is recorded')) onClose(); };
  return (
    <Modal open={open} title={`Review plan version ${p.plan_version}`} okText="Record my review" confirmLoading={busy} onCancel={onClose} onOk={ok} forceRender><Form form={form} layout="vertical" data-testid="planner-review">
      <Form.Item name="confirm" valuePropName="checked" rules={[{ validator: (_, v) => (v ? Promise.resolve() : Promise.reject(new Error('Confirm this first'))) }]}><Checkbox>I have checked the plan against the site, the law and the client's rules</Checkbox></Form.Item>
      <Form.Item name="role" label="Your role on this project" rules={[{ required: true, min: 2, message: 'Give your role' }]}><Input maxLength={120} placeholder="HSE manager" /></Form.Item>
      <Form.Item name="qualification" label="Your qualification" extra="A certificate kept in Competence is shown as recorded there. Anything else is shown as declared by you."><Select mode="tags" maxCount={1} open={certs.length ? undefined : false} options={certs.map((value) => ({ value, label: value }))} placeholder="Choose or type" /></Form.Item></Form>
      <p className="hp-dim">Your name, role, the time and the fingerprint of this version are recorded. When the plan changes, it needs a new review.</p></Modal>
  );
}
export const reviewText = (r) => `Reviewed by ${r.name}, ${r.role}, on ${nice(r.at)}`;

export function Reviewers({ open, onClose, meta, refresh }) {
  const [ids, setIds] = useState(meta.reviewers || []); const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) setIds(meta.reviewers || []); }, [open, meta.reviewers]);
  const save = async () => { setBusy(true); try { await plannerService.reviewers(ids); await refresh(); message.success('Saved'); onClose(); } catch (e) { message.error(errorText(e)); } setBusy(false); };
  return (
    <Modal open={open} title="Who may review plans" okText="Save" confirmLoading={busy} onCancel={onClose} onOk={save}><p>Name the competent people of your company. Only they can then record a review of a plan or a document. Without names, all HSE staff can.</p>
      <Select mode="multiple" value={ids} onChange={setIds} style={{ width: '100%' }} optionFilterProp="label" aria-label="Reviewers" options={(meta.people || []).map((x) => ({ value: x.id, label: `${x.name}${x.role ? `, ${x.role}` : ''}` }))} />
      <Alert style={{ marginTop: 12 }} type="info" showIcon message={<>Keep their certificates in <Link to="/competence">Competence</Link>, so a review shows a recorded qualification.</>} /></Modal>
  );
}
