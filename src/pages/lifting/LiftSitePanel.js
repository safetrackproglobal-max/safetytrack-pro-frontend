// Real site for a lift plan (2026-12-25): where the crane stands (map / GPS / typed), which way is north on the
// drawing, the ground under the 3D model (satellite or the plan's background drawing / drone photo), buildings from
// OpenStreetMap added as outline obstacles, DXF in / out, and 3D models (GLB / OBJ / IFC) placed on the site.
import React, { useEffect, useState } from 'react';
import { Alert, Button, Checkbox, Col, Input, InputNumber, Row, Segmented, Select, Slider, Space, Switch, Table, Tag, Typography, Upload, message } from 'antd';
import { MapContainer, TileLayer, Marker, Polygon, CircleMarker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import api from '../../services/api';
import { saveBlob, fileSafe } from './svgExport';
import { modelFootprint } from './siteContext';

const { Text, Paragraph } = Typography;
const uid = () => Math.random().toString(36).slice(2, 10);
const XY = (pts) => (pts || []).map((q) => (Array.isArray(q) ? { x: q[0], y: q[1] } : q));
const IMAGERY = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
const LABELS = 'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}';
const STREETS = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
const camIcon = L.divIcon({ className: '', html: '<div style="width:22px;height:22px;border-radius:50%;background:#0ea5e9;border:2px solid #fff;color:#fff;font-size:12px;line-height:18px;text-align:center">&#128247;</div>', iconSize: [22, 22], iconAnchor: [11, 11] });
// two matching points (image pixels -> plan metres) -> the 4 image corners in plan metres (similarity: scale, turn, shift)
export function placeImage(w, h, p1, q1, p2, q2) {
  const a = { re: 0, im: 0 }; const dw = { re: p2.u - p1.u, im: p2.v - p1.v }; const dz = { re: q2.x - q1.x, im: q2.y - q1.y };
  const den = dw.re * dw.re + dw.im * dw.im; if (den < 1) return null;
  a.re = (dz.re * dw.re + dz.im * dw.im) / den; a.im = (dz.im * dw.re - dz.re * dw.im) / den;
  const map = (u, v) => ({ x: +(q1.x + a.re * (u - p1.u) - a.im * (v - p1.v)).toFixed(2), y: +(q1.y + a.im * (u - p1.u) + a.re * (v - p1.v)).toFixed(2) });
  return { corners: [map(0, 0), map(w, 0), map(w, h), map(0, h)], metres_per_px: +Math.hypot(a.re, a.im).toFixed(4) };
}
const pin = L.divIcon({ className: '', html: '<div style="width:18px;height:18px;border-radius:50%;background:#f59e0b;border:3px solid #fff;box-shadow:0 0 0 2px #b45309"></div>', iconSize: [18, 18], iconAnchor: [9, 9] });


// plan metres <-> geographic, same maths as the backend (lift_site.py): drawing "up" points at true bearing north_deg
const RE = 6378137;
export function toPlan(geo, origin, lat, lon) {
  const e = ((lon - geo.lon) * Math.PI / 180) * RE * Math.cos(geo.lat * Math.PI / 180);
  const n = ((lat - geo.lat) * Math.PI / 180) * RE;
  const t = ((geo.north_deg || 0) * Math.PI) / 180;
  return { x: +(origin.x + e * Math.cos(t) - n * Math.sin(t)).toFixed(2), y: +(origin.y - (n * Math.cos(t) + e * Math.sin(t))).toFixed(2) };
}
export function toGeo(geo, origin, x, y) {
  const dx = x - origin.x; const dy = -(y - origin.y); const t = ((geo.north_deg || 0) * Math.PI) / 180;
  const e = dx * Math.cos(t) + dy * Math.sin(t); const n = -dx * Math.sin(t) + dy * Math.cos(t);
  return { lat: geo.lat + (n / RE) * 180 / Math.PI, lon: geo.lon + (e / (RE * Math.cos(geo.lat * Math.PI / 180))) * 180 / Math.PI };
}
// two control points (drawing x/y + map lat/lon each) -> crane lat/lon, north_deg and the drawing scale found
export function alignTwoPoints(origin, a, b) {
  const lat0 = a.lat; const lon0 = a.lon; const k = Math.cos(lat0 * Math.PI / 180);
  const en = (q) => ({ e: ((q.lon - lon0) * Math.PI / 180) * RE * k, n: ((q.lat - lat0) * Math.PI / 180) * RE });
  const ea = en(a); const eb = en(b);
  const pv = { x: b.x - a.x, y: -(b.y - a.y) }; const ev = { x: eb.e - ea.e, y: eb.n - ea.n };
  const lp = Math.hypot(pv.x, pv.y); const le = Math.hypot(ev.x, ev.y);
  if (lp < 1 || le < 1) return null;
  const t = Math.atan2(pv.y, pv.x) - Math.atan2(ev.y, ev.x);         // plan = R(t) * EN
  const scale = le / lp;
  // crane offset from point a in EN: R(-t) * (origin - a) in plan-up metres x scale
  const ox = (origin.x - a.x) * scale; const oy = -(origin.y - a.y) * scale;
  const ce = ox * Math.cos(-t) - oy * Math.sin(-t); const cn = ox * Math.sin(-t) + oy * Math.cos(-t);
  return { lat: +(lat0 + (cn / RE) * 180 / Math.PI).toFixed(7), lon: +(lon0 + (ce / (RE * k)) * 180 / Math.PI).toFixed(7),
    north_deg: +((((t * 180) / Math.PI) % 360 + 360) % 360).toFixed(1), scale: +scale.toFixed(4) };
}

const hasGeoOf = (g) => g && g.lat != null && g.lon != null;

function ClickToSet({ onPick }) {
  useMapEvents({ click: (e) => onPick(e.latlng.lat, e.latlng.lng) });
  return null;
}

export default function LiftSitePanel({ plan, form, set, update, disabled, onModelsChange }) {
  const d = form.data || {};
  const geo = d.geo || {};
  const site3d = d.site3d || {};
  const shapes = (form.drawing && form.drawing.shapes) || [];
  const [busy, setBusy] = useState('');
  const [bld, setBld] = useState(null);
  const [pickB, setPickB] = useState({});
  const [dxf, setDxf] = useState(null);
  const [mapMode, setMapMode] = useState('crane');       // crane | trace | align
  const [trace, setTrace] = useState([]);
  const [traceH, setTraceH] = useState(null);
  const [traceName, setTraceName] = useState('');
  const [al, setAl] = useState({ a: {}, b: {} });          // alignment points: {x, y, lat, lon}
  const [terrain, setTerrain] = useState(null);
  const [mapStyle, setMapStyle] = useState(() => localStorage.getItem('liftsite:map') || 'satellite');
  const [photoPick, setPhotoPick] = useState(null);       // own drone / site photo being placed: {file_id, url, w, h, img: [], map: []}
  const [placing, setPlacing] = useState(null);            // site photo being placed on the map by hand (file_id)
  const [tiles, setTiles] = useState({ url: IMAGERY, attribution: 'Imagery: Esri, Maxar, Earthstar Geographics' });
  useEffect(() => { api.get('/lifting/site/config').then((r) => { const c = r.data && r.data.data; if (c && c.tile_url) setTiles({ url: c.tile_url, attribution: c.attribution }); }).catch(() => {}); }, []);
  const files = (plan.files || []).filter((f) => f.kind === 'model');
  const models = d.models || [];

  const setGeo = (patch) => set('geo', { lat: geo.lat, lon: geo.lon, north_deg: geo.north_deg || 0, ...patch });
  const gps = () => {
    if (!navigator.geolocation) { message.info('This browser cannot read the location.'); return; }
    navigator.geolocation.getCurrentPosition((p) => setGeo({ lat: +p.coords.latitude.toFixed(6), lon: +p.coords.longitude.toFixed(6) }),
      () => message.error('Location not allowed or not available.'), { enableHighAccuracy: true, timeout: 15000 });
  };

  const fetchBuildings = async () => {
    setBusy('bld');
    try {
      const r = await api.get(`/lifting/${plan.id}/site/buildings?radius=${site3d.radius_m || 150}`);
      setBld(r.data.data); setPickB(Object.fromEntries((r.data.data.buildings || []).map((b, i) => [i, true])));
    } catch (e) { message.error(e.response?.data?.error || 'Could not load buildings.'); }
    setBusy('');
  };
  const addBuildings = () => {
    const chosen = (bld.buildings || []).filter((b, i) => pickB[i]);
    const keep = shapes.filter((s) => !(s.type === 'obstacle' && s.source === 'osm'));
    const add = chosen.map((b) => ({ id: uid(), type: 'obstacle', label: b.label, points: XY(b.points), height_m: b.height_m, height_kind: b.height_kind === 'measured' ? 'measured' : b.height_m != null ? 'estimated' : undefined, source: 'osm', osm_id: b.osm_id }));
    update({ drawing: { ...(form.drawing || {}), shapes: [...keep, ...add] } });
    message.success(`${add.length} building(s) added to the drawing as obstacles. Save the plan to keep them.`);
    setBld(null);
  };

  const readDxf = async (file, units) => {
    setBusy('dxf');
    const fd = new FormData(); fd.append('file', file); if (units) fd.append('units', units);
    try { const r = await api.post(`/lifting/${plan.id}/site/dxf`, fd); setDxf({ ...r.data.data, file }); }
    catch (e) { message.error(e.response?.data?.error || 'Could not read the DXF.'); }
    setBusy('');
    return false;
  };
  const addDxf = () => {
    const keep = shapes.filter((s) => s.source !== 'dxf' && s.type !== 'cad' && s.type !== 'cad_text');
    const add = (dxf.shapes || []).map((s) => ({ ...s, id: uid(), ...(s.points ? { points: XY(s.points) } : {}), ...(s.type === 'obstacle' ? { source: 'dxf' } : {}) }));
    update({ drawing: { ...(form.drawing || {}), shapes: [...keep, ...add] } });
    message.success(`Added from the DXF: ${add.filter((s) => s.type === 'obstacle').length} outline obstacle(s), ${add.filter((s) => s.type === 'cad').length} CAD line(s).`);
    setDxf(null);
  };
  const exportDxf = async () => {
    try { const r = await api.get(`/lifting/${plan.id}/drawing.dxf`, { responseType: 'blob' }); saveBlob(r.data, `${fileSafe(plan.ref || 'lift')}_lift_plan.dxf`); }
    catch (e) { message.error('Save the plan first, then export.'); }
  };

  const uploadModel = async (file) => {
    setBusy('model');
    const fd = new FormData(); fd.append('file', file);
    try {
      const r = await api.post(`/lifting/${plan.id}/models`, fd);
      const f = r.data.data;
      set('models', [...models, { file_id: f.id, name: f.name || file.name, x: 0, y: -15, rot_deg: 0, scale: 1, obstacle: false }]);
      if (onModelsChange) onModelsChange();
      message.success('Model added. Place it with X / Y and rotation, then save the plan.');
    } catch (e) { message.error(e.response?.data?.error || 'Could not upload the model.'); }
    setBusy('');
    return false;
  };
  const setModel = (i, patch) => set('models', models.map((m, k) => (k === i ? { ...m, ...patch } : m)));
  const syncModelObstacles = (list) => {
    const keep = shapes.filter((s) => s.source !== 'model');
    const add = list.filter((m) => m.obstacle && m.w && m.d && m.h).map((m) => ({ id: uid(), type: 'obstacle', label: m.name || '3D model', points: XY(modelFootprint(m, m.w, m.d)), height_m: m.h, height_kind: 'measured', source: 'model', model_file: m.file_id }));
    update({ drawing: { ...(form.drawing || {}), shapes: [...keep, ...add] } });
  };

  const craneShape = shapes.find((x) => x.type === 'crane');
  const origin = { x: craneShape ? Number(craneShape.x) || 0 : 0, y: craneShape ? Number(craneShape.y) || 0 : 0 };
  const outlines = shapes.filter((x) => x.type === 'obstacle' && Array.isArray(x.points) && x.points.length >= 3);
  const setOutline = (id, patch) => update({ drawing: { ...(form.drawing || {}), shapes: shapes.map((x) => (x.id === id ? { ...x, ...patch } : x)) } });
  const delOutline = (id) => update({ drawing: { ...(form.drawing || {}), shapes: shapes.filter((x) => x.id !== id) } });
  const onMapClick = (lat, lon) => {
    if (placing) { placeSitePhoto(placing, lat, lon, 'manual'); setPlacing(null); return; }
    if (photoPick && photoPick.map.length < 2) { setPhotoPick({ ...photoPick, map: [...photoPick.map, { lat, lon }] }); return; }
    if (mapMode === 'trace') setTrace([...trace, [lat, lon]]);
    else if (mapMode === 'align') {
      if (al.a.lat == null) setAl({ ...al, a: { ...al.a, lat, lon } });
      else setAl({ ...al, b: { ...al.b, lat, lon } });
    } else setGeo({ lat: +lat.toFixed(6), lon: +lon.toFixed(6) });
  };
  const finishTrace = () => {
    if (trace.length < 3 || !hasGeo) { message.info('Click at least three corners of the building on the map.'); return; }
    const g = { lat: geo.lat, lon: geo.lon, north_deg: geo.north_deg || 0 };
    const pts = trace.map(([la, lo]) => toPlan(g, origin, la, lo));
    update({ drawing: { ...(form.drawing || {}), shapes: [...shapes, { id: uid(), type: 'obstacle', label: traceName || 'Traced building', points: pts, height_m: traceH, height_kind: traceH != null ? 'estimated' : undefined, source: 'traced' }] } });
    setTrace([]); setTraceName(''); setTraceH(null); setMapMode('crane');
    message.success('Building added to the drawing. Set the measured height when you have it.');
  };
  const applyAlign = () => {
    const a = al.a; const b = al.b;
    if ([a.x, a.y, a.lat, a.lon, b.x, b.y, b.lat, b.lon].some((v) => v == null || Number.isNaN(Number(v)))) { message.info('Fill both points: drawing X / Y and a click on the map for each.'); return; }
    const r = alignTwoPoints(origin, { x: +a.x, y: +a.y, lat: a.lat, lon: a.lon }, { x: +b.x, y: +b.y, lat: b.lat, lon: b.lon });
    if (!r) { message.error('The two points are too close together.'); return; }
    setGeo({ lat: r.lat, lon: r.lon, north_deg: r.north_deg });
    if (Math.abs(r.scale - 1) > 0.03) message.warning(`The drawing scale does not match the map (1 drawing metre = ${r.scale} m). Check the drawing is in metres.`, 8);
    else message.success(`Aligned: crane at ${r.lat}, ${r.lon}; drawing up = ${r.north_deg}°. Scale check ${r.scale}.`);
    setMapMode('crane');
  };
  const getTerrain = async () => {
    setBusy('terrain');
    try { const r = await api.get(`/lifting/${plan.id}/site/terrain?size=60`); setTerrain(r.data.data); }
    catch (e) { message.error(e.response?.data?.error || 'Terrain not available.'); }
    setBusy('');
  };
  const applySlope = (pct, src) => set('ground', { ...(d.ground || {}), slope_pct: pct, slope_source: src });
  const g0 = hasGeoOf(geo) ? { lat: geo.lat, lon: geo.lon, north_deg: geo.north_deg || 0 } : null;
  const imageFiles = (plan.files || []).filter((f) => f.has_preview || /^image\//.test(f.mime || ''));
  const startPhotoGround = async (fid) => {
    const f = imageFiles.find((x) => x.id === fid); if (!f) return;
    try {
      const r = await api.get(`/lifting/files/${f.id}${f.has_preview ? '?preview=1' : ''}`, { responseType: 'blob' });
      const url = URL.createObjectURL(r.data); const im = new Image();
      im.onload = () => setPhotoPick({ file_id: f.id, url, w: im.naturalWidth, h: im.naturalHeight, img: [], map: [] });
      im.src = url;
    } catch (e) { message.error('Could not open the image.'); }
  };
  const finishPhotoGround = () => {
    const pp = photoPick;
    if (!g0 || pp.img.length < 2 || pp.map.length < 2) { message.info('Click two points on the photo and the same two points on the map.'); return; }
    const q = pp.map.map((m) => toPlan(g0, origin, m.lat, m.lon));
    const r = placeImage(pp.w, pp.h, pp.img[0], q[0], pp.img[1], q[1]);
    if (!r) { message.error('The two points are too close together.'); return; }
    set('site3d', { ...site3d, ground: 'photo', photo: { file_id: pp.file_id, corners: r.corners, metres_per_px: r.metres_per_px } });
    URL.revokeObjectURL(pp.url); setPhotoPick(null);
    message.success(`Photo placed (${(r.metres_per_px * 100).toFixed(1)} cm per pixel). Choose "Your photo" for the 3D ground.`);
  };
  const sitePhotos = d.site_photos || [];
  const placeSitePhoto = (fid, lat, lon, how, extra = {}) => {
    const others = sitePhotos.filter((x) => x.file_id !== fid);
    const old = sitePhotos.find((x) => x.file_id === fid) || {};
    const pt = g0 ? toPlan(g0, origin, lat, lon) : null;
    set('site_photos', [...others, { ...old, ...extra, file_id: fid, lat: +lat.toFixed(7), lon: +lon.toFixed(7), x: pt && pt.x, y: pt && pt.y, placed: how }]);
  };
  const uploadSitePhoto = async (file) => {
    setBusy('photo');
    const fd = new FormData(); fd.append('file', file); fd.append('kind', 'photo');
    try {
      const r = await api.post(`/lifting/${plan.id}/files`, fd); const fid = r.data.data.id;
      const g = (await api.get(`/lifting/files/${fid}/gps`)).data;
      if (g.data && g.data.lat != null) {
        placeSitePhoto(fid, g.data.lat, g.data.lon, 'gps', { direction_deg: g.data.direction_deg, taken_at: g.data.taken_at, caption: file.name.replace(/\.[^.]+$/, '') });
        message.success(`Photo placed from its GPS${g.data.distance_m != null ? `, ${g.data.distance_m} m from the crane` : ''}.`);
      } else {
        set('site_photos', [...sitePhotos, { file_id: fid, caption: file.name.replace(/\.[^.]+$/, ''), placed: null }]);
        setPlacing(fid); message.info('This photo has no GPS position: click the map where it was taken.');
      }
      if (onModelsChange) onModelsChange();
    } catch (e) { message.error(e.response?.data?.error || 'Could not upload the photo.'); }
    setBusy('');
    return false;
  };
  const bgFile = form.drawing && form.drawing.background && form.drawing.background.file_id;
  const hasGeo = geo.lat != null && geo.lon != null;
  return (
    <div className="lsite" data-testid="lift-site">
      <Paragraph type="secondary">Put the lift on the real site: where the crane stands, the ground under it, the buildings around it, your CAD drawing and 3D models. Everything is shown in the 3D view and the outlines are checked for clashes.</Paragraph>
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <h4>Where the crane stands</h4>
          <Space wrap style={{ marginBottom: 8 }}>
            <InputNumber value={geo.lat} placeholder="Latitude" step={0.00001} style={{ width: 140 }} disabled={disabled} onChange={(v) => setGeo({ lat: v })} aria-label="Latitude" />
            <InputNumber value={geo.lon} placeholder="Longitude" step={0.00001} style={{ width: 140 }} disabled={disabled} onChange={(v) => setGeo({ lon: v })} aria-label="Longitude" />
            <Button onClick={gps} disabled={disabled}>Use my location</Button>
          </Space>
          <Segmented size="small" style={{ marginBottom: 6 }} value={mapStyle} onChange={(v) => { setMapStyle(v); localStorage.setItem('liftsite:map', v); }}
            options={[{ value: 'satellite', label: 'Satellite' }, { value: 'labels', label: 'Satellite + names' }, { value: 'streets', label: 'Street map' }]} />
          <div style={{ height: 260, borderRadius: 8, overflow: 'hidden', marginBottom: 8 }}>
            <MapContainer center={hasGeo ? [geo.lat, geo.lon] : [5.6, -0.19]} zoom={hasGeo ? 18 : 3} maxZoom={19} style={{ height: '100%' }} key={hasGeo ? 'g' : 'w'}>
              {mapStyle === 'streets' ? <TileLayer url={STREETS} attribution="&copy; OpenStreetMap contributors" maxZoom={19} key="streets" />
                : <TileLayer url={tiles.url} attribution={tiles.attribution} maxZoom={19} key={tiles.url} />}
              {mapStyle === 'labels' && <TileLayer url={LABELS} maxZoom={19} key="labels" />}
              {sitePhotos.filter((x) => x.lat != null).map((x) => <Marker key={x.file_id} position={[x.lat, x.lon]} icon={camIcon} />)}
              {photoPick && photoPick.map.map((q, i) => <CircleMarker key={`pm${i}`} center={[q.lat, q.lon]} radius={7} pathOptions={{ color: i ? '#0ea5e9' : '#22c55e', weight: 3 }} />)}
              {!disabled && <ClickToSet onPick={onMapClick} />}
              {hasGeo && <Marker position={[geo.lat, geo.lon]} icon={pin} />}
              {trace.length > 0 && <Polygon positions={trace} pathOptions={{ color: '#a855f7', weight: 2 }} />}
              {[al.a, al.b].filter((q) => q.lat != null).map((q, i) => <CircleMarker key={i} center={[q.lat, q.lon]} radius={7} pathOptions={{ color: i ? '#0ea5e9' : '#22c55e', weight: 3 }} />)}
              {hasGeo && outlines.map((o) => <Polygon key={o.id} positions={o.points.map((q) => { const g = toGeo({ lat: geo.lat, lon: geo.lon, north_deg: geo.north_deg || 0 }, origin, q.x, q.y); return [g.lat, g.lon]; })} pathOptions={{ color: o.source === 'osm' ? '#c4b5fd' : '#f0abfc', weight: 1.5, fillOpacity: 0.15 }} />)}
            </MapContainer>
          </div>
          <Segmented size="small" value={mapMode} onChange={(v) => { setMapMode(v); setTrace([]); if (v === 'align') setAl({ a: {}, b: {} }); }} disabled={disabled}
            options={[{ value: 'crane', label: 'Place the crane' }, { value: 'align', label: 'Align by 2 points' }, { value: 'trace', label: 'Trace a building', disabled: !hasGeo }]} />
          {mapMode === 'crane' && <Text type="secondary" style={{ fontSize: 12, display: 'block' }}>Click the map where the crane stands (the crane in your drawing goes there).</Text>}
          {mapMode === 'trace' && (
            <Space wrap style={{ marginTop: 6 }}>
              <Text style={{ fontSize: 12 }}>Click the corners of the roof ({trace.length} so far).</Text>
              <Input size="small" style={{ width: 150 }} placeholder="Name" value={traceName} onChange={(e) => setTraceName(e.target.value)} />
              <InputNumber size="small" style={{ width: 110 }} placeholder="Height m" min={0.5} value={traceH} onChange={setTraceH} />
              <Button size="small" type="primary" onClick={finishTrace}>Add building</Button>
              <Button size="small" onClick={() => setTrace(trace.slice(0, -1))} disabled={!trace.length}>Undo</Button>
            </Space>
          )}
          {mapMode === 'align' && (
            <div style={{ marginTop: 6 }}>
              <Text style={{ fontSize: 12 }}>Pick two points you can see on both, e.g. two building corners. Type each point's X / Y from the Plan view, then click the same point on the map (green first, then blue).</Text>
              {['a', 'b'].map((k, i) => (
                <Space key={k} wrap style={{ display: 'flex', marginTop: 4 }}>
                  <Tag color={i ? 'blue' : 'green'}>Point {i + 1}</Tag>
                  <InputNumber size="small" style={{ width: 90 }} placeholder="X m" value={al[k].x} onChange={(v) => setAl({ ...al, [k]: { ...al[k], x: v } })} />
                  <InputNumber size="small" style={{ width: 90 }} placeholder="Y m" value={al[k].y} onChange={(v) => setAl({ ...al, [k]: { ...al[k], y: v } })} />
                  <Text type="secondary" style={{ fontSize: 12 }}>{al[k].lat != null ? `${al[k].lat.toFixed(6)}, ${al[k].lon.toFixed(6)}` : 'click on the map'}</Text>
                </Space>
              ))}
              <Button size="small" type="primary" style={{ marginTop: 6 }} onClick={applyAlign}>Align the drawing</Button>
            </div>
          )}
          <div style={{ marginTop: 8 }}>
            <Text>North on the drawing: drawing "up" points to <b>{Math.round(geo.north_deg || 0)}°</b> (0 = north, 90 = east)</Text>
            <Slider min={0} max={359} value={geo.north_deg || 0} disabled={disabled || !hasGeo} onChange={(v) => setGeo({ north_deg: v })} aria-label="Drawing north" />
          </div>
        </Col>
        <Col xs={24} lg={12}>
          <h4>Ground in the 3D view</h4>
          <Segmented value={site3d.ground || 'none'} disabled={disabled} onChange={(v) => set('site3d', { ...site3d, ground: v })}
            options={[{ value: 'none', label: 'Plain' }, { value: 'satellite', label: 'Satellite', disabled: !hasGeo }, { value: 'background', label: 'Plan background', disabled: !bgFile },
              { value: 'photo', label: 'Your photo', disabled: !(site3d.photo && site3d.photo.corners) }]} />
          <div style={{ marginTop: 8 }}>
            <Text style={{ fontSize: 12 }}>Your own drone or site photo as the ground: </Text>
            <Select size="small" style={{ minWidth: 180 }} placeholder={imageFiles.length ? 'Choose a photo' : 'Upload a photo below first'} disabled={disabled || !hasGeo || !imageFiles.length}
              value={null} onChange={startPhotoGround} options={imageFiles.map((f) => ({ value: f.id, label: f.name }))} aria-label="Photo for the ground" />
          </div>
          {photoPick && (
            <div style={{ marginTop: 8, border: '1px solid #e2e8f0', borderRadius: 8, padding: 8 }}>
              <Text style={{ fontSize: 12 }}>Click two points on the photo (green, then blue), then the same two points on the map. Photo {photoPick.img.length}/2, map {photoPick.map.length}/2.</Text>
              <div style={{ position: 'relative', marginTop: 6, maxWidth: '100%' }}>
                <img alt="Site" src={photoPick.url} style={{ width: '100%', display: 'block', cursor: 'crosshair' }} data-testid="photo-placer"
                  onClick={(e) => { if (photoPick.img.length >= 2) return; const r = e.currentTarget.getBoundingClientRect(); const k = photoPick.w / r.width;
                    setPhotoPick({ ...photoPick, img: [...photoPick.img, { u: (e.clientX - r.left) * k, v: (e.clientY - r.top) * k }] }); }} />
                {photoPick.img.map((q, i) => <span key={i} style={{ position: 'absolute', left: `${(q.u / photoPick.w) * 100}%`, top: `${(q.v / photoPick.h) * 100}%`, width: 14, height: 14, marginLeft: -7, marginTop: -7, borderRadius: '50%', border: `3px solid ${i ? '#0ea5e9' : '#22c55e'}` }} />)}
              </div>
              <Space style={{ marginTop: 6 }}><Button size="small" type="primary" onClick={finishPhotoGround}>Place the photo</Button><Button size="small" onClick={() => { URL.revokeObjectURL(photoPick.url); setPhotoPick(null); }}>Cancel</Button></Space>
            </div>
          )}
          <div style={{ marginTop: 8 }}>
            <Text>Area</Text>
            <Select size="small" value={site3d.size_m || 200} style={{ width: 120, marginLeft: 8 }} disabled={disabled} onChange={(v) => set('site3d', { ...site3d, size_m: v })}
              options={[100, 200, 400, 800].map((v) => ({ value: v, label: `${v} m` }))} />
          </div>
          {!bgFile && <Text type="secondary" style={{ fontSize: 12, display: 'block', marginTop: 6 }}>For a drone photo or site plan, upload it as a file and set it as the background in the Plan view.</Text>}

          <h4 style={{ marginTop: 16 }}>Buildings around the lift</h4>
          <Space wrap>
            <Select size="small" value={site3d.radius_m || 150} style={{ width: 120 }} disabled={disabled} onChange={(v) => set('site3d', { ...site3d, radius_m: v })}
              options={[75, 150, 300, 500].map((v) => ({ value: v, label: `within ${v} m` }))} />
            <Button size="small" onClick={fetchBuildings} loading={busy === 'bld'} disabled={disabled || !hasGeo || !plan.id}>Find buildings (OpenStreetMap)</Button>
          </Space>
          {bld && (
            <div style={{ marginTop: 8 }}>
              <Table size="small" pagination={{ pageSize: 6 }} rowKey={(b) => b.osm_id || b.label} dataSource={bld.buildings}
                columns={[
                  { title: '', key: 'c', width: 36, render: (_, b) => <Checkbox checked={!!pickB[(bld.buildings || []).indexOf(b)]} onChange={(e) => setPickB({ ...pickB, [(bld.buildings || []).indexOf(b)]: e.target.checked })} /> },
                  { title: 'Building', dataIndex: 'label' },
                  { title: 'Height', key: 'h', render: (_, b) => (b.height_m != null ? <span>{b.height_m} m <Tag color={b.height_kind === 'measured' ? 'green' : 'orange'}>{b.height_kind}</Tag></span> : <Tag>unknown</Tag>) }]} />
              <Space><Button type="primary" size="small" onClick={addBuildings}>Add the ticked buildings</Button><Text type="secondary" style={{ fontSize: 12 }}>{bld.attribution}</Text></Space>
              <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 6 }}>{bld.note}</Paragraph>
            </div>
          )}
          {!hasGeo && <Text type="secondary" style={{ fontSize: 12 }}>Set where the crane stands first.</Text>}
        </Col>
        <Col xs={24} lg={12}>
          <h4>Buildings and outlines on the drawing ({outlines.length})</h4>
          {outlines.length === 0 ? <Text type="secondary" style={{ fontSize: 12 }}>None yet: add them from OpenStreetMap, a DXF, a 3D model or by tracing on the map.</Text> : (
            <Table size="small" pagination={{ pageSize: 6 }} rowKey="id" dataSource={outlines}
              columns={[
                { title: 'Name', key: 'n', render: (_, o) => <span>{o.label} <Tag>{o.source || 'drawn'}</Tag></span> },
                { title: 'Height (m)', key: 'h', render: (_, o) => <InputNumber size="small" style={{ width: 80 }} min={0} value={o.height_m} disabled={disabled} onChange={(v) => setOutline(o.id, { height_m: v })} /> },
                { title: 'Measured', key: 'm', render: (_, o) => <Switch size="small" checked={o.height_kind === 'measured'} disabled={disabled || o.height_m == null} onChange={(v) => setOutline(o.id, { height_kind: v ? 'measured' : 'estimated' })} /> },
                { title: '', key: 'x', render: (_, o) => <Button size="small" type="link" danger disabled={disabled} onClick={() => delOutline(o.id)}>Remove</Button> }]} />
          )}
          <Paragraph type="secondary" style={{ fontSize: 12 }}>Estimated or missing heights are checked as "confirm on site" items; switch on Measured once someone has measured it.</Paragraph>
          <h4 style={{ marginTop: 12 }}>Ground slope</h4>
          <Space wrap>
            <Button size="small" onClick={getTerrain} loading={busy === 'terrain'} disabled={!hasGeo || !plan.id}>Get the terrain slope</Button>
            <Text style={{ fontSize: 12 }}>Measured on site:</Text>
            <InputNumber size="small" style={{ width: 90 }} min={0} max={30} step={0.1} addonAfter="%" value={d.ground && d.ground.slope_source === 'measured' ? d.ground.slope_pct : null} disabled={disabled} onChange={(v) => applySlope(v, 'measured')} />
          </Space>
          {terrain && (
            <Alert style={{ marginTop: 8 }} type={terrain.slope_pct > 1 ? 'warning' : 'success'} showIcon
              message={`Terrain slope about ${terrain.slope_pct} %${terrain.falls_towards_deg != null ? `, falling towards ${terrain.falls_towards_deg}°` : ''}; ground ${terrain.min_m}-${terrain.max_m} m above sea level.`}
              description={<Space direction="vertical"><Text style={{ fontSize: 12 }}>{terrain.note} Source: {terrain.source}.</Text><Button size="small" disabled={disabled} onClick={() => applySlope(terrain.slope_pct, 'terrain')}>Use in the plan checks</Button></Space>} />
          )}
        </Col>
        <Col xs={24} lg={12}>
          <h4>CAD drawing (DXF)</h4>
          <Space wrap>
            <Upload accept=".dxf" showUploadList={false} beforeUpload={(f) => readDxf(f)} disabled={disabled || !plan.id}><Button size="small" loading={busy === 'dxf'} disabled={disabled || !plan.id}>Import a DXF</Button></Upload>
            <Button size="small" onClick={exportDxf} disabled={!plan.id}>Export the plan as DXF</Button>
          </Space>
          {dxf && (
            <Alert style={{ marginTop: 8 }} type="info" showIcon message={`Read ${dxf.shapes.length} item(s). Units: ${dxf.units}.`}
              description={(
                <Space direction="vertical">
                  <Text style={{ fontSize: 12 }}>{dxf.shapes.filter((s) => s.type === 'obstacle').length} closed outlines on building / structure layers become obstacles (set their heights in the Plan view); other lines are shown as a CAD reference.</Text>
                  <Space wrap>
                    <Text style={{ fontSize: 12 }}>Wrong scale? Read it as</Text>
                    {['mm', 'cm', 'm', 'ft', 'in'].map((u) => <Button key={u} size="small" onClick={() => readDxf(dxf.file, u)}>{u}</Button>)}
                  </Space>
                  <Button type="primary" size="small" onClick={addDxf}>Add to the drawing</Button>
                </Space>
              )} />
          )}
          <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 6 }}>DXF from any CAD program (saved as ASCII DXF). The drawing should be in site coordinates with the crane position as on your plan.</Paragraph>
        </Col>
        <Col xs={24} lg={12}>
          <h4>3D models (GLB, OBJ, textured OBJ zip or IFC / BIM)</h4>
          <Upload accept=".glb,.obj,.zip,.ifc" showUploadList={false} beforeUpload={uploadModel} disabled={disabled || !plan.id}><Button size="small" loading={busy === 'model'} disabled={disabled || !plan.id}>Add a model</Button></Upload>
          <Text type="secondary" style={{ fontSize: 12, display: 'block', marginTop: 4 }}>Drone or photogrammetry model with colours: zip the .obj, its .mtl and the texture images together (up to 60 MB).</Text>
          {models.length > 0 && (
            <Table size="small" pagination={false} rowKey="file_id" dataSource={models} style={{ marginTop: 8 }}
              columns={[
                { title: 'Model', key: 'n', render: (_, m) => (files.find((f) => f.id === m.file_id) || {}).name || m.name },
                { title: 'X / Y (m)', key: 'p', render: (_, m, i) => <Space size={2}><InputNumber size="small" style={{ width: 66 }} value={m.x} disabled={disabled} onChange={(v) => setModel(i, { x: v })} /><InputNumber size="small" style={{ width: 66 }} value={m.y} disabled={disabled} onChange={(v) => setModel(i, { y: v })} /></Space> },
                { title: 'Turn °', key: 'r', render: (_, m, i) => <InputNumber size="small" style={{ width: 64 }} value={m.rot_deg} disabled={disabled} onChange={(v) => setModel(i, { rot_deg: v })} /> },
                { title: 'Scale', key: 's', render: (_, m, i) => <InputNumber size="small" style={{ width: 64 }} min={0.001} step={0.1} value={m.scale} disabled={disabled} onChange={(v) => setModel(i, { scale: v })} /> },
                { title: 'Obstacle (W x D x H m)', key: 'o', render: (_, m, i) => (
                  <Space size={2}>
                    <Switch size="small" checked={!!m.obstacle} disabled={disabled} onChange={(v) => { const nx = models.map((x, k) => (k === i ? { ...x, obstacle: v } : x)); set('models', nx); syncModelObstacles(nx); }} />
                    {m.obstacle && ['w', 'd', 'h'].map((k) => <InputNumber key={k} size="small" style={{ width: 54 }} min={0.1} value={m[k]} disabled={disabled}
                      onChange={(v) => { const nx = models.map((x, j) => (j === i ? { ...x, [k]: v } : x)); set('models', nx); syncModelObstacles(nx); }} />)}
                  </Space>) },
                { title: '', key: 'x', render: (_, m, i) => <Button size="small" type="link" danger disabled={disabled} onClick={() => { const nx = models.filter((x, k) => k !== i); set('models', nx); syncModelObstacles(nx); }}>Remove</Button> },
              ]} />
          )}
          <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 6 }}>Use a model of the real load, a nearby structure or plant. Turn on "Obstacle" and give its size to include it in the clash checks.</Paragraph>
          <h4 style={{ marginTop: 16 }}>Real site photos ({sitePhotos.length})</h4>
          <Upload accept=".jpg,.jpeg,.png,.webp" showUploadList={false} beforeUpload={uploadSitePhoto} disabled={disabled || !plan.id}><Button size="small" loading={busy === 'photo'} disabled={disabled || !plan.id}>Add photos from site</Button></Upload>
          {placing && <Alert style={{ marginTop: 6 }} type="info" showIcon message="Click the map where this photo was taken." action={<Button size="small" onClick={() => setPlacing(null)}>Later</Button>} />}
          {sitePhotos.length > 0 && (
            <Table size="small" pagination={{ pageSize: 5 }} rowKey="file_id" dataSource={sitePhotos} style={{ marginTop: 8 }}
              columns={[
                { title: 'Photo', key: 'c', render: (_, x) => <Input size="small" value={x.caption} disabled={disabled} onChange={(e) => set('site_photos', sitePhotos.map((y) => (y.file_id === x.file_id ? { ...y, caption: e.target.value } : y)))} /> },
                { title: 'Where', key: 'w', render: (_, x) => (x.lat != null ? <Tag color={x.placed === 'gps' ? 'green' : 'blue'}>{x.placed === 'gps' ? 'GPS' : 'placed by hand'}{x.direction_deg != null ? ` · facing ${Math.round(x.direction_deg)}°` : ''}</Tag> : <Button size="small" onClick={() => setPlacing(x.file_id)}>Place on map</Button>) },
                { title: '', key: 'x', render: (_, x) => <Button size="small" type="link" danger disabled={disabled} onClick={() => set('site_photos', sitePhotos.filter((y) => y.file_id !== x.file_id))}>Remove</Button> }]} />
          )}
          <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 6 }}>Photos taken on site with the phone's location on are placed automatically and shown in the 3D view.</Paragraph>
        </Col>
      </Row>
    </div>
  );
}
