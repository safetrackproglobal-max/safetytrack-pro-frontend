// Satellite monitoring: site boundaries watched by Sentinel-2 (land, cloud-free pictures, year-on-year change), Sentinel-1
// radar (water / flooding), NASA FIRMS (fires near the site) and the Planet daily scene finder. Alerts feed Today on site
// and CAPA; land figures go to the ESG data register as evidence. Data: /api/satellite/* (app.py SATELLITE MONITORING).
// Charts: Okabe-Ito colours in fixed order, one axis (hectares).
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useHistory } from 'react-router-dom';
import {
  Alert, Badge, Button, Card, Col, DatePicker, Empty, Form, Input, InputNumber, List, Modal, Popconfirm, Row, Segmented, Select, Skeleton,
  Space, Statistic, Switch, Table, Tag, Tooltip as AntTip, Typography, Upload, message,
} from 'antd';
import {
  AimOutlined, CloudOutlined, DeleteOutlined, EditOutlined, FireOutlined, GlobalOutlined, PlusOutlined, ReloadOutlined, SendOutlined, UploadOutlined,
} from '@ant-design/icons';
import { CircleMarker, ImageOverlay, MapContainer, Polygon, Polyline, Rectangle, TileLayer, Tooltip as MapTip, useMap, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { Bar, BarChart, CartesianGrid, Legend, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import api, { apiDelete, apiGet, apiPost, apiPut } from '../services/api';
import { needParts } from '../services/replyShape';
import SatellitePro from '../components/satellite/SatellitePro';
import { BudgetBar, MethaneReconciliation, MiningChecks, SiteRules } from '../components/satellite/SiteTypeCards';
import dayjs from 'dayjs';

const { Title, Text, Paragraph } = Typography;
const err = (e) => e?.data?.error || e?.response?.data?.error || e?.message || 'Something went wrong';
const C = { bare: '#D55E00', sparse: '#E69F00', dense: '#009E73', water: '#0072B2' };
const LV = { red: 'red', amber: 'orange' };
const CONSEQ = { low: 'Low', significant: 'Significant', high: 'High', very_high: 'Very high', extreme: 'Extreme' };
const fmt = (v, d = 1) => (typeof v === 'number' ? v.toLocaleString(undefined, { maximumFractionDigits: d }) : '-');
const axis = { fontSize: 12, fill: '#55697f' };
const card = { borderRadius: 12, marginBottom: 12 };
const toLL = (g) => (g?.coordinates || []).map((poly) => poly.map((ring) => ring.map(([x, y]) => [y, x])));
const bounds = (bb) => [[bb[1], bb[0]], [bb[3], bb[2]]];

const FitTo = ({ bb }) => {
  const map = useMap();
  const key = bb ? bb.join(',') : '';
  useEffect(() => { if (bb) map.fitBounds(bounds(bb), { padding: [16, 16] }); }, [key]); // eslint-disable-line
  return null;
};

const PickLayer = ({ pick, onPick }) => {
  useMapEvents({ click: (e) => { if (pick) onPick(e.latlng.lat, e.latlng.lng); } });
  return null;
};
const ZONE_COL = { ramsar: '#0072B2', national_park: '#009E73', forest_reserve: '#009E73', world_heritage: '#CC79A7', nature_reserve: '#009E73', kba: '#CC79A7' };

const DrawLayer = ({ drawing, pts, setPts }) => {
  useMapEvents({ click: (e) => { if (drawing) setPts((p) => [...p, [e.latlng.lat, e.latlng.lng]]); } });
  if (!pts.length) return null;
  return <>
    <Polyline positions={pts.length > 2 ? [...pts, pts[0]] : pts} pathOptions={{ color: '#E69F00', weight: 3, dashArray: '6 4' }} />
    {pts.map((p, i) => <CircleMarker key={i} center={p} radius={5} pathOptions={{ color: '#fff', weight: 2, fillColor: '#E69F00', fillOpacity: 1 }} />)}
  </>;
};

// authenticated PNG -> object URL for an ImageOverlay
const useBlobUrl = (path) => {
  const [url, setUrl] = useState(null);
  useEffect(() => {
    let live = true; let made = null;
    setUrl(null);
    if (path) {
      api.get(path, { responseType: 'blob' }).then((r) => { if (live) { made = URL.createObjectURL(r.data); setUrl(made); } }).catch(() => {});
    }
    return () => { live = false; if (made) URL.revokeObjectURL(made); };
  }, [path]);
  return url;
};

const SiteForm = ({ form, kinds }) => (
  <Form form={form} layout="vertical">
    <Row gutter={12}>
      <Col span={14}><Form.Item name="name" label="Site name" rules={[{ required: true, min: 2 }]}><Input maxLength={120} /></Form.Item></Col>
      <Col span={10}><Form.Item name="kind" label="Type"><Select options={Object.entries(kinds).map(([k, v]) => ({ value: k, label: v }))} /></Form.Item></Col>
      <Col span={8}><Form.Item name="buffer_m" label="Watch around it (m)" tooltip="Land and water just outside the boundary are watched too."><InputNumber min={0} max={10000} step={250} style={{ width: '100%' }} /></Form.Item></Col>
      <Col span={8}><Form.Item name="fire_km" label="Fire alert distance (km)"><InputNumber min={0.5} max={50} step={0.5} style={{ width: '100%' }} /></Form.Item></Col>
      <Col span={8}><Form.Item name="permitted_ha" label="Permitted area (ha)" tooltip="From the mining lease / permit, if you know it."><InputNumber min={0} style={{ width: '100%' }} /></Form.Item></Col>
      <Col span={24}><Form.Item name="insar" label="Measure ground movement by radar (InSAR)" valuePropName="checked"
        tooltip="Dams, pit walls, tank farms, quay walls, foundations: Sentinel-1 interferometry every 6-12 days, rate in mm/year. Uses ASF processing credits."><Switch /></Form.Item></Col>
    </Row>
  </Form>
);

export default function SatellitePage({ embedded = false }) {
  const history = useHistory();
  const [home, setHome] = useState(null);
  const [e, setE] = useState('');
  const [sel, setSel] = useState(null);
  const [site, setSite] = useState(null);
  const [layer, setLayer] = useState('truecolor');
  const [drawing, setDrawing] = useState(false);
  const [pts, setPts] = useState([]);
  const [modal, setModal] = useState(null);         // {mode:'new'|'edit', geometry?}
  const [pending, setPending] = useState(null);     // modal hidden while the user draws on the map
  const [act, setAct] = useState(null);             // {alert, kind:'dismiss'|'action'}
  const [planet, setPlanet] = useState(null);
  const [people, setPeople] = useState([]);
  const [pro, setPro] = useState(null);
  const [pick, setPick] = useState(null);           // 'target' | 'heat': next map click places it
  const [picked, setPicked] = useState(null);
  const [proMap, setProMap] = useState({ tab: null });
  const [form] = Form.useForm();
  const [aform] = Form.useForm();

  const loadHome = useCallback(() => apiGet('/satellite').then((r) => { setHome(needParts(r.data, 'sites', 'configured', 'attribution')); return r.data; }).catch((x) => setE(err(x))), []);
  const [esgYear, setEsgYearRaw] = useState(new Date().getFullYear() - 1);
  const loadSite = useCallback((id, y) => apiGet(`/satellite/sites/${id}?esg_year=${y || ''}`).then((r) => setSite(r.data)).catch((x) => message.error(err(x))), []);
  const loadPro = useCallback((id) => apiGet(`/satellite/sites/${id}/pro`).then((r) => setPro(r.data?.site ? r.data : null)).catch(() => setPro(null)), []);
  const mapTo = useCallback((tab, extra) => setProMap({ tab, ...(extra || {}) }), []);
  const setEsgYear = (y) => { setEsgYearRaw(y); if (sel) loadSite(sel, y); };
  useEffect(() => {
    loadHome().then((d) => {
      if (!d || !d.sites.length) return;
      const want = Number(new URLSearchParams(window.location.search).get('site'));    // opened from a workspace or the portfolio
      setSel(d.sites.some((x) => x.id === want) ? want : d.sites[0].id);
    });
  }, [loadHome]);
  useEffect(() => { apiGet('/inspections/people').then((r) => setPeople(r.data || [])).catch(() => setPeople([])); }, []);
  useEffect(() => { setSite(null); setPlanet(null); setPro(null); if (sel) { loadSite(sel, esgYear); loadPro(sel); } }, [sel, loadSite]); // eslint-disable-line
  useEffect(() => {        // poll while an analysis runs
    if (!site?.site?.running) return undefined;
    const t = setInterval(() => { loadSite(site.site.id, esgYear); loadHome(); }, 8000);
    return () => clearInterval(t);
  }, [site, loadSite, loadHome, esgYear]);

  const proImg = layer === 'history' ? proMap.image : layer === 'methane' ? (pro?.emissions?.methane || [])[0]?.data?.image : layer === 'slick' ? (pro?.emissions?.slick || [])[0]?.data?.image : null;
  const img = ['history', 'methane', 'slick'].includes(layer) ? proImg : site?.images?.[layer];
  const overlayUrl = useBlobUrl(img ? `/satellite/images/${img.id}` : null);
  useEffect(() => { if (proMap.tab === 'history' && proMap.image) setLayer('history'); else if (proMap.tab !== 'history' && layer === 'history') setLayer('truecolor'); }, [proMap]); // eslint-disable-line

  const openNew = (geometry) => { form.resetFields(); form.setFieldsValue({ kind: 'mine', buffer_m: 1000, fire_km: 5, insar: false }); setModal({ mode: 'new', geometry }); };
  const finishDraw = () => {
    if (pts.length < 3) { message.warning('Click at least 3 corners on the map.'); return; }
    const ring = [...pts.map(([la, lo]) => [lo, la]), [pts[0][1], pts[0][0]]];
    setDrawing(false);
    if (pending) { setModal({ ...pending, geometry: { type: 'Polygon', coordinates: [ring] } }); setPending(null); } else openNew({ type: 'Polygon', coordinates: [ring] });
  };
  const readFile = (file) => {
    const rd = new FileReader();
    rd.onload = () => {
      const txt = String(rd.result || '');
      const geometry = /^\s*</.test(txt) ? txt : (() => { try { return JSON.parse(txt); } catch (x) { return null; } })();
      if (!geometry) { message.error('That file is not GeoJSON or KML.'); return; }
      if (modal) setModal({ ...modal, geometry }); else openNew(geometry);
    };
    rd.readAsText(file);
    return false;
  };
  const saveSite = async () => {
    const v = await form.validateFields();
    const g = modal.geometry;
    const body = { ...v, ...(g ? (typeof g === 'string' ? { kml: g } : { geometry: g }) : {}) };
    try {
      if (modal.mode === 'new') {
        const r = await apiPost('/satellite/sites', body);
        message.success(r.analysis ? 'Site saved. The first analysis is running: about 2 minutes.' : 'Site saved.');
        setModal(null); setPts([]); await loadHome(); setSel(r.data.id); loadSite(r.data.id);
      } else {
        await apiPut(`/satellite/sites/${modal.id}`, body);
        message.success(g ? 'Boundary changed: run the analysis again.' : 'Saved');
        setModal(null); setPts([]); loadHome(); loadSite(modal.id);
      }
    } catch (x) { message.error(err(x)); }
  };
  const refresh = async (what = 'all') => {
    try { await apiPost(`/satellite/sites/${sel}/refresh`, { what }); message.info('Analysis started'); loadSite(sel); } catch (x) { message.error(err(x)); }
  };
  const delSite = async () => { try { await apiDelete(`/satellite/sites/${sel}`); setSel(null); const d = await loadHome(); if (d?.sites.length) setSel(d.sites[0].id); } catch (x) { message.error(err(x)); } };
  const review = async (a, status, note) => {
    try { await apiPost(`/satellite/alerts/${a.id}`, { status, note }); setAct(null); loadHome(); if (sel) loadSite(sel); } catch (x) { message.error(err(x)); }
  };
  const raise = async () => {
    const v = await aform.validateFields();
    try {
      const r = await apiPost(`/satellite/alerts/${act.alert.id}/action`, { ...v, due_date: v.due_date.format('YYYY-MM-DD') });
      message.success(`Corrective action ${r.data.number} raised`); setAct(null); loadHome(); if (sel) loadSite(sel);
    } catch (x) { message.error(err(x)); }
  };
  const toEsg = async () => {
    try { const r = await apiPost(`/satellite/sites/${sel}/to-esg`, { year: site?.esg?.year || esgYear }); message.success(`${r.data.length} figure(s) added to ESG data`); } catch (x) { message.error(err(x)); }
  };
  const findScenes = async () => { try { const r = await apiGet(`/satellite/sites/${sel}/planet?days=30`); setPlanet(r.data); } catch (x) { message.error(err(x)); } };

  const land = useMemo(() => (site?.land || []).filter((o) => o?.data?.inside && o.data.month).map((o) => {   // skip incomplete records
    const i = o.data.inside;
    const seen = (i.water || 0) + (i.bare || 0) + (i.sparse || 0) + (i.dense || 0);
    return { m: dayjs(o.data.month + '-01').format('MMM YY'), ...i, nodata: Math.max(0, Math.round(((i.area_ha || 0) - seen) * 100) / 100), clear: i.clear_pct };
  }), [site]);
  if (e) return <div style={{ padding: 16 }}><Alert type="warning" showIcon message={e} /></div>;
  if (!home) return <div style={{ padding: 16 }}><Skeleton active /></div>;
  const cfg = home.configured;
  const s = site?.site;
  const fires = (home.alerts || []).filter((a) => a.kind === 'fire' && a.status === 'open' && a.lat != null);
  const lastLand = [...(site?.land || [])].reverse().find((o) => o?.data?.inside)?.data || null;
  const ch = site?.change?.data;
  const water = [...(site?.water || [])].reverse().find((o) => o?.data?.now?.inside && o.data.baseline?.inside)?.data || null;
  const openAlerts = (home.alerts || []).filter((a) => a.status === 'open');

  return (
    <div style={{ padding: embedded ? 0 : 16, maxWidth: 1400, margin: '0 auto' }}>
      <div style={{ borderLeft: '6px solid #0072B2', paddingLeft: 12, marginBottom: 12 }}>
        <Title level={2} style={{ margin: 0 }}><GlobalOutlined /> Satellite monitoring</Title>
        <Text type="secondary">Your site boundaries watched from space: land disturbed and rehabilitated, flooding, fires nearby, daily images.</Text>
      </div>
      <Space wrap style={{ marginBottom: 12 }}>
        {[['sentinel', 'Sentinel-2 / Sentinel-1'], ['firms', 'NASA fires'], ['planet', 'Planet daily images']].map(([k, l]) => (
          <Tag key={k} color={cfg[k] ? 'green' : 'default'}>{l}: {cfg[k] ? 'connected' : 'not set'}</Tag>))}
        <BudgetBar used={home.usage.processing_units_this_month} cap={home.limits?.pu_month_cap} />
      </Space>
      {!cfg.sentinel && !cfg.firms && <Alert style={{ marginBottom: 12 }} type="info" showIcon message="Satellite keys are not set on the server yet. You can draw your sites now; analysis starts once the keys are added." />}

      {openAlerts.length > 0 && (
        <Card size="small" style={card} title={<span><Badge count={openAlerts.length} style={{ marginRight: 8 }} />Alerts to review</span>}>
          <List size="small" dataSource={openAlerts.slice(0, 12)} renderItem={(a) => (
            <List.Item data-testid="sat-alert" actions={[
              <Button key="r" size="small" onClick={() => review(a, 'reviewed', '')}>Reviewed</Button>,
              <Button key="d" size="small" onClick={() => { aform.resetFields(); setAct({ alert: a, kind: 'dismiss' }); }}>Dismiss</Button>,
              a.capa_id ? <Tag key="c" color="blue">Action raised</Tag> : <Button key="a" size="small" type="primary" onClick={() => { aform.resetFields(); aform.setFieldsValue({ title: `Investigate: ${a.title}`, due_date: dayjs().add(7, 'day') }); setAct({ alert: a, kind: 'action' }); }}>Raise action</Button>,
            ]}>
              <List.Item.Meta avatar={a.kind === 'fire' ? <FireOutlined style={{ color: a.level === 'red' ? '#cf1322' : '#d46b08', fontSize: 18 }} /> : a.kind === 'ground_movement' ? <AimOutlined style={{ color: a.level === 'red' ? '#cf1322' : '#d46b08', fontSize: 18 }} /> : ['flood', 'tsf_pond'].includes(a.kind) ? <CloudOutlined style={{ color: '#0072B2', fontSize: 18 }} /> : <AimOutlined style={{ color: '#D55E00', fontSize: 18 }} />}
                title={<Space wrap><Tag color={LV[a.level]}>{a.level === 'red' ? 'Urgent' : 'Check'}</Tag>{a.title}</Space>}
                description={<span style={{ fontSize: 12 }}>{a.kind_text} · {a.observed_at ? dayjs(a.observed_at).format('D MMM YYYY HH:mm') : dayjs(a.detected_at).format('D MMM YYYY')} UTC{a.detail?.check ? ` · ${a.detail.check}` : ''}</span>} />
            </List.Item>)} />
        </Card>
      )}

      <Row gutter={12}>
        <Col xs={24} lg={16}>
          <Card style={card} bodyStyle={{ padding: 8 }}
            title={<Select style={{ minWidth: 200 }} value={sel} onChange={setSel} placeholder="Choose a site" options={home.sites.map((x) => ({ value: x.id, label: `${x.name}${x.open_alerts ? ` (${x.open_alerts})` : ''}` }))} />}
            extra={<Space wrap>
              {!drawing && <Button icon={<PlusOutlined />} type="primary" onClick={() => { setPts([]); setDrawing(true); }}>Draw a site</Button>}
              {!drawing && <Upload accept=".geojson,.json,.kml" showUploadList={false} beforeUpload={readFile}><Button icon={<UploadOutlined />}>Upload boundary</Button></Upload>}
            </Space>}>
            <div style={{ overflowX: 'auto', marginBottom: 8 }}><Segmented size="small" value={layer} onChange={setLayer} options={[{ value: 'truecolor', label: 'Satellite image' }, { value: 'change', label: 'Change in a year' }, { value: 'water', label: 'New water' },
              ...(site?.images?.insar ? [{ value: 'insar', label: 'Ground movement' }] : []),
              ...((pro?.emissions?.methane || [])[0]?.data?.image ? [{ value: 'methane', label: 'Possible methane' }] : []),
              ...((pro?.emissions?.slick || [])[0]?.data?.image ? [{ value: 'slick', label: 'Possible slick' }] : []),
              ...(pro?.history?.years?.length ? [{ value: 'history', label: 'Year by year' }] : []), { value: 'none', label: 'Map only' }]} /></div>
            {pick && <Alert style={{ marginBottom: 8 }} type="info" showIcon message={`Click the map where the ${pick === 'target' ? 'measurement point (tank, quay wall, embankment)' : 'flare or kiln'} is.`}
              action={<Button size="small" onClick={() => setPick(null)}>Cancel</Button>} />}
            {drawing && <Alert style={{ marginBottom: 8 }} type="warning" showIcon message={`Click the map to add the corners of the boundary (${pts.length} so far).`}
              action={<Space><Button size="small" onClick={() => setPts((p) => p.slice(0, -1))} disabled={!pts.length}>Undo</Button>
                <Button size="small" type="primary" onClick={finishDraw}>Finish</Button><Button size="small" onClick={() => { setDrawing(false); setPts([]); if (pending) { setModal(pending); setPending(null); } }}>Cancel</Button></Space>} />}
            <div style={{ height: 520, borderRadius: 10, overflow: 'hidden' }} data-testid="sat-map">
              <MapContainer center={s ? s.centroid : [5.6, -0.19]} zoom={s ? 13 : 6} style={{ height: '100%', width: '100%' }} scrollWheelZoom>
                <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                {s && <FitTo bb={s.watch_bbox} />}
                {overlayUrl && img && layer !== 'none' && <ImageOverlay url={overlayUrl} bounds={bounds(img.bbox)} opacity={layer === 'truecolor' ? 1 : 0.85} />}
                {home.sites.map((x) => (
                  <React.Fragment key={x.id}>
                    <Polygon positions={toLL(x.geometry)} eventHandlers={{ click: () => !drawing && setSel(x.id) }}
                      pathOptions={{ color: x.id === sel ? '#FFD400' : '#56B4E9', weight: x.id === sel ? 3 : 2, fillOpacity: 0.05 }}><MapTip>{x.name}</MapTip></Polygon>
                    {x.id === sel && <Rectangle bounds={bounds(x.watch_bbox)} pathOptions={{ color: '#FFD400', weight: 1, dashArray: '6 6', fill: false }} />}
                  </React.Fragment>
                ))}
                {fires.map((a) => <CircleMarker key={a.id} center={[a.lat, a.lon]} radius={8} pathOptions={{ color: '#fff', weight: 2, fillColor: a.level === 'red' ? '#cf1322' : '#E69F00', fillOpacity: 1 }}><MapTip>{a.title}</MapTip></CircleMarker>)}
                <DrawLayer drawing={drawing} pts={pts} setPts={setPts} />
                <PickLayer pick={pick} onPick={(lat, lon) => { setPicked({ kind: pick, lat: Math.round(lat * 1e6) / 1e6, lon: Math.round(lon * 1e6) / 1e6, n: Date.now() }); setPick(null); }} />
                {pro && (pro.zones || []).filter((z) => z.active && z.geometry).map((z) => (
                  <Polygon key={`z${z.id}`} positions={toLL(z.geometry)} pathOptions={{ color: ZONE_COL[z.kind] || '#009E73', weight: 2, dashArray: '4 6', fillOpacity: 0.06 }}>
                    <MapTip>{z.name} ({z.kind_text}) · {z.distance_m === 0 ? 'touches the site' : `${Math.round(z.distance_m)} m away`}</MapTip></Polygon>))}
                {pro?.insar && (pro.insar.targets || []).map((t) => (
                  <CircleMarker key={`t${t.id}`} center={[t.lat, t.lon]} radius={7} pathOptions={{ color: '#fff', weight: 2, fillColor: t.state === 'over' ? '#cf1322' : '#CC79A7', fillOpacity: 1 }}>
                    <MapTip>{t.name}: {t.rate ? `${t.rate.rate_mm_yr} mm/year` : 'rate building up'}</MapTip></CircleMarker>))}
                {pro && (pro.heat || []).map((h) => (
                  <CircleMarker key={`h${h.id}`} center={[h.lat, h.lon]} radius={7} pathOptions={{ color: '#111', weight: 2, fillColor: '#E69F00', fillOpacity: 1 }}>
                    <MapTip>{h.name} ({h.kind_text})</MapTip></CircleMarker>))}
              </MapContainer>
            </div>
            <Space wrap size={12} style={{ marginTop: 6, fontSize: 12 }}>
              {layer === 'change' && <><Text style={{ fontSize: 12 }}><span style={{ display: 'inline-block', width: 12, height: 12, background: C.bare, marginRight: 4, verticalAlign: -2 }} />newly disturbed</Text>
                <Text style={{ fontSize: 12 }}><span style={{ display: 'inline-block', width: 12, height: 12, background: C.dense, marginRight: 4, verticalAlign: -2 }} />rehabilitated / regrown</Text>
                <Text style={{ fontSize: 12 }}><span style={{ display: 'inline-block', width: 12, height: 12, background: C.water, marginRight: 4, verticalAlign: -2 }} />new water</Text></>}
              {layer === 'insar' && <><Text style={{ fontSize: 12 }}><span style={{ display: 'inline-block', width: 12, height: 12, background: '#B2182B', marginRight: 4, verticalAlign: -2 }} />towards the satellite</Text>
                <Text style={{ fontSize: 12 }}><span style={{ display: 'inline-block', width: 12, height: 12, background: '#2166AC', marginRight: 4, verticalAlign: -2 }} />away from the satellite (e.g. settling)</Text></>}
              {layer === 'methane' && <Text style={{ fontSize: 12 }}><span style={{ display: 'inline-block', width: 12, height: 12, background: '#CC79A7', marginRight: 4, verticalAlign: -2 }} />possible methane plume (verify)</Text>}
              {layer === 'slick' && <Text style={{ fontSize: 12 }}><span style={{ display: 'inline-block', width: 12, height: 12, background: '#111', marginRight: 4, verticalAlign: -2 }} />possible oil slick (verify)</Text>}
              {layer === 'history' && proMap.label && <Text style={{ fontSize: 12 }}>{proMap.label}</Text>}
              {img && layer !== 'none' && !['history', 'methane', 'slick'].includes(layer) && <Text type="secondary" style={{ fontSize: 12 }}>{layer === 'change' ? `Same season, a year apart (to ${img.to})` : `${img.from} to ${img.to}`}</Text>}
              {s && !img && layer !== 'none' && <Text type="secondary" style={{ fontSize: 12 }}>No image yet for this layer.</Text>}
              <Text type="secondary" style={{ fontSize: 12 }}>{home.attribution.sentinel}</Text>
            </Space>
          </Card>
        </Col>
        <Col xs={24} lg={8}>
          {!home.sites.length ? (
            <Card style={card}><Empty description="No sites yet. Draw the boundary of a mine, quarry or construction site on the map, or upload a GeoJSON / KML file." /></Card>
          ) : !site ? <Card style={card}><Skeleton active /></Card> : (
            <Card style={card} title={<Space wrap>{s.name}<Tag>{s.kind_text}</Tag>{s.running && <Tag color="processing">analysing…</Tag>}</Space>}
              extra={<Space>
                <AntTip title="Run the analysis now"><Button size="small" icon={<ReloadOutlined />} loading={s.running} onClick={() => refresh('all')} aria-label="Refresh" /></AntTip>
                <AntTip title="Edit"><Button size="small" icon={<EditOutlined />} aria-label="Edit site" onClick={() => { form.setFieldsValue(s); setModal({ mode: 'edit', id: s.id }); }} /></AntTip>
                <Popconfirm title="Delete this site and its satellite results?" onConfirm={delSite}><Button size="small" danger icon={<DeleteOutlined />} aria-label="Delete site" /></Popconfirm>
              </Space>}>
              {s.last_error && <Alert style={{ marginBottom: 8 }} type="error" showIcon message="The last analysis had a problem" description={s.last_error} />}
              <Row gutter={[8, 8]}>
                <Col span={12}><Statistic title="Site area" value={s.area_ha} precision={1} suffix="ha" /></Col>
                <Col span={12}><Statistic title="Bare / disturbed now" value={lastLand ? lastLand.inside.bare : '-'} precision={1} suffix={lastLand ? 'ha' : ''}
                  valueStyle={{ color: s.permitted_ha && lastLand && lastLand.inside.bare > s.permitted_ha ? '#cf1322' : undefined }} /></Col>
                <Col span={12}><Statistic title="Vegetation" value={lastLand ? lastLand.inside.sparse + lastLand.inside.dense : '-'} precision={1} suffix={lastLand ? 'ha' : ''} /></Col>
                <Col span={12}><Statistic title="Clear view" value={lastLand ? lastLand.inside.clear_pct : '-'} suffix={lastLand ? '%' : ''} /></Col>
              </Row>
              {s.permitted_ha != null && lastLand && <Paragraph style={{ fontSize: 12, marginTop: 6 }}>Permitted {fmt(s.permitted_ha)} ha · bare ground inside the boundary {fmt(lastLand.inside.bare)} ha
                {lastLand.inside.bare > s.permitted_ha ? <Text type="danger"> (more than permitted: check)</Text> : null}.</Paragraph>}
              {ch && (
                <div style={{ marginTop: 8 }}>
                  <Text strong>Change in a year</Text> <Text type="secondary" style={{ fontSize: 12 }}>({ch.before[0].slice(0, 7)} to {ch.after[1].slice(0, 7)}, same season)</Text>
                  <Table size="small" pagination={false} style={{ marginTop: 4 }} rowKey="k"
                    dataSource={[{ k: 'Newly disturbed', i: ch.inside.new_disturbed, o: ch.outside.new_disturbed }, { k: 'Rehabilitated / regrown', i: ch.inside.rehabilitated, o: ch.outside.rehabilitated },
                      { k: 'New water', i: ch.inside.new_water, o: ch.outside.new_water }]}
                    columns={[{ title: '', dataIndex: 'k' }, { title: 'Inside (ha)', dataIndex: 'i', render: (v) => fmt(v) }, { title: `Within ${s.buffer_m} m outside`, dataIndex: 'o', render: (v) => fmt(v) }]} />
                </div>)}
              {water && <Paragraph style={{ fontSize: 12, marginTop: 8 }}><CloudOutlined /> Radar water now {fmt(water.now.inside.water + water.now.outside.water)} ha · a year ago {fmt(water.baseline.inside.water + water.baseline.outside.water)} ha.</Paragraph>}
              <Paragraph type="secondary" style={{ fontSize: 12, margin: 0 }}>Last land check {s.last_land_at ? dayjs(s.last_land_at).format('D MMM') : 'not yet'} · water {s.last_water_at ? dayjs(s.last_water_at).format('D MMM') : 'not yet'} · fires {s.last_fire_at ? dayjs(s.last_fire_at).format('D MMM HH:mm') : 'not yet'}. Checked automatically: fires every 3 hours, water weekly, land monthly.</Paragraph>
              {site.esg && (
                <Card size="small" style={{ marginTop: 10, borderRadius: 10, background: '#f6ffed' }}>
                  <Text strong>Send to ESG data ({site.esg.year})</Text>
                  <div style={{ fontSize: 12 }}>{site.esg.items.length ? site.esg.items.map((i) => <div key={i.metric_key}>{i.label}: <b>{fmt(i.value)} ha</b> ({i.period})</div>)
                    : <Text type="secondary">No satellite figures for {site.esg.year}.</Text>}</div>
                  <Text type="secondary" style={{ fontSize: 11 }}>{site.esg.note}</Text>
                  <Space style={{ marginTop: 6 }}>
                    <Select size="small" value={esgYear} onChange={setEsgYear} options={[0, 1, 2].map((k) => new Date().getFullYear() - k).map((y) => ({ value: y, label: y }))} />
                    <Popconfirm title="Add these satellite figures to the ESG data register? Check them on the ground first." onConfirm={toEsg} disabled={!site.esg.items.length}><Button size="small" icon={<SendOutlined />} disabled={!site.esg.items.length}>Send</Button></Popconfirm>
                    <Button size="small" type="link" onClick={() => history.push('/esg?tab=data')}>ESG data</Button>
                    {s.profile?.industry ? <Button size="small" type="link" onClick={() => history.push(`/hse-management/industry/${s.profile.industry}?tab=satellite`)}>{s.profile.label}</Button> : null}
                  </Space>
                </Card>)}
            </Card>
          )}
        </Col>
      </Row>

      {site && pro && <SatellitePro sid={sel} pro={pro} reload={() => { loadPro(sel); loadHome(); }} startPick={setPick} picked={picked} mapTo={mapTo} />}
      {site && s?.kind === 'tailings' && <TsfCard site={site} sid={sel} insarOn={cfg.insar} onSaved={() => loadSite(sel, esgYear)} />}
      {site && s?.kind !== 'tailings' && s?.insar && <Card style={card} title={s.profile?.insar_title || 'Ground movement from space'}><InsarSection site={site} insarOn={cfg.insar} /></Card>}
      {site && (s?.kind === 'oil_gas' || s?.kind === 'chemical') && <MethaneReconciliation siteId={sel} />}
      {site && (s?.kind === 'mine' || s?.kind === 'tailings') && <MiningChecks siteId={sel} kind={s.kind} />}
      {site && <SiteRules profile={s?.profile} />}

      {site && land.length > 0 && (
        <Card style={card} title="Land inside the boundary, by month (ha)">
          <div style={{ width: '100%', height: 260 }}>
            <ResponsiveContainer><BarChart data={land} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="#eef2f6" vertical={false} /><XAxis dataKey="m" tick={axis} /><YAxis tick={axis} width={50} />
              <Tooltip formatter={(v) => `${fmt(v)} ha`} labelFormatter={(l, p) => `${l} · clear view ${p?.[0]?.payload?.clear ?? '-'}%`} /><Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar isAnimationActive={false} dataKey="bare" name="Bare / disturbed" stackId="l" fill={C.bare} />
              <Bar isAnimationActive={false} dataKey="sparse" name="Sparse vegetation" stackId="l" fill={C.sparse} />
              <Bar isAnimationActive={false} dataKey="dense" name="Dense vegetation" stackId="l" fill={C.dense} />
              <Bar isAnimationActive={false} dataKey="water" name="Water" stackId="l" fill={C.water} />
              <Bar isAnimationActive={false} dataKey="nodata" name="No clear view (cloud)" stackId="l" fill="#d9d9d9" radius={[4, 4, 0, 0]} />
            </BarChart></ResponsiveContainer>
          </div>
          <Text type="secondary" style={{ fontSize: 12 }}>Each month is the median of cloud-free passes in the 3 months to its end. Months with a low clear view (rainy season) are less reliable: see the tooltip. {home.method}</Text>
        </Card>
      )}

      {site && <SiteDifferences site={site} buffer={s?.buffer_m} />}

      {site && (
        <Row gutter={12}>
          <Col xs={24} lg={12}>
            <Card style={card} title="Planet daily images (last 30 days)" extra={cfg.planet && <Button size="small" onClick={findScenes}>Find images</Button>}>
              {!cfg.planet ? <Text type="secondary">Planet is not connected.</Text> : !planet ? <Text type="secondary">Find the daily PlanetScope (3 m) images taken over this site.</Text> : (
                <>
                  <List size="small" dataSource={planet.scenes.slice(0, 12)} locale={{ emptyText: 'No clear images in the last 30 days' }} renderItem={(x) => (
                    <List.Item>
                      <Space>{planet.previews && <PlanetThumb sid={sel} id={x.id} />}
                        <div><Text strong>{dayjs(x.acquired).format('D MMM YYYY HH:mm')}</Text>
                          <div style={{ fontSize: 12 }}>cloud {x.cloud_pct}% · clear {x.clear_pct ?? '-'}% · {fmt(x.gsd_m)} m</div></div></Space>
                    </List.Item>)} />
                  <Paragraph type="secondary" style={{ fontSize: 12 }}>{planet.note} {planet.attribution}</Paragraph>
                </>)}
            </Card>
          </Col>
          <Col xs={24} lg={12}>
            <Card style={card} title="All alerts for this site">
              <Table size="small" rowKey="id" dataSource={site.alerts} pagination={{ pageSize: 8, hideOnSinglePage: true }} locale={{ emptyText: 'No alerts' }}
                columns={[
                  { title: 'When', dataIndex: 'detected_at', width: 110, render: (v) => dayjs(v).format('D MMM YY') },
                  { title: 'Alert', dataIndex: 'title', render: (t, a) => <span><Tag color={LV[a.level]}>{a.kind_text}</Tag>{t}{a.note ? <div style={{ fontSize: 12 }}><Text type="secondary">{a.note}</Text></div> : null}</span> },
                  { title: 'Status', dataIndex: 'status', width: 100, render: (v, a) => <Tag color={v === 'open' ? 'gold' : v === 'dismissed' ? 'default' : 'green'}>{a.capa_id ? 'action raised' : v}</Tag> },
                ]} />
            </Card>
          </Col>
        </Row>
      )}

      <Modal open={!!modal} title={modal?.mode === 'edit' ? 'Edit site' : 'New site'} onCancel={() => { setModal(null); setPts([]); }} onOk={saveSite} okText="Save" destroyOnClose>
        <SiteForm form={form} kinds={home.kinds} />
        <Space wrap>
          {modal?.geometry ? <Tag color="green">Boundary ready{typeof modal.geometry === 'string' ? ' (KML)' : ''}</Tag> : modal?.mode === 'edit' ? <Tag>Boundary unchanged</Tag> : <Tag color="red">No boundary yet</Tag>}
          <Button size="small" onClick={() => { setPending(modal); setModal(null); setPts([]); setDrawing(true); }}>Draw on the map</Button>
          <Upload accept=".geojson,.json,.kml" showUploadList={false} beforeUpload={readFile}><Button size="small" icon={<UploadOutlined />}>Upload GeoJSON / KML</Button></Upload>
        </Space>
        <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 8 }}>Up to {home.limits.sites} sites, each up to {home.limits.max_ha.toLocaleString()} ha. The first analysis (12 months of land figures, change map, radar water, fires) takes about 2 minutes.</Paragraph>
      </Modal>

      <Modal open={!!act} title={act?.kind === 'dismiss' ? 'Dismiss the alert' : 'Raise a corrective action'} onCancel={() => setAct(null)} okText={act?.kind === 'dismiss' ? 'Dismiss' : 'Raise action'}
        onOk={async () => { if (act.kind === 'dismiss') { const v = await aform.validateFields(); review(act.alert, 'dismissed', v.note); } else raise(); }} destroyOnClose>
        {act && <Paragraph>{act.alert.title}</Paragraph>}
        <Form form={aform} layout="vertical">
          {act?.kind === 'dismiss' ? (
            <Form.Item name="note" label="Why is it not a problem?" rules={[{ required: true, min: 5 }]}><Input.TextArea rows={3} maxLength={1000} placeholder="e.g. planned burn by the farm next door, our own permitted clearing" /></Form.Item>
          ) : (<>
            <Form.Item name="title" label="Action" rules={[{ required: true, min: 5 }]}><Input maxLength={255} /></Form.Item>
            <Row gutter={12}>
              <Col span={14}><Form.Item name="owner_id" label="Owner" rules={[{ required: true }]}><Select showSearch optionFilterProp="label" options={people.map((p) => ({ value: p.id, label: p.name }))} /></Form.Item></Col>
              <Col span={10}><Form.Item name="due_date" label="Due" rules={[{ required: true }]}><DatePicker style={{ width: '100%' }} /></Form.Item></Col>
            </Row>
          </>)}
        </Form>
      </Modal>
    </div>
  );
}

// What changed between the same season a year apart, inside the boundary and around it, and month to month.
const SiteDifferences = ({ site, buffer }) => {
  const ch = site.change?.data;
  const rows = ch ? [['Newly disturbed', 'new_disturbed'], ['Rehabilitated / regrown', 'rehabilitated'], ['Vegetation thinned', 'vegetation_thinned'], ['New water', 'new_water'], ['Water lost', 'water_lost']]
    .map(([l, k]) => ({ l, inside: ch.inside[k], outside: ch.outside[k] })) : [];
  const clear = (site.land || []).filter((o) => o?.data?.inside && (o.data.inside.clear_pct || 0) >= 60);
  const steps = clear.slice(1).map((o, i) => {
    const a = clear[i].data.inside; const b = o.data.inside;
    return { m: dayjs(o.data.month + '-01').format('MMM YY'), bare: Math.round((b.bare - a.bare) * 100) / 100, veg: Math.round(((b.sparse + b.dense) - (a.sparse + a.dense)) * 100) / 100 };
  });
  if (!rows.length && steps.length < 1) return null;
  return (
    <Row gutter={12}>
      {rows.length > 0 && <Col xs={24} lg={12}>
        <Card style={card} title={`What changed in a year, inside and within ${buffer} m outside (ha)`} data-testid="sat-diff">
          <div style={{ width: '100%', height: 240 }}><ResponsiveContainer><BarChart data={rows} layout="vertical" margin={{ top: 4, right: 16, left: 8, bottom: 0 }}>
            <CartesianGrid stroke="#eef2f6" horizontal={false} /><XAxis type="number" tick={axis} /><YAxis type="category" dataKey="l" tick={axis} width={150} />
            <Tooltip formatter={(v) => `${fmt(v)} ha`} /><Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar isAnimationActive={false} dataKey="inside" name="Inside the boundary" fill={C.water} radius={[0, 4, 4, 0]} barSize={12} />
            <Bar isAnimationActive={false} dataKey="outside" name="Around it" fill={C.sparse} radius={[0, 4, 4, 0]} barSize={12} />
          </BarChart></ResponsiveContainer></div>
          <Text type="secondary" style={{ fontSize: 12 }}>Same season, {ch.before[0].slice(0, 7)} against {ch.after[1].slice(0, 7)}, pixel by pixel.</Text>
        </Card></Col>}
      {steps.length > 0 && <Col xs={24} lg={12}>
        <Card style={card} title="Change from the previous clear month inside the boundary (ha)">
          <div style={{ width: '100%', height: 240 }}><ResponsiveContainer><BarChart data={steps} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid stroke="#eef2f6" vertical={false} /><XAxis dataKey="m" tick={axis} /><YAxis tick={axis} width={44} /><ReferenceLine y={0} stroke="#8c98a4" />
            <Tooltip formatter={(v, n) => [`${v > 0 ? '+' : ''}${fmt(v)} ha`, n]} /><Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar isAnimationActive={false} dataKey="bare" name="Bare / disturbed" fill={C.bare} radius={[3, 3, 3, 3]} />
            <Bar isAnimationActive={false} dataKey="veg" name="Vegetation" fill={C.dense} radius={[3, 3, 3, 3]} />
          </BarChart></ResponsiveContainer></div>
          <Text type="secondary" style={{ fontSize: 12 }}>Only months with at least 60% clear view are compared; cloudy months are skipped.</Text>
        </Card></Col>}
    </Row>
  );
};

const PlanetThumb = ({ sid, id }) => {
  const url = useBlobUrl(`/satellite/sites/${sid}/planet/${id}/thumb`);
  return url ? <img src={url} alt="Planet preview" width={72} height={72} style={{ objectFit: 'cover', borderRadius: 6 }} /> : <div style={{ width: 72, height: 72, background: '#f0f0f0', borderRadius: 6 }} />;
};

const TsfCard = ({ site, sid, insarOn, onSaved }) => {
  const [edit, setEdit] = useState(false);
  const [f] = Form.useForm();
  const t = site.tsf;
  const o = site.tsf_options;
  const save = async () => {
    const v = await f.validateFields();
    const body = { ...v, last_dsr: v.last_dsr ? v.last_dsr.format('YYYY-MM-DD') : null, next_dsr_due: v.next_dsr_due ? v.next_dsr_due.format('YYYY-MM-DD') : null };
    try { await apiPut(`/satellite/sites/${sid}/tsf`, body); message.success('Saved'); setEdit(false); onSaved(); } catch (x) { message.error(err(x)); }
  };
  const pond = (site.pond || []).filter((p) => p.pond_ha != null).map((p) => ({ d: dayjs(p.to).format('D MMM'), ha: p.pond_ha }));
  const st = t?.dsr_state;
  return (
    <Card style={card} title="Tailings storage facility" data-testid="tsf-card"
      extra={<Button size="small" icon={<EditOutlined />} onClick={() => { f.setFieldsValue({ ...(t || { pond_alert_pct: 20, status: 'active' }), last_dsr: t?.last_dsr ? dayjs(t.last_dsr) : null, next_dsr_due: t?.next_dsr_due ? dayjs(t.next_dsr_due) : null }); setEdit(true); }}>{t ? 'Edit' : 'Add details'}</Button>}>
      <Row gutter={16}>
        <Col xs={24} md={10}>
          {!t ? <Empty description="Add the consequence class, raise method and review dates (GISTM register)." image={Empty.PRESENTED_IMAGE_SIMPLE} /> : (
            <div style={{ fontSize: 13 }}>
              <div>Consequence class: <Tag color={['very_high', 'extreme'].includes(t.consequence) ? 'red' : t.consequence === 'high' ? 'orange' : 'default'}>{CONSEQ[t.consequence] || 'not set'}</Tag></div>
              <div>Raised: <b>{t.raise_text || 'not set'}</b>{t.raise_method === 'upstream' && <Text type="warning"> (upstream raises need extra care)</Text>} · height {t.height_m != null ? `${t.height_m} m` : '-'} · {t.status}</div>
              <div>Engineer of Record: <b>{t.eor_name || 'not set'}</b></div>
              <div>Dam safety review: last {t.last_dsr || '-'} · next {t.next_dsr_due || '-'}{' '}
                {st && <Tag color={st === 'overdue' ? 'red' : st === 'due_soon' ? 'gold' : 'green'}>{st === 'overdue' ? `overdue ${-t.dsr_days} days` : st === 'due_soon' ? `due in ${t.dsr_days} days` : 'on time'}</Tag>}</div>
              <div style={{ marginTop: 4 }}><Text type="secondary" style={{ fontSize: 12 }}>Pond alert when the radar pond area is {t.pond_alert_pct}% above its recent median.</Text></div>
            </div>)}
        </Col>
        <Col xs={24} md={14}>
          <Text strong>Pond area seen by radar (ha)</Text>
          {pond.length < 2 ? <div><Text type="secondary">The pond series builds up with each weekly radar check.</Text></div> : (
            <div style={{ width: '100%', height: 180 }}><ResponsiveContainer><BarChart data={pond} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="#eef2f6" vertical={false} /><XAxis dataKey="d" tick={axis} /><YAxis tick={axis} width={40} /><Tooltip formatter={(v) => `${fmt(v)} ha`} />
              <Bar isAnimationActive={false} dataKey="ha" name="Pond" fill={C.water} radius={[4, 4, 0, 0]} />
            </BarChart></ResponsiveContainer></div>)}
        </Col>
      </Row>
      <InsarSection site={site} insarOn={insarOn} />
      <Modal open={edit} title="Tailings facility details" onCancel={() => setEdit(false)} onOk={save} okText="Save" destroyOnClose>
        <Form form={f} layout="vertical">
          <Row gutter={12}>
            <Col span={12}><Form.Item name="consequence" label="Consequence class (GISTM)"><Select allowClear options={o.consequence.map((k) => ({ value: k, label: CONSEQ[k] }))} /></Form.Item></Col>
            <Col span={12}><Form.Item name="raise_method" label="How it is raised"><Select allowClear options={Object.entries(o.raise).map(([k, v]) => ({ value: k, label: v }))} /></Form.Item></Col>
            <Col span={8}><Form.Item name="height_m" label="Height (m)"><InputNumber min={0} max={400} style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={8}><Form.Item name="status" label="Status"><Select options={o.status.map((k) => ({ value: k, label: k.replace('_', ' ') }))} /></Form.Item></Col>
            <Col span={8}><Form.Item name="pond_alert_pct" label="Pond alert (%)"><InputNumber min={5} max={200} style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={24}><Form.Item name="eor_name" label="Engineer of Record"><Input maxLength={160} /></Form.Item></Col>
            <Col span={12}><Form.Item name="last_dsr" label="Last dam safety review"><DatePicker style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={12}><Form.Item name="next_dsr_due" label="Next review due"><DatePicker style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={24}><Form.Item name="notes" label="Notes"><Input.TextArea rows={2} maxLength={1000} /></Form.Item></Col>
          </Row>
        </Form>
      </Modal>
    </Card>
  );
};

const InsarSection = ({ site, insarOn }) => (
  <div style={{ marginTop: 12 }} data-testid="insar">
        <Text strong>{site.site.kind === 'tailings' ? 'Ground movement of the facility' : (site.site.profile?.insar_title || 'Ground movement')}, mm (radar interferometry)</Text>
        {!insarOn ? <div><Text type="secondary" style={{ fontSize: 12 }}>Ground movement (InSAR) is not switched on for this account yet: a pilot is available on request.</Text></div>
          : !site.site.insar ? <div><Text type="secondary" style={{ fontSize: 12 }}>Switched off for this site (edit the site to switch it on).</Text></div>
          : !(site.insar || []).length ? <div><Text type="secondary" style={{ fontSize: 12 }}>Waiting for the first pair of radar passes to be processed (about a day). Jobs: {(site.insar_jobs || []).map((j) => `${j.from} to ${j.to}: ${j.status.toLowerCase()}`).join('; ') || 'none yet'}.</Text></div>
          : (() => {
            let cum = 0;
            const rows = site.insar.map((o) => { cum += o.data.median_mm || 0; return { d: dayjs(o.to).format('D MMM'), med: o.data.median_mm, p95: Math.max(Math.abs(o.data.p05_mm), Math.abs(o.data.p95_mm)), cum: Math.round(cum * 10) / 10 }; });
            const last = site.insar[site.insar.length - 1].data;
            return (<Row gutter={16}>
              <Col xs={24} md={9}><div style={{ fontSize: 13, marginTop: 6 }}>
                <div>Latest pair ({last.days} days): median <b>{fmt(last.median_mm)} mm</b>, 5% of the facility moved up to <b>{fmt(Math.max(Math.abs(last.p05_mm), Math.abs(last.p95_mm)))} mm</b>.</div>
                <div>Area moving 10 mm or more: <b>{fmt(last.moving_ha)} ha</b> · reliable pixels {fmt(last.reliable_pct, 0)}%.</div>
                <div><Text type="secondary" style={{ fontSize: 12 }}>{site.insar_rule}</Text></div></div></Col>
              <Col xs={24} md={15}><div style={{ width: '100%', height: 200 }}><ResponsiveContainer><BarChart data={rows} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="#eef2f6" vertical={false} /><XAxis dataKey="d" tick={axis} /><YAxis tick={axis} width={40} /><Tooltip formatter={(v) => `${fmt(v)} mm`} /><Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar isAnimationActive={false} dataKey="med" name="Median movement per pair" fill={C.water} radius={[4, 4, 0, 0]} />
                <Bar isAnimationActive={false} dataKey="p95" name="Largest 5% of the facility" fill={C.bare} radius={[4, 4, 0, 0]} />
              </BarChart></ResponsiveContainer></div></Col>
            </Row>);
          })()}
      </div>
);
