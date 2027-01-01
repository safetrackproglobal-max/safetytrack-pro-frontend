// The daily log. An empty field means "not recorded". Without signal it waits on the device; a log saved by someone else is never overwritten silently.
import React, { useEffect, useState } from 'react';
import { Alert, Button, Form, Input, InputNumber, message } from 'antd';
import { plannerService } from '../../services/plannerService';
import { saveDay } from '../../services/plannerOffline';
import { errorText } from '../../services/siteSafetyService';

export default function DayLog({ day, d, counts, locked, setSite, pid, onQueued, draft, parts = [] }) {
  const [form] = Form.useForm(); const [busy, setBusy] = useState(false); const [clash, setClash] = useState(null);
  useEffect(() => { form.resetFields(); form.setFieldsValue(draft?.body || d || {}); setClash(null); }, [day, d?.logged_at, draft?.at]); // eslint-disable-line
  const send = async (body) => {
    setBusy(true);
    try {
      const r = await saveDay(pid, day, body);
      if (r.queued) { message.info('No signal. The log is kept on this device and sent when you are back online.', 6); onQueued(); } else { setSite(r.site); message.success('Daily log saved'); }
      setClash(null);
    } catch (e) { if ((e?.status || e?.response?.status) === 409 && /saved a log/.test(errorText(e))) setClash({ body, text: errorText(e) }); else message.error(errorText(e), 7); }
    setBusy(false);
  };
  const submit = (v) => send({ ...Object.fromEntries(['workers', 'hours', ...counts.map((k) => k.key)].map((k) => [k, v[k] ?? null])), supervisor: v.supervisor || '', weather: v.weather || '', work_done: v.work_done || '', problems: v.problems || '', base: draft?.body?.base ?? d?.logged_at ?? null });
  const sum = (k) => { const v = parts.map((x) => x[k]).filter((x) => x !== null && x !== undefined); return v.length ? v.reduce((a, b) => a + b, 0) : null; }; const people = sum('workers'); const hours = sum('hours');
  const reload = async () => { try { setSite(await plannerService.site(pid)); setClash(null); } catch (e) { message.error(errorText(e)); } };
  return (
    <section className="hp-card" data-testid="planner-log"><h3>Daily log</h3><p className="hp-dim">{draft ? 'Waiting on this device until you have signal.' : d?.logged ? `Saved${d.logged_by ? ` by ${d.logged_by}` : ''}. You can still change it.` : 'Leave a field empty when it was not recorded. It is never counted as zero.'}</p>
      {clash && <Alert type="warning" showIcon style={{ marginBottom: 12 }} message={clash.text} action={<div className="hp-daybar" style={{ marginBottom: 0 }}><Button size="small" onClick={reload}>Show the saved log</Button><Button size="small" danger loading={busy} onClick={() => send({ ...clash.body, force: true })}>Save mine over it</Button></div>} />}
      <Form form={form} layout="vertical" onFinish={submit} disabled={locked}>
        <Form.Item name="supervisor" label="Supervisor of the day"><Input maxLength={160} /></Form.Item>
        <div className="hp-log">
          <Form.Item name="workers" label="Workers"><InputNumber min={0} max={100000} precision={0} /></Form.Item><Form.Item name="hours" label="Hours worked, all people"><InputNumber min={0} max={2000000} /></Form.Item>
          {counts.map((k) => <Form.Item key={k.key} name={k.key} label={k.label}><InputNumber min={0} max={10000} precision={0} /></Form.Item>)}
        </div>
        {!locked && (people !== null || hours !== null) && <p className="hp-dim">The logs of {parts.length === 1 ? 'one site' : `${parts.length} sites`} say {[people !== null && `${people} workers`, hours !== null && `${hours} hours`].filter(Boolean).join(' and ')}. <button type="button" className="hp-linkish" onClick={() => form.setFieldsValue({ ...(people !== null ? { workers: people } : {}), ...(hours !== null ? { hours } : {}) })}>Use these numbers</button></p>}
        <Form.Item name="weather" label="Weather"><Input maxLength={200} /></Form.Item>
        <Form.Item name="work_done" label="Work done"><Input.TextArea maxLength={4000} autoSize={{ minRows: 2, maxRows: 8 }} /></Form.Item>
        <Form.Item name="problems" label="Problems and what was done about them"><Input.TextArea maxLength={4000} autoSize={{ minRows: 2, maxRows: 8 }} /></Form.Item>
        <Button type="primary" htmlType="submit" loading={busy}>Save the log</Button>
      </Form></section>
  );
}
