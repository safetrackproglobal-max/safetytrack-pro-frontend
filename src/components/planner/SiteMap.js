// Map of the project sites: shows them in the colour of their state, and draws a point, an area or a route
import React, { useEffect, useMemo, useState } from 'react';
import { CircleMarker, MapContainer, Polygon, Polyline, TileLayer, Tooltip, useMap, useMapEvents } from 'react-leaflet';
import { Alert, Button, Input, Segmented, Space, message } from 'antd';
import { AimOutlined, ClearOutlined, SearchOutlined, UndoOutlined } from '@ant-design/icons';
import { plannerService } from '../../services/plannerService';
import { errorText } from '../../services/siteSafetyService';

const IMAGERY = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
const LABELS = 'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}';
const STREETS = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
export const COLOUR = { stop: '#d92d20', warn: '#f79009', blind: '#7a5af8', ok: '#12b76a', rest: '#2e90fa', off: '#98a2b3' };
const ll = (c) => [c[1], c[0]];
export const pointsOf = (g) => (!g ? [] : g.type === 'Point' ? [ll(g.coordinates)] : g.type === 'LineString' ? g.coordinates.map(ll) : g.coordinates[0].slice(0, -1).map(ll));
export const toGeometry = (shape, pts) => {
  const c = pts.map(([a, b]) => [Number(b.toFixed(6)), Number(a.toFixed(6))]);
  if (shape === 'point') return c.length ? { type: 'Point', coordinates: c[0] } : null;
  if (shape === 'route') return c.length > 1 ? { type: 'LineString', coordinates: c } : null;
  return c.length > 2 ? { type: 'Polygon', coordinates: [[...c, c[0]]] } : null;
};
/** "5.63, -0.017" or a map link with the position in it. */
export const readPosition = (text) => {
  const m = String(text || '').match(/(-?\d{1,2}(?:\.\d+)?)\s*[,;\s]\s*(-?\d{1,3}(?:\.\d+)?)/);
  if (!m) return null;
  const [a, b] = [Number(m[1]), Number(m[2])];
  return Math.abs(a) <= 85 && Math.abs(b) <= 180 ? [a, b] : null;
};

function Fit({ pts, k }) {
  const map = useMap();
  useEffect(() => {
    const t = setTimeout(() => { map.invalidateSize(); if (pts.length === 1) map.setView(pts[0], Math.max(map.getZoom(), 15)); else if (pts.length) map.fitBounds(pts, { padding: [36, 36], maxZoom: 16 }); }, 60);
    return () => clearTimeout(t);
  }, [k]); // eslint-disable-line
  return null;
}
function Click({ onPick }) { useMapEvents({ click: (e) => { const p = e.latlng.wrap(); onPick([p.lat, p.lng]); } }); return null; }
const Tiles = ({ look }) => (look === 'streets' ? <TileLayer key="s" url={STREETS} attribution="&copy; OpenStreetMap contributors" maxZoom={19} />
  : <><TileLayer key="i" url={IMAGERY} attribution="Imagery: Esri, Maxar, Earthstar Geographics" maxZoom={19} /><TileLayer key="l" url={LABELS} maxZoom={19} /></>);
const Look = ({ look, setLook }) => <Segmented size="small" value={look} onChange={setLook} options={[{ value: 'satellite', label: 'Satellite' }, { value: 'streets', label: 'Streets' }]} aria-label="Map style" />;

function Shape({ s, faded, onClick }) {
  const pts = pointsOf(s.geometry); const col = COLOUR[s.colour] || COLOUR.off;
  const tip = <Tooltip permanent={!faded} direction="top" offset={[0, -8]}>{s.name}</Tooltip>;
  const ev = onClick ? { click: () => onClick(s.id) } : undefined;
  if (s.geometry.type === 'Point') return <CircleMarker center={pts[0]} radius={faded ? 6 : 10} eventHandlers={ev} pathOptions={{ color: '#fff', weight: 3, fillColor: col, fillOpacity: faded ? 0.6 : 1 }}>{tip}</CircleMarker>;
  if (s.geometry.type === 'LineString') return <Polyline positions={pts} eventHandlers={ev} pathOptions={{ color: col, weight: faded ? 4 : 7, opacity: faded ? 0.6 : 0.95 }}>{tip}</Polyline>;
  return <Polygon positions={pts} eventHandlers={ev} pathOptions={{ color: col, weight: 3, fillOpacity: faded ? 0.1 : 0.25 }}>{tip}</Polygon>;
}

export function SitesMap({ sites, onSelect }) {
  const [look, setLook] = useState('satellite');
  const all = useMemo(() => sites.flatMap((s) => pointsOf(s.geometry)), [sites]);
  return (
    <div className="sw-map"><MapContainer center={all[0] || [5.6, -0.19]} zoom={12} style={{ height: '100%', width: '100%' }} scrollWheelZoom={false}>
      <Tiles look={look} />{sites.map((s) => <Shape key={`${s.id}${s.colour}`} s={s} onClick={onSelect} />)}<Fit pts={all} k={sites.map((s) => `${s.id}:${s.lat}:${s.lon}`).join()} />
    </MapContainer><div className="sw-map-look"><Look look={look} setLook={setLook} /></div></div>
  );
}

/** Find a place by its name. at: [lat, lon] of the site, so that near places come first. */
export function FindPlace({ at, onPick, label = 'Find a place by name', placeholder = 'Tema General Hospital', extra, start }) {
  const [q, setQ] = useState(''); const [rows, setRows] = useState(null); const [busy, setBusy] = useState(false); const [err, setErr] = useState('');
  const ask = async (v) => { setBusy(true); setErr(''); try { setRows(await plannerService.findPlaces({ ...v, ...(at ? { lat: at[0], lon: at[1] } : {}) })); } catch (e) { setRows(null); setErr(errorText(e)); } setBusy(false); };
  useEffect(() => { setRows(null); setErr(''); }, [start]);
  const go = () => { if (q.trim().length >= 3) ask({ q: q.trim() }); };
  return (
    <div className="sw-find" data-testid="find-place">
      <label>{label}<span className="sw-find-row"><Input value={q} maxLength={120} onChange={(e) => setQ(e.target.value)} onPressEnter={(e) => { e.preventDefault(); go(); }} placeholder={placeholder} allowClear /><Button icon={<SearchOutlined />} loading={busy} disabled={q.trim().length < 3} onClick={go}>Search</Button></span></label>
      {extra && at && <Button loading={busy} onClick={() => ask({ near: extra.kind })}>{extra.text}</Button>}
      {err && <Alert type="warning" showIcon message={err} />}
      {rows && !rows.length && <p role="status">Nothing found. Try another spelling, or click the place on the map.</p>}
      {rows && rows.length > 0 && <ul aria-label="Places found">{rows.map((r) => <li key={`${r.lat}${r.lon}${r.name}`}><button type="button" onClick={() => { setRows(null); onPick(r); }}><b>{r.name}</b><small>{[r.address, r.phone, r.km !== null && `${r.km} km in a straight line`].filter(Boolean).join(', ')}</small></button></li>)}</ul>}
      {rows && <small className="hp-dim">Places from OpenStreetMap. Check that they are right and still open.</small>}
    </div>
  );
}

export const PLACE_COLOUR = { assembly: '#0a7a45', gate: '#1561c9', hospital: '#b42318', clinic: '#b42318', fire_station: '#c4500a', first_aid: '#0a7a45', aed: '#0a7a45' };
const PlaceMark = ({ p, pick, big }) => <CircleMarker center={[p.lat, p.lon]} radius={big ? 11 : 8} eventHandlers={pick ? { click: () => pick(p) } : undefined} pathOptions={{ color: '#fff', weight: 3, fillColor: big ? '#ffd400' : PLACE_COLOUR[p.kind] || '#475467', fillOpacity: 1 }}><Tooltip permanent direction="top" offset={[0, -8]}>{p.name}</Tooltip></CircleMarker>;

/** The site with its emergency places. onPick: click to mark. mark: the place being added. */
export function PlacesMap({ site, places, onPick, mark, wide }) {
  const [look, setLook] = useState('satellite');
  const own = pointsOf(site.geometry); const near = places.filter((p) => p.here).map((p) => [p.lat, p.lon]);
  const pts = mark ? [...own, [mark.lat, mark.lon]] : wide ? [...own, ...places.map((p) => [p.lat, p.lon])] : [...own, ...near];
  return (
    <div className={`sw-map ${onPick ? 'sw-draw' : ''}`} data-testid="places-map"><MapContainer center={own[0]} zoom={16} style={{ height: '100%', width: '100%' }} scrollWheelZoom={!!onPick}>
      <Tiles look={look} />{onPick && <Click onPick={onPick} />}<Shape s={{ ...site, colour: 'rest' }} faded />{places.map((p) => <PlaceMark key={p.id} p={p} />)}{mark && <PlaceMark p={mark} big />}
      <Fit pts={pts} k={`${wide}${mark ? `${mark.jump}` : ''}${places.length}`} />
    </MapContainer><div className="sw-map-look no-print"><Look look={look} setLook={setLook} /></div></div>
  );
}

const HOW = { point: 'Click the map where the site is.', area: 'Click the corners of the site one after the other (at least 3).', route: 'Click along the pipeline or road from start to end (at least 2 points).' };
export function DrawMap({ shape, pts, onChange, others }) {
  const [look, setLook] = useState('satellite'); const [pos, setPos] = useState(''); const [jump, setJump] = useState(0);
  const near = pts.length ? pts : others.flatMap((s) => pointsOf(s.geometry));
  const [focus, setFocus] = useState(near);
  const add = (p) => onChange(shape === 'point' ? [p] : pts.length >= 500 ? pts : [...pts, p]);
  const go = (p, put) => { setFocus([p]); setJump((n) => n + 1); if (put) add(p); };
  const find = () => { const p = readPosition(pos); if (p) { go(p, true); setPos(''); } else message.warning('Type a position like 5.6301, -0.0174'); };
  const here = () => (navigator.geolocation ? navigator.geolocation.getCurrentPosition((g) => go([g.coords.latitude, g.coords.longitude], true), () => message.warning('Your device did not give its position. Click the map or type the position.'), { enableHighAccuracy: true, timeout: 15000 })
    : message.warning('This device cannot give its position.'));
  return (
    <div>
      <p className="hp-dim" id="sw-how">{HOW[shape]}</p>
      <FindPlace at={near[0]} label="Or go to a place by its name" placeholder="Tema harbour" onPick={(r) => go([r.lat, r.lon], shape === 'point')} />
      <div className="sw-map sw-draw" data-testid="site-draw"><MapContainer center={near[0] || [5.6, -0.19]} zoom={near.length ? 13 : 3} style={{ height: '100%', width: '100%' }}>
        <Tiles look={look} /><Click onPick={add} />{others.map((s) => <Shape key={s.id} s={s} faded />)}
        {shape === 'route' && pts.length > 1 && <Polyline positions={pts} pathOptions={{ color: '#ffd400', weight: 5 }} />}
        {shape === 'area' && pts.length > 1 && <Polygon positions={pts} pathOptions={{ color: '#ffd400', weight: 3, fillOpacity: 0.2 }} />}
        {pts.map((p, i) => <CircleMarker key={i} center={p} radius={shape === 'point' ? 10 : 5} pathOptions={{ color: '#0f2a43', weight: 2, fillColor: '#ffd400', fillOpacity: 1 }} />)}
        <Fit pts={focus} k={`${jump}`} />
      </MapContainer><div className="sw-map-look"><Look look={look} setLook={setLook} /></div></div>
      <Space wrap style={{ marginTop: 8 }}>
        <Input value={pos} onChange={(e) => setPos(e.target.value)} onPressEnter={find} placeholder="5.6301, -0.0174" aria-label="Position: latitude, longitude" style={{ width: 190 }} /><Button onClick={find} disabled={!pos.trim()}>Add position</Button>
        <Button icon={<AimOutlined />} onClick={here}>I am there now</Button>
        {shape !== 'point' && <Button icon={<UndoOutlined />} disabled={!pts.length} onClick={() => onChange(pts.slice(0, -1))}>Last point back</Button>}
        <Button icon={<ClearOutlined />} disabled={!pts.length} onClick={() => onChange([])}>Start again</Button>
        <span className="hp-dim" role="status">{pts.length ? (shape === 'point' ? `Marked at ${pts[0][0].toFixed(4)}, ${pts[0][1].toFixed(4)}` : `${pts.length} point${pts.length > 1 ? 's' : ''} marked`) : 'Nothing marked yet'}</span>
      </Space>
    </div>
  );
}
