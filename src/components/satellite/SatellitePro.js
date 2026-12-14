// Satellite pro panel for one site (2026-12-19): rain and flood forecast, ground movement rate and measurement points (InSAR),
// protected areas nearby, methane / oil slick screening and flare records, and the same season year by year since 2020.
// Data: GET /api/satellite/sites/:id/pro (app.py SATELLITE PRO). Map layers and point picking live in SatellitePage.
// Charts: one axis each, Okabe-Ito colours in fixed order (blue #0072B2, vermillion #D55E00, orange #E69F00, green #009E73,
// pink #CC79A7), every series named in a legend or the title.
import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert, Button, Card, Col, Empty, Form, Input, InputNumber, List, Modal, Popconfirm, Row, Select, Slider, Space, Statistic, Switch, Table, Tabs, Tag,
  Typography, Upload, message,
} from 'antd';
import { AimOutlined, CloudOutlined, DeleteOutlined, EnvironmentOutlined, FireOutlined, HistoryOutlined, ReloadOutlined, RiseOutlined, SettingOutlined, UploadOutlined } from '@ant-design/icons';
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import dayjs from 'dayjs';
import { apiDelete, apiGet, apiPost, apiPut } from '../../services/api';

const { Text, Paragraph } = Typography;
const err = (e) => e?.data?.error || e?.response?.data?.error || e?.message || 'Something went wrong';
const fmt = (v, d = 1) => (typeof v === 'number' ? v.toLocaleString(undefined, { maximumFractionDigits: d }) : '-');
const axis = { fontSize: 12, fill: '#55697f' };
const C = { blue: '#0072B2', red: '#D55E00', orange: '#E69F00', green: '#009E73', pink: '#CC79A7' };
const LEVEL = { low: { color: 'green', text: 'Low' }, medium: { color: 'orange', text: 'Medium' }, high: { color: 'red', text: 'High' } };
const RSTATE = { building: { color: 'default', text: 'building up' }, ok: { color: 'green', text: 'within the alert level' }, near: { color: 'gold', text: 'near the alert level' },
  over: { color: 'red', text: 'over the alert level' } };
const km = (m) => (m == null ? '-' : m === 0 ? 'touches the site' : m < 1000 ? `${Math.round(m)} m` : `${fmt(m / 1000)} km`);
const siteBody = (s) => ({ name: s.name, kind: s.kind, buffer_m: s.buffer_m, fire_km: s.fire_km, permitted_ha: s.permitted_ha });

export default function SatellitePro({ sid, pro, reload, startPick, picked, mapTo }) {
  const [tab, setTab] = useState('flood');
  const s = pro?.site;
  const refresh = async (what) => {
    try { await apiPost(`/satellite/sites/${sid}/refresh`, { what }); message.info('Started: results appear in a minute or two.'); setTimeout(reload, 4000); } catch (x) { message.error(err(x)); }
  };
  const saveSite = async (vals) => {
    try { await apiPut(`/satellite/sites/${sid}`, { ...siteBody(s), ...vals }); message.success('Saved'); reload(); return true; } catch (x) { message.error(err(x)); return false; }
  };
  if (!pro) return null;
  const tabs = [
    { key: 'flood', label: <span><CloudOutlined /> Rain and flood</span>, children: <Flood pro={pro} refresh={refresh} saveSite={saveSite} /> },
    { key: 'ground', label: <span><RiseOutlined /> Ground movement</span>, children: <Ground pro={pro} sid={sid} reload={reload} saveSite={saveSite} startPick={startPick} picked={picked} mapTo={mapTo} /> },
    { key: 'zones', label: <span><EnvironmentOutlined /> Protected areas</span>, children: <Zones pro={pro} sid={sid} reload={reload} refresh={refresh} /> },
    { key: 'emis', label: <span><FireOutlined /> Methane, slicks, flares</span>, children: <Emissions pro={pro} sid={sid} reload={reload} refresh={refresh} saveSite={saveSite} startPick={startPick} picked={picked} mapTo={mapTo} /> },
    { key: 'history', label: <span><HistoryOutlined /> Year by year</span>, children: <History pro={pro} sid={sid} refresh={refresh} saveSite={saveSite} mapTo={mapTo} /> },
  ];
  return (
    <Card style={{ borderRadius: 12, marginBottom: 12 }} title={`${s.name}: forecasts, ground movement, nature and emissions`} data-testid="sat-pro"
      extra={<Button size="small" icon={<ReloadOutlined />} onClick={reload}>Reload</Button>}>
      <Tabs activeKey={tab} onChange={(k) => { setTab(k); mapTo(k === 'history' ? 'history' : null); }} items={tabs} />
    </Card>
  );
}

// ------------------------------------------------------------------------------------------------ rain and flood
function Flood({ pro, refresh, saveSite }) {
  const f = pro.flood;
  const s = pro.site;
  const [edit, setEdit] = useState(false);
  const [form] = Form.useForm();
  const a = f?.assess;
  const daily = (f?.forecast?.daily || []).map((d) => ({ d: dayjs(d.date).format('ddd D'), rain: d.rain_mm, chance: d.chance_pct }));
  const river = (f?.river?.days || []).map((d) => ({ d: dayjs(d.date).format('ddd D'), flow: d.flow_max }));
  const clim = f?.river_clim;
  const rows = a ? ['24h', '48h', '72h', '7d'].map((k) => ({ k, rain: f.forecast.windows[k].rain_mm, ...(a.calc[k] || {}) })) : [];
  return (
    <div data-testid="flood">
      <Space wrap style={{ marginBottom: 8 }}>
        {a ? <Tag color={LEVEL[a.level].color} style={{ fontSize: 14, padding: '2px 10px' }}>Flood risk: {LEVEL[a.level].text}</Tag> : <Tag>No forecast yet</Tag>}
        {f?.at && <Text type="secondary" style={{ fontSize: 12 }}>Forecast checked {dayjs(f.at).format('D MMM HH:mm')} · every 2.5 hours automatically</Text>}
        <Button size="small" onClick={() => refresh('flood')}>Check now</Button>
        <Button size="small" icon={<SettingOutlined />} onClick={() => { form.setFieldsValue({ catchment_ha: s.catchment_ha, runoff_coef: s.runoff_coef, storage_m3: s.storage_m3, pump_m3_day: s.pump_m3_day, rain_alert_mm: s.rain_alert_mm }); setEdit(true); }}>Site water settings</Button>
      </Space>
      {!a ? <Empty description="Run the check to get the rain forecast for this site." image={Empty.PRESENTED_IMAGE_SIMPLE} /> : (
        <Row gutter={16}>
          <Col xs={24} lg={10}>
            {a.reasons.length > 0 ? <List size="small" header={<Text strong>Why</Text>} dataSource={a.reasons} renderItem={(x) => <List.Item style={{ fontSize: 13 }}>{x}</List.Item>} />
              : <Paragraph style={{ fontSize: 13 }}>No heavy rain, river flood or overflow expected in the next 7 days.</Paragraph>}
            <List size="small" header={<Text strong>What to do</Text>} dataSource={a.actions} renderItem={(x) => <List.Item style={{ fontSize: 13 }}>{x}</List.Item>} />
            {!s.storage_m3 && <Alert style={{ marginTop: 8 }} type="info" showIcon message="Add the spare storage of the pit, sump or pond (and the pumping rate) in the water settings to turn rain into an overflow check." />}
          </Col>
          <Col xs={24} lg={14}>
            <Table size="small" pagination={false} rowKey="k" dataSource={rows} style={{ marginBottom: 8 }}
              columns={[{ title: 'Next', dataIndex: 'k', render: (k) => ({ '24h': '24 hours', '48h': '48 hours', '72h': '3 days', '7d': '7 days' }[k]) },
                { title: 'Rain (mm)', dataIndex: 'rain', render: (v) => fmt(v) },
                { title: 'Water in (m³)', dataIndex: 'inflow_m3', render: (v) => fmt(v, 0) },
                { title: 'Pumped out', dataIndex: 'pumped_m3', render: (v) => fmt(v, 0) },
                { title: 'Storage used', dataIndex: 'storage_used_pct', render: (v) => (v == null ? '-' : <Text type={v >= 100 ? 'danger' : v >= 50 ? 'warning' : undefined} strong={v >= 50}>{fmt(v, 0)}%</Text>) }]} />
            <Text type="secondary" style={{ fontSize: 12 }}>Catchment {fmt(f.used.catchment_ha)} ha{f.used.catchment_is_site ? ' (the site area: set the real catchment)' : ''} · runoff {f.used.runoff_coef}{f.used.runoff_assumed ? ' (assumed for this site type)' : ''} · storage {f.used.storage_m3 ? `${fmt(f.used.storage_m3, 0)} m³` : 'not set'} · pumping {f.used.pump_m3_day ? `${fmt(f.used.pump_m3_day, 0)} m³/day` : 'not set'} · rain alert {f.used.rain_alert_mm} mm/24 h</Text>
            <Row gutter={12} style={{ marginTop: 8 }}>
              <Col xs={24} md={12}>
                <Text strong style={{ fontSize: 13 }}>Rain forecast per day (mm)</Text>
                <div style={{ width: '100%', height: 170 }}><ResponsiveContainer><BarChart data={daily} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid stroke="#eef2f6" vertical={false} /><XAxis dataKey="d" tick={axis} /><YAxis tick={axis} width={36} />
                  <Tooltip formatter={(v, n, p) => [`${fmt(v)} mm (chance ${p?.payload?.chance ?? '-'}%)`, 'Rain']} />
                  <ReferenceLine y={f.used.rain_alert_mm} stroke={C.red} strokeDasharray="4 4" label={{ value: 'alert level', fontSize: 11, fill: '#55697f', position: 'insideTopRight' }} />
                  <Bar isAnimationActive={false} dataKey="rain" name="Rain" fill={C.blue} radius={[4, 4, 0, 0]} />
                </BarChart></ResponsiveContainer></div>
              </Col>
              <Col xs={24} md={12}>
                <Text strong style={{ fontSize: 13 }}>Nearest modelled river (m³/s)</Text>
                {!river.length ? <div><Text type="secondary" style={{ fontSize: 12 }}>No river forecast for this spot.</Text></div> : (
                  <div style={{ width: '100%', height: 170 }}><ResponsiveContainer><LineChart data={river} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
                    <CartesianGrid stroke="#eef2f6" vertical={false} /><XAxis dataKey="d" tick={axis} /><YAxis tick={axis} width={40} />
                    <Tooltip formatter={(v) => [`${fmt(v, 2)} m³/s`, 'Forecast flow']} />
                    {clim && <ReferenceLine y={clim.p95} stroke={C.orange} strokeDasharray="4 4" label={{ value: 'high (top 5%)', fontSize: 11, fill: '#55697f', position: 'insideTopLeft' }} />}
                    {clim && <ReferenceLine y={clim.max} stroke={C.red} strokeDasharray="4 4" label={{ value: '3-year highest', fontSize: 11, fill: '#55697f', position: 'insideTopRight' }} />}
                    <Line isAnimationActive={false} dataKey="flow" name="Forecast flow" stroke={C.blue} strokeWidth={2} dot={{ r: 3 }} />
                  </LineChart></ResponsiveContainer></div>)}
              </Col>
            </Row>
            <Text type="secondary" style={{ fontSize: 11 }}>{a.basis}</Text>
          </Col>
        </Row>)}
      <Modal open={edit} title="Site water settings" onCancel={() => setEdit(false)} okText="Save" destroyOnClose
        onOk={async () => { const v = await form.validateFields(); if (await saveSite(v)) setEdit(false); }}>
        <Form form={form} layout="vertical">
          <Row gutter={12}>
            <Col span={12}><Form.Item name="catchment_ha" label="Catchment draining to the pit / pond (ha)" tooltip="Leave empty to use the site area."><InputNumber min={0.01} style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={12}><Form.Item name="runoff_coef" label="Runoff coefficient (0.05-1)" tooltip={`Share of the rain that runs off. Leave empty for ${pro.options.runoff_default} (typical for this site type). Use your engineer's value.`}><InputNumber min={0.05} max={1} step={0.05} style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={12}><Form.Item name="storage_m3" label="Spare storage before overflow (m³)" tooltip="Freeboard volume of the pond, or sump / pit volume before work areas flood."><InputNumber min={1} style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={12}><Form.Item name="pump_m3_day" label="Pumping capacity (m³/day)"><InputNumber min={0} style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={12}><Form.Item name="rain_alert_mm" label="Rain alert (mm in 24 h)" tooltip="Leave empty for 50 mm."><InputNumber min={5} max={500} style={{ width: '100%' }} /></Form.Item></Col>
          </Row>
        </Form>
        <Text type="secondary" style={{ fontSize: 12 }}>A screening estimate (rain x catchment x runoff - pumping). It does not replace the dam-safety water balance or the dewatering design.</Text>
      </Modal>
    </div>
  );
}

// ------------------------------------------------------------------------------------------------ ground movement
function Ground({ pro, sid, reload, saveSite, startPick, picked, mapTo }) {
  const ins = pro.insar;
  const s = pro.site;
  const [add, setAdd] = useState(null);
  const [selT, setSelT] = useState(null);
  const [thr, setThr] = useState(null);
  const [form] = Form.useForm();
  useEffect(() => { if (picked?.kind === 'target') { form.resetFields(); form.setFieldsValue({ kind: 'tank', radius_m: 40, lat: picked.lat, lon: picked.lon }); setAdd(picked); } }, [picked]); // eslint-disable-line
  useEffect(() => { mapTo('ground'); return () => mapTo(null); }, []); // eslint-disable-line
  const save = async () => {
    const v = await form.validateFields();
    try { await apiPost(`/satellite/sites/${sid}/targets`, v); message.success('Point added: its movement is worked out from the radar already processed.'); setAdd(null); reload(); } catch (x) { message.error(err(x)); }
  };
  const del = async (id) => { try { await apiDelete(`/satellite/targets/${id}`); reload(); } catch (x) { message.error(err(x)); } };
  if (!pro.configured.insar) return <Alert type="info" showIcon message="Ground movement needs the NASA Earthdata account on the server." />;
  if (!s.insar) {
    return (<Space direction="vertical">
      <Text>Ground movement by radar is switched off for this site.</Text>
      <Popconfirm title="Switch on? The first run processes the last 6 months of radar passes (about 30 pairs, a few hours)." onConfirm={() => saveSite({ insar: true })}>
        <Button type="primary">Switch on ground movement</Button></Popconfirm>
    </Space>);
  }
  const r = ins?.rate;
  const tsel = (ins?.targets || []).find((t) => t.id === selT);
  const chainRows = (ins?.chain || []).map((c) => ({ d: c.date, site: c.cum_mm }));
  if (tsel) {
    const byDate = Object.fromEntries(tsel.chain.map((c) => [c.date, c.cum_mm]));
    chainRows.forEach((row) => { row.point = byDate[row.d] ?? null; });
  }
  const st = RSTATE[ins?.state || 'building'];
  return (
    <div data-testid="ground">
      <Row gutter={16}>
        <Col xs={24} lg={9}>
          <Space wrap align="start">
            <Statistic title="Site rate (line of sight)" value={r ? r.rate_mm_yr : '-'} suffix={r ? `± ${r.se_mm_yr} mm/year` : ''} precision={1} />
            <div style={{ paddingTop: 26 }}><Tag color={st.color}>{st.text}</Tag></div>
          </Space>
          <Paragraph style={{ fontSize: 12, marginTop: 6 }}>
            {r ? `From ${r.epochs} radar dates over ${r.span_days} days (${r.from} to ${r.to}).` : `Builds up from 6 radar dates over 90 days. Pairs measured: ${ins?.pairs || 0}.`}
            {r?.recent_rate_mm_yr != null && ` Last 120 days: ${fmt(r.recent_rate_mm_yr)} ± ${fmt(r.recent_se_mm_yr)} mm/year.`}
            {' '}Negative = away from the satellite (settling or sliding). Alert level <b>{ins?.threshold_mm_yr} mm/year</b>{' '}
            <Button size="small" type="link" style={{ padding: 0 }} onClick={() => setThr(s.insar_rate_mm_yr || ins?.threshold_mm_yr)}>change</Button>
          </Paragraph>
          <Text type="secondary" style={{ fontSize: 12 }}>Radar jobs: {Object.entries(pro.insar_jobs || {}).map(([k, v]) => `${v} ${k.toLowerCase()}`).join(', ') || 'none yet'}{ins?.burst ? ` · burst ${ins.burst}` : ''}{ins?.product ? ` · ${ins.product}` : ''}</Text>
        </Col>
        <Col xs={24} lg={15}>
          <Text strong style={{ fontSize: 13 }}>Movement added up along the chain of radar pairs (mm){tsel ? `: site and ${tsel.name}` : ''}</Text>
          {chainRows.length < 2 ? <div><Text type="secondary">The chart appears once two pairs are processed.</Text></div> : (
            <div style={{ width: '100%', height: 210 }}><ResponsiveContainer><LineChart data={chainRows} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid stroke="#eef2f6" vertical={false} /><XAxis dataKey="d" tick={axis} tickFormatter={(v) => dayjs(v).format('D MMM')} /><YAxis tick={axis} width={40} />
              <Tooltip labelFormatter={(v) => dayjs(v).format('D MMM YYYY')} formatter={(v, n) => [`${fmt(v)} mm`, n]} /><Legend wrapperStyle={{ fontSize: 12 }} />
              <ReferenceLine y={0} stroke="#bfc8d2" />
              <Line isAnimationActive={false} dataKey="site" name="Site (median)" stroke={C.blue} strokeWidth={2} dot={{ r: 3 }} />
              {tsel && <Line isAnimationActive={false} dataKey="point" name={tsel.name} stroke={C.pink} strokeWidth={2} dot={{ r: 3 }} connectNulls />}
            </LineChart></ResponsiveContainer></div>)}
        </Col>
      </Row>
      <div style={{ marginTop: 10 }}>
        <Space style={{ marginBottom: 6 }} wrap>
          <Text strong>Measurement points</Text>
          <Button size="small" icon={<AimOutlined />} onClick={() => startPick('target')}>Add a point on the map</Button>
          <Text type="secondary" style={{ fontSize: 12 }}>Tanks, quay walls, embankment sections, foundations. Points added later get their history from the radar already processed.</Text>
        </Space>
        <Table size="small" rowKey="id" dataSource={ins?.targets || []} pagination={false} locale={{ emptyText: 'No points yet' }}
          onRow={(t) => ({ onClick: () => setSelT(t.id === selT ? null : t.id), style: { cursor: 'pointer', background: t.id === selT ? '#f0f7ff' : undefined } })}
          columns={[{ title: 'Point', dataIndex: 'name', render: (v, t) => <span>{v} <Tag>{t.kind_text}</Tag></span> },
            { title: 'Rate (mm/year)', dataIndex: 'rate', render: (v) => (v ? `${fmt(v.rate_mm_yr)} ± ${fmt(v.se_mm_yr)}` : '-') },
            { title: 'Alert at', dataIndex: 'threshold_mm_yr', render: (v) => `${v} mm/yr` },
            { title: 'State', dataIndex: 'state', render: (v) => <Tag color={RSTATE[v].color}>{RSTATE[v].text}</Tag> },
            { title: 'Pairs', dataIndex: 'measured_pairs' },
            { title: '', key: 'x', width: 40, render: (t) => <Popconfirm title="Delete this point?" onConfirm={(e) => { e?.stopPropagation(); del(t.id); }}><Button size="small" danger icon={<DeleteOutlined />} aria-label="Delete point" onClick={(e) => e.stopPropagation()} /></Popconfirm> }]} />
        <Text type="secondary" style={{ fontSize: 11 }}>{pro.methods.insar} Rates are least-squares fits through an unbroken chain of Sentinel-1 pairs; the ± is one standard error. {pro.attribution.insar}</Text>
      </div>
      <Modal open={!!add} title="New measurement point" onCancel={() => setAdd(null)} onOk={save} okText="Add" destroyOnClose>
        <Form form={form} layout="vertical">
          <Row gutter={12}>
            <Col span={14}><Form.Item name="name" label="Name" rules={[{ required: true, min: 2 }]}><Input maxLength={120} placeholder="e.g. Tank T-101" /></Form.Item></Col>
            <Col span={10}><Form.Item name="kind" label="What it is"><Select options={Object.entries(pro.options.target_kinds).map(([k, v]) => ({ value: k, label: v }))} /></Form.Item></Col>
            <Col span={8}><Form.Item name="radius_m" label="Radius (m)" tooltip="Pixels are about 20 m: use at least 30 m."><InputNumber min={10} max={500} style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={16}><Form.Item name="rate_alert_mm_yr" label="Own alert level (mm/year)" tooltip="Leave empty to use the site's."><InputNumber min={2} max={500} style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={12}><Form.Item name="lat" label="Latitude" rules={[{ required: true }]}><InputNumber style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={12}><Form.Item name="lon" label="Longitude" rules={[{ required: true }]}><InputNumber style={{ width: '100%' }} /></Form.Item></Col>
          </Row>
        </Form>
      </Modal>
      <Modal open={thr != null} title="Ground movement alert level" onCancel={() => setThr(null)} okText="Save" onOk={async () => { if (await saveSite({ insar_rate_mm_yr: thr })) setThr(null); }}>
        <Space><InputNumber min={2} max={500} value={thr} onChange={setThr} /> mm/year</Space>
        <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 8 }}>Set it from the design or the TARP for the structure. An alert is raised only when the rate is over this level and twice its uncertainty.</Paragraph>
      </Modal>
    </div>
  );
}

// ------------------------------------------------------------------------------------------------ protected areas
function Zones({ pro, sid, reload, refresh }) {
  const [up, setUp] = useState(null);
  const [form] = Form.useForm();
  const dist = pro.zone_disturbance?.zones || {};
  const toggle = async (z, body) => { try { await apiPut(`/satellite/zones/${z.id}`, body); reload(); } catch (x) { message.error(err(x)); } };
  const del = async (z) => { try { await apiDelete(`/satellite/zones/${z.id}`); reload(); } catch (x) { message.error(err(x)); } };
  const readFile = (file) => {
    const rd = new FileReader();
    rd.onload = () => {
      const txt = String(rd.result || '');
      const g = /^\s*</.test(txt) ? txt : (() => { try { return JSON.parse(txt); } catch (x) { return null; } })();
      if (!g) { message.error('That file is not GeoJSON or KML.'); return; }
      form.resetFields(); form.setFieldsValue({ kind: 'protected_area', alert_m: 1000, name: file.name.replace(/\.(geojson|json|kml)$/i, '') });
      setUp({ geometry: g });
    };
    rd.readAsText(file);
    return false;
  };
  const save = async () => {
    const v = await form.validateFields();
    const g = up.geometry;
    try { await apiPost(`/satellite/sites/${sid}/zones`, { ...v, ...(typeof g === 'string' ? { kml: g } : { geometry: g }) }); message.success('Area added'); setUp(null); reload(); } catch (x) { message.error(err(x)); }
  };
  const near = pro.zones.filter((z) => z.active && z.distance_m != null && z.distance_m <= 5000).length;
  return (
    <div data-testid="zones">
      <Space wrap style={{ marginBottom: 8 }}>
        <Tag color={pro.zones.some((z) => z.active && z.distance_m === 0) ? 'red' : near ? 'orange' : 'green'}>{near} area(s) within 5 km</Tag>
        <Text type="secondary" style={{ fontSize: 12 }}>Last checked {pro.site.last_zone_at ? dayjs(pro.site.last_zone_at).format('D MMM YYYY') : 'not yet'} (monthly, 10 km around the site)</Text>
        <Button size="small" onClick={() => refresh('zones')}>Check OpenStreetMap now</Button>
        <Upload accept=".geojson,.json,.kml" showUploadList={false} beforeUpload={readFile}><Button size="small" icon={<UploadOutlined />}>Upload an area</Button></Upload>
      </Space>
      <Table size="small" rowKey="id" dataSource={pro.zones} pagination={{ pageSize: 8, hideOnSinglePage: true }} locale={{ emptyText: 'No protected areas found within 10 km yet' }}
        columns={[{ title: 'Area', dataIndex: 'name', render: (v, z) => <span>{v}<div><Tag>{z.kind_text}</Tag><Text type="secondary" style={{ fontSize: 11 }}>{z.source === 'osm' ? 'OpenStreetMap' : 'uploaded'}{z.designation ? ` · ${z.designation}` : ''}</Text></div></span> },
          { title: 'Distance', dataIndex: 'distance_m', render: (v, z) => <span>{km(v)}{z.overlap_ha ? <div><Text type="danger" style={{ fontSize: 12 }}>{fmt(z.overlap_ha)} ha of the site inside</Text></div> : null}</span> },
          { title: 'Newly disturbed', key: 'd', render: (z) => { const d = dist[String(z.id)]; return d ? <span style={{ fontSize: 12 }}>{d.inside_ha ? <Text type="danger">{fmt(d.inside_ha)} ha inside</Text> : null}{d.inside_ha && d.near_ha ? <br /> : null}{d.near_ha ? `${fmt(d.near_ha)} ha within ${d.within_m} m` : null}{!d.inside_ha && !d.near_ha ? 'none' : null}</span> : '-'; } },
          { title: 'Alert within', dataIndex: 'alert_m', render: (v, z) => <InputNumber size="small" min={0} max={20000} step={250} defaultValue={v} onBlur={(e) => { const n = Number(e.target.value); if (n !== v) toggle(z, { alert_m: n }); }} addonAfter="m" style={{ width: 120 }} /> },
          { title: 'On', dataIndex: 'active', render: (v, z) => <Switch size="small" checked={v} onChange={(c) => toggle(z, { active: c })} /> },
          { title: '', key: 'x', render: (z) => (z.source === 'upload' ? <Popconfirm title="Delete this area?" onConfirm={() => del(z)}><Button size="small" danger icon={<DeleteOutlined />} aria-label="Delete area" /></Popconfirm> : null) }]} />
      <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 6 }}>
        Disturbance comes from the same-season change map (vegetation that became bare ground). OpenStreetMap boundaries can be incomplete or out of date: check the official
        map (Forestry Commission, wildlife authority). Key Biodiversity Areas and IUCN data need an IBAT licence: upload them here if you have them. Feeds GRI 304-1 / ESRS E4 evidence.
        {' '}{pro.attribution.osm}
      </Paragraph>
      <Modal open={!!up} title="Upload a sensitive area" onCancel={() => setUp(null)} onOk={save} okText="Add" destroyOnClose>
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="Name" rules={[{ required: true, min: 2 }]}><Input maxLength={160} /></Form.Item>
          <Row gutter={12}>
            <Col span={14}><Form.Item name="kind" label="Type"><Select options={Object.entries(pro.options.zone_kinds).map(([k, v]) => ({ value: k, label: v }))} /></Form.Item></Col>
            <Col span={10}><Form.Item name="alert_m" label="Alert within (m)"><InputNumber min={0} max={20000} step={250} style={{ width: '100%' }} /></Form.Item></Col>
          </Row>
        </Form>
      </Modal>
    </div>
  );
}

// ------------------------------------------------------------------------------------------------ methane, slicks, flares
function Emissions({ pro, sid, reload, refresh, saveSite, startPick, picked, mapTo }) {
  const s = pro.site;
  const [add, setAdd] = useState(null);
  const [selH, setSelH] = useState(null);
  const [form] = Form.useForm();
  useEffect(() => { if (picked?.kind === 'heat') { form.resetFields(); form.setFieldsValue({ kind: 'routine_flare', radius_m: 400, lat: picked.lat, lon: picked.lon }); setAdd(picked); } }, [picked]); // eslint-disable-line
  const ch4 = pro.emissions.methane || [];
  const slk = pro.emissions.slick || [];
  const m0 = ch4[0]?.data;
  const s0 = slk[0]?.data;
  useEffect(() => { mapTo('emissions', { methane: ch4[0]?.data?.image, slick: slk[0]?.data?.image }); return () => mapTo(null); }, [pro]); // eslint-disable-line
  const saveHeat = async () => {
    const v = await form.validateFields();
    try { await apiPost(`/satellite/sites/${sid}/heat`, v); message.success('Heat source added: the last 60 days of hotspots are being loaded.'); setAdd(null); setTimeout(reload, 3000); } catch (x) { message.error(err(x)); }
  };
  const setKind = async (h, kind) => { try { await apiPut(`/satellite/heat/${h.id}`, { kind }); reload(); } catch (x) { message.error(err(x)); } };
  const delHeat = async (h) => { try { await apiDelete(`/satellite/heat/${h.id}`); reload(); } catch (x) { message.error(err(x)); } };
  const hsel = pro.heat.find((h) => h.id === selH) || pro.heat.find((h) => h.flare?.days_90) || null;
  const frp = (hsel?.flare?.series || []).map((x) => ({ d: x.date, frp: x.frp_max }));
  return (
    <div data-testid="emissions">
      <Space wrap style={{ marginBottom: 8 }}>
        <Space size={4}><Switch size="small" checked={s.methane} onChange={(c) => saveSite({ methane: c })} /> <Text>Methane screening</Text></Space>
        <Space size={4}><Switch size="small" checked={s.slick} onChange={(c) => saveSite({ slick: c })} /> <Text>Oil slick screening</Text></Space>
        <Button size="small" onClick={() => refresh('emissions')} disabled={!s.methane && !s.slick}>Check now</Button>
        <Text type="secondary" style={{ fontSize: 12 }}>Weekly, on the newest clear pass. Last {s.last_emis_at ? dayjs(s.last_emis_at).format('D MMM') : 'not yet'}.</Text>
      </Space>
      <Row gutter={16}>
        <Col xs={24} lg={12}>
          <Text strong>Methane (Sentinel-2)</Text>
          {!s.methane ? <div><Text type="secondary">Off for this site.</Text></div> : !m0 ? <div><Text type="secondary">No clear pass checked yet.</Text></div> : (
            <div style={{ fontSize: 13 }}>
              <div>Pass of {m0.day}: {m0.usable === false ? <Tag>not usable</Tag> : m0.plumes.length ? <Tag color="magenta">{m0.plumes.length} possible plume(s)</Tag> : <Tag color="green">no plume seen</Tag>}
                {m0.noise_pct != null && <Text type="secondary" style={{ fontSize: 12 }}> · scene noise {m0.noise_pct}% · clear {m0.valid_pct}%</Text>}</div>
              {m0.note && <Text type="secondary" style={{ fontSize: 12 }}>{m0.note}</Text>}
              {m0.plumes.length > 0 && <Table size="small" rowKey={(p) => `${p.lat},${p.lon}`} pagination={false} dataSource={m0.plumes} style={{ marginTop: 4 }}
                columns={[{ title: 'Where', key: 'w', render: (p) => (p.distance_m ? `${km(p.distance_m)} from the boundary` : 'inside the site') },
                  { title: 'Size', dataIndex: 'area_ha', render: (v, p) => `${fmt(v, 2)} ha, ${fmt(p.length_m, 0)} m long` },
                  { title: 'Signal', dataIndex: 'mean_drop_pct', render: (v) => `${fmt(v)}%` }]} />}
              <div style={{ marginTop: 4 }}><Text type="secondary" style={{ fontSize: 12 }}>Checked passes: {ch4.map((x) => `${dayjs(x.day).format('D MMM')}${x.data.plumes?.length ? ' (!)' : ''}`).join(', ')}</Text></div>
            </div>)}
          <Paragraph type="secondary" style={{ fontSize: 11, marginTop: 4 }}>{pro.methods.methane}</Paragraph>
        </Col>
        <Col xs={24} lg={12}>
          <Text strong>Oil slicks (Sentinel-1 radar)</Text>
          {!s.slick ? <div><Text type="secondary">Off for this site.</Text></div> : !s0 ? <div><Text type="secondary">No radar pass checked yet.</Text></div> : (
            <div style={{ fontSize: 13 }}>
              <div>Pass of {s0.day}: {s0.note ? <Tag>{s0.note}</Tag> : s0.conditions === 'too_calm' ? <Tag>too calm to tell</Tag> : s0.slicks.length ? <Tag color="volcano">{s0.slicks.length} possible slick(s)</Tag> : <Tag color="green">no slick seen</Tag>}
                {s0.wind?.speed_ms != null && <Text type="secondary" style={{ fontSize: 12 }}> · wind {fmt(s0.wind.speed_ms)} m/s</Text>}
                {s0.water_ha != null && <Text type="secondary" style={{ fontSize: 12 }}> · {fmt(s0.water_ha, 0)} ha of water checked</Text>}</div>
              {s0.slicks.length > 0 && <Table size="small" rowKey={(p) => `${p.lat},${p.lon}`} pagination={false} dataSource={s0.slicks} style={{ marginTop: 4 }}
                columns={[{ title: 'Where', key: 'w', render: (p) => (p.distance_m ? `${km(p.distance_m)} from the boundary` : 'at the site') },
                  { title: 'Size', dataIndex: 'area_ha', render: (v, p) => `${fmt(v)} ha, ${fmt(p.length_m, 0)} m long` },
                  { title: 'Darker by', dataIndex: 'contrast_db', render: (v) => `${fmt(v)} dB` }]} />}
            </div>)}
          <Paragraph type="secondary" style={{ fontSize: 11, marginTop: 4 }}>{pro.methods.slick}</Paragraph>
        </Col>
      </Row>
      <div style={{ marginTop: 8 }}>
        <Space wrap style={{ marginBottom: 6 }}>
          <Text strong>Flares and heat sources</Text>
          <Button size="small" icon={<AimOutlined />} onClick={() => startPick('heat')}>Add a flare / kiln on the map</Button>
          <Text type="secondary" style={{ fontSize: 12 }}>Hotspots at a confirmed flare are logged as flaring, not fire alerts. Places with hotspots on 3 days in a month are suggested here.</Text>
        </Space>
        <Row gutter={16}>
          <Col xs={24} lg={13}>
            <Table size="small" rowKey="id" dataSource={pro.heat} pagination={false} locale={{ emptyText: 'No heat sources' }}
              onRow={(h) => ({ onClick: () => setSelH(h.id), style: { cursor: 'pointer', background: hsel?.id === h.id ? '#f0f7ff' : undefined } })}
              columns={[{ title: 'Source', dataIndex: 'name', render: (v, h) => <span>{v}{h.auto && <Tag color="gold" style={{ marginLeft: 4 }}>suggested</Tag>}</span> },
                { title: 'What it is', dataIndex: 'kind', render: (v, h) => <Select size="small" value={v} style={{ width: 170 }} onClick={(e) => e.stopPropagation()} onChange={(k) => setKind(h, k)}
                  options={Object.entries(pro.options.heat_kinds).map(([k, t]) => ({ value: k, label: t }))} /> },
                { title: 'Days seen (90 d)', key: 'n', render: (h) => h.flare?.days_90 ?? 0 },
                { title: 'Usual MW', key: 'm', render: (h) => fmt(h.flare?.median_frp_mw) },
                { title: '', key: 'x', render: (h) => <Popconfirm title="Delete this heat source?" onConfirm={() => delHeat(h)}><Button size="small" danger icon={<DeleteOutlined />} aria-label="Delete heat source" onClick={(e) => e.stopPropagation()} /></Popconfirm> }]} />
          </Col>
          <Col xs={24} lg={11}>
            <Text strong style={{ fontSize: 13 }}>{hsel ? `${hsel.name}: strongest hotspot per day (MW, last 90 days)` : 'Flaring per day'}</Text>
            {!frp.length ? <div><Text type="secondary" style={{ fontSize: 12 }}>No flaring recorded yet.</Text></div> : (
              <div style={{ width: '100%', height: 170 }}><ResponsiveContainer><BarChart data={frp} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid stroke="#eef2f6" vertical={false} /><XAxis dataKey="d" tick={axis} tickFormatter={(v) => dayjs(v).format('D MMM')} /><YAxis tick={axis} width={36} />
                <Tooltip labelFormatter={(v) => dayjs(v).format('D MMM YYYY')} formatter={(v) => [`${fmt(v)} MW`, 'Fire radiative power']} />
                {hsel?.flare?.median_frp_mw && <ReferenceLine y={hsel.flare.median_frp_mw} stroke={C.blue} strokeDasharray="4 4" label={{ value: 'usual', fontSize: 11, fill: '#55697f', position: 'insideTopRight' }} />}
                <Bar isAnimationActive={false} dataKey="frp" name="Fire radiative power" fill={C.orange} radius={[4, 4, 0, 0]} />
              </BarChart></ResponsiveContainer></div>)}
          </Col>
        </Row>
      </div>
      <Modal open={!!add} title="New heat source" onCancel={() => setAdd(null)} onOk={saveHeat} okText="Add" destroyOnClose>
        <Form form={form} layout="vertical">
          <Row gutter={12}>
            <Col span={14}><Form.Item name="name" label="Name" rules={[{ required: true, min: 2 }]}><Input maxLength={120} placeholder="e.g. HP flare" /></Form.Item></Col>
            <Col span={10}><Form.Item name="kind" label="What it is"><Select options={Object.entries(pro.options.heat_kinds).filter(([k]) => k !== 'unconfirmed').map(([k, v]) => ({ value: k, label: v }))} /></Form.Item></Col>
            <Col span={8}><Form.Item name="radius_m" label="Radius (m)" tooltip="Hotspot positions are accurate to a few hundred metres."><InputNumber min={100} max={2000} step={50} style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={8}><Form.Item name="lat" label="Latitude" rules={[{ required: true }]}><InputNumber style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={8}><Form.Item name="lon" label="Longitude" rules={[{ required: true }]}><InputNumber style={{ width: '100%' }} /></Form.Item></Col>
          </Row>
        </Form>
      </Modal>
    </div>
  );
}

// ------------------------------------------------------------------------------------------------ year by year
function History({ pro, sid, refresh, saveSite, mapTo }) {
  const h = pro.history;
  const years = h.years || [];
  const [yi, setYi] = useState(years.length - 1);
  const [mode, setMode] = useState('rgb');
  const [cmpA, setCmpA] = useState(years[0]?.year);
  const [cmpB, setCmpB] = useState(years[years.length - 1]?.year);
  const [cmp, setCmp] = useState(null);
  useEffect(() => { setYi(years.length - 1); setCmpA(years[0]?.year); setCmpB(years[years.length - 1]?.year); }, [years.length]); // eslint-disable-line
  const cur = years[Math.max(0, Math.min(yi, years.length - 1))];
  useEffect(() => {
    if (cmp) mapTo('history', { image: cmp.image, label: `Change ${cmp.a} to ${cmp.b}` });
    else if (cur) mapTo('history', { image: mode === 'rgb' ? cur.rgb : cur.classes, label: `${cur.season} ${cur.year}`, mode });
  }, [cur, mode, cmp]); // eslint-disable-line
  const chart = useMemo(() => years.map((y) => ({ y: String(y.year), bare: y.bare, sparse: y.sparse, dense: y.dense, water: y.water, clear: y.clear_pct })), [years]);
  const compare = async () => {
    try { const r = await apiGet(`/satellite/sites/${sid}/history/compare?a=${cmpA}&b=${cmpB}`); setCmp(r.data); } catch (x) { message.error(err(x)); }
  };
  if (!years.length) {
    return (<Space direction="vertical">
      <Text>The same season every year since {h.from_year}: land classes and a cloud-free picture, so change over the years is plain to see.</Text>
      <Button type="primary" onClick={() => refresh('history')}>Build the history</Button>
      <Text type="secondary" style={{ fontSize: 12 }}>Takes a few minutes. Season: {h.season} (the clearest months at this site).</Text>
    </Space>);
  }
  const marks = Object.fromEntries(years.map((y, i) => [i, String(y.year)]));
  return (
    <div data-testid="history">
      <Row gutter={16}>
        <Col xs={24} lg={11}>
          <Text strong>On the map: {cmp ? `change ${cmp.a} to ${cmp.b}` : `${cur.season} ${cur.year}`}</Text>
          <div style={{ padding: '0 12px' }}><Slider min={0} max={years.length - 1} marks={marks} value={yi} onChange={(v) => { setCmp(null); setYi(v); }} tooltip={{ open: false }} /></div>
          <Space wrap>
            <Select size="small" value={mode} onChange={(v) => { setCmp(null); setMode(v); }} options={[{ value: 'rgb', label: 'Satellite picture' }, { value: 'classes', label: 'Land classes' }]} style={{ width: 160 }} />
            <Select size="small" value={h.season_month} style={{ width: 150 }} onChange={(m) => saveSite({ history_month: m })}
              options={pro.options.months.map((n, i) => ({ value: i + 1, label: `Season to ${n}` }))} />
            <Button size="small" onClick={() => refresh('history')}>Update</Button>
          </Space>
          <Table size="small" rowKey="year" pagination={false} style={{ marginTop: 8 }} dataSource={[...years].reverse()}
            columns={[{ title: 'Year', dataIndex: 'year' }, { title: 'Bare (ha)', dataIndex: 'bare', render: (v) => fmt(v) },
              { title: 'vs year before', dataIndex: 'bare_change_pct', render: (v, y) => (v == null ? (y.reliable ? '-' : <Text type="secondary">low clear view</Text>) : <Text type={v > 0 ? 'danger' : 'success'}>{v > 0 ? '+' : ''}{fmt(v)}%</Text>) },
              { title: 'Vegetation (ha)', key: 'v', render: (y) => fmt((y.sparse || 0) + (y.dense || 0)) }, { title: 'Clear view', dataIndex: 'clear_pct', render: (v) => `${fmt(v, 0)}%` }]} />
          {h.trend && <Paragraph style={{ fontSize: 12, marginTop: 6 }}>Trend: bare ground {h.trend.ha_per_year > 0 ? 'grows' : 'shrinks'} by about <b>{fmt(Math.abs(h.trend.ha_per_year))} ha a year</b> (straight line through {h.trend.years_used} clear years, r² {h.trend.r2}). A trend, not a forecast.</Paragraph>}
        </Col>
        <Col xs={24} lg={13}>
          <Text strong style={{ fontSize: 13 }}>Inside the boundary, {h.season} each year (ha)</Text>
          <div style={{ width: '100%', height: 220 }}><ResponsiveContainer><BarChart data={chart} margin={{ top: 6, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid stroke="#eef2f6" vertical={false} /><XAxis dataKey="y" tick={axis} /><YAxis tick={axis} width={44} />
            <Tooltip formatter={(v) => `${fmt(v)} ha`} labelFormatter={(l, p) => `${l} · clear view ${p?.[0]?.payload?.clear ?? '-'}%`} /><Legend wrapperStyle={{ fontSize: 12 }} />
            <Bar isAnimationActive={false} dataKey="bare" name="Bare / disturbed" stackId="a" fill={C.red} />
            <Bar isAnimationActive={false} dataKey="sparse" name="Sparse vegetation" stackId="a" fill={C.orange} />
            <Bar isAnimationActive={false} dataKey="dense" name="Dense vegetation" stackId="a" fill={C.green} />
            <Bar isAnimationActive={false} dataKey="water" name="Water" stackId="a" fill={C.blue} radius={[4, 4, 0, 0]} />
          </BarChart></ResponsiveContainer></div>
          <Space wrap style={{ marginTop: 6 }}>
            <Text strong style={{ fontSize: 13 }}>Compare</Text>
            <Select size="small" value={cmpA} onChange={setCmpA} options={years.map((y) => ({ value: y.year, label: y.year }))} style={{ width: 90 }} />
            <Text>with</Text>
            <Select size="small" value={cmpB} onChange={setCmpB} options={years.map((y) => ({ value: y.year, label: y.year }))} style={{ width: 90 }} />
            <Button size="small" onClick={compare} disabled={!cmpA || !cmpB || cmpA >= cmpB}>Show change</Button>
            {cmp && <Button size="small" type="link" onClick={() => setCmp(null)}>Back to the year</Button>}
          </Space>
          {cmp && <Table size="small" pagination={false} rowKey="k" style={{ marginTop: 6 }}
            dataSource={[{ k: 'Newly disturbed', i: cmp.inside.new_disturbed, o: cmp.outside.new_disturbed }, { k: 'Rehabilitated / regrown', i: cmp.inside.rehabilitated, o: cmp.outside.rehabilitated },
              { k: 'New water', i: cmp.inside.new_water, o: cmp.outside.new_water }]}
            columns={[{ title: `${cmp.a} to ${cmp.b}`, dataIndex: 'k' }, { title: 'Inside (ha)', dataIndex: 'i', render: (v) => fmt(v) }, { title: 'Around it (ha)', dataIndex: 'o', render: (v) => fmt(v) }]} />}
        </Col>
      </Row>
    </div>
  );
}
