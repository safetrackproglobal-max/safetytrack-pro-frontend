// A new project, or the sites of one, from files of other programs: PowerPoint, Word, PDF, Excel, Primavera P6, Microsoft Project, Google Earth maps.
// The files are read first. Nothing is saved before the person has checked it.
import React, { useEffect, useRef, useState } from 'react';
import { Alert, Button, Checkbox, DatePicker, Input, InputNumber, Modal, Radio, Select, Spin, Tag, Upload, message } from 'antd';
import { CheckCircleOutlined, CloseCircleOutlined, DeleteOutlined, InboxOutlined, RobotOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { plannerService } from '../../services/plannerService';
import { errorText } from '../../services/siteSafetyService';
import { ISO, count, nice } from './planUtil';
import './importProject.css';

export const SCHEDULE_TYPES = ['.xer', '.xml', '.xlsx', '.xlsm', '.xls', '.csv', '.pptx', '.docx', '.pdf'];
const MAP_TYPES = ['.kml', '.kmz', '.geojson'];
const ALL = [...SCHEDULE_TYPES, ...MAP_TYPES, '.txt', '.md', '.png', '.jpg', '.jpeg', '.webp', '.mpp', '.ppt', '.doc'];
const KIND = { station: 'Station or depot', plant: 'Plant or factory', pipeline: 'Pipeline section', road: 'Road or rail section', building: 'Building', tank_farm: 'Tank farm', camp: 'Camp or office', quarry: 'Quarry or mine', marine: 'Port or marine', other: 'Other' };
const SHAPE = { Point: 'a point', LineString: 'a route', Polygon: 'an area' };

// one site without a place: look it up by its name
function FindPlace({ name, near, onPick }) {
  const [rows, setRows] = useState(null); const [q, setQ] = useState(name); const [busy, setBusy] = useState(false);
  const look = async () => {
    setBusy(true);
    try { setRows(await plannerService.findPlaces({ q: near && !q.toLowerCase().includes(near.toLowerCase()) ? `${q}, ${near}` : q })); } catch (e) { message.error(errorText(e)); }
    setBusy(false);
  };
  return (
    <div className="ip-find"><Input.Search size="small" value={q} maxLength={120} aria-label={`Search the place of ${name}`} enterButton="Find on the map" loading={busy} onChange={(e) => setQ(e.target.value)} onSearch={look} />
      {rows && (rows.length ? <Radio.Group onChange={(e) => onPick(rows[e.target.value])}>{rows.slice(0, 5).map((r, i) => <Radio key={`${r.lat}${r.lon}`} value={i}>{r.name}{r.address ? <small className="hp-dim"> {r.address}</small> : null}</Radio>)}</Radio.Group> : <small className="hp-dim">Nothing found. Write the town too, or add this site later on the map.</small>)}
    </div>
  );
}

function SiteRows({ sites, set, near }) {
  const change = (i, v) => set(sites.map((s, j) => (j === i ? { ...s, ...v } : s)));
  return (
    <ul className="ip-sites" data-testid="import-sites">{sites.map((s, i) => (
      <li key={s.key}><Checkbox checked={s.on && !!s.geometry} disabled={!s.geometry} aria-label={`Add ${s.name}`} onChange={(e) => change(i, { on: e.target.checked })} />
        <div><div className="ip-row"><Input size="small" value={s.name} maxLength={120} aria-label="Name of the site" onChange={(e) => change(i, { name: e.target.value })} /><Select size="small" value={s.kind} aria-label={`Kind of ${s.name}`} onChange={(kind) => change(i, { kind })} options={Object.entries(KIND).map(([value, label]) => ({ value, label }))} /></div>
          {s.geometry ? <small className="hp-dim">{s.place ? `Place: ${s.place}` : `On the map as ${SHAPE[s.geometry.type]}`}. From {s.from === 'AI' ? 'the text, read by AI' : s.from}</small> : <FindPlace name={s.name} near={near} onPick={(r) => change(i, { geometry: { type: 'Point', coordinates: [r.lon, r.lat] }, on: true, place: [r.name, r.address].filter(Boolean).join(', ') })} />}</div></li>))}</ul>
  );
}

const keyed = (rows, old = []) => rows.map((s, i) => old.find((o) => o.first === s.name) || { ...s, first: s.name, key: `${i}${s.name}`, on: !!s.geometry });
const csv = (rows) => `\ufeff${[['Activity name', 'Phase', 'Start', 'Finish'], ...rows.map((a) => [a.title, a.phase, a.start, a.end])].map((r) => r.map((c) => `"${String(c || '').replace(/"/g, '""')}"`).join(',')).join('\r\n')}`;

export async function addSites(pid, sites, tell) {
  const bad = [];
  for (const [i, s] of sites.entries()) {
    tell?.(`Adding site ${i + 1} of ${sites.length}`);
    try { await plannerService.addSite(pid, { name: s.name.trim(), kind: s.kind, geometry: s.geometry }); } catch (e) { bad.push(`${s.name}: ${errorText(e)}`); }
  }
  return bad;
}

const Drop = ({ busy, text, accept, take }) => (
  <Upload.Dragger multiple accept={accept.join(',')} showUploadList={false} disabled={busy} beforeUpload={(f, all) => { if (f === all[0]) take(all); return false; }}>
    <p className="ant-upload-drag-icon">{busy ? <Spin /> : <InboxOutlined />}</p><p>{busy ? 'Reading the files' : text}</p></Upload.Dragger>
);

// reads the chosen files again when one is added or taken out
function useRead() {
  const [files, setFiles] = useState([]); const [d, setD] = useState(null); const [err, setErr] = useState(''); const [busy, setBusy] = useState(''); const turn = useRef(0);
  const read = async (list, ai) => {
    const n = turn.current + 1; turn.current = n;
    setFiles(list); setErr('');
    if (!list.length) { setD(null); setBusy(''); return null; }
    setBusy(ai ? 'ai' : 'read');
    try { const r = await plannerService.readProject(list, ai); if (turn.current === n) setD(r); return turn.current === n ? r : null; } catch (e) { if (turn.current === n) setErr(errorText(e)); return null; } finally { if (turn.current === n) setBusy(''); }
  };
  const add = (more) => { const names = new Set(more.map((f) => f.name)); return read([...files.filter((f) => !names.has(f.name)), ...more].slice(0, 12)); };
  const reset = () => { turn.current += 1; setFiles([]); setD(null); setErr(''); setBusy(''); };
  return { files, d, err, busy, add, read, reset };
}

const FileList = ({ d, onRemove }) => (
  <ul className="ip-files">{d.files.map((f) => <li key={f.name} className={f.error ? 'bad' : ''}>{f.error ? <CloseCircleOutlined aria-hidden="true" /> : <CheckCircleOutlined aria-hidden="true" />}<div><b>{f.name}</b>
    <small>{f.error || [f.schedule && `schedule with ${count(f.schedule.total, 'activity', 'activities')}${f.schedule.ask_order ? '' : `, ${nice(f.schedule.first)} to ${nice(f.schedule.last)}`}`, f.sites && count(f.sites, 'site'), f.characters && `${f.characters.toLocaleString()} characters of text`].filter(Boolean).join(', ') || f.note || 'kept for the plan'}{!f.error && f.note && (f.characters || f.schedule) ? `. ${f.note}` : ''}</small></div>
    <Button type="text" size="small" icon={<DeleteOutlined />} aria-label={`Take out ${f.name}`} onClick={() => onRemove(f.name)} /></li>)}</ul>
);

const NONE = { name: '', client: '', location: '', country: '', project_type: '', workforce: null, start_date: null, end_date: null, standards: '' };

export function ImportProject({ open, onClose, onDone, maxFiles }) {
  const x = useRead(); const [v, setV] = useState(NONE); const touched = useRef(new Set()); const [sites, setSites] = useState([]); const [acts, setActs] = useState([]); const [first, setFirst] = useState('schedule'); const [pick, setPick] = useState(null); const [work, setWork] = useState(''); const [bad, setBad] = useState(null);
  const { d } = x;
  const reset = () => { x.reset(); setV(NONE); touched.current = new Set(); setSites([]); setActs([]); setFirst('schedule'); setPick(null); setWork(''); setBad(null); };
  const take = (r) => {
    if (!r) return;
    setV((o) => { const n = { ...o }; Object.keys(NONE).forEach((k) => { if (!touched.current.has(k)) n[k] = r.details[k] ?? NONE[k]; }); return n; });
    setSites((o) => keyed(r.sites, o)); if (r.ai) setActs(r.activities); else setActs([]);
  };
  const set = (k, val) => { touched.current.add(k); setV((o) => ({ ...o, [k]: val })); };
  const schedules = [...(d?.files || []).filter((f) => f.schedule && f.keep).map((f) => ({ value: f.name, label: `${f.name} (${count(f.schedule.total, 'activity', 'activities')})` })), ...(acts.length ? [{ value: '*ai', label: `${count(acts.length, 'activity', 'activities')} found in the text by AI` }] : [])];
  const chosen = schedules.some((s) => s.value === pick) ? pick : schedules[0]?.value;
  const src = (k) => (d && !touched.current.has(k) && d.sources[k] && v[k] ? <small className="ip-src">from {d.sources[k] === 'AI' ? 'the text, read by AI' : d.sources[k]}</small> : null);
  const ready = sites.filter((s) => s.on && s.geometry && s.name.trim().length > 1);
  const create = async () => {
    setWork('Creating the project'); let p;
    try {
      p = await plannerService.create({ name: v.name.trim(), client: v.client, location: v.location, country: v.country, project_type: v.project_type, standards: v.standards, workforce: v.workforce || null, start_date: v.start_date, end_date: v.end_date });
    } catch (e) { message.error(errorText(e), 7); setWork(''); return; }
    const wrong = []; let bring = null;                       // from here on the project exists: a file that fails is told, the rest goes on
    const keep = x.files.filter((f) => d.files.find((y) => y.name === f.name)?.keep).sort((a, b) => (b.name === chosen) - (a.name === chosen));
    if (chosen === '*ai') keep.unshift(new File([csv(acts)], 'Activities found in the text.csv', { type: 'text/csv' }));
    for (const f of keep.slice(0, maxFiles)) {
      setWork(`Saving ${f.name}`);
      try { const r = await plannerService.upload(p.id, f); if (f.name === chosen || (chosen === '*ai' && f.name === 'Activities found in the text.csv')) bring = r.data.data.id; } catch (e) { wrong.push(`${f.name}: ${errorText(e)}`); }
    }
    if (keep.length > maxFiles) wrong.push(`A project keeps up to ${maxFiles} files. ${count(keep.length - maxFiles, 'file was', 'files were')} not saved.`);
    wrong.push(...await addSites(p.id, ready, setWork));
    setWork('');
    const go = () => { reset(); onDone(p.id, first === 'schedule' && bring ? bring : null); };
    if (wrong.length) setBad({ wrong, go }); else { message.success(`Project created${ready.length ? ` with ${count(ready.length, 'site')}` : ''}`); go(); }
  };
  const close = () => { if (!work) { if (bad) bad.go(); else { reset(); onClose(); } } };
  const okName = v.name.trim().length >= 3;
  return (
    <Modal open={open} width={860} title="Import a project" onCancel={close} maskClosable={false} destroyOnClose footer={bad ? [<Button key="g" type="primary" onClick={bad.go}>Open the project</Button>] : d ? [<Button key="b" disabled={!!work} onClick={reset}>Start again</Button>, <Button key="g" type="primary" disabled={!okName || !!x.busy} loading={!!work} onClick={create}>{work || 'Create the project'}</Button>] : null}>
      <div data-testid="project-import" className="ip">
        {bad ? <Alert type="warning" showIcon message="The project is created. This part could not be taken over:" description={<ul className="hp-ul">{bad.wrong.map((w) => <li key={w}>{w}</li>)}</ul>} /> : <>
          <Drop busy={x.busy === 'read'} accept={ALL} text={d ? 'Add more files of this project' : 'Drop the files of your project here, or click to choose'} take={async (l) => take(await x.add(l))} />
          {!d && <div className="ip-kinds"><p>One file is enough. Several files together give more.</p><ul><li><b>PowerPoint, Word, PDF</b> name, client, dates, tables with activities, scope of work</li><li><b>Primavera P6</b> .xer or .xml export</li><li><b>Microsoft Project</b> save as XML first</li><li><b>Excel, CSV</b> schedule, project form, or a list of sites with positions</li><li><b>Google Earth</b> .kml or .kmz with stations, routes and areas</li></ul><p className="hp-dim">You check everything first. Nothing is saved before you agree.</p></div>}
          {x.err && <Alert type="error" showIcon message={x.err} style={{ marginTop: 10 }} />}
          {d && <><FileList d={d} onRemove={async (n) => { const left = x.files.filter((f) => f.name !== n); if (!left.length) reset(); else take(await x.read(left)); }} />
            {d.has_text && !d.ai && <div className="ip-ai"><RobotOutlined aria-hidden="true" /><div><b>Is something missing?</b><small>AI can read the free text for work with dates, places and details. It sends the text to our AI provider and uses one of your {d.questions_left} questions left this month. What does not stand in your file is taken out.</small></div><Button loading={x.busy === 'ai'} disabled={!d.questions_left} onClick={async () => { const r = await x.read(x.files, true); if (r) { take(r); message.success(`AI found ${count(r.activities.length, 'activity', 'activities')} with dates and ${count(r.sites.length, 'site')}`); } }}>Read with AI</Button></div>}
            {d.ai && d.left_out > 0 && <p className="hp-dim">{count(d.left_out, 'item', 'items')} of the AI did not match your text or had no clear date, so {d.left_out === 1 ? 'it was' : 'they were'} taken out.</p>}
            <h4>1. Check the project</h4>
            <div className="ip-form">
              <label className="wide">Project name<Input value={v.name} status={okName ? '' : 'warning'} maxLength={200} onChange={(e) => set('name', e.target.value)} placeholder="Give the project a name" />{src('name')}</label>
              <label>Client<Input value={v.client} maxLength={200} onChange={(e) => set('client', e.target.value)} />{src('client')}</label>
              <label>Type of work<Input value={v.project_type} maxLength={200} onChange={(e) => set('project_type', e.target.value)} />{src('project_type')}</label>
              <label>Site or city<Input value={v.location} maxLength={200} onChange={(e) => set('location', e.target.value)} />{src('location')}</label>
              <label>Country<Input value={v.country} maxLength={80} onChange={(e) => set('country', e.target.value)} />{src('country')}</label>
              <label>Start and end<DatePicker.RangePicker allowEmpty={[true, true]} format="D MMM YYYY" value={[v.start_date ? dayjs(v.start_date) : null, v.end_date ? dayjs(v.end_date) : null]} onChange={(r) => { set('start_date', r?.[0]?.format(ISO) || null); set('end_date', r?.[1]?.format(ISO) || null); }} />{src('start_date')}</label>
              <label>Workers at the peak<InputNumber min={1} max={100000} precision={0} value={v.workforce} onChange={(n) => set('workforce', n)} style={{ width: '100%' }} />{src('workforce')}</label>
            </div>
            <h4>2. Sites {sites.length > 0 && <Tag>{ready.length} of {sites.length} will be added</Tag>}</h4>
            {sites.length ? <SiteRows sites={sites} set={setSites} near={v.location || v.country} /> : <p className="hp-dim">No sites in these files. You can add them later on the map, or add a Google Earth file or a sheet with the columns name, latitude and longitude.</p>}
            <h4>3. Schedule</h4>
            {schedules.length ? <><Select value={chosen} onChange={setPick} options={schedules} aria-label="Which schedule" style={{ width: '100%', marginBottom: 8 }} />
              <Radio.Group value={first} onChange={(e) => setFirst(e.target.value)} className="ip-first"><Radio value="schedule">Check the schedule and start the project with it</Radio><Radio value="plan">Write the HSE plan first. The schedule stays with the project, and the plan uses it.</Radio></Radio.Group></>
              : <p className="hp-dim">No list of activities with dates was found. {d.has_text && !d.ai ? 'Use "Read with AI" for dates inside sentences.' : 'You can take over a schedule later.'}</p>}
          </>}
        </>}
      </div>
    </Modal>
  );
}

export function ImportSites({ open, pid, near, onClose, onDone }) {
  const x = useRead(); const [sites, setSites] = useState([]); const [work, setWork] = useState(''); const [bad, setBad] = useState([]);
  useEffect(() => { if (!open) { x.reset(); setSites([]); setBad([]); } }, [open]); // eslint-disable-line
  const ready = sites.filter((s) => s.on && s.geometry && s.name.trim().length > 1);
  const go = async () => {
    setWork('Adding the sites'); const wrong = await addSites(pid, ready, setWork); setWork('');
    await onDone(); if (wrong.length) { setBad(wrong); setSites((o) => o.filter((s) => wrong.some((w) => w.startsWith(`${s.name}: `)))); } else { message.success(`${count(ready.length, 'site')} added`); onClose(); }
  };
  return (
    <Modal open={open} width={720} title="Import sites" onCancel={() => !work && onClose()} footer={x.d ? [<Button key="g" type="primary" disabled={!ready.length} loading={!!work} onClick={go}>{work || `Add ${count(ready.length, 'site')}`}</Button>] : null}>
      <div data-testid="sites-import" className="ip"><Drop busy={!!x.busy} accept={[...MAP_TYPES, '.xlsx', '.xlsm', '.xls', '.csv', '.pptx', '.docx']} text="Drop a map or a list of sites here, or click to choose" take={async (l) => { const r = await x.read(l.slice(0, 5)); if (r) setSites(keyed(r.sites)); }} />
        {!x.d && <p className="hp-dim" style={{ marginTop: 10 }}>Google Earth (.kml, .kmz), GeoJSON, or a sheet with the columns name, latitude and longitude. Points, routes and areas keep their shape.</p>}
        {x.err && <Alert type="error" showIcon message={x.err} style={{ marginTop: 10 }} />}
        {bad.length > 0 && <Alert type="warning" showIcon style={{ marginTop: 10 }} message="These could not be added:" description={<ul className="hp-ul">{bad.map((w) => <li key={w}>{w}</li>)}</ul>} />}
        {x.d && (sites.length ? <SiteRows sites={sites} set={setSites} near={near} /> : <Alert type="info" showIcon style={{ marginTop: 10 }} message={x.d.files.find((f) => f.error)?.error || 'No sites with a position were found. A sheet needs the columns name, latitude and longitude.'} />)}
      </div>
    </Modal>
  );
}
