// Emergency plan of one site: where to meet, whom to call, the nearest hospital. Everybody of the company can open and print it; the HSE staff writes it.
// A place is added by a click on the map, by its name, from the list of what is near, by its position, or where the person stands
import React, { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Alert, AutoComplete, Button, Input, InputNumber, Modal, Popconfirm, Select, Skeleton, Space, Tag, message } from 'antd';
import { AimOutlined, CheckOutlined, DeleteOutlined, EditOutlined, PhoneOutlined, PlusOutlined, PrinterOutlined } from '@ant-design/icons';
import { plannerService } from '../services/plannerService';
import { errorText } from '../services/siteSafetyService';
import { FindPlace, PlacesMap, pointsOf, readPosition } from '../components/planner/SiteMap';
import './projectPlanner.css';

const tel = (p) => `tel:${String(p).replace(/[^0-9+*#]/g, '')}`;
const Call = ({ phone, big }) => <a className={big ? 'se-call big' : 'se-call'} href={tel(phone)}><PhoneOutlined aria-hidden="true" /> {phone}</a>;
const way = (p) => `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lon}`;
const NEAR = { hospital: 'Show hospitals near the site', clinic: 'Show clinics near the site', fire_station: 'Show fire stations near the site', police: 'Show police near the site' };
const SAID = { map: 'Marked on the map.', name: 'Found by name.', nearby: 'From the list of near places.', position: 'From the typed position.', device: 'Where you are.' };

function PlaceDialog({ d, place, onClose, onDone }) {
  const [v, setV] = useState(null); const [pos, setPos] = useState(''); const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  useEffect(() => { setErr(''); setPos(''); setV(place ? { kind: 'assembly', name: '', phone: '', address: '', note: '', minutes: null, jump: 0, ...place } : null); }, [place]);
  if (!v) return null;
  const set = (x) => setV((o) => ({ ...o, ...x })); const kind = d.kinds.find((k) => k.key === v.kind); const own = pointsOf(d.geometry)[0]; const marked = v.lat !== undefined && v.lat !== null;
  const mark = (lat, lon, source, more = {}) => { setErr(''); setV((o) => ({ ...o, ...more, lat, lon, source, jump: source === 'map' ? o.jump : o.jump + 1 })); };
  const found = (source) => (r) => mark(r.lat, r.lon, source, { name: r.name, address: r.address || v.address, phone: r.phone || v.phone, ...(r.kind && !v.id ? { kind: r.kind } : {}) });
  const typed = () => { const p = readPosition(pos); if (p) { mark(p[0], p[1], 'position'); setPos(''); } else setErr('Type a position like 5.6301, -0.0174'); };
  const here = () => (navigator.geolocation ? navigator.geolocation.getCurrentPosition((g) => mark(g.coords.latitude, g.coords.longitude, 'device'), () => setErr('Your device did not give its position. Click the map or search by name.'), { enableHighAccuracy: true, timeout: 15000 }) : setErr('This device cannot give its position.'));
  const save = async () => {
    if (!marked) { setErr('Click the place on the map, or find it by its name.'); return; }
    setBusy(true); setErr('');
    try { const { jump, ...b } = v; onDone(await plannerService.savePlace(d.site_id, b)); message.success('Saved'); onClose(); } catch (e) { setErr(errorText(e)); }
    setBusy(false);
  };
  return (
    <Modal open title={v.id ? `Change ${v.name}` : 'Add a place'} onCancel={onClose} onOk={save} okText="Save" confirmLoading={busy} width={820} destroyOnClose className="sw-dialog">
      <div className="hp-two"><label>What is it?<Select value={v.kind} onChange={(k) => set({ kind: k })} options={d.kinds.map((k) => ({ value: k.key, label: k.label }))} aria-label="What is it?" style={{ width: '100%' }} /></label>
        <label>Name<Input value={v.name} maxLength={160} onChange={(e) => set({ name: e.target.value })} placeholder={kind.here ? 'North gate car park' : kind.label} /></label></div>
      <h4>Where is it?</h4>
      <FindPlace at={own} start={v.kind} onPick={found('name')} label="Find it by name" placeholder={kind.nearby ? 'Tema General Hospital' : 'Street, building or place'} extra={kind.nearby ? { kind: v.kind, text: NEAR[v.kind] } : null} />
      <p className="hp-dim">Or click the place on the map.</p>
      <PlacesMap site={{ name: d.site, geometry: d.geometry, id: d.site_id }} places={d.places.filter((p) => p.id !== v.id)} mark={marked ? { ...v, name: v.name || kind.label } : null} onPick={([a, b]) => mark(a, b, 'map')} />
      <Space wrap style={{ marginTop: 8 }}><Input value={pos} onChange={(e) => setPos(e.target.value)} onPressEnter={typed} placeholder="5.6301, -0.0174" aria-label="Position: latitude, longitude" style={{ width: 180 }} /><Button onClick={typed} disabled={!pos.trim()}>Use this position</Button><Button icon={<AimOutlined />} onClick={here}>I am there now</Button>
        <span className="hp-dim" role="status">{marked ? `${SAID[v.source] || ''} ${Number(v.lat).toFixed(4)}, ${Number(v.lon).toFixed(4)}` : 'Nothing marked yet'}</span></Space>
      <div className="hp-two" style={{ marginTop: 12 }}><label>Phone<Input value={v.phone || ''} maxLength={40} onChange={(e) => set({ phone: e.target.value })} inputMode="tel" /></label>
        {!kind.here && <label>Travel time in minutes<InputNumber value={v.minutes} min={0} max={1440} onChange={(x) => set({ minutes: x })} aria-label="Travel time in minutes" style={{ width: '100%' }} /></label>}
        <label>Note<Input value={v.note || ''} maxLength={300} onChange={(e) => set({ note: e.target.value })} placeholder={kind.here ? 'Behind the store, key at the gate' : 'Emergency entrance on the north side'} /></label></div>
      {!kind.here && <p className="hp-dim">Drive the way once and write the real time. Ask if they treat emergencies day and night.</p>}
      {err && <Alert type="error" showIcon message={err} />}
    </Modal>
  );
}

function PlanDialog({ d, open, onClose, onDone }) {
  const [v, setV] = useState(null); const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  useEffect(() => { if (open) { setErr(''); const c = d.plan.contacts; setV({ number: d.plan.number || d.suggest?.number || '', alarm: d.plan.alarm || '', rescue: d.plan.rescue || '', notes: d.plan.notes || '', contacts: c.length ? c : [{ name: '', job: '', phone: '' }] }); } }, [open]); // eslint-disable-line
  if (!open || !v) return null;
  const set = (x) => setV((o) => ({ ...o, ...x })); const row = (i, x) => set({ contacts: v.contacts.map((c, j) => (j === i ? { ...c, ...x } : c)) });
  const save = async () => { setBusy(true); setErr(''); try { onDone(await plannerService.saveEmergency(d.site_id, v)); message.success('Saved'); onClose(); } catch (e) { setErr(errorText(e)); } setBusy(false); };
  return (
    <Modal open title="Numbers, contacts and rescue" onCancel={onClose} onOk={save} okText="Save" confirmLoading={busy} width={760} destroyOnClose className="sw-dialog">
      <div className="hp-two"><label>Emergency number of this country<Input value={v.number} maxLength={40} onChange={(e) => set({ number: e.target.value })} inputMode="tel" placeholder="112" /></label><label>How the alarm sounds<Input value={v.alarm} maxLength={300} onChange={(e) => set({ alarm: e.target.value })} placeholder="Three long horns" /></label></div>
      <h4>Who to call, in this order</h4>
      {v.contacts.map((c, i) => <div className="se-row" key={i}><AutoComplete value={c.name} onChange={(name) => row(i, { name })} onSelect={(name) => { const p = (d.people || []).find((x) => x.name === name); if (p) row(i, { name, job: c.job || p.job, phone: c.phone || p.phone }); }} options={(d.people || []).filter((p) => p.name.toLowerCase().includes((c.name || '').toLowerCase())).slice(0, 20).map((p) => ({ value: p.name }))}><Input placeholder="Name" aria-label={`Name of contact ${i + 1}`} maxLength={120} /></AutoComplete>
        <Input value={c.job} maxLength={80} onChange={(e) => row(i, { job: e.target.value })} placeholder="Job" aria-label={`Job of contact ${i + 1}`} /><Input value={c.phone} maxLength={40} onChange={(e) => row(i, { phone: e.target.value })} placeholder="Phone" inputMode="tel" aria-label={`Phone of contact ${i + 1}`} />
        <Button icon={<DeleteOutlined />} onClick={() => set({ contacts: v.contacts.filter((_, j) => j !== i) })} aria-label={`Remove contact ${i + 1}`} /></div>)}
      {v.contacts.length < 12 && <Button icon={<PlusOutlined />} onClick={() => set({ contacts: [...v.contacts, { name: '', job: '', phone: '' }] })}>Add a contact</Button>}
      <label className="hp-label" htmlFor="se-rescue">How people are rescued from height, tanks and trenches</label><Input.TextArea id="se-rescue" value={v.rescue} maxLength={1000} autoSize={{ minRows: 3, maxRows: 8 }} onChange={(e) => set({ rescue: e.target.value })} placeholder="Who does it, with what equipment, and where it is kept" />
      <label className="hp-label" htmlFor="se-notes">Anything else</label><Input.TextArea id="se-notes" value={v.notes} maxLength={1000} autoSize={{ minRows: 2, maxRows: 8 }} onChange={(e) => set({ notes: e.target.value })} />
      <p className="hp-dim">Everybody of your company who opens this plan can see the names and numbers. Ask people before you write their private number.</p>
      {err && <Alert type="error" showIcon message={err} />}
    </Modal>
  );
}

export default function SiteEmergencyPage() {
  const { id } = useParams();
  const [d, setD] = useState(null); const [err, setErr] = useState(''); const [place, setPlace] = useState(null); const [edit, setEdit] = useState(false); const [busy, setBusy] = useState(''); const [wide, setWide] = useState(false);
  const load = useCallback(() => plannerService.emergency(id).then((r) => { setD(r); setErr(''); }).catch((e) => setErr(errorText(e))), [id]);
  useEffect(() => { setD(null); load(); }, [load]);
  if (!d) return <div className="hp sw-one">{err ? <Alert type="error" showIcon message={err} description="The site may belong to another company, or it was deleted." /> : <Skeleton active paragraph={{ rows: 8 }} />}</div>;
  const run = async (k, fn, ok) => { setBusy(k); try { setD(await fn()); message.success(ok); } catch (e) { message.error(errorText(e)); } setBusy(''); };
  const P = d.plan; const here = d.places.filter((p) => p.here); const out = d.places.filter((p) => !p.here); const meet = here.filter((p) => p.kind === 'assembly');
  const line = (p) => <li key={p.id}><div><b>{p.name}</b> <Tag>{p.label}</Tag><small>{[p.address, p.note, p.km > 0.05 && (p.km < 1 ? `${Math.round(p.km * 1000)} m from the site` : `${p.km.toFixed(1)} km in a straight line`), p.minutes !== null && `${p.minutes} minutes by car`].filter(Boolean).join('. ')}</small>{p.phone && <Call phone={p.phone} />}</div>
    <Space wrap className="no-print">{!p.here && <a href={way(p)} target="_blank" rel="noreferrer"><Button size="small">Show the way</Button></a>}{d.staff && <><Button size="small" icon={<EditOutlined />} onClick={() => setPlace(p)} aria-label={`Change ${p.name}`} /><Popconfirm title={`Take ${p.name} out of the plan?`} onConfirm={() => run('del', () => plannerService.removePlace(d.site_id, p.id), 'Taken out')}><Button size="small" icon={<DeleteOutlined />} aria-label={`Take ${p.name} out`} /></Popconfirm></>}</Space></li>;
  const sg = d.suggest;
  return (
    <div className="hp sw-one sb se" data-testid="site-emergency">
      <section className="hp-card se-head"><p className="sw-place">{d.project}</p><h1>Emergency plan: {d.site}</h1>
        <div className="se-first"><div><small>Call</small>{P.number ? <Call phone={P.number} big /> : <b>No number yet</b>}</div><div><small>Meet at</small><b>{meet.length ? meet.map((m) => m.name).join(' or ') : 'No assembly point yet'}</b></div>{P.alarm && <div><small>Alarm</small><b>{P.alarm}</b></div>}</div>
        <p className="hp-dim">Site position for the rescue service: {d.lat.toFixed(5)}, {d.lon.toFixed(5)}</p>
        <Space wrap className="no-print"><Button icon={<PrinterOutlined />} onClick={() => window.print()}>Print for the notice board</Button>{d.staff && <><Button type="primary" icon={<PlusOutlined />} onClick={() => setPlace({ kind: meet.length ? out.some((p) => p.kind === 'hospital') ? 'first_aid' : 'hospital' : 'assembly' })}>Add a place</Button><Button icon={<EditOutlined />} onClick={() => setEdit(true)}>Numbers and contacts</Button></>}</Space>
        {d.staff && d.missing.length > 0 && <Alert className="no-print" type="warning" showIcon style={{ marginTop: 12 }} message={`Still open: ${d.missing.join(', ')}`} />}
        {d.staff && sg?.hospital && !out.some((p) => p.kind === 'hospital') && <Alert className="no-print" type="info" showIcon style={{ marginTop: 8 }} message={`Your first aid page names ${sg.hospital} for this site.`} action={<Button size="small" onClick={() => setPlace({ kind: 'hospital', name: sg.hospital, phone: sg.phone, minutes: sg.minutes, address: sg.address })}>Use it</Button>} />}
      </section>
      <section className="hp-card"><h2>On the site</h2><PlacesMap site={{ name: d.site, geometry: d.geometry, id: d.site_id }} places={d.places} wide={wide} />{out.length > 0 && <Button className="no-print" size="small" style={{ marginTop: 8 }} onClick={() => setWide(!wide)}>{wide ? 'Show only the site' : 'Show also hospital and fire station'}</Button>}
        {here.length ? <ul className="sw-permits">{here.map(line)}</ul> : <p>No place is marked yet.</p>}</section>
      <section className="hp-card"><h2>Help from outside</h2>{out.length ? <ul className="sw-permits">{out.map(line)}</ul> : <p>No hospital or fire station is chosen yet.</p>}</section>
      <section className="hp-card"><h2>Who to call</h2>{P.contacts.length ? <ol className="se-contacts">{P.contacts.map((c) => <li key={c.name + c.phone}><span><b>{c.name}</b>{c.job && <small>{c.job}</small>}</span><Call phone={c.phone} /></li>)}</ol> : <p>Nobody is on the list yet.</p>}</section>
      {(P.rescue || P.notes) && <section className="hp-card">{P.rescue && <><h2>How people are rescued</h2><p className="se-text">{P.rescue}</p></>}{P.notes && <><h2>Also important</h2><p className="se-text">{P.notes}</p></>}</section>}
      <section className="hp-card"><p>{P.checked_on ? `Checked on ${new Date(`${P.checked_on}T12:00:00`).toLocaleDateString()}${P.checked_by ? ` by ${P.checked_by}` : ''}.` : 'Nobody has confirmed this plan yet.'} Walk the way out and call the numbers once before you confirm.</p>
        {d.staff && <Button className="no-print" icon={<CheckOutlined />} loading={busy === 'ok'} disabled={d.missing.some((m) => !/year/.test(m))} onClick={() => run('ok', () => plannerService.saveEmergency(d.site_id, { checked: true }), 'Confirmed')}>I have checked this plan today</Button>}</section>
      <Space wrap className="no-print"><Link to="/first-aid">First aid guides</Link>{d.staff && <Link to={`/project-planner?id=${d.project_id}&tab=sites`}>All sites of this project</Link>}</Space>
      <PlaceDialog d={d} place={place} onClose={() => setPlace(null)} onDone={setD} /><PlanDialog d={d} open={edit} onClose={() => setEdit(false)} onDone={setD} />
    </div>
  );
}
