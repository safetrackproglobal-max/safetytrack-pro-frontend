// One live alert of a site, opened from the notification or e-mail: what is wrong, who is affected, what to do, and one button to answer
import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Alert, Button, Checkbox, Input, Popconfirm, Skeleton, Tag, message } from 'antd';
import { plannerService } from '../services/plannerService';
import { errorText } from '../services/siteSafetyService';
import { when } from '../components/planner/planUtil';
import PhoneAlerts from '../components/common/PhoneAlerts';
import WindReading from '../components/planner/WindReading';
import { AlertLanguage, InWords, T } from '../components/common/Words';
import './projectPlanner.css';

const SAID = { acting: 'is acting on it', stopped: 'stopped the work', continue: 'lets the work go on' };

export default function SiteAlertPage() {
  const { id } = useParams();
  const [a, setA] = useState(null); const [err, setErr] = useState(''); const [busy, setBusy] = useState(''); const [note, setNote] = useState(''); const [why, setWhy] = useState(false); const [done, setDone] = useState([]);
  const load = useCallback(() => plannerService.alert(id).then((r) => { setA(r); setErr(''); }).catch((e) => setErr(errorText(e))), [id]);
  useEffect(() => { setA(null); setDone([]); setWhy(false); setNote(''); load(); const t = setInterval(() => { if (!document.hidden) load(); }, 60000); return () => clearInterval(t); }, [load]);
  if (!a) return <div className="hp sw-one">{err ? <Alert type="error" showIcon message={err} description="The alert may belong to another company, or its site was deleted." /> : <Skeleton active paragraph={{ rows: 8 }} />}</div>;
  const send = async (action, more = {}) => {
    setBusy(action);
    try { setA(await plannerService.answerAlert(id, { action, note: note.trim(), ...more })); setNote(''); setWhy(false); message.success('Recorded'); } catch (e) { message.error(errorText(e), 6); }
    setBusy('');
  };
  const over = a.status === 'cleared'; const work = a.works.filter((w) => w.kind); const people = a.works.filter((w) => !w.kind);
  const checks = a.restart || [];
  return (
    <div className="hp sw-one" data-testid="site-alert"><InWords d={a} load={() => plannerService.alertWords(id)}>
      <section className={`hp-card sw-big ${over ? 'over' : a.level}`}>
        <p className="sw-place">{a.site}, {a.project}</p>
        <h1><T t={a.title} /></h1>
        <p><Tag color={over ? 'green' : a.level === 'stop' ? 'red' : 'orange'}><T short t={over ? 'Over' : a.level === 'stop' ? 'We suggest to stop the affected work' : 'Get ready'} /></Tag>{!over && a.status === 'open' && <Tag><T t="Waiting for an answer" short /></Tag>}</p>
        <p className="sw-text"><T t={a.text} /></p>
        {a.answered_by && a.decision && <p role="status"><b>{a.answered_by} {SAID[a.decision]}</b>{a.note ? `: ${a.note}` : ''} <small>({when(a.answered_at)})</small></p>}
        {over && <p role="status"><b>The danger was over at {when(a.cleared_at)}.</b>{a.restarted_by ? ` ${a.restarted_by} did the restart checks.` : ''}</p>}
        {!over && <div className="sw-answer">
          {a.decision !== 'acting' && !a.decision && <Button type="primary" size="large" danger={a.level === 'stop'} loading={busy === 'acting'} onClick={() => send('acting')}><T t="I'm acting on it" short /></Button>}
          {a.decision !== 'stopped' && <Button size="large" loading={busy === 'stopped'} onClick={() => send('stopped')}><T t="The work is stopped" short /></Button>}
          {a.decision !== 'continue' && <Button size="large" onClick={() => setWhy(!why)} aria-expanded={why}><T t="The work can go on" short /></Button>}
        </div>}
        {why && !over && <div className="sw-why"><label htmlFor="sw-note">Why is it safe? This is recorded with your name.</label><Input.TextArea id="sw-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} autoSize={{ minRows: 2, maxRows: 5 }} placeholder="For example: wind measured at the hook is 5 m/s, small load" />
          <Button type="primary" disabled={note.trim().length < 10} loading={busy === 'continue'} onClick={() => send('continue')}>Record and go on</Button></div>}
        {!over && a.status === 'open' && a.next_step_at && <p className="hp-dim">Without an answer the next person is told at {when(a.next_step_at)}.</p>}
      </section>
      {(work.length > 0 || people.length > 0) && <section className="hp-card"><h2><T t="Who is affected" /></h2><ul className="sw-plain">{work.map((w) => <li key={`${w.kind}${w.ref_id}`}><b>{w.name}</b>: <T t={w.why} /></li>)}{people.map((w) => <li key={w.type}><b>{w.name}</b>{w.why ? `: ${w.why}` : ''}</li>)}</ul></section>}
      {!over && a.todo.length > 0 && <section className="hp-card"><h2><T t="What to do now" /></h2><ol className="sw-plain">{a.todo.map((t) => <li key={t}><T t={t} /></li>)}</ol>
        <div className="sw-tools">{['wind', 'data'].includes(a.family) && <WindReading siteId={a.site_id} name={a.site} onDone={load} />}<Link to={`/site-emergency/${a.site_id}`}><Button><T t="Emergency plan" short /></Button></Link></div>
        {a.family === 'fire' && a.staff && <Popconfirm title="Is this heat your own flare, furnace or kiln? Heat within 1 km of it will not be reported again." okText="Yes, it is ours" onConfirm={() => send('known_heat')}><Button loading={busy === 'known_heat'}>It is a known flare or furnace</Button></Popconfirm>}</section>}
      {over && !a.restarted_at && checks.length > 0 && <section className="hp-card" data-testid="restart"><h2><T t="Before the work starts again" /></h2><Checkbox.Group className="sw-checks" value={done} onChange={setDone} options={checks.map((c) => ({ label: <T t={c} />, value: c }))} />
        <Button type="primary" size="large" disabled={done.length < checks.length} loading={busy === 'restart'} onClick={() => send('restart', { confirm: true })}>The checks are done</Button></section>}
      {a.others.length > 0 && <section className="hp-card"><h2>Also open at {a.site}</h2><ul className="sw-plain">{a.others.map((o) => <li key={o.id}><Link to={`/site-alert/${o.id}`}><T t={o.title} /></Link></li>)}</ul></section>}
      <PhoneAlerts compact />
      <AlertLanguage onChange={load} />
      <section className="hp-card"><h2>What happened</h2><ol className="sw-events">{a.events.map((e, i) => <li key={i}><small>{when(e.at)}</small><span>{e.by ? <b>{e.by} </b> : null}{e.what}</span></li>)}</ol>
        {a.staff && <Link to={`/project-planner?id=${a.project_id}&tab=sites`}>All sites of this project</Link>}</section>
      <p className="hp-dim">Weather comes from a service checked every 15 minutes, fires from satellites a few times a day. Always check on site.</p>
    </InWords></div>
  );
}
