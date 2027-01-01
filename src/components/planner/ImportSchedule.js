// Take over a schedule from Primavera P6 (.xer, .xml), Microsoft Project (.xml), Excel, CSV, PowerPoint, Word or PDF. First a preview, nothing is saved before the user agrees.
import React, { useEffect, useRef, useState } from 'react';
import { Alert, Button, Checkbox, DatePicker, Input, Modal, Radio, Select, Spin, Table, Upload, message } from 'antd';
import { InboxOutlined } from '@ant-design/icons';
import { plannerService } from '../../services/plannerService';
import { errorText } from '../../services/siteSafetyService';
import { ISO, count, nice, short } from './planUtil';
import { SCHEDULE_TYPES } from './ImportProject';

const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((label, value) => ({ label, value }));
const FRESH = { percent: true, links: true, drop_old: false, open_only: false, skip: [], map: {}, work_days: [0, 1, 2, 3, 4], reason: '' };

export default function ImportSchedule({ open, onClose, pid, onDone, kept = [], start }) {
  const [file, setFile] = useState(null); const [o, setO] = useState(FRESH); const [d, setD] = useState(null); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false); const [all, setAll] = useState(false);
  const turn = useRef(0); const mine = kept.filter((f) => SCHEDULE_TYPES.some((t) => f.filename.toLowerCase().endsWith(t)));
  useEffect(() => { const f = open && start ? mine.find((x) => x.id === start) : null; if (f) setFile({ keptId: f.id, name: f.filename }); }, [open, start]); // eslint-disable-line
  const reset = () => { setFile(null); setO(FRESH); setD(null); setErr(''); setAll(false); };
  const { reason, work_days: wd, percent, links, drop_old: drop, ...look } = o;                       // only these change what the preview shows
  const key = JSON.stringify({ ...look, percent });
  useEffect(() => {
    if (!file) return undefined;
    const n = turn.current + 1; turn.current = n; setBusy(true);
    const t = setTimeout(() => plannerService.importSchedule(pid, file, JSON.parse(key), false).then((r) => { if (turn.current === n) { setD(r); setErr(''); } }).catch((e) => { if (turn.current === n) { setErr(errorText(e)); setD(null); } }).finally(() => { if (turn.current === n) setBusy(false); }), 250);
    return () => clearTimeout(t);
  }, [file, key, pid]);
  const set = (v) => setO((x) => ({ ...x, ...v }));
  const unsure = d?.ask_order && !o.order;
  const no = !d || busy || !d.chosen || unsure || (d.started ? reason.trim().length < 3 : !wd.length);
  const go = async () => {
    setBusy(true);
    try { const r = await plannerService.importSchedule(pid, file, o, true); message.success(`Taken over: ${r.new} new, ${r.changed} changed${r.removed ? `, ${r.removed} taken out` : ''}`, 6); if (r.notes?.length) Modal.info({ title: 'Please check', content: <ul className="hp-ul">{r.notes.map((x) => <li key={x}>{x}</li>)}</ul> }); onDone(r.site); reset(); onClose(); } catch (e) { message.error(errorText(e), 8); }
    setBusy(false);
  };
  const phases = d ? (all ? d.phases : d.phases.slice(0, 12)) : [];
  return (
    <Modal open={open} width={900} title="Take over a schedule" onCancel={() => { reset(); onClose(); }} footer={file ? [<Button key="b" onClick={reset}>Another file</Button>, <Button key="g" type="primary" disabled={no} loading={busy} onClick={go}>{d?.started ? 'Update the work list' : 'Start the project with it'}</Button>] : null}>
      <div data-testid="planner-import">
        {!file && <><Upload.Dragger accept={[...SCHEDULE_TYPES, '.mpp'].join(',')} showUploadList={false} beforeUpload={(f) => { setFile(f); return false; }}><p className="ant-upload-drag-icon"><InboxOutlined /></p><p>Drop the schedule here or click to choose</p><p className="hp-dim">Primavera P6 (.xer or .xml), Microsoft Project (.xml), Excel, CSV, PowerPoint, Word or PDF, up to 25 MB</p></Upload.Dragger>
          {mine.length > 0 && <div style={{ marginTop: 12 }} data-testid="planner-import-kept"><b>Or use a file of this project</b><div className="hp-daybar">{mine.map((f) => <Button key={f.id} onClick={() => setFile({ keptId: f.id, name: f.filename })}>{f.filename}</Button>)}</div></div>}
          <p className="hp-dim" style={{ marginTop: 10 }}>A Microsoft Project .mpp file: open it there and use Save As, XML Format. You see what will change first. Nothing is saved before you agree. A file you drop here is not kept.</p></>}
        {err && <Alert type="error" showIcon message={err} />}
        {file && !d && !err && <p><Spin size="small" /> Reading {file.name}</p>}
        {d && (
          <Spin spinning={busy}>
            {d.columns && <details open={!d.total}><summary><b>Columns of the file</b>{d.sheet && d.sheet !== 'CSV' ? `, sheet "${d.sheet}"` : ''}</summary><div className="hp-map">{Object.entries(d.fields).map(([k, label]) => <label key={k}>{label}<Select allowClear size="small" value={d.guess[k]} aria-label={`Column for ${label}`} onChange={(v) => { const c = { ...d.guess, [k]: v }; if (v === undefined) delete c[k]; set({ columns: c }); }} options={d.columns.map((c, i) => ({ value: i, label: c }))} /></label>)}</div></details>}
            {d.ask_order && <Alert type="warning" showIcon style={{ margin: '10px 0' }} message="Is 03/04 the third of April or the fourth of March?" description={<Radio.Group value={o.order} onChange={(e) => set({ order: e.target.value })} options={[{ value: 'dmy', label: 'Day first: 3 April' }, { value: 'mdy', label: 'Month first: March 4' }]} />} />}
            {d.notes.map((x) => <Alert key={x} type="info" showIcon message={x} style={{ margin: '8px 0' }} />)}
            {d.total > 0 && <>
              <div className="hp-kpis" style={{ marginTop: 10 }}><div><b>{d.chosen}</b><span>of {count(d.total, 'activity', 'activities')} chosen</span></div><div><b>{d.new}</b><span>new</span></div>{d.started && <div><b>{d.changed}</b><span>changed, {d.same} the same</span></div>}<div><b>{d.links}</b><span>links</span></div>{d.first && <div><b>{short(d.first)}</b><span>to {nice(d.last)}</span></div>}</div>
              {d.chosen > d.limit && <Alert type="warning" showIcon message={`A project can have up to ${d.limit.toLocaleString()} activities. Choose fewer phases or a shorter period.`} style={{ marginBottom: 10 }} />}
              <div className="hp-daybar"><span>Only work between</span><DatePicker.RangePicker allowEmpty={[true, true]} format="D MMM YYYY" onChange={(v) => set({ from: v?.[0]?.format(ISO), to: v?.[1]?.format(ISO) })} /><Checkbox checked={o.open_only} onChange={(e) => set({ open_only: e.target.checked })}>Leave out finished work</Checkbox></div>
              <h4>Phases ({d.phases.length})</h4>
              <div className="hp-phase-map">{phases.map((x) => <div key={x.name}><Checkbox checked={!o.skip.includes(x.name)} onChange={(e) => set({ skip: e.target.checked ? o.skip.filter((y) => y !== x.name) : [...o.skip, x.name] })}>{x.name} <span className="hp-dim">({x.count})</span></Checkbox>
                {d.plan_phases.length > 0 && <Select size="small" allowClear placeholder={x.plan || 'Keep this name'} value={o.map[x.name]} aria-label={`Phase of the plan for ${x.name}`} onChange={(v) => { const m = { ...o.map, [x.name]: v }; if (!v) delete m[x.name]; set({ map: m }); }} options={d.plan_phases.map((v) => ({ value: v, label: v }))} />}</div>)}</div>
              {d.phases.length > phases.length && <Button type="link" onClick={() => setAll(true)}>Show all {d.phases.length} phases</Button>}
              {d.plan_phases.length > 0 && <p className="hp-dim">Choose the phase of your HSE plan where the names differ. The risks, hold points and PPE of that phase then show with the work.</p>}
              <Table size="small" rowKey={(_, i) => i} dataSource={d.sample} pagination={{ pageSize: 6, hideOnSinglePage: true, showSizeChanger: false }} scroll={{ x: 640 }} columns={[{ title: 'Activity', dataIndex: 'title' }, { title: 'Phase', dataIndex: 'phase', width: 160 }, { title: 'Dates', width: 150, render: (_, r) => `${short(r.start)} to ${short(r.end)}` }, { title: 'Done', dataIndex: 'percent', width: 64, render: (v) => `${v}%` }, { title: 'Links', dataIndex: 'links', width: 60 }]} />
              <div className="hp-share-parts" style={{ marginTop: 10 }}><Checkbox checked={percent} onChange={(e) => set({ percent: e.target.checked })}>Take the percent done from the file. Blocked work keeps its progress.</Checkbox><Checkbox checked={links} onChange={(e) => set({ links: e.target.checked })}>Take the links between activities</Checkbox>
                {d.started && d.not_begun > 0 && <Checkbox checked={drop} onChange={(e) => set({ drop_old: e.target.checked })}>Take out {count(d.not_begun, 'activity', 'activities')} that {d.not_begun === 1 ? 'is' : 'are'} not in the file and {d.not_begun === 1 ? 'has' : 'have'} not begun</Checkbox>}</div>
              {d.started ? <><label className="hp-label" htmlFor="hp-imp-why">Reason, kept in the audit trail</label><Input id="hp-imp-why" maxLength={1000} value={reason} onChange={(e) => set({ reason: e.target.value })} placeholder="For example: revision 3 of the contractor's schedule" /></>
                : <><span className="hp-label">Working days</span><Checkbox.Group value={wd} onChange={(v) => set({ work_days: v })} options={WEEK} /></>}
            </>}
          </Spin>)}
      </div>
    </Modal>
  );
}
