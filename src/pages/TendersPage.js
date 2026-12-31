// Tender helper: list of tenders, the questions of one tender with their answers, and the company facts the answers may use
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useHistory, useLocation } from 'react-router-dom';
import { Alert, Button, Checkbox, DatePicker, Dropdown, Form, Input, Modal, Pagination, Popconfirm, Segmented, Select, Skeleton, Spin, Tabs, Tag, Upload, message } from 'antd';
import { ArrowLeftOutlined, CheckOutlined, DeleteOutlined, DownloadOutlined, EditOutlined, LockOutlined, PlusOutlined, UploadOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { tenderService } from '../services/tenderService';
import { errorText } from '../services/siteSafetyService';
import { needParts } from '../services/replyShape';
import { count, nice, when } from '../components/planner/planUtil';
import './projectPlanner.css';
import './tenders.css';

const STATUS = [['open', 'Open'], ['submitted', 'Submitted'], ['won', 'Won'], ['lost', 'Lost']];
const COLOUR = { ok: 'green', draft: 'blue', gap: 'orange', empty: 'default' };
const PER_PAGE = 20;
const TYPES = '.pdf,.docx,.xlsx,.txt,.md,.csv,.png,.jpg,.jpeg,.webp';
const openOf = (c) => (c.empty || 0) + (c.gap || 0);

function DueTag({ t }) {
  if (!t.due_date) return <small>No closing date</small>;
  const left = dayjs(t.due_date).startOf('day').diff(dayjs().startOf('day'), 'day');
  const soon = t.status === 'open' && left <= 7;
  return <span>{nice(t.due_date)}{t.status === 'open' && <small style={soon ? { color: '#b42318', fontWeight: 600 } : undefined}>{left < 0 ? 'Closing date passed' : left === 0 ? 'Closes today' : `${count(left, 'day')} left`}</small>}</span>;
}

function TenderForm({ open, initial, meta, onClose, onSaved }) {
  const [form] = Form.useForm();
  const [way, setWay] = useState('file');
  const [file, setFile] = useState(null);
  const [text, setText] = useState('');
  const [lines, setLines] = useState(true);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  useEffect(() => {
    if (!open) return;
    form.setFieldsValue({ title: initial?.title || '', client: initial?.client || '', language: initial?.language || 'English', due_date: initial?.due_date ? dayjs(initial.due_date) : null });
    setFile(null); setText(''); setErr(''); setLines(true); setWay('file');
  }, [open, initial, form]);
  const save = async () => {
    let v; try { v = await form.validateFields(); } catch (e) { return; }
    const body = { ...v, due_date: v.due_date ? v.due_date.format('YYYY-MM-DD') : '' };
    if (!initial && (way === 'file' ? !file : text.trim().length < 5)) { setErr(way === 'file' ? 'Choose the questionnaire file.' : 'Paste the questions.'); return; }
    setBusy(true); setErr('');
    try {
      onSaved(initial ? await tenderService.save(initial.id, body)
        : needParts(await tenderService.create(way === 'file' ? body : { ...body, text, mode: lines ? '' : 'ai' }, way === 'file' ? file : null), 'id'));
    } catch (e) { setErr(errorText(e, 'The tender could not be saved.')); }
    setBusy(false);
  };
  return (
    <Modal open={open} title={initial ? 'Tender details' : 'New tender'} okText={initial ? 'Save' : 'Add tender'} onOk={save} onCancel={onClose} confirmLoading={busy} width={680} destroyOnHidden>
      <Form form={form} layout="vertical" data-testid="tender-form">
        <Form.Item name="title" label="Name of the tender" rules={[{ required: true, min: 3, whitespace: true, message: 'Give the tender a name.' }]}><Input maxLength={200} placeholder="Port expansion, phase 2" /></Form.Item>
        <div className="hp-form">
          <Form.Item name="client" label="Client or main contractor"><Input maxLength={200} /></Form.Item>
          <Form.Item name="due_date" label="Closing date"><DatePicker style={{ width: '100%' }} format="D MMM YYYY" /></Form.Item>
          <Form.Item name="language" label="Language of the answers"><Select showSearch options={(meta.languages || []).map((x) => ({ value: x, label: x }))} /></Form.Item>
        </div>
        {!initial && (
          <>
            <span className="hp-label">The client&apos;s HSE questionnaire</span>
            <Segmented className="tn-way" value={way} onChange={setWay} options={[{ value: 'file', label: 'Upload the file' }, { value: 'text', label: 'Paste the questions' }]} />
            {way === 'file' ? (
              <><Upload accept={TYPES} maxCount={1} fileList={file ? [file] : []} beforeUpload={(f) => { setFile(f); return false; }} onRemove={() => setFile(null)}><Button icon={<UploadOutlined />}>Choose file</Button></Upload>
                <p className="hp-dim">PDF, Word, Excel, text or picture, up to 25 MB. The AI lists the questions in it. The file is deleted after reading; its text stays with the tender.</p></>
            ) : (
              <><Input.TextArea rows={8} value={text} onChange={(e) => setText(e.target.value)} maxLength={400000} placeholder={'1. Do you have a written HSE policy?\n2. How many lost time injuries did you have last year?'} aria-label="Questions" />
                <Checkbox checked={lines} onChange={(e) => setLines(e.target.checked)} style={{ marginTop: 8 }}>Every question is on its own line (no AI needed)</Checkbox></>
            )}
          </>
        )}
        {err && <Alert type="error" showIcon message={err} style={{ marginTop: 10 }} />}
      </Form>
    </Modal>
  );
}

function FactForm({ fact, onClose, onSaved }) {
  const [form] = Form.useForm();
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (fact) form.setFieldsValue({ title: fact.title || '', text: fact.text || '', valid_until: fact.valid_until ? dayjs(fact.valid_until) : null }); }, [fact, form]);
  const save = async () => {
    let v; try { v = await form.validateFields(); } catch (e) { return; }
    setBusy(true);
    try {
      const body = { ...v, valid_until: v.valid_until ? v.valid_until.format('YYYY-MM-DD') : null };
      if (fact.id) await tenderService.saveFact(fact.id, body); else await tenderService.addFact(body);
      message.success('Fact saved. The next answers can use it.'); onSaved();
    } catch (e) { message.error(errorText(e, 'The fact could not be saved.')); }
    setBusy(false);
  };
  return (
    <Modal open={!!fact} title={fact?.id ? 'Company fact' : 'Add a company fact'} okText="Save" onOk={save} onCancel={onClose} confirmLoading={busy} destroyOnHidden>
      {fact?.why && <p className="tn-note tn-miss">{fact.why}</p>}
      <Form form={form} layout="vertical" data-testid="fact-form">
        <Form.Item name="title" label="What it is about" rules={[{ required: true, min: 2, whitespace: true, message: 'Say what the fact is about.' }]}><Input maxLength={200} placeholder="Employer's liability insurance" /></Form.Item>
        <Form.Item name="text" label="The fact, as a client may read it" rules={[{ required: true, min: 2, whitespace: true, message: 'Write the fact.' }]}><Input.TextArea rows={4} maxLength={2000} showCount /></Form.Item>
        <Form.Item name="valid_until" label="Valid until (if it expires)" extra="After this date it is no longer used in answers."><DatePicker format="D MMM YYYY" /></Form.Item>
      </Form>
    </Modal>
  );
}

const Where = ({ s }) => (s.link ? <Link to={s.link} target="_blank" rel="noopener">{s.title}</Link> : <b>{s.title}</b>);

function Question({ q, meta, locked, onChange, onRemoved, onAsk, onFact }) {
  const [edit, setEdit] = useState(null);        // { question, kind, answer }
  const [ask, setAsk] = useState(null);
  const [busy, setBusy] = useState(false);
  const put = async (v, done) => {
    setBusy(true);
    try { const r = await tenderService.saveQuestion(q.id, v); needParts(r, 'data.id', 'counts'); onChange(r.data, r.counts); if (done) done(); } catch (e) { message.error(errorText(e, 'The answer could not be saved.')); }
    setBusy(false);
  };
  return (
    <article className="tn-q" data-testid="tender-question" data-state={q.state}>
      <header><h3>{q.ref && <span>{q.ref}</span>}{q.question}</h3><Tag color={COLOUR[q.state]}>{meta.states[q.state] || q.state}</Tag></header>
      {edit ? (
        <>
          <span className="hp-label">Answer</span>
          <Input.TextArea autoFocus autoSize={{ minRows: 4, maxRows: 18 }} maxLength={6000} value={edit.answer} onChange={(e) => setEdit({ ...edit, answer: e.target.value })} aria-label="Answer" />
          <details className="tn-src"><summary>Change the question</summary>
            <Input.TextArea autoSize={{ minRows: 2 }} maxLength={1500} value={edit.question} onChange={(e) => setEdit({ ...edit, question: e.target.value })} aria-label="Question" />
            <Select style={{ width: 220, marginTop: 8 }} value={edit.kind} onChange={(kind) => setEdit({ ...edit, kind })} aria-label="Kind of answer" options={Object.entries(meta.kinds).map(([value, label]) => ({ value, label }))} />
          </details>
          <div className="tn-acts"><Button type="primary" icon={<CheckOutlined />} loading={busy} disabled={!edit.answer.trim()} onClick={() => put({ ...edit, confirmed: true }, () => setEdit(null))}>Save and confirm</Button>
            <Button loading={busy} onClick={() => put(edit, () => setEdit(null))}>Save</Button><Button type="text" onClick={() => setEdit(null)}>Cancel</Button></div>
        </>
      ) : (
        <>
          {q.answer ? <p className="tn-answer">{q.answer}</p> : <p className="tn-none">No answer yet.</p>}
          {q.missing && <p className="tn-note tn-miss"><b>Still needed:</b> {q.missing} <Button type="link" size="small" onClick={() => onFact({ title: q.question.slice(0, 120), why: q.missing })}>Add it as a company fact</Button></p>}
          {q.warning && <p className="tn-note tn-warn">{q.warning}</p>}
          {q.sources.length > 0 && <details className="tn-src"><summary>{`Based on ${count(q.sources.length, 'record')}`}</summary><ul>{q.sources.map((s) => <li key={s.title}><Where s={s} />: {s.text}</li>)}</ul></details>}
          {q.attach.length > 0 && <p className="tn-src">Attach: {q.attach.map((s, i) => <React.Fragment key={s.title}>{i > 0 && ', '}<Where s={s} /></React.Fragment>)}</p>}
          {ask !== null && <div className="hp-question"><Input.TextArea rows={2} maxLength={600} value={ask} onChange={(e) => setAsk(e.target.value)} placeholder="Anything the AI should do differently, for example: shorter, or mention our toolbox talks" aria-label="Request to the AI" />
            <div className="tn-acts"><Button type="primary" disabled={locked} onClick={() => { onAsk({ ids: [q.id], hint: ask }); setAsk(null); }}>Write it again</Button><Button type="text" onClick={() => setAsk(null)}>Cancel</Button></div></div>}
          {ask === null && (
            <div className="tn-acts">
              {q.state === 'ok' ? <Button size="small" loading={busy} onClick={() => put({ confirmed: false })}>Take back confirmation</Button>
                : q.answer && <Button type="primary" icon={<CheckOutlined />} loading={busy} onClick={() => put({ confirmed: true })}>Confirm</Button>}
              <Button icon={<EditOutlined />} onClick={() => setEdit({ question: q.question, kind: q.kind, answer: q.answer })}>{q.answer ? 'Edit' : 'Write the answer'}</Button>
              {q.state !== 'ok' && meta.pro && <Button disabled={locked} onClick={() => setAsk('')}>{q.answer ? 'Ask the AI again' : 'Ask the AI'}</Button>}
              <Popconfirm title="Remove this question?" okText="Remove" okButtonProps={{ danger: true }} onConfirm={async () => { try { await tenderService.removeQuestion(q.id); onRemoved(); } catch (e) { message.error(errorText(e)); } }}><Button type="text" icon={<DeleteOutlined />} aria-label="Remove question" /></Popconfirm>
              {q.state === 'ok' && <small>{q.confirmed_by ? `Confirmed by ${q.confirmed_by}, ` : 'Confirmed '}{when(q.confirmed_at)}</small>}
            </div>
          )}
        </>
      )}
    </article>
  );
}

function TenderView({ id, meta, refreshMeta, onBack }) {
  const [t, setT] = useState(null);
  const [err, setErr] = useState('');
  const [show, setShow] = useState('all');
  const [page, setPage] = useState(1);
  const [form, setForm] = useState(false);
  const [fact, setFact] = useState(null);
  const [more, setMore] = useState(null);
  const [busy, setBusy] = useState('');
  const put = useCallback((d) => setT(needParts(d, 'id', 'counts', 'questions', 'job')), []);
  const load = useCallback(() => tenderService.get(id).then((d) => { put(d); setErr(''); }).catch((e) => setErr(errorText(e, 'The tender could not be loaded.'))), [id, put]);
  useEffect(() => { load(); }, [load]);
  const working = t?.job.status === 'working';
  useEffect(() => {
    if (!working) return undefined;
    const x = setInterval(load, 4000);
    return () => { clearInterval(x); refreshMeta(); };
  }, [working, load, refreshMeta]);
  const rows = useMemo(() => (t ? t.questions.filter((q) => show === 'all' || q.state === show) : []), [t, show]);
  const last = Math.max(1, Math.ceil(rows.length / PER_PAGE));
  const at = Math.min(page, last);
  const files = useMemo(() => [...new Map((t?.questions || []).flatMap((q) => q.attach).map((a) => [a.title, a])).values()], [t]);
  if (!t) return err ? <><Alert type="error" showIcon message={err} /><Button style={{ marginTop: 12 }} onClick={onBack}>All tenders</Button></> : <Skeleton active paragraph={{ rows: 8 }} />;
  const c = t.counts; const open = openOf(c); const unchecked = t.total - (c.ok || 0);
  const run = async (name, fn, done) => { setBusy(name); try { const r = await fn(); if (done) done(r); } catch (e) { message.error(errorText(e, e?.message || 'That did not work.')); } setBusy(''); };
  const ask = (v) => run('ask', () => tenderService.answer(id, v), put);
  const get = (fmt, internal) => run('file', () => tenderService.file(id, fmt, t.title, internal));
  const pick = (s) => { setShow(s); setPage(1); };
  let section = null;
  return (
    <div data-testid="tender-view">
      <Button type="text" icon={<ArrowLeftOutlined />} onClick={onBack} style={{ paddingInline: 4 }}>All tenders</Button>
      <div className="tn-top">
        <div><h1>{t.title}</h1><p className="hp-dim">{[t.client, t.due_date && `closes ${nice(t.due_date)}`, `answers in ${t.language}`, t.filename].filter(Boolean).join(' · ')}</p></div>
        <div>
          <Select value={t.status} style={{ width: 130 }} aria-label="Status of the tender" options={STATUS.map(([value, label]) => ({ value, label }))} onChange={(status) => run('status', () => tenderService.save(id, { status }), put)} />
          <Button icon={<EditOutlined />} onClick={() => setForm(true)}>Details</Button>
          <Dropdown trigger={['click']} disabled={!t.total} menu={{ items: [{ type: 'group', label: 'For the client', children: [{ key: 'docx', label: 'Word' }, { key: 'pdf', label: 'PDF' }, { key: 'xlsx', label: 'Excel' }] }, { type: 'group', label: 'For your own check', children: [{ key: 'own', label: 'Excel with sources and gaps' }] }], onClick: ({ key }) => (key === 'own' ? get('xlsx', true) : get(key)) }}>
            <Button type={unchecked ? 'default' : 'primary'} icon={<DownloadOutlined />} loading={busy === 'file'}>Download</Button></Dropdown>
        </div>
      </div>
      {err && <Alert type="warning" showIcon message={err} style={{ marginBottom: 12 }} />}
      {working && <div className="hp-card hp-working hp-big" role="status" data-testid="tender-working"><Spin size="large" /><div><b>{t.job.step || 'Working'}</b><p>This takes a few minutes. You can leave this page; the work goes on.</p></div></div>}
      {t.job.status === 'failed' && <Alert type="error" showIcon message={t.job.error || 'The AI run failed.'} style={{ marginBottom: 12 }} />}
      {t.total > 0 && (
        <div className="tn-filter" role="group" aria-label="Which questions">
          {[['all', t.total, 'All'], ['empty', c.empty, 'Not answered'], ['gap', c.gap, 'Missing information'], ['draft', c.draft, 'To check'], ['ok', c.ok, 'Confirmed']].map(([k, n, label]) => (
            <button key={k} type="button" aria-pressed={show === k} onClick={() => pick(k)}><b>{n || 0}</b>{label}</button>))}
        </div>
      )}
      {!working && open > 0 && (
        <section className="hp-card tn-do" data-testid="tender-do">
          <div><h2>{c.empty ? `${count(c.empty, 'question')} without an answer` : `${count(c.gap, 'question')} with missing information`}</h2>
            <p>The AI answers only from your company facts, records, approved documents and earlier confirmed answers. What they do not show is listed as missing.</p></div>
          {meta.pro ? <Button type="primary" size="large" loading={busy === 'ask'} onClick={() => ask()}>{c.empty ? 'Answer the open questions' : 'Try the missing ones again'}</Button>
            : <Link to="/subscription"><Button type="primary" size="large" icon={<LockOutlined />}>Get the Pro plan</Button></Link>}
        </section>
      )}
      {!working && t.total > 0 && !open && unchecked > 0 && <Alert type="info" showIcon message={`${count(unchecked, 'answer')} still to check and confirm. Until then the Word and PDF files are marked as a draft.`} style={{ marginBottom: 12 }} />}
      {!working && t.total === 0 && <section className="hp-card"><h2>No questions yet</h2><p>Add them below, one on each line.</p></section>}
      {rows.slice((at - 1) * PER_PAGE, at * PER_PAGE).map((q) => {
        const head = q.section && q.section !== section ? <h2 className="tn-section">{q.section}</h2> : null; section = q.section;
        return <React.Fragment key={q.id}>{head}<Question q={q} meta={meta} locked={working || busy === 'ask'} onAsk={ask} onFact={setFact} onRemoved={load}
          onChange={(d, counts) => setT((o) => ({ ...o, counts, questions: o.questions.map((x) => (x.id === d.id ? d : x)) }))} /></React.Fragment>;
      })}
      {t.total > 0 && rows.length === 0 && <p className="hp-dim">No questions here.</p>}
      {rows.length > PER_PAGE && <Pagination className="tn-pages" current={at} pageSize={PER_PAGE} total={rows.length} showSizeChanger={false} onChange={(n) => { setPage(n); document.querySelector('.tn-filter')?.scrollIntoView({ block: 'start' }); }} />}
      {files.length > 0 && <section className="hp-card" data-testid="tender-attach"><h2>Documents to send with it ({files.length})</h2><ul className="hp-ul">{files.map((a) => <li key={a.title}><Where s={a} /></li>)}</ul><p className="hp-dim">Open each one and check that it is the right version before you send it.</p></section>}
      {!working && (more === null ? <Button icon={<PlusOutlined />} onClick={() => setMore('')}>Add questions</Button> : (
        <section className="hp-card"><h2>Add questions, one on each line</h2><Input.TextArea rows={4} value={more} onChange={(e) => setMore(e.target.value)} aria-label="Questions to add" />
          <div className="tn-acts"><Button type="primary" loading={busy === 'more'} disabled={more.trim().length < 5} onClick={() => run('more', () => tenderService.addQuestions(id, more), (r) => { put(r); setMore(null); })}>Add</Button><Button type="text" onClick={() => setMore(null)}>Cancel</Button></div></section>))}
      <TenderForm open={form} initial={t} meta={meta} onClose={() => setForm(false)} onSaved={(d) => { put(d); setForm(false); }} />
      <FactForm fact={fact} onClose={() => setFact(null)} onSaved={() => setFact(null)} />
    </div>
  );
}

function Facts({ meta }) {
  const [rows, setRows] = useState(null);
  const [src, setSrc] = useState(null);
  const [err, setErr] = useState('');
  const [fact, setFact] = useState(null);
  const load = useCallback(() => {
    tenderService.facts().then((r) => setRows(Array.isArray(r) ? r : [])).catch((e) => { setRows([]); setErr(errorText(e, 'The facts could not be loaded.')); });
    tenderService.sources().then((r) => setSrc(Array.isArray(r) ? r : [])).catch(() => setSrc([]));
  }, []);
  useEffect(() => { load(); }, [load]);
  if (!rows) return <Skeleton active />;
  const other = (src || []).filter((s) => !/^F/.test(s.id || ''));
  return (
    <div data-testid="tender-facts">
      {err && <Alert type="error" showIcon message={err} style={{ marginBottom: 12 }} />}
      <section className="hp-card"><div className="tn-do"><div><h2>Company facts</h2><p>Things clients always ask that are not in your records. Write each one once; every tender can use it.</p></div><Button type="primary" icon={<PlusOutlined />} onClick={() => setFact({})}>Add a fact</Button></div>
        <span className="hp-label">Clients often ask for</span>
        <div className="tn-hints">{meta.hints.map((h) => <Button key={h} onClick={() => setFact({ title: h.replace(/ \(.*\)$/, ''), why: /\(/.test(h) ? `Include: ${h.replace(/^.*\((.*)\)$/, '$1')}.` : '' })}>{h}</Button>)}</div></section>
      <div className="tn-list">{rows.map((f) => (
        <div key={f.id} className="tn-fact"><div><b>{f.title}</b> {f.expired && <Tag color="red">Expired, not used</Tag>}<p>{f.text}</p><small>{[f.valid_until && `Valid until ${nice(f.valid_until)}`, f.updated_by && `changed by ${f.updated_by}`, nice(f.updated_at)].filter(Boolean).join(' · ')}</small></div>
          <div><Button type="text" icon={<EditOutlined />} aria-label={`Edit ${f.title}`} onClick={() => setFact(f)} />
            <Popconfirm title="Delete this fact?" okText="Delete" okButtonProps={{ danger: true }} onConfirm={async () => { try { await tenderService.removeFact(f.id); load(); } catch (e) { message.error(errorText(e)); } }}><Button type="text" danger icon={<DeleteOutlined />} aria-label={`Delete ${f.title}`} /></Popconfirm></div></div>))}
      </div>
      <section className="hp-card" style={{ marginTop: 14 }} data-testid="tender-sources"><h2>Also used from your records</h2><p className="hp-dim">Figures, counts and titles only. Names of people, health details, confidential documents and drafts are left out.</p>
        {!src ? <Skeleton active /> : other.length ? <ul className="hp-ul">{other.slice(0, 60).map((s) => <li key={s.id} style={{ marginBottom: 6, overflowWrap: 'anywhere' }}><Where s={s} />: {s.text}</li>)}{other.length > 60 && <li>and {other.length - 60} more</li>}</ul> : <p>Nothing on record yet.</p>}</section>
      <FactForm fact={fact} onClose={() => setFact(null)} onSaved={() => { setFact(null); load(); }} />
    </div>
  );
}

export default function TendersPage() {
  const history = useHistory();
  const { search } = useLocation();
  const params = new URLSearchParams(search);
  const id = Number(params.get('id')) || null;
  const tab = params.get('tab') === 'facts' ? 'facts' : 'list';
  const [meta, setMeta] = useState(null);
  const [err, setErr] = useState('');
  const [form, setForm] = useState(false);
  const load = useCallback(() => tenderService.list().then((m) => { setMeta(needParts(m, 'items', 'languages', 'kinds', 'states', 'hints', 'allowance')); setErr(''); }).catch((e) => setErr(errorText(e, 'The tenders could not be loaded.'))), []);
  useEffect(() => { load(); }, [load, id]);
  const go = (q) => history.push(`/tenders${q || ''}`);
  if (!meta) return <div className="hp-page">{err ? <Alert type="error" showIcon message={err} /> : <Skeleton active paragraph={{ rows: 8 }} />}</div>;
  const a = meta.allowance; const left = Math.max(0, a.limit - a.used);
  if (id) return <div className="hp-page" data-testid="tenders"><TenderView key={id} id={id} meta={meta} refreshMeta={load} onBack={() => go()} /></div>;
  return (
    <div className="hp-page" data-testid="tenders">
      <header className="hp-hero">
        <div><h1>Tender helper</h1><p>Upload a client&apos;s HSE questionnaire. Get answers drawn from your own records, each with its source, and a list of what is still missing.</p>
          {meta.pro ? <Button type="primary" size="large" icon={<PlusOutlined />} onClick={() => setForm(true)}>New tender</Button> : <Link to="/subscription"><Button type="primary" size="large" icon={<LockOutlined />}>Get the Pro plan</Button></Link>}</div>
        {meta.pro && <dl><div><dt>AI documents left this month</dt><dd>{left} of {a.limit}</dd></div><div><dt>Each AI run uses</dt><dd>1 document</dd></div></dl>}
      </header>
      {err && <Alert type="error" showIcon message={err} style={{ marginBottom: 12 }} />}
      <Tabs className="tn-tabs" activeKey={tab} onChange={(k) => go(k === 'facts' ? '?tab=facts' : '')} items={[{ key: 'list', label: `Tenders (${meta.items.length})` }, { key: 'facts', label: 'Company facts' }]} />
      {tab === 'facts' ? <Facts meta={meta} /> : meta.items.length === 0 ? (
        <ol className="hp-steps"><li><b>Add the questionnaire</b>Upload the client&apos;s file or paste the questions.</li><li><b>Add what clients always ask</b>Insurance, certificates and staff numbers go in Company facts, once.</li><li><b>Check and confirm</b>Every answer shows the records behind it. You confirm each one.</li><li><b>Send it</b>Download Word, PDF or Excel with your company details.</li></ol>
      ) : (
        <div className="tn-list" data-testid="tender-list">{meta.items.map((t) => (
          <div className="tn-row" key={t.id}>
            <button type="button" onClick={() => go(`?id=${t.id}`)}><b>{t.title}</b><small>{[t.client, t.status !== 'open' && (STATUS.find(([k]) => k === t.status) || [])[1]].filter(Boolean).join(' · ') || 'No client given'}</small></button>
            <div><DueTag t={t} /></div>
            <div>{t.job.status === 'working' ? <Tag color="blue">{t.job.step || 'Working'}</Tag> : <><span className="tn-bar" aria-hidden="true">{['ok', 'draft', 'gap'].map((k) => (t.counts[k] ? <i key={k} className={`tn-${k}`} style={{ width: `${(100 * t.counts[k]) / t.total}%` }} /> : null))}</span><small>{`${t.counts.ok || 0} of ${count(t.total, 'answer')} confirmed${openOf(t.counts) ? `, ${openOf(t.counts)} open` : ''}`}</small></>}</div>
            <Popconfirm title="Delete this tender and its answers?" description="This cannot be undone." okText="Delete" okButtonProps={{ danger: true }} onConfirm={async () => { try { await tenderService.remove(t.id); load(); } catch (e) { message.error(errorText(e)); } }}><Button type="text" danger icon={<DeleteOutlined />} aria-label={`Delete ${t.title}`} /></Popconfirm>
          </div>))}
        </div>
      )}
      <TenderForm open={form} meta={meta} onClose={() => setForm(false)} onSaved={(d) => { setForm(false); go(`?id=${d.id}`); }} />
    </div>
  );
}
