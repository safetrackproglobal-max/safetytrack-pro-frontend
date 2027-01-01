// One activity of the running project: progress, what stops it, permits and checks, and the form to change it.
import React, { useEffect, useState } from 'react';
import { AutoComplete, Button, Checkbox, DatePicker, Drawer, Empty, Form, Input, InputNumber, Modal, Select, Slider, Tag } from 'antd';
import { EditOutlined, LinkOutlined, UnlockOutlined, WarningOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { Link } from 'react-router-dom';
import { plannerService } from '../../services/plannerService';
import { AfterEditor } from './Schedule';
import { ISO, count, isStopped, nice, short, stateOf, stops, when } from './planUtil';

/** Kinds of work for which most companies ask a permit. Only a hint in the form: the user decides. */
const OFTEN = { hot_work: 'Hot work permit', confined_space: 'Confined space entry permit', excavation: 'Excavation permit', work_at_height: 'Work at height permit', lifting: 'Lifting permit', electrical: 'Electrical work permit', line_breaking: 'Line breaking permit', radiography: 'Radiography permit', diving: 'Diving permit' };
const LOOKS = [['hot_work', /weld|grind|torch|gas cut|hot work|flame/i], ['confined_space', /confined|tank (entry|clean)|vessel entry|manhole|(enter|inside) (the )?tank/i], ['excavation', /excavat|trench|digging|piling/i], ['lifting', /\blift(?!t)|crane|hoist/i], ['work_at_height', /height|roof|ladder|steel erection/i], ['line_breaking', /line break|flange open/i], ['radiography', /radiograph|x.?ray/i], ['diving', /\bdiving|underwater/i], ['electrical', /switchgear|energi[sz]|live electrical/i]];
export const permitHint = (title) => { const x = LOOKS.find(([, rx]) => rx.test(title || '')); return x ? OFTEN[x[0]] : null; };

const CHECK = { go: ['green', 'Ready Check: ready'], stop: ['red', 'Ready Check: stop'], stopped: ['red', 'Ready Check: work stopped'] };

/** Questions for "Unblock" and for the ground review; both go to the shared Reason window. */
export const askRelease = (pid, a, save, setAsk) => setAsk({
  title: a.blocked ? 'Unblock this activity' : 'Release this activity', ok: a.blocked ? 'Unblock' : 'Release', text: a.title,
  warn: [a.blocked && a.block_reason, ...(a.holds || []).filter((h) => !h.released && h.kind !== 'ground').map((h) => h.text)].filter(Boolean).join(' ') || null,
  fields: [{ name: 'reason', label: 'What was done so the work can go on?', rows: 3, hint: 'Kept with your name and the time in Versions & audit. A new warning needs a new release.' }],
  run: (v) => save(() => plannerService.release(pid, a.id, v.reason), 'Released. The reason is recorded.'),
});
export const askGround = (pid, a, save, setAsk) => setAsk({
  title: 'Record the geotechnical review', ok: 'Record the review', text: a.title, warn: (a.holds || []).filter((h) => !h.released && h.kind === 'ground').map((h) => h.text).join(' ') || null,
  fields: [{ name: 'name', label: 'Who reviewed the ground?', max: 160 }, { name: 'qualification', label: 'Qualification', max: 200, hint: 'Shown as declared. The planner cannot check it.' }, { name: 'note', label: 'Result and conditions', rows: 3 }],
  run: (v) => save(() => plannerService.geo(pid, a.id, v), 'The review is recorded'),
});

export function Holds({ a, pid, locked, save, setAsk }) {
  const open = (a.holds || []).filter((h) => !h.released);
  const ground = open.some((h) => h.kind === 'ground'); const other = a.blocked || open.some((h) => h.kind !== 'ground');
  if (!a.blocked && !open.length) return a.release && a.percent < 100 ? <small className="hp-dim">Released by {a.release.by}, {when(a.release.at)}: {a.release.reason}</small> : null;
  return (
    <div className={a.blocked || stops(a).length ? 'hp-stop' : 'hp-hold'} role="note">
      {a.blocked && <p><WarningOutlined /> <b>Blocked{a.blocked_on ? ` since ${short(a.blocked_on)}` : ''}:</b> {a.block_reason || 'No reason was recorded.'}</p>}
      {open.map((h) => <p key={h.key}><WarningOutlined /> {h.effect === 'block' ? <b>Do not start or continue: </b> : null}{h.text}</p>)}
      {!locked && <div>{other && <Button size="small" icon={<UnlockOutlined />} onClick={() => askRelease(pid, a, save, setAsk)} aria-label={`${a.blocked ? 'Unblock' : 'Release'}: ${a.title}`}>{a.blocked ? 'Unblock' : 'Release with a reason'}</Button>}
        {ground && <Button size="small" onClick={() => askGround(pid, a, save, setAsk)} aria-label={`Geotechnical review: ${a.title}`}>Record geotechnical review</Button>}</div>}
    </div>
  );
}

/** An open live alert of the site where this work is done. */
export const AlertTag = ({ a }) => (a.alert ? <Link to={`/site-alert/${a.alert.id}`}><Tag color={a.alert.level === 'stop' ? 'red' : 'orange'} icon={<WarningOutlined />}>Site alert: {a.alert.title}</Tag></Link> : null);

export function Badges({ a, onLink, locked }) {
  const c = a.check ? CHECK[a.check.result] || ['orange', 'Ready Check: released'] : null;
  if (!a.permit && !a.permits?.length && !a.needs_check && !c && !a.geo && !a.alert) return null;
  return (
    <div className="hp-badges">
      <AlertTag a={a} />
      {(a.permits || []).map((x) => <Link key={x.id} to="/document-management?tab=ptw"><Tag color={x.colour}>Permit {x.number}: {x.state}</Tag></Link>)}
      {a.permit && !a.permits?.length && <><Link to="/document-management?tab=ptw"><Tag color="orange">Permit required: {a.permit}</Tag></Link>{!locked && <button type="button" className="hp-linkish" onClick={() => onLink(a)} aria-label={`Link a permit to ${a.title}`}><LinkOutlined /> Link it</button>}</>}
      {c ? <Link to="/ready-check"><Tag color={c[0]}>{c[1]}, {when(a.check.at)}</Tag></Link> : a.needs_check && a.percent < 100 && <Link to="/ready-check"><Tag color="orange">Ready Check required</Tag></Link>}
      {a.geo && <Tag color="green">Ground reviewed by {a.geo.name} ({a.geo.qualification}, declared)</Tag>}
    </div>
  );
}

export function ActivityRow({ a, today, locked, save, onEdit, pid, setAsk, onLink, firms = [], sites = [] }) {
  const spot = sites.find((c) => c.id === a.site_id); const firm = firms.find((c) => c.id === a.contractor_id); const x = a.expected;
  const [pc, setPc] = useState(a.percent);
  useEffect(() => { setPc(a.percent); }, [a.percent]);
  const stuck = a.blocked || stops(a).length > 0;
  const put = async (v) => { if (!await save(() => plannerService.saveActivity(pid, a.id, v))) setPc(a.percent); };
  const change = (v) => { if (v === a.percent) return; if (stuck && v > a.percent) { setPc(a.percent); askRelease(pid, a, save, setAsk); } else put({ percent: v }); };
  const [color, label] = stateOf(a, today);
  return (
    <div className="hp-act" data-testid="planner-activity">
      <div><b>{a.title}</b> <Tag color={color}>{label}</Tag><small>{a.phase}. {short(a.start)} to {short(a.end)}{spot ? `. ${spot.name}` : ''}{firm ? `. ${firm.name}` : ''}{a.owner ? `. ${a.owner}` : ''}{a.area ? `. Area: ${a.area}` : ''}{a.note ? `. ${a.note}` : ''}</small>
        {x?.shift > 0 && a.percent < 100 && <small className="hp-later">Expected end {short(x.end)}, {count(x.shift, 'working day')} later than planned</small>}
        <Badges a={a} onLink={onLink} locked={locked} /></div>
      <div className="hp-act-do"><Slider min={0} max={100} step={5} value={pc} disabled={locked || stuck} onChange={setPc} onChangeComplete={change} ariaLabelForHandle={`Percent done: ${a.title}`} /><span>{pc}%</span>
        <Button size="small" disabled={locked || stuck || a.percent === 100} onClick={() => put({ percent: 100 })} aria-label={`Done: ${a.title}`}>Done</Button><Button size="small" type="text" icon={<EditOutlined />} disabled={locked} onClick={() => onEdit(a)} aria-label={`Change ${a.title}`} /></div>
      <Holds a={a} pid={pid} locked={locked} save={save} setAsk={setAsk} />
    </div>
  );
}

export function BlockedList({ open, onClose, rows, today, locked, save, pid, setAsk }) {
  const list = rows.filter((a) => isStopped(a, today));
  return (
    <Drawer open={open} onClose={onClose} width={Math.min(620, window.innerWidth)} title={`Blocked activities (${list.length})`}>
      <div data-testid="planner-blocked">{!list.length && <Empty description="Nothing is blocked." />}
        {list.map((a) => <section key={a.id} className="hp-card"><h4>{a.title}</h4><p className="hp-dim">{a.phase}. Responsible: {a.owner || 'nobody named'}. {a.blocked && a.blocked_on ? `Blocked since ${nice(a.blocked_on)}, ${dayjs(today).diff(dayjs(a.blocked_on), 'day')} days.` : 'Held by a warning or a permit.'} {a.percent}% done.</p><AlertTag a={a} />
          <Holds a={a} pid={pid} locked={locked} save={save} setAsk={setAsk} /></section>)}</div>
    </Drawer>
  );
}

export function EditActivity({ a, phases, people, areas, onClose, save, pid, acts = [], firms = [], sites = [] }) {
  const [form] = Form.useForm();
  const blocked = Form.useWatch('blocked', form); const cancelled = Form.useWatch('cancelled', form); const title = Form.useWatch('title', form); const permit = Form.useWatch('permit', form); const hint = permit ? null : permitHint(title);
  useEffect(() => { if (a) { form.resetFields(); form.setFieldsValue({ blocked: false, cancelled: false, percent: 0, ...a, after: a.after || [], contractor_id: a.contractor_id || undefined, site_id: a.site_id || a.site_guess || undefined, dates: a.start ? [dayjs(a.start), dayjs(a.end)] : null }); } }, [a, form]);
  const ok = async () => {
    const got = await form.validateFields().catch(() => null);
    if (!got) return;
    const { dates, ...v } = got;
    const body = { ...v, start: dates[0].format(ISO), end: dates[1].format(ISO), needs_check: !!v.needs_check, people: v.people ?? null, supervisors: v.supervisors ?? null };
    ['owner', 'note', 'permit', 'area', 'equipment'].forEach((k) => { body[k] = v[k] || ''; });
    if (sites.length) body.site_id = v.site_id || null; else delete body.site_id;
    body.contractor_id = v.contractor_id || null; body.after = (v.after || []).filter((x) => x.id);
    if (JSON.stringify(body.after) === JSON.stringify(a.after || [])) delete body.after;
    if (a.blocked) { delete body.blocked; delete body.block_reason; }                 // only "Unblock" lifts it, with a reason
    if (!a.id) delete body.cancelled;
    if (body.percent === a.percent) delete body.percent;
    if (await save(() => (a.id ? plannerService.saveActivity(pid, a.id, body) : plannerService.addActivity(pid, body)), 'Saved')) onClose();
  };
  const why = (message) => [{ required: true, whitespace: true, min: 3, message }];
  return (
    <Modal open={!!a} onCancel={onClose} onOk={ok} okText="Save" title={a?.id ? 'Change the activity' : 'Add an activity'} width={680} forceRender>
      <Form form={form} layout="vertical">
        <Form.Item name="title" label="Activity" rules={[{ required: true, min: 3, message: 'Give the activity a name' }]}><Input maxLength={300} /></Form.Item>
        <div className="hp-form">
          <Form.Item name="phase" label="Phase"><Select allowClear options={phases.map((x) => ({ value: x, label: x }))} /></Form.Item>
          <Form.Item name="dates" label="Planned start and end" rules={[{ required: true, message: 'Choose the dates' }]}><DatePicker.RangePicker format="D MMM YYYY" style={{ width: '100%' }} /></Form.Item>
          <Form.Item name="owner" label="Who is responsible" extra="A colleague chosen from the list gets the alerts."><AutoComplete maxLength={120} options={people.map((x) => ({ value: x.name }))} filterOption={(q, o) => o.value.toLowerCase().includes(q.toLowerCase())} /></Form.Item>
          {sites.length > 0 && <Form.Item name="site_id" label="Site" extra={a && !a.site_id && a.site_guess ? 'Suggested from the name. Save to keep it.' : 'The weather and the permits there are compared with this work.'}><Select allowClear placeholder="Whole project" options={sites.map((x) => ({ value: x.id, label: x.name }))} /></Form.Item>}
          <Form.Item name="area" label="Area on site" extra="Work in the same area is checked for clashes."><AutoComplete maxLength={120} options={areas.map((value) => ({ value }))} filterOption={(q, o) => o.value.toLowerCase().includes(q.toLowerCase())} /></Form.Item>
          <Form.Item name="contractor_id" label="Subcontractor" extra={firms.length ? undefined : 'Add them under Subcontractors first.'}><Select allowClear disabled={!firms.length} placeholder="Own team" options={firms.filter((c) => c.active || c.id === a?.contractor_id).map((c) => ({ value: c.id, label: c.name }))} /></Form.Item>
          <Form.Item name="percent" label="Percent done"><InputNumber min={0} max={100} precision={0} disabled={a?.blocked} style={{ width: '100%' }} /></Form.Item>
          <Form.Item name="permit" label="Permit needed" extra={hint && <>This kind of work often needs one. <button type="button" className="hp-linkish" onClick={() => form.setFieldsValue({ permit: hint })}>Fill in: {hint}</button></>}><Input maxLength={200} placeholder="For example: hot work. Empty means none." /></Form.Item>
          <Form.Item name="people" label="People needed"><InputNumber min={0} max={100000} precision={0} style={{ width: '100%' }} /></Form.Item>
          <Form.Item name="supervisors" label="Supervisors needed"><InputNumber min={0} max={100000} precision={0} style={{ width: '100%' }} /></Form.Item>
        </div>
        <Form.Item name="after" label="Starts after"><AfterEditor options={acts.filter((x) => x.id !== a?.id).map((x) => ({ value: x.id, label: `${x.title} (${short(x.start)} to ${short(x.end)})` }))} /></Form.Item>
        <Form.Item name="equipment" label="Equipment needed"><Input maxLength={300} placeholder="For example: 50 t crane, 2 gas detectors" /></Form.Item>
        <Form.Item name="needs_check" valuePropName="checked"><Checkbox>A Ready Check is needed before this work starts</Checkbox></Form.Item>
        {a?.blocked ? <p className="hp-dim">This activity is blocked: {a.block_reason}. Close this window and use Unblock.</p> : (
          <><Form.Item name="blocked" valuePropName="checked"><Checkbox disabled={cancelled}>The work cannot go on (blocked)</Checkbox></Form.Item>
            {blocked && <Form.Item name="block_reason" label="Why is it blocked?" rules={why('Say why the work is blocked')}><Input.TextArea maxLength={1000} autoSize={{ minRows: 2, maxRows: 6 }} placeholder="For example: waiting for the scaffold tag" /></Form.Item>}</>)}
        {a?.id && <><Form.Item name="cancelled" valuePropName="checked"><Checkbox disabled={blocked}>This activity is cancelled</Checkbox></Form.Item>
          {cancelled && <Form.Item name="cancel_reason" label="Why is it cancelled?" rules={why('Give the reason')}><Input.TextArea maxLength={1000} autoSize={{ minRows: 2, maxRows: 6 }} /></Form.Item>}</>}
        <Form.Item name="note" label="Note"><Input.TextArea maxLength={1000} autoSize={{ minRows: 2, maxRows: 6 }} /></Form.Item>
      </Form>
    </Modal>
  );
}
