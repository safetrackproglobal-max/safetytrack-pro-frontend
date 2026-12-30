// One project of the HSE planner: scope -> plan -> documents, with a timeline, registers, PPE and questions to the AI.
import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Button, Checkbox, Dropdown, Empty, Input, InputNumber, Modal, Popconfirm, Select, Skeleton, Space, Spin, Tabs, Tag, Upload, message } from 'antd';
import { ArrowLeftOutlined, CheckCircleOutlined, DeleteOutlined, DownloadOutlined, EditOutlined, FileAddOutlined, FileTextOutlined, InboxOutlined, SendOutlined, ThunderboltOutlined, UndoOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { Link, useLocation } from 'react-router-dom';
import { plannerDownload, plannerService } from '../../services/plannerService';
import { errorText } from '../../services/siteSafetyService';
import CompanyCard from './CompanyDetails';
import DocDrawer from './DocDrawer';
import MdView from './MdView';
import SectionTable from './SectionTable';

const SiteRun = lazy(() => import('./SiteRun'));          // charts are only loaded when someone opens these tabs
const Analysis = lazy(() => import('./Analysis'));
const TABS = ['overview', 'timeline', 'risks', 'ppe', 'control', 'documents', 'site', 'analysis', 'ask'];

const size = (n) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
const money = (n, c) => `${Number(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}${c ? ` ${c}` : ''}`;
const HUES = ['#1561c9', '#0f766e', '#b45309', '#7c3aed', '#be123c', '#0369a1', '#4d7c0f', '#a21caf', '#475569'];
const TOOL = { permits: ['/hse-management', 'Issue permits in HSE management'], training: ['/competence', 'Keep certificates in Competence'], inspections: ['/inspections', 'Run them on a phone in Inspections'],
  toolbox: ['/toolbox-talks', 'Deliver them in Toolbox talks'], subcontractors: ['/contractors', 'Manage firms in Contractors'], emergency: ['/roll-call', 'Practise with Roll call'], environment: ['/environmental-management', 'Record monitoring in Environmental'] };

function Scope({ p, meta, onProject }) {
  const [text, setText] = useState(p.scope_text);
  const [up, setUp] = useState(false);
  useEffect(() => { setText(p.scope_text); }, [p.scope_text]);
  const upload = async (file) => {
    setUp(true);
    try { const r = await plannerService.upload(p.id, file); message.success(r.data.data.mode === 'native' ? 'Uploaded. The AI will look at the pages themselves.' : `Read ${r.data.data.characters.toLocaleString()} characters from ${file.name}`); onProject(await plannerService.get(p.id)); }
    catch (e) { message.error(errorText(e), 8); }
    setUp(false);
  };
  const scans = p.files.some((f) => f.mode === 'native') && !meta.provider.reads_scans;
  return (
    <section className="hp-card" data-testid="planner-scope">
      <h3>1. Scope of work</h3>
      <p>Upload the contract scope, bill of quantities, drawings list or client HSE requirements. The more the planner knows about the work, the less general the plan is.</p>
      {p.files.map((f) => (
        <div key={f.id} className="hp-file"><FileTextOutlined /><button type="button" onClick={() => plannerDownload(`/files/${f.id}`, f.filename).catch((e) => message.error(e.message))}>{f.filename}</button>
          <span>{size(f.size)}{f.pages ? `, ${f.pages} page${f.pages > 1 ? 's' : ''}` : ''}{f.mode === 'native' ? ', scan or picture' : ''}</span>
          <Popconfirm title="Remove this file?" onConfirm={async () => { try { await plannerService.removeFile(f.id); onProject(await plannerService.get(p.id)); } catch (e) { message.error(errorText(e)); } }}><Button type="text" size="small" icon={<DeleteOutlined />} aria-label={`Remove ${f.filename}`} /></Popconfirm></div>
      ))}
      {scans && <Alert type="warning" showIcon message="The AI in use now can only read text, not scans or pictures. Upload a PDF with real text, or type the scope below." style={{ marginBottom: 10 }} />}
      {p.files.length < meta.max_files && (
        <Upload.Dragger accept={meta.types.join(',')} showUploadList={false} disabled={up} beforeUpload={(f) => { upload(f); return false; }}>
          <p className="ant-upload-drag-icon">{up ? <Spin /> : <InboxOutlined />}</p><p>{up ? 'Reading the file' : 'Drop a file here or click to choose'}</p>
          <p className="hp-dim">PDF, Word, Excel, text or picture. Up to {meta.max_files} files of 25 MB. The whole file is read, or you are told why it cannot be.</p>
        </Upload.Dragger>
      )}
      <label htmlFor="hp-scope" className="hp-label">Or describe the work in your own words</label>
      <Input.TextArea id="hp-scope" value={text} onChange={(e) => setText(e.target.value)} maxLength={60000} autoSize={{ minRows: 4, maxRows: 14 }}
        placeholder="For example: refurbish two crude oil storage tanks. Scaffolding, blasting, steel repairs, internal coating, hydro test. Day shift, live plant next door." />
      {text !== p.scope_text && <Button style={{ marginTop: 8 }} onClick={async () => { try { onProject(await plannerService.save(p.id, { scope_text: text })); message.success('Saved'); } catch (e) { message.error(errorText(e)); } }}>Save description</Button>}
    </section>
  );
}

function Timeline({ p }) {
  const rows = p.plan.phases;
  const total = Math.max(p.plan.total_weeks || 1, ...rows.map((r) => r.start_week + r.duration_weeks - 1));
  const start = p.start_date ? dayjs(p.start_date) : null;
  const day = (w) => (start ? start.add((w - 1) * 7, 'day').format('D MMM YYYY') : `week ${w}`);
  const now = start ? Math.floor(dayjs().diff(start, 'day') / 7) + 1 : null;
  return (
    <section className="hp-sec">
      <div className="hp-gantt" role="img" aria-label={`Timeline of ${rows.length} phases over ${total} weeks`}>
        {rows.map((r, i) => (
          <div key={r.id} className="hp-gantt-row"><span title={r.name}>{r.name}</span>
            <div><i style={{ insetInlineStart: `${((r.start_week - 1) / total) * 100}%`, width: `${Math.max(1.5, (r.duration_weeks / total) * 100)}%`, background: HUES[i % HUES.length] }}>{r.duration_weeks} wk</i>
              {now >= 1 && now <= total && <b style={{ insetInlineStart: `${((now - 0.5) / total) * 100}%` }} title="This week" />}</div></div>
        ))}
        <div className="hp-gantt-axis"><span /><div><em>{day(1)}</em><em>{start ? start.add(total * 7 - 1, 'day').format('D MMM YYYY') : `week ${total}`}</em></div></div>
      </div>
      <div className="hp-phases">
        {rows.map((r, i) => (
          <article key={r.id} style={{ borderTopColor: HUES[i % HUES.length] }}><h4>{r.name}</h4><p className="hp-dim">{day(r.start_week)}, {r.duration_weeks} week{r.duration_weeks > 1 ? 's' : ''}</p>
            {[['hold_points', 'Stop and check first'], ['hse_requirements', 'HSE requirements'], ['deliverables', 'Deliverables'], ['activities', 'Activities']].map(([k, label]) => r[k]?.length > 0 && <div key={k} className={k === 'hold_points' ? 'hp-hold' : ''}><b>{label}</b><ul>{r[k].map((x, n) => <li key={n}>{x}</li>)}</ul></div>)}</article>
        ))}
      </div>
    </section>
  );
}

function Documents({ p, meta, open, onProject, refresh, ready, seed }) {
  const [want, setWant] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (seed) setWant({ kind: 'custom', title: '', instructions: seed.text, fmt: 'docx' }); }, [seed]);
  const byTitle = useMemo(() => Object.fromEntries(p.documents.map((d) => [d.title.toLowerCase(), d])), [p.documents]);
  const make = async () => {
    setBusy(true);
    try { const d = await plannerService.newDoc(p.id, want); setWant(null); open(d.id); refresh(); } catch (e) { message.error(errorText(e), 8); }
    setBusy(false);
  };
  const tick = async (id, done) => { try { onProject({ ...p, progress: await plannerService.tick(p.id, id, done) }); } catch (e) { message.error(errorText(e)); } };
  const groups = useMemo(() => meta.kinds.filter((k) => k.key !== 'custom').reduce((g, k) => ({ ...g, [k.group]: [...(g[k.group] || []), k] }), {}), [meta]);
  const custom = want?.kind === 'custom';
  return (
    <div data-testid="planner-documents">
      <section className="hp-card hp-any">
        <div><h3>Need any other document?</h3><p>Describe it and the planner writes it for this project: a letter to the client, a camp rule sheet, a shutdown plan, slides for the kick-off meeting, an Excel register.</p></div>
        <Button type="primary" icon={<FileAddOutlined />} disabled={!ready} onClick={() => setWant({ kind: 'custom', title: '', instructions: '', fmt: 'docx' })}>Describe a document</Button>
      </section>
      {!ready && <Alert type="info" showIcon message="Add the scope of work first (Overview). Then the documents can be written for your project." style={{ marginBottom: 14 }} />}
      {p.documents.length > 0 && (
        <section className="hp-sec"><h3>Your documents ({p.documents.length})</h3>
          <div className="hp-docs">{p.documents.map((d) => (
            <button type="button" key={d.id} onClick={() => open(d.id)}><FileTextOutlined /><span><b>{d.title}</b><small>{d.job.status === 'working' ? d.job.step || 'Writing' : d.job.status === 'failed' && !d.has_content ? 'Failed. Open to try again.' : `${meta.formats[d.fmt]}, version ${d.version}`}</small></span>
              {d.job.status === 'working' ? <Spin size="small" /> : d.reviewed_by ? <Tag color="green">Reviewed</Tag> : d.has_content && <Tag color="orange">To review</Tag>}</button>))}</div>
        </section>
      )}
      {p.plan?.documents?.length > 0 && (
        <section className="hp-sec"><h3>What this project needs</h3><p className="hp-dim">From your plan, in the order they are needed. Tick a line when you already have the document.</p>
          {p.plan.documents.map((r) => {
            const have = byTitle[r.title.toLowerCase()];
            return (
              <div key={r.id} className="hp-need"><Checkbox checked={!!p.progress[r.id] || !!have?.reviewed_by} disabled={!!have?.reviewed_by} onChange={(e) => tick(r.id, e.target.checked)} aria-label={`Have it: ${r.title}`} />
                <div><b>{r.title}</b>{r.must_have && <Tag color="red">Must have</Tag>}<small>{r.phase}{r.why ? `. ${r.why}` : ''}</small></div>
                {have ? <Button onClick={() => open(have.id)}>Open</Button> : <Button icon={<ThunderboltOutlined />} disabled={!ready} onClick={() => setWant({ kind: r.kind, title: r.title, instructions: r.kind === 'custom' ? r.why : '', fmt: 'docx' })}>Write it</Button>}</div>
            );
          })}
        </section>
      )}
      <section className="hp-sec"><h3>All document types</h3>
        {Object.entries(groups).map(([g, ks]) => <div key={g} className="hp-kinds"><h4>{g}</h4><div>{ks.map((k) => <button type="button" key={k.key} disabled={!ready} title={k.about} onClick={() => setWant({ kind: k.key, title: k.title, instructions: '', fmt: k.key === 'hse_budget' ? 'xlsx' : 'docx' })}>{k.title}</button>)}</div></div>)}
      </section>
      <Modal open={!!want} onCancel={() => setWant(null)} onOk={make} okText="Write the document" confirmLoading={busy} title={custom ? 'Describe the document' : 'Write a document'}
        okButtonProps={{ disabled: !want || want.title.trim().length < 3 || (custom && want.instructions.trim().length < 10) }}>
        {want && <>
          <label className="hp-label" htmlFor="hp-new-title">Title</label><Input id="hp-new-title" value={want.title} maxLength={200} onChange={(e) => setWant({ ...want, title: e.target.value })} />
          {!custom && <p className="hp-dim" style={{ marginTop: 8 }}>{meta.kinds.find((k) => k.key === want.kind)?.about}</p>}
          <label className="hp-label" htmlFor="hp-new-text">{custom ? 'What must it contain, and who will read it?' : 'Anything special? (optional)'}</label>
          <Input.TextArea id="hp-new-text" value={want.instructions} maxLength={8000} autoSize={{ minRows: 4, maxRows: 12 }} onChange={(e) => setWant({ ...want, instructions: e.target.value })} placeholder={custom ? '' : 'For example: only for the tank roof work, 2 pages, for the crew.'} />
          <label className="hp-label" htmlFor="hp-new-fmt">File type</label><Select id="hp-new-fmt" value={want.fmt} style={{ width: 220 }} onChange={(fmt) => setWant({ ...want, fmt })} options={Object.entries(meta.formats).map(([value, label]) => ({ value, label }))} />
          <p className="hp-dim">You can download it in the other file types later too. Written in {p.language}. Missing facts are marked [To confirm], they are never made up.</p>
        </>}
      </Modal>
    </div>
  );
}

function Ask({ p, onProject, toDocument }) {
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const end = useRef(null);
  const waiting = p.messages.some((m) => m.job.status === 'working');
  useEffect(() => { end.current?.scrollIntoView?.({ block: 'nearest' }); }, [p.messages.length, waiting]);
  const send = async (text) => {
    setBusy(true);
    try { onProject(await plannerService.ask(p.id, text)); setQ(''); } catch (e) { message.error(errorText(e), 8); }
    setBusy(false);
  };
  return (
    <section className="hp-sec hp-chat" data-testid="planner-ask">
      {p.messages.length === 0 && <div className="hp-suggest"><h3>Ask about this project</h3><p>The planner knows your scope, plan and answers.</p>
        {['What are the first ten things we must do before mobilisation?', 'What could the client reject in our HSE plan?', 'Which activities must never happen at the same time?', 'Write a short e-mail to the client that lists the information we still need.'].map((s) => <button type="button" key={s} disabled={busy} onClick={() => send(s)}>{s}</button>)}</div>}
      {p.messages.map((m) => (
        <div key={m.id} className="hp-msg"><p className="hp-q">{m.question}<small>{m.by}</small></p>
          {m.answer ? <div className="hp-a"><MdView text={m.answer} /><Button size="small" icon={<FileAddOutlined />} onClick={() => toDocument(`Based on this answer from the planner:\n\n${m.answer}`.slice(0, 7900))}>Make a document of this</Button></div>
            : m.job.status === 'failed' ? <Alert type="error" message={m.job.error} /> : <div className="hp-working" role="status"><Spin size="small" /> Thinking</div>}</div>
      ))}
      <div ref={end} />
      <div className="hp-send"><Input.TextArea value={q} onChange={(e) => setQ(e.target.value)} maxLength={4000} autoSize={{ minRows: 2, maxRows: 8 }} placeholder="Ask anything about managing HSE on this project" aria-label="Your question" />
        <Button type="primary" icon={<SendOutlined />} loading={busy} disabled={waiting || q.trim().length < 3} onClick={() => send(q)}>Ask</Button></div>
    </section>
  );
}

export default function ProjectView({ id, meta, onBack, onEdit, onCompany, refreshMeta }) {
  const [p, setP] = useState(null);
  const [err, setErr] = useState('');
  const want = new URLSearchParams(useLocation().search).get('tab');
  const [tab, setTab] = useState(TABS.includes(want) ? want : 'overview');
  useEffect(() => { if (TABS.includes(want)) setTab(want); }, [want]);
  const [site, setSite] = useState(null);
  const [siteErr, setSiteErr] = useState('');
  const [doc, setDoc] = useState(null);
  const [change, setChange] = useState('');
  const [answers, setAnswers] = useState({});
  const [busy, setBusy] = useState(false);
  const [seed, setSeed] = useState(null);
  const [part, setPart] = useState('permits');
  const load = useCallback(async () => { try { setP(await plannerService.get(id)); setErr(''); } catch (e) { setErr(errorText(e, 'The project could not be loaded.')); } }, [id]);
  useEffect(() => { load(); }, [load]);
  const working = p?.job.status === 'working';
  const planAt = p?.plan_at;
  const onSite = tab === 'site' || tab === 'analysis';
  useEffect(() => { if (onSite) plannerService.site(id).then((r) => { setSite(r && 'started_on' in r ? r : { started_on: null }); setSiteErr(''); }).catch((e) => setSiteErr(errorText(e))); }, [id, planAt, onSite]);
  const anyWork = !!p && (working || p.documents.some((d) => d.job.status === 'working') || p.messages.some((m) => m.job.status === 'working'));
  useEffect(() => {
    if (!anyWork) return undefined;
    const t = setInterval(load, 4000);
    return () => clearInterval(t);
  }, [anyWork, load]);
  const was = useRef(false);
  useEffect(() => { if (was.current && !anyWork) refreshMeta(); was.current = anyWork; }, [anyWork, refreshMeta]);
  const run = async (fn, ok) => {
    setBusy(true);
    try { setP(await fn()); if (ok) message.success(ok); } catch (e) { message.error(errorText(e), 8); }
    setBusy(false);
  };
  const onDoc = useCallback(() => { load(); }, [load]);
  if (err && !p) return <><Button icon={<ArrowLeftOutlined />} onClick={onBack}>All projects</Button><Alert type="error" showIcon message={err} style={{ marginTop: 12 }} /></>;
  if (!p) return <Skeleton active paragraph={{ rows: 10 }} />;
  const plan = p.plan;
  const ready = !!plan || p.files.length > 0 || p.scope_text.trim().length >= 40;
  const down = (path, name) => plannerDownload(path, name).catch((e) => message.error(e.message));
  const T = p.ppe_totals;
  const tot = Object.fromEntries((T?.rows || []).map((r) => [r.id, r]));
  const lines = plan ? ['documents', 'permits', 'training', 'subcontractors', 'welfare'].flatMap((s) => plan[s] || []) : [];
  const done = lines.filter((r) => p.progress[r.id]).length;
  const rtl = ['Arabic', 'Urdu'].includes(p.language);
  const table = (section, extra = {}) => <SectionTable project={p} meta={meta} section={section} onProject={setP} locked={working} {...extra} />;
  const none = <Empty description="Make the plan first (Overview)." />;
  const saveAnswers = async () => { await run(() => plannerService.saveSection(p.id, 'questions', { answers }), 'Answers saved'); setAnswers({}); };
  const start = () => run(async () => { if (Object.keys(answers).length) { await plannerService.saveSection(p.id, 'questions', { answers }); setAnswers({}); } const r = await plannerService.makePlan(p.id, change); setChange(''); return r; });

  const overview = (
    <>
      {working && <div className="hp-card hp-working hp-big" role="status" data-testid="planner-working"><Spin size="large" /><div><b>{p.job.step || 'Working on the plan'}</b><p>This takes a few minutes. You can leave this page; you get a notification when the plan is ready.</p></div></div>}
      {p.job.status === 'failed' && <Alert type="error" showIcon message="The plan was not finished" description={p.job.error} style={{ marginBottom: 14 }} />}
      {plan && (
        <>
          <section className="hp-card"><h3>Summary</h3><p>{plan.summary}</p>
            <div className="hp-two"><div><h4>What could kill or seriously injure someone</h4><ul>{plan.key_risks.map((x, i) => <li key={i}>{x}</li>)}</ul></div><div><h4>What the planner assumed</h4><ul>{plan.assumptions.map((x, i) => <li key={i}>{x}</li>)}</ul></div></div></section>
          {plan.questions.length > 0 && (
            <section className="hp-card" data-testid="planner-questions"><h3>Questions only you can answer</h3><p>Answer what you know, then update the plan. Answers are also used in every document.</p>
              {plan.questions.map((q) => <div key={q.id} className="hp-question"><label htmlFor={`q-${q.id}`}><b>{q.question}</b><small>{q.why}</small></label><Input.TextArea id={`q-${q.id}`} autoSize={{ minRows: 1, maxRows: 5 }} maxLength={1000} value={answers[q.id] ?? q.answer} onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })} /></div>)}
              <Button disabled={!Object.keys(answers).length || working} loading={busy} onClick={saveAnswers}>Save answers</Button></section>
          )}
        </>
      )}
      <Scope p={p} meta={meta} onProject={setP} />
      <CompanyCard p={p} meta={meta} onProject={setP} onCompany={onCompany} />
      <section className="hp-card" data-testid="planner-make">
        <h3>2. {plan ? 'Update the plan' : 'Make the plan'}</h3>
        {plan ? <p>Say what changed. The plan is written again with your answers; your ticks and PPE prices stay. Lines you edited by hand are replaced, but you can go back one step.</p>
          : <p>You get phases from mobilisation to close-out, risks and controls, a PPE plan with quantities, permits, training, inspections, emergency and environmental plans, legal points to verify, and the list of documents you need.</p>}
        {plan && <Input.TextArea value={change} onChange={(e) => setChange(e.target.value)} maxLength={2000} autoSize={{ minRows: 2, maxRows: 6 }} placeholder="For example: night shift added, and the client now does the scaffolding." aria-label="What changed" style={{ marginBottom: 10 }} />}
        <Space wrap><Button type="primary" size="large" icon={<ThunderboltOutlined />} disabled={working || !ready || !meta.pro} loading={busy} onClick={start}>{plan ? 'Update the plan' : 'Make my HSE plan'}</Button>
          {p.can_undo && <Popconfirm title="Go back to the plan before the last update?" onConfirm={() => run(() => plannerService.undoPlan(p.id), 'The earlier plan is back')}><Button icon={<UndoOutlined />} disabled={working}>Go back one step</Button></Popconfirm>}</Space>
        {!ready && <p className="hp-dim">Add a file or at least a sentence or two about the work first.</p>}
      </section>
    </>
  );
  const ppe = plan && (
    <>
      <div className="hp-kpis"><div><b>{T.pieces.toLocaleString()}</b><span>pieces to buy for {T.weeks} weeks</span></div><div><b>{plan.ppe.length}</b><span>kinds of PPE</span></div>
        <div><b>{T.unpriced < plan.ppe.length ? money(T.cost, p.currency) : 'No prices yet'}</b><span>{T.unpriced ? `${T.unpriced} line${T.unpriced > 1 ? 's' : ''} without your price` : 'budget at your prices'}</span></div>
        <div><InputNumber min={0} max={100} value={p.spare_percent} aria-label="Spare percent" addonAfter="%" onChange={(v) => v !== null && v !== p.spare_percent && run(() => plannerService.save(p.id, { spare_percent: v }))} style={{ width: 120 }} /><span>spare for losses and new people</span></div></div>
      {table('ppe', { hint: 'Quantities are calculated: workers x pieces x number of issues, plus the spare. Check sizes and fit with the people who will wear it, and check each standard with your supplier.',
        extraColumns: [{ title: 'To buy', key: 'tot', width: 84, render: (_, r) => <b>{tot[r.id]?.total?.toLocaleString()}</b> }, { title: 'Your price', key: 'pr', width: 90, render: (_, r) => (r.unit_price === null || r.unit_price === undefined ? <span className="hp-dim">Not set</span> : money(r.unit_price, '')) }, { title: 'Cost', key: 'co', width: 110, render: (_, r) => (tot[r.id]?.cost === null || !tot[r.id] ? '' : money(tot[r.id].cost, p.currency)) }] })}
    </>
  );
  const parts = Object.entries(meta.sections).filter(([k]) => !['phases', 'hazards', 'ppe', 'documents'].includes(k));
  return (
    <div className="hp-project">
      <div className="hp-top">
        <div><Button type="link" icon={<ArrowLeftOutlined />} onClick={onBack} style={{ paddingInlineStart: 0 }}>All projects</Button><h2>{p.name}</h2>
          <p className="hp-dim">{[p.client, p.location, p.country, p.workforce && `${p.workforce} workers at peak`, p.start_date && `${dayjs(p.start_date).format('D MMM YYYY')}${p.end_date ? ` to ${dayjs(p.end_date).format('D MMM YYYY')}` : ''}`].filter(Boolean).join(', ')}</p>
          <Space size={4} wrap>{plan && <Tag color="purple">Plan written with {p.written_by}</Tag>}{plan && (p.plan_reviewed_by ? <Tag color="green">Reviewed by {p.plan_reviewed_by}</Tag> : <Tag color="orange">Plan not reviewed yet</Tag>)}{lines.length > 0 && <Tag>{done} of {lines.length} preparations done</Tag>}</Space></div>
        <Space wrap>
          <Button icon={<EditOutlined />} onClick={() => onEdit(p, setP)}>Details</Button>
          {plan && <Button icon={<CheckCircleOutlined />} disabled={working} onClick={() => run(() => plannerService.review(p.id, !p.plan_reviewed_by))}>{p.plan_reviewed_by ? 'Remove review' : 'I have reviewed the plan'}</Button>}
          {(plan || p.documents.some((d) => d.has_content)) && <Dropdown menu={{ items: [...(plan ? Object.entries(meta.formats).map(([key, label]) => ({ key, label: `Plan: ${label}${key === 'xlsx' ? ' (all registers and PPE)' : ''}` })) : []), { key: 'zip', label: 'Everything in one ZIP' }],
            onClick: ({ key }) => (key === 'zip' ? down(`/projects/${p.id}/pack.zip`, `${p.name} HSE pack.zip`) : down(`/projects/${p.id}/plan.${key}`, `HSE plan ${p.name}.${key}`)) }}><Button type="primary" icon={<DownloadOutlined />}>Download</Button></Dropdown>}
        </Space>
      </div>
      {plan && <Alert className="hp-notice" type="warning" showIcon message="This plan is a draft made with AI. A competent person must check it against the site, the law and the client's rules before anyone works from it." />}
      <Tabs activeKey={tab} onChange={setTab} items={[
        { key: 'overview', label: 'Overview', children: overview },
        { key: 'timeline', label: 'Timeline', children: plan ? <><Timeline p={p} />{table('phases', { canTick: false })}</> : none },
        { key: 'risks', label: 'Risks', children: plan ? table('hazards', { canTick: false, hint: 'Score = likelihood x severity. 15 and above is high, 8 to 14 medium. Controls are listed strongest first.' }) : none },
        { key: 'ppe', label: 'PPE', children: ppe || none },
        { key: 'control', label: 'Site control', children: plan ? <><div className="hp-pick" role="group" aria-label="Part of the plan">{parts.map(([k, s]) => <button type="button" key={k} aria-pressed={part === k} onClick={() => setPart(k)}>{s.label.split(' (')[0]} <i>{(plan[k] || []).length}</i></button>)}</div>
          {TOOL[part] && <p className="hp-tool"><Link to={TOOL[part][0]}>{TOOL[part][1]}</Link></p>}{table(part, part === 'legal' ? { hint: 'The AI can be wrong or out of date about law. Check every line with the authority or a local adviser before you rely on it.' } : {})}</> : none },
        { key: 'documents', label: `Documents${p.documents.length ? ` (${p.documents.length})` : ''}`, children: <Documents p={p} meta={meta} open={setDoc} onProject={setP} refresh={load} ready={ready} seed={seed} /> },
        { key: 'site', label: site?.started_on || p.started_on ? 'Run the project' : 'Start project', children: siteErr && !site ? <Alert type="error" showIcon message={siteErr} /> : <Suspense fallback={<Skeleton active />}><SiteRun p={p} meta={meta} site={site} setSite={setSite} openDoc={setDoc} refresh={load} /></Suspense> },
        { key: 'analysis', label: 'Analysis', children: <Suspense fallback={<Skeleton active />}><Analysis p={p} site={site} openDoc={setDoc} /></Suspense> },
        { key: 'ask', label: 'Ask the planner', children: ready ? <Ask p={p} onProject={setP} toDocument={(text) => { setSeed({ text }); setTab('documents'); }} /> : <Empty description="Add the scope of work first (Overview)." /> },
      ]} />
      <DocDrawer id={doc} rtl={rtl} formats={meta.formats} onClose={() => setDoc(null)} onChange={onDoc} />
    </div>
  );
}
