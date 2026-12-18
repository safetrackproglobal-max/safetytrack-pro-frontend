// Construction part 3: heat stress, temporary electrical, live site plan, trade clash lookahead, demolition gate.
// Data: /api/cn/* (app.py CONSTRUCTION PART 3, rules in cn_rules.py). Dropped objects reuse the oil & gas register.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert, AutoComplete, Button, Card, Checkbox, Col, DatePicker, Descriptions, Drawer, Empty, Form, Input, InputNumber, List, Modal, Popconfirm, Radio, Row, Select,
  Skeleton, Space, Statistic, Switch, Table, Tag, Tooltip, Typography, Upload, message,
} from 'antd';
import { DeleteOutlined, EnvironmentOutlined, PlusOutlined, SettingOutlined, UploadOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { Bar, BarChart, CartesianGrid, Cell, ReferenceLine, ResponsiveContainer, Tooltip as RTooltip, XAxis, YAxis } from 'recharts';
import api, { apiGet, apiPost, apiPut } from '../../../../services/api';

const { Text, Paragraph, Title } = Typography;
const err = (e) => e?.data?.error || e?.response?.data?.error || e?.message || 'Something went wrong';
const card = { borderRadius: 12, marginBottom: 12 };
const STC = { red: 'red', amber: 'gold', green: 'green', grey: 'default', info: 'blue', retired: 'default' };
const PIN_COL = { red: '#d03b3b', amber: '#c98500', green: '#0ca30c', grey: '#8a8a8a', info: '#2a78d6' };
const axis = { fontSize: 12, fill: '#55697f' };
// status palette for the heat chart (one hue per regimen; text labels and the table carry the meaning too)
const REG_COL = { continuous: '#0ca30c', '75/25': '#e0b300', '50/50': '#e08a00', '25/75': '#d65f00', stop: '#d03b3b' };
const REG_TAG = { continuous: 'green', '75/25': 'gold', '50/50': 'orange', '25/75': 'volcano', stop: 'red' };
const vals = (form) => form.validateFields().catch(() => null);
const stat = (title, value, danger) => <Card size="small" style={{ borderRadius: 10 }}><Statistic title={title} value={value} valueStyle={{ color: danger && value ? '#cf1322' : undefined }} /></Card>;

const useLoad = (path) => {
  const [d, setD] = useState(null);
  const load = useCallback(() => (path ? apiGet(path).then((r) => setD(r.data)).catch((x) => setD({ error: err(x) })) : Promise.resolve()), [path]);
  useEffect(() => { load(); }, [load]);
  return [d, load];
};

// ============================================================================ HEAT
export const Heat = () => {
  const [site, setSite] = useState(() => localStorage.getItem('cn3:heat:site') || '');
  const [loc, setLoc] = useState(() => localStorage.getItem('cn3:heat:loc') || '');
  const [wl, setWl] = useState('');
  const q = `/cn/heat?site=${encodeURIComponent(site)}&location=${encodeURIComponent(loc)}${wl ? `&workload=${wl}` : ''}`;
  const [d, load] = useLoad(q);
  const [reading, setReading] = useState(false);
  const [rf] = Form.useForm();
  const [wf] = Form.useForm();
  const [addW, setAddW] = useState(false);
  const [ans, setAns] = useState({});
  const [note, setNote] = useState('');
  const [setOpen, setSetOpen] = useState(false);
  const [sf] = Form.useForm();
  useEffect(() => { localStorage.setItem('cn3:heat:site', site); localStorage.setItem('cn3:heat:loc', loc); }, [site, loc]);
  if (!d) return <Skeleton active />;
  if (d.error) return <Alert type="warning" showIcon message={d.error} />;
  const now = d.now;
  const lim = d.limits.find((x) => x.regimen === 'continuous')?.[d.workload];
  const chart = d.hours.map((h) => ({ t: h.time ? h.time.slice(11, 16) : '', wbgt: h.wbgt, reg: h.regimen }));
  const saveReading = async () => {
    const v = await vals(rf); if (!v) return;
    try { const r = await apiPost('/cn/heat/readings', { ...v, site: v.site || site }); message[r.data.regimen === 'stop' ? 'warning' : 'success'](r.data.text); setReading(false); load(); } catch (x) { message.error(err(x)); }
  };
  const saveWorker = async () => {
    const v = await vals(wf); if (!v) return;
    try { await apiPost('/cn/heat/workers', { ...v, start_date: v.start_date.format('YYYY-MM-DD') }); setAddW(false); load(); } catch (x) { message.error(err(x)); }
  };
  const saveCheck = async () => {
    try { const r = await apiPost('/cn/heat/checks', { site: site || 'Site', answers: ans, note }); message[r.data.result === 'ok' ? 'success' : 'warning'](r.data.result === 'ok' ? 'Welfare check saved' : 'Saved: supervisors alerted'); setAns({}); setNote(''); load(); } catch (x) { message.error(err(x)); }
  };
  const saveSettings = async () => {
    const v = await vals(sf); if (!v) return;
    const custom = {};
    d.limits.forEach((r) => ['light', 'moderate', 'heavy'].forEach((w) => {
      const val = v[`${r.regimen}_${w}`];
      if (val !== undefined && val !== null && val !== r[w]) custom[r.regimen] = { ...(custom[r.regimen] || {}), [w]: val };
    }));
    try { await apiPut('/cn/settings3', { heat_rules: v.heat_rules, heat_workload: v.heat_workload, sun_allowance: v.sun_allowance, shift_hours: v.shift_hours, heat_custom: { ...(d.settings.heat_custom || {}), ...custom } }); setSetOpen(false); load(); } catch (x) { message.error(err(x)); }
  };
  return (
    <>
      <Card style={card} size="small">
        <Space wrap>
          <AutoComplete style={{ width: 200 }} value={site} onChange={setSite} options={(d.sites || []).map((s) => ({ value: s }))} placeholder="Site or area (e.g. Tower A)" aria-label="Site" />
          <Input style={{ width: 200 }} prefix={<EnvironmentOutlined />} value={loc} onChange={(e) => setLoc(e.target.value)} onPressEnter={load} placeholder="Town for the forecast (e.g. Doha)" aria-label="Forecast location" />
          <Select style={{ width: 230 }} value={wl || d.workload} onChange={setWl} options={Object.entries(d.workloads).map(([k, v]) => ({ value: k, label: v.split(' (')[0] + ' work' }))} aria-label="Workload" />
          <Button onClick={load}>Update</Button>
          <Button type="primary" onClick={() => { rf.resetFields(); rf.setFieldsValue({ site }); setReading(true); }}>Record WBGT reading</Button>
          {d.can_manage && <Button icon={<SettingOutlined />} onClick={() => { sf.setFieldsValue({ ...d.settings, ...Object.fromEntries(d.limits.flatMap((r) => ['light', 'moderate', 'heavy'].map((w) => [`${r.regimen}_${w}`, r[w]]))) }); setSetOpen(true); }}>Settings</Button>}
        </Space>
      </Card>
      {d.rules && <Alert style={{ marginBottom: 12 }} type="info" showIcon message={`${d.rules.country}: no outdoor work ${d.rules.ban}`} description={d.rules.text} />}
      <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
        <Col xs={24} md={10}>
          <Card style={{ ...card, height: '100%', borderColor: now?.regimen === 'stop' ? '#d03b3b' : undefined }}>
            {now ? (
              <>
                <Text type="secondary">Now{d.place ? ` · ${d.place}` : ''}{d.local_time ? ` · ${d.local_time.slice(11)}` : ''}</Text>
                <Title level={2} style={{ margin: '4px 0' }}>WBGT {now.wbgt ?? '-'} °C</Title>
                <Tag color={REG_TAG[now.regimen]} style={{ fontSize: 14, padding: '4px 10px', whiteSpace: 'normal', display: 'inline-block', maxWidth: '100%' }}>{now.text}</Tag>
                {now.why && <Paragraph style={{ marginTop: 8 }} type="danger">{now.why}</Paragraph>}
                <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 8 }}>{now.source === 'measured' ? 'From the WBGT meter reading in the last 90 minutes.' : d.estimate_note}</Paragraph>
              </>
            ) : <Empty description="Enter a town for the forecast or record a WBGT meter reading" />}
          </Card>
        </Col>
        <Col xs={24} md={14}>
          <Card style={{ ...card, height: '100%' }} title="Water and rest">
            <Paragraph>{d.water}</Paragraph>
            <Paragraph type="secondary" style={{ fontSize: 12, marginBottom: 0 }}>Limits ({d.workload} work, acclimatised): normal work up to {lim} °C. {d.source}</Paragraph>
          </Card>
        </Col>
      </Row>
      {chart.length > 0 && (
        <Card style={card} title="WBGT and work / rest by hour" extra={<Text type="secondary" style={{ fontSize: 12 }}>{d.sun_allowance ? `Sunny hours include +${d.sun_allowance} °C for direct sun` : ''}</Text>}>
          <div style={{ width: '100%', height: 240 }}>
            <ResponsiveContainer>
              <BarChart data={chart} margin={{ top: 8, right: 12, left: -8, bottom: 0 }}>
                <CartesianGrid stroke="#eef1f5" vertical={false} />
                <XAxis dataKey="t" tick={axis} />
                <YAxis tick={axis} domain={[(dataMin) => Math.floor(Math.min(dataMin, 22)), (dataMax) => Math.ceil(Math.max(dataMax, 33))]} unit="°" />
                <RTooltip formatter={(v, _n, p) => [`${v} °C · ${p.payload.reg}`, 'WBGT']} />
                {lim && <ReferenceLine y={lim} stroke="#55697f" strokeDasharray="4 4" label={{ value: 'normal work limit', fontSize: 11, fill: '#55697f', position: 'insideTopLeft' }} />}
                {d.wbgt_stop && <ReferenceLine y={d.wbgt_stop} stroke="#d03b3b" strokeDasharray="4 4" label={{ value: `legal stop ${d.wbgt_stop}`, fontSize: 11, fill: '#d03b3b', position: 'insideTopRight' }} />}
                <Bar dataKey="wbgt" radius={[4, 4, 0, 0]} isAnimationActive={false}>
                  {chart.map((c, i) => <Cell key={i} fill={REG_COL[c.reg] || '#8a8a8a'} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
          <Space wrap size={4} style={{ marginTop: 6 }}>{Object.entries(REG_TAG).map(([k, c]) => <Tag key={k} color={c}>{k === 'continuous' ? 'normal work' : k === 'stop' ? 'stop' : `${k} work/rest`}</Tag>)}</Space>
          <Table style={{ marginTop: 8 }} size="small" rowKey="time" pagination={false} scroll={{ x: 560, y: 220 }} dataSource={d.hours}
            columns={[{ title: 'Hour', dataIndex: 'time', render: (t) => t?.slice(11, 16), width: 70 }, { title: 'WBGT °C', dataIndex: 'wbgt', width: 80 },
              { title: 'Source', dataIndex: 'source', width: 120 }, { title: 'Plan', render: (_, h) => <span><Tag color={REG_TAG[h.regimen]}>{h.regimen}</Tag>{h.why ? <Text type="secondary" style={{ fontSize: 12 }}>{h.why}</Text> : h.text}</span> }]} />
        </Card>
      )}
      <Row gutter={[12, 12]}>
        <Col xs={24} lg={12}>
          <Card style={card} title="New and returning workers" extra={d.can_manage && <Button size="small" icon={<PlusOutlined />} onClick={() => { wf.resetFields(); wf.setFieldsValue({ kind: 'new', start_date: dayjs(), site }); setAddW(true); }}>Add</Button>}>
            <List size="small" dataSource={d.workers.filter((w) => !w.done)} locale={{ emptyText: 'Nobody on a reduced schedule' }} renderItem={(w) => (
              <List.Item actions={d.can_manage ? [<Button key="x" size="small" type="link" onClick={() => apiPut(`/cn/heat/workers/${w.id}`, { active: false }).then(load)}>Remove</Button>] : []}>
                <List.Item.Meta title={<Space>{w.name}<Tag>{w.kind}</Tag></Space>} description={w.today ? w.today.text : 'Fully acclimatised'} />
              </List.Item>)} />
            <Paragraph type="secondary" style={{ fontSize: 12, marginBottom: 0 }}>{d.acclim_rule}</Paragraph>
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card style={card} title="Daily welfare check">
            {d.welfare.map((w) => <div key={w.key} style={{ padding: '3px 0' }}><Checkbox checked={!!ans[w.key]} onChange={(e) => setAns({ ...ans, [w.key]: e.target.checked })}>{w.text}</Checkbox></div>)}
            <Input.TextArea style={{ marginTop: 8 }} rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="If anything is missing: what and what is being done" />
            <Button style={{ marginTop: 8 }} type="primary" onClick={saveCheck}>Save check</Button>
            {d.checks.slice(0, 4).map((c) => <div key={c.id} style={{ fontSize: 12, marginTop: 6 }}><Tag color={c.result === 'ok' ? 'green' : 'red'}>{c.result}</Tag>{c.site} · {dayjs(c.at).format('HH:mm')} {c.by}{c.missing.length ? ` · missing: ${c.missing.join('; ')}` : ''}</div>)}
          </Card>
        </Col>
      </Row>
      <Card style={card} title="Recent WBGT readings">
        <Table size="small" rowKey="id" dataSource={d.readings} pagination={false} locale={{ emptyText: 'No readings yet' }} scroll={{ x: 520 }}
          columns={[{ title: 'When', dataIndex: 'at', render: (a) => dayjs(a).format('D MMM HH:mm') }, { title: 'Site', dataIndex: 'site' }, { title: 'WBGT °C', dataIndex: 'wbgt' },
            { title: 'Air °C / RH', render: (_, r) => (r.temp_c != null ? `${r.temp_c} / ${r.rh ?? '-'} %` : '-') }, { title: 'By', dataIndex: 'by' }]} />
      </Card>
      <Modal open={reading} title="WBGT meter reading" onCancel={() => setReading(false)} onOk={saveReading} okText="Save" destroyOnClose>
        <Form form={rf} layout="vertical">
          <Form.Item name="site" label="Where" rules={[{ required: true, min: 2 }]}><Input placeholder="e.g. Tower A roof" /></Form.Item>
          <Row gutter={12}>
            <Col span={8}><Form.Item name="wbgt" label="WBGT °C" rules={[{ required: true }]}><InputNumber min={5} max={50} step={0.1} style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={8}><Form.Item name="temp_c" label="Air °C"><InputNumber min={-20} max={60} step={0.1} style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={8}><Form.Item name="rh" label="Humidity %"><InputNumber min={0} max={100} style={{ width: '100%' }} /></Form.Item></Col>
          </Row>
          <Form.Item name="note" label="Note"><Input /></Form.Item>
        </Form>
      </Modal>
      <Modal open={addW} title="Worker on a reduced heat schedule" onCancel={() => setAddW(false)} onOk={saveWorker} okText="Save" destroyOnClose>
        <Form form={wf} layout="vertical">
          <Form.Item name="person" label="Worker" rules={[{ required: true }]}><Select showSearch optionFilterProp="label" options={(d.people || []).map((p) => ({ value: p.key, label: `${p.name}${p.kind === 'contractor' ? ' (contractor)' : ''}` }))} /></Form.Item>
          <Form.Item name="kind" label="Type"><Radio.Group options={[{ value: 'new', label: 'New to work in the heat' }, { value: 'returning', label: 'Returning (away more than a week)' }]} /></Form.Item>
          <Row gutter={12}>
            <Col span={12}><Form.Item name="start_date" label="First day" rules={[{ required: true }]}><DatePicker style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={12}><Form.Item name="site" label="Site"><Input /></Form.Item></Col>
          </Row>
        </Form>
      </Modal>
      <Drawer open={setOpen} title="Heat settings" width={520} onClose={() => setSetOpen(false)} extra={<Button type="primary" onClick={saveSettings}>Save</Button>}>
        <Form form={sf} layout="vertical">
          <Form.Item name="heat_rules" label="Midday ban rules"><Select options={Object.entries(d.rule_options).map(([k, v]) => ({ value: k, label: v }))} /></Form.Item>
          <Form.Item name="heat_workload" label="Usual workload"><Select options={Object.entries(d.workloads).map(([k, v]) => ({ value: k, label: v }))} /></Form.Item>
          <Row gutter={12}>
            <Col span={12}><Form.Item name="sun_allowance" label="Direct sun allowance (°C)"><InputNumber min={0} max={5} step={0.5} style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={12}><Form.Item name="shift_hours" label="Normal shift (hours)"><InputNumber min={4} max={14} step={0.5} style={{ width: '100%' }} /></Form.Item></Col>
          </Row>
          <Text strong>WBGT limits (°C, acclimatised workers)</Text>
          <Table size="small" pagination={false} rowKey="regimen" dataSource={d.limits} style={{ marginTop: 6 }}
            columns={[{ title: 'Work / rest', dataIndex: 'regimen' }, ...['light', 'moderate', 'heavy'].map((w) => ({
              title: w, render: (_, r) => <Form.Item name={`${r.regimen}_${w}`} noStyle><InputNumber min={20} max={40} step={0.1} size="small" style={{ width: 70 }} /></Form.Item> }))]} />
          <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 8 }}>{d.source}</Paragraph>
        </Form>
      </Drawer>
    </>
  );
};

// ============================================================================ ELECTRICAL
export const Electrical = () => {
  const [all, setAll] = useState(false);
  const [d, load] = useLoad(`/cn/electrical${all ? '?all=1' : ''}`);
  const [add, setAdd] = useState(null);
  const [test, setTest] = useState(null);
  const [f] = Form.useForm();
  const [tf] = Form.useForm();
  if (!d) return <Skeleton active />;
  if (d.error) return <Alert type="warning" showIcon message={d.error} />;
  const saveItem = async () => {
    const v = await vals(f); if (!v) return;
    try { if (add.id) await apiPut(`/cn/electrical/items/${add.id}`, v); else await apiPost('/cn/electrical/items', v); setAdd(null); load(); } catch (x) { message.error(err(x)); }
  };
  const saveTest = async () => {
    const v = await vals(tf); if (!v) return;
    try {
      const r = await apiPost(`/cn/electrical/items/${test.id}/tests`, { ...v, tested_on: v.tested_on ? v.tested_on.format('YYYY-MM-DD') : undefined });
      message[r.data.result === 'pass' ? 'success' : 'warning'](r.data.result === 'pass' ? `Passed${r.data.colour ? `: mark it ${r.data.colour}` : ''}` : 'Failed: tag it out, supervisors alerted');
      setTest(null); load();
    } catch (x) { message.error(err(x)); }
  };
  return (
    <>
      <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
        <Col xs={8}>{stat('Items on site', d.stats.total)}</Col>
        <Col xs={8}>{stat('Do not use', d.stats.red, true)}</Col>
        <Col xs={8}>{stat('Due soon', d.stats.amber)}</Col>
      </Row>
      <Card style={card} title="Temporary electrical: tools, leads, RCDs and boards"
        extra={<Space wrap>
          {d.colour_now && <Tooltip title={d.colour_note}><Tag color={d.colour_now === 'white' ? 'default' : d.colour_now}>This quarter: {d.colour_now}</Tag></Tooltip>}
          {d.can_manage && <Select size="small" style={{ width: 130 }} value={d.policy} onChange={(v) => apiPut('/cn/settings3', { elec_policy: v }).then(load).catch((x) => message.error(err(x)))}
            options={[{ value: 'us_aegcp', label: 'US (OSHA)' }, { value: 'uk_hse', label: 'UK (HSE)' }]} aria-label="Inspection rules" />}
          <Switch size="small" checked={all} onChange={setAll} /> <Text type="secondary" style={{ fontSize: 12 }}>Show removed</Text>
          {d.can_manage && <Button type="primary" icon={<PlusOutlined />} onClick={() => { f.resetFields(); f.setFieldsValue({ kind: 'tool' }); setAdd({}); }}>Add</Button>}
        </Space>}>
        <Table size="small" rowKey="id" dataSource={d.items} pagination={{ pageSize: 20, hideOnSinglePage: true }} scroll={{ x: 820 }} locale={{ emptyText: <Empty description="No electrical items yet" /> }}
          columns={[
            { title: 'Ref', dataIndex: 'ref', width: 80 },
            { title: 'Item', render: (_, i) => <div><Text strong>{i.description}</Text><div><Text type="secondary" style={{ fontSize: 12 }}>{i.kind_text}{i.voltage ? ` · ${i.voltage}` : ''}{i.location ? ` · ${i.location}` : ''}</Text></div></div> },
            { title: 'State', render: (_, i) => <Tag color={STC[i.state]}>{i.state_text}</Tag>, width: 220 },
            { title: 'Next due', render: (_, i) => i.due.map((x) => <div key={x.test} style={{ fontSize: 12, color: x.overdue ? '#cf1322' : undefined }}>{x.name}: {x.next ? dayjs(x.next).format('D MMM') : 'now'}</div>) },
            { title: '', width: 160, render: (_, i) => i.status === 'active' && <Space>
              <Button size="small" type="primary" onClick={() => { tf.resetFields(); tf.setFieldsValue({ test_type: i.due[0]?.test, result: 'pass', tested_on: dayjs() }); setTest(i); }}>Record check</Button>
              {d.can_manage && <Popconfirm title="Remove from site?" onConfirm={() => apiPut(`/cn/electrical/items/${i.id}`, { status: 'retired' }).then(load)}><Button size="small" icon={<DeleteOutlined />} aria-label="Remove" /></Popconfirm>}
            </Space> },
          ]} />
        <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 8 }}>{d.policy_text} RCD / GFCI: must trip within {d.rcd_max_ms} ms at its rated current.</Paragraph>
      </Card>
      <Card style={card} title="Recent checks">
        <List size="small" dataSource={d.recent} locale={{ emptyText: 'No checks yet' }} renderItem={(t) => (
          <List.Item><Space wrap size={6}><Tag color={t.result === 'pass' ? 'green' : 'red'}>{t.result}</Tag><Text strong>{t.item}</Text><Text>{t.test}</Text>
            {t.trip_ms != null && <Text type="secondary">{t.trip_ms} ms</Text>}{t.colour && <Tag>{t.colour}</Tag>}<Text type="secondary" style={{ fontSize: 12 }}>{t.on} · {t.tester || t.by}</Text></Space></List.Item>)} />
      </Card>
      <Modal open={!!add} title="Electrical item" onCancel={() => setAdd(null)} onOk={saveItem} okText="Save" destroyOnClose>
        <Form form={f} layout="vertical">
          <Form.Item name="kind" label="Type"><Select options={Object.entries(d.kinds).map(([k, v]) => ({ value: k, label: v }))} /></Form.Item>
          <Form.Item name="description" label="Description" rules={[{ required: true, min: 2 }]}><Input placeholder='e.g. 110 V drill, Makita, serial 1234' /></Form.Item>
          <Row gutter={12}>
            <Col span={12}><Form.Item name="location" label="Where"><Input /></Form.Item></Col>
            <Col span={12}><Form.Item name="voltage" label="Voltage"><Input placeholder="110 V" /></Form.Item></Col>
          </Row>
          <Form.Item name="protected_cord" valuePropName="checked"><Checkbox>Fixed cord set not exposed to damage (US: test every 6 months)</Checkbox></Form.Item>
        </Form>
      </Modal>
      <Modal open={!!test} title={test ? `Check ${test.ref}: ${test.description}` : ''} onCancel={() => setTest(null)} onOk={saveTest} okText="Save" destroyOnClose>
        {test && (
          <Form form={tf} layout="vertical">
            <Form.Item name="test_type" label="Check"><Select options={test.due.map((x) => ({ value: x.test, label: `${x.name} (every ${x.every_days} day${x.every_days > 1 ? 's' : ''})` }))} /></Form.Item>
            <Form.Item noStyle shouldUpdate={(a, b) => a.test_type !== b.test_type}>
              {({ getFieldValue }) => (getFieldValue('test_type') === 'trip'
                ? <Form.Item name="trip_ms" label="Measured trip time (ms)" rules={[{ required: true }]}><InputNumber min={1} max={5000} style={{ width: '100%' }} /></Form.Item>
                : <Form.Item name="result" label="Result"><Radio.Group optionType="button" buttonStyle="solid" options={[{ value: 'pass', label: 'Pass' }, { value: 'fail', label: 'Fail' }]} /></Form.Item>)}
            </Form.Item>
            <Form.Item noStyle shouldUpdate={(a, b) => a.test_type !== b.test_type}>
              {({ getFieldValue }) => ['test', 'trip', 'inspection'].includes(getFieldValue('test_type')) && <Form.Item name="tester" label="Competent person who tested" rules={[{ required: true }]}><Input /></Form.Item>}
            </Form.Item>
            <Row gutter={12}>
              <Col span={12}><Form.Item name="tested_on" label="Date"><DatePicker style={{ width: '100%' }} /></Form.Item></Col>
              <Col span={12}><Form.Item name="note" label="Note (required if failed)"><Input /></Form.Item></Col>
            </Row>
          </Form>
        )}
      </Modal>
    </>
  );
};

// ============================================================================ SITE PLAN
const PlanView = ({ plan, onPin, adding, onPick }) => {
  const [src, setSrc] = useState(null);
  const box = useRef(null);
  useEffect(() => {
    let url = null; let gone = false;
    api.get(plan.image_url.replace(/^\/api/, ''), { responseType: 'blob' }).then((r) => { if (gone) return; url = URL.createObjectURL(r.data); setSrc(url); }).catch(() => setSrc(''));
    return () => { gone = true; if (url) URL.revokeObjectURL(url); };
  }, [plan.image_url]);
  const click = (e) => {
    if (!adding || !box.current) return;
    const r = box.current.getBoundingClientRect();
    onPick({ x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) });
  };
  if (src === null) return <Skeleton.Image active style={{ width: '100%', height: 300 }} />;
  if (!src) return <Alert type="warning" message="Could not load the plan image." />;
  return (
    <div ref={box} onClick={click} role="presentation" style={{ position: 'relative', width: '100%', cursor: adding ? 'crosshair' : 'default', border: '1px solid #e2e8f0', borderRadius: 10, overflow: 'hidden' }}>
      <img src={src} alt={plan.name} style={{ width: '100%', display: 'block' }} draggable={false} />
      {(plan.pins || []).map((p) => (
        <React.Fragment key={p.id}>
          {p.radius ? <div style={{ position: 'absolute', left: `${p.x * 100}%`, top: `${p.y * 100}%`, width: `${p.radius * 200}%`, aspectRatio: '1', transform: 'translate(-50%, -50%)', borderRadius: '50%', background: `${PIN_COL[p.state]}22`, border: `2px dashed ${PIN_COL[p.state]}`, pointerEvents: 'none' }} /> : null}
          <Tooltip title={<div><b>{p.title}</b><div>{p.kind_text}</div><div>{p.state_text}</div></div>}>
            <button type="button" aria-label={`${p.title}: ${p.state_text}`} onClick={(e) => { e.stopPropagation(); onPin(p); }}
              style={{ position: 'absolute', left: `${p.x * 100}%`, top: `${p.y * 100}%`, transform: 'translate(-50%, -50%)', width: 18, height: 18, borderRadius: '50%', border: '2px solid #fff', boxShadow: '0 0 0 1px rgba(0,0,0,.25)', background: PIN_COL[p.state], padding: 0, cursor: 'pointer' }} />
          </Tooltip>
        </React.Fragment>
      ))}
    </div>
  );
};

export const SitePlan = () => {
  const [list, loadList] = useLoad('/cn/plans');
  const [sel, setSel] = useState(null);
  const [plan, loadPlan] = useLoad(sel ? `/cn/plans/${sel}` : null);
  const [up, setUp] = useState(false);
  const [file, setFile] = useState(null);
  const [name, setName] = useState('');
  const [adding, setAdding] = useState(false);
  const [pin, setPin] = useState(null);
  const [pf] = Form.useForm();
  const [show, setShow] = useState(null);
  useEffect(() => { if (list && !list.error && !sel && list.length) setSel(list[0].id); }, [list, sel]);
  if (!list) return <Skeleton active />;
  if (list.error) return <Alert type="warning" showIcon message={list.error} />;
  const canManage = plan && !plan.error ? plan.can_manage : false;
  const upload = async () => {
    if (!file || name.trim().length < 2) { message.error('Name the plan and choose the drawing.'); return; }
    const fd = new FormData(); fd.append('name', name.trim()); fd.append('file', file);
    try { const r = await api.post('/cn/plans', fd, { headers: { 'Content-Type': 'multipart/form-data' } }); setUp(false); setFile(null); setName(''); await loadList(); setSel(r.data.data.id); } catch (x) { message.error(err(x)); }
  };
  const savePin = async () => {
    const v = await vals(pf); if (!v) return;
    try { await apiPost(`/cn/plans/${sel}/pins`, { ...v, x: pin.x, y: pin.y, radius: v.radius ? v.radius / 100 : null }); setPin(null); setAdding(false); loadPlan(); } catch (x) { message.error(err(x)); }
  };
  const kinds = plan && !plan.error ? [...Object.entries(plan.linked_kinds).map(([k, v]) => ({ value: k, label: v, linked: true })), ...Object.entries(plan.fixed_kinds).map(([k, v]) => ({ value: k, label: v }))] : [];
  return (
    <>
      <Card style={card} size="small">
        <Space wrap>
          <Select style={{ width: 260 }} value={sel} onChange={(v) => { setSel(v); setAdding(false); }} placeholder="Choose a site plan" options={(list || []).map((p) => ({ value: p.id, label: p.name }))} aria-label="Site plan" />
          {canManage && <Button type={adding ? 'primary' : 'default'} danger={adding} icon={<PlusOutlined />} onClick={() => setAdding(!adding)}>{adding ? 'Click on the plan…' : 'Add pin'}</Button>}
          {(canManage || !list.length) && <Button icon={<UploadOutlined />} onClick={() => setUp(true)}>Upload plan</Button>}
          {plan && !plan.error && plan.counts && <Space size={4}><Tag color="red">{plan.counts.red} red</Tag><Tag color="gold">{plan.counts.amber} amber</Tag><Tag color="green">{plan.counts.green} green</Tag></Space>}
        </Space>
      </Card>
      {!list.length && <Empty description="No site plan yet. Upload the site or floor drawing (JPEG, PNG or PDF) and pin openings, excavations, scaffolds, permits and muster points on it." />}
      {plan && !plan.error && (
        <Row gutter={[12, 12]}>
          <Col xs={24} xl={18}><Card style={card} bodyStyle={{ padding: 8 }}><PlanView plan={plan} adding={adding} onPick={(p) => { pf.resetFields(); pf.setFieldsValue({ kind: 'opening' }); setPin(p); }} onPin={setShow} /></Card></Col>
          <Col xs={24} xl={6}>
            <Card style={card} title="Needs attention" size="small">
              <List size="small" dataSource={plan.pins.filter((p) => p.state === 'red' || p.state === 'amber')} locale={{ emptyText: 'Nothing red or amber' }}
                renderItem={(p) => <List.Item style={{ cursor: 'pointer', display: 'block' }} onClick={() => setShow(p)}><Tag color={STC[p.state]}>{p.kind_text}</Tag><div><Text strong>{p.title}</Text></div><Text type="secondary" style={{ fontSize: 12 }}>{p.state_text}</Text></List.Item>} />
              <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 8, marginBottom: 0 }}>Pins take the live status of the record: a failed scaffold check or an unprotected opening turns red on the plan straight away.</Paragraph>
            </Card>
          </Col>
        </Row>
      )}
      <Modal open={up} title="Upload a site plan" onCancel={() => setUp(false)} onOk={upload} okText="Upload" destroyOnClose>
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder='Name, e.g. "Ground floor logistics"' style={{ marginBottom: 12 }} />
        <Upload beforeUpload={(fl) => { setFile(fl); return false; }} maxCount={1} accept=".jpg,.jpeg,.png,.pdf" onRemove={() => setFile(null)}><Button icon={<UploadOutlined />}>Choose drawing (JPEG, PNG or PDF, up to 15 MB)</Button></Upload>
      </Modal>
      <Modal open={!!pin} title="Pin on the plan" onCancel={() => setPin(null)} onOk={savePin} okText="Save" destroyOnClose>
        <Form form={pf} layout="vertical">
          <Form.Item name="kind" label="What it marks"><Select showSearch optionFilterProp="label" options={kinds} /></Form.Item>
          <Form.Item noStyle shouldUpdate={(a, b) => a.kind !== b.kind}>
            {({ getFieldValue }) => (plan?.linked_kinds?.[getFieldValue('kind')]
              ? <Form.Item name="ref_id" label="Record" rules={[{ required: true }]}><Select showSearch optionFilterProp="label" options={(plan.options?.[getFieldValue('kind')] || []).map((o) => ({ value: o.id, label: o.label }))} notFoundContent="No open records of this kind" /></Form.Item>
              : <Form.Item name="label" label="Label"><Input /></Form.Item>)}
          </Form.Item>
          <Form.Item name="radius" label="Zone radius (% of the plan width, optional)"><InputNumber min={0} max={50} style={{ width: '100%' }} /></Form.Item>
        </Form>
      </Modal>
      <Modal open={!!show} title={show?.title} onCancel={() => setShow(null)} footer={canManage && show ? [<Popconfirm key="d" title="Remove the pin?" onConfirm={() => api.delete(`/cn/plans/pins/${show.id}`).then(() => { setShow(null); loadPlan(); })}><Button danger icon={<DeleteOutlined />}>Remove pin</Button></Popconfirm>] : null}>
        {show && <Descriptions size="small" column={1}><Descriptions.Item label="Type">{show.kind_text}</Descriptions.Item><Descriptions.Item label="Status"><Tag color={STC[show.state]}>{show.state_text}</Tag></Descriptions.Item></Descriptions>}
      </Modal>
    </>
  );
};

// ============================================================================ TRADE CLASH / LOOKAHEAD
export const Lookahead = () => {
  const [from, setFrom] = useState(dayjs());
  const [days, setDays] = useState(14);
  const [d, load] = useLoad(`/cn/activities?from=${from.format('YYYY-MM-DD')}&days=${days}`);
  const [edit, setEdit] = useState(null);
  const [agree, setAgree] = useState(null);
  const [how, setHow] = useState('');
  const [f] = Form.useForm();
  const dates = useMemo(() => Array.from({ length: days }, (_, i) => from.add(i, 'day')), [from, days]);
  if (!d) return <Skeleton active />;
  if (d.error) return <Alert type="warning" showIcon message={d.error} />;
  const clashIds = new Set(d.clashes.filter((c) => !c.agreed).flatMap((c) => [c.a, c.b]));
  const byId = Object.fromEntries(d.activities.map((a) => [a.id, a]));
  const save = async () => {
    const v = await vals(f); if (!v) return;
    const body = { ...v, start: v.dates[0].format('YYYY-MM-DD'), end: v.dates[1].format('YYYY-MM-DD') };
    delete body.dates;
    try {
      const r = edit.id ? await apiPut(`/cn/activities/${edit.id}`, body) : await apiPost('/cn/activities', body);
      const stops = (r.data.clashes || []).filter((c) => c.level === 'stop');
      if (stops.length) message.warning(`Saved with ${stops.length} clash(es) to sort out`); else message.success('Saved');
      setEdit(null); load();
    } catch (x) { message.error(err(x)); }
  };
  const doAgree = async () => { try { await apiPost('/cn/clashes/agree', { a: agree.a, b: agree.b, how }); setAgree(null); setHow(''); load(); } catch (x) { message.error(err(x)); } };
  return (
    <>
      <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
        <Col xs={8}>{stat('Clashes to stop or resequence', d.stats.stop, true)}</Col>
        <Col xs={8}>{stat('Warnings', d.stats.warn)}</Col>
        <Col xs={8}>{stat('Agreed controls', d.stats.agreed)}</Col>
      </Row>
      <Card style={card} title="Lookahead" extra={<Space wrap>
        <DatePicker value={from} onChange={(v) => v && setFrom(v)} allowClear={false} aria-label="From" />
        <Select value={days} onChange={setDays} style={{ width: 110 }} options={[7, 14, 21, 28, 42].map((n) => ({ value: n, label: `${n} days` }))} />
        <Button type="primary" icon={<PlusOutlined />} onClick={() => { f.resetFields(); f.setFieldsValue({ level: 0, people: 2, flags: [], dates: [from, from] }); setEdit({}); }}>Add activity</Button>
      </Space>}>
        {d.activities.length === 0 ? <Empty description="No activities in this period. Add each trade's work with its area, level and hazards." /> : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ borderCollapse: 'collapse', minWidth: 300 + days * 34, width: '100%', fontSize: 12 }}>
              <thead><tr><th style={{ textAlign: 'left', padding: 4, minWidth: 260 }}>Activity</th>{dates.map((x) => <th key={x.format('YYYY-MM-DD')} style={{ width: 34, padding: 2, color: '#55697f', fontWeight: 500 }}>{x.format('D')}<br />{x.format('dd')[0]}</th>)}</tr></thead>
              <tbody>
                {d.activities.map((a) => (
                  <tr key={a.id} style={{ borderTop: '1px solid #f0f0f0' }}>
                    <td style={{ padding: 4 }}>
                      <a onClick={() => { f.setFieldsValue({ ...a, dates: [dayjs(a.start), dayjs(a.end)] }); setEdit(a); }} role="button" tabIndex={0}>{a.title}</a>
                      <div style={{ color: '#55697f' }}>{a.firm ? `${a.firm} · ` : ''}{a.area} · level {a.level}{a.flags.length ? ` · ${a.flags.map((k) => d.flags[k].split(' (')[0]).join(', ')}` : ''}</div>
                    </td>
                    {dates.map((x) => {
                      const k = x.format('YYYY-MM-DD');
                      const on = k >= a.start && k <= a.end;
                      return <td key={k} style={{ padding: 2 }}>{on && <div title={`${a.title} ${k}`} style={{ height: 14, borderRadius: 4, background: clashIds.has(a.id) ? '#d03b3b' : '#2a78d6' }} />}</td>;
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Space size={4} style={{ marginTop: 6 }}><Tag color="blue">planned</Tag><Tag color="red">in a clash not yet agreed</Tag></Space>
      </Card>
      <Card style={card} title="Clashes">
        <List dataSource={d.clashes} locale={{ emptyText: 'No clashes in this period' }} renderItem={(c) => (
          <List.Item actions={d.can_manage && !c.agreed ? [<Button key="a" size="small" onClick={() => { setHow(''); setAgree(c); }}>Agree control</Button>] : []}>
            <List.Item.Meta title={<Space wrap><Tag color={c.level === 'stop' ? 'red' : 'gold'}>{c.level === 'stop' ? 'Stop' : 'Warning'}</Tag><Text>{dayjs(c.from).format('D MMM')}{c.to !== c.from ? ` - ${dayjs(c.to).format('D MMM')}` : ''}</Text>{c.agreed && <Tag color="green">Agreed</Tag>}</Space>}
              description={<div><div>{c.text}</div>{c.agreed && <Text type="secondary" style={{ fontSize: 12 }}>Control: {c.agreed.how} ({c.agreed.by})</Text>}
                <div style={{ fontSize: 12, color: '#55697f' }}>{byId[c.a]?.title} ↔ {byId[c.b]?.title}</div></div>} />
          </List.Item>)} />
      </Card>
      <Modal open={!!edit} title={edit?.id ? 'Activity' : 'Add activity'} onCancel={() => setEdit(null)} onOk={save} okText="Save" destroyOnClose
        footer={(n, { OkBtn, CancelBtn }) => <>{edit?.id && (d.can_manage || edit.by === d.me) && <Popconfirm title="Delete this activity?" onConfirm={() => api.delete(`/cn/activities/${edit.id}`).then(() => { setEdit(null); load(); })}><Button danger style={{ float: 'left' }}>Delete</Button></Popconfirm>}<CancelBtn /><OkBtn /></>}>
        <Form form={f} layout="vertical">
          <Form.Item name="title" label="Work" rules={[{ required: true, min: 3 }]}><Input placeholder="e.g. Install curtain wall panels" /></Form.Item>
          <Row gutter={12}>
            <Col span={12}><Form.Item name="firm" label="Trade / firm"><Input /></Form.Item></Col>
            <Col span={12}><Form.Item name="area" label="Area / grid" rules={[{ required: true }]}><Input placeholder="e.g. Block A" /></Form.Item></Col>
          </Row>
          <Row gutter={12}>
            <Col span={8}><Form.Item name="level" label="Level / floor"><InputNumber min={-10} max={200} style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={8}><Form.Item name="people" label="People"><InputNumber min={0} max={500} style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={8}><Form.Item name="dates" label="Dates" rules={[{ required: true }]}><DatePicker.RangePicker style={{ width: '100%' }} /></Form.Item></Col>
          </Row>
          <Form.Item name="flags" label="Hazards"><Checkbox.Group options={Object.entries(d.flags).map(([k, v]) => ({ value: k, label: v }))} style={{ display: 'grid', gap: 4 }} /></Form.Item>
        </Form>
      </Modal>
      <Modal open={!!agree} title="Agree the control for this clash" onCancel={() => setAgree(null)} onOk={doAgree} okText="Save" destroyOnClose>
        {agree && <Paragraph>{agree.text}</Paragraph>}
        <Input.TextArea rows={3} value={how} onChange={(e) => setHow(e.target.value)} placeholder="e.g. Protection deck on level 4; drylining starts after the curtain wall is done on that bay" />
      </Modal>
    </>
  );
};

// ============================================================================ DEMOLITION
export const Demolition = () => {
  const [d, load] = useLoad('/cn/demolition');
  const [job, setJob] = useState(null);
  const [asb, setAsb] = useState(null);
  const [f] = Form.useForm();
  const [af] = Form.useForm();
  if (!d) return <Skeleton active />;
  if (d.error) return <Alert type="warning" showIcon message={d.error} />;
  const saveJob = async () => {
    const v = await vals(f); if (!v) return;
    const services = Object.fromEntries(Object.keys(d.services).map((k) => [k, { state: v[`svc_${k}`] || 'unknown' }]));
    const body = { ...v, services };
    Object.keys(d.services).forEach((k) => delete body[`svc_${k}`]);
    try { if (job.id) await apiPut(`/cn/demolition/${job.id}`, body); else await apiPost('/cn/demolition', body); setJob(null); load(); } catch (x) { message.error(err(x)); }
  };
  const saveAsb = async () => {
    const v = await vals(af); if (!v) return;
    try { if (asb.id) await apiPut(`/cn/demolition/asbestos/${asb.id}`, v); else await apiPost(`/cn/demolition/${asb.job}/asbestos`, v); setAsb(null); load(); } catch (x) { message.error(err(x)); }
  };
  const status = async (j, to) => {
    try { await apiPost(`/cn/demolition/${j.id}/status`, { status: to }); load(); } catch (x) {
      const pr = x?.data?.problems || x?.response?.data?.problems;
      if (pr) Modal.error({ title: 'Demolition cannot start yet', content: <ul>{pr.map((p) => <li key={p}>{p}</li>)}</ul> }); else message.error(err(x));
    }
  };
  const openJob = (j) => {
    f.resetFields();
    f.setFieldsValue(j ? { ...j, ...Object.fromEntries(Object.keys(d.services).map((k) => [`svc_${k}`, j.services?.[k]?.state || 'unknown'])) } : { method: 'machine', asbestos_survey: '' });
    setJob(j || {});
  };
  return (
    <>
      <Alert style={{ marginBottom: 12 }} type="info" showIcon message="Start gate" description={d.rule} />
      <Card style={card} title="Demolition and refurbishment jobs" extra={d.can_manage && <Button type="primary" icon={<PlusOutlined />} onClick={() => openJob(null)}>Add job</Button>}>
        {d.jobs.length === 0 && <Empty description="No demolition jobs" />}
        {d.jobs.map((j) => (
          <Card key={j.id} size="small" style={{ ...card, borderColor: j.status === 'started' && !j.ready ? '#d03b3b' : undefined }}
            title={<Space wrap><Text strong>{j.ref} {j.title}</Text><Tag>{j.status}</Tag>{j.ready ? <Tag color="green">Gate complete</Tag> : <Tag color="red">{j.problems.length} to close</Tag>}</Space>}
            extra={d.can_manage && <Space wrap>
              <Button size="small" onClick={() => openJob(j)} disabled={j.status === 'complete'}>Edit</Button>
              {j.status === 'planning' && <Button size="small" type="primary" disabled={!j.ready} onClick={() => status(j, 'started')}>Start</Button>}
              {j.status === 'stopped' && <Button size="small" type="primary" onClick={() => status(j, 'started')}>Restart</Button>}
              {j.status === 'started' && <Button size="small" danger onClick={() => status(j, 'stopped')}>Stop</Button>}
              {['started', 'stopped'].includes(j.status) && <Popconfirm title="Mark complete?" onConfirm={() => status(j, 'complete')}><Button size="small">Complete</Button></Popconfirm>}
            </Space>}>
            <Text type="secondary">{j.location} · {j.method_text}{j.exclusion_m ? ` · exclusion zone ${j.exclusion_m} m` : ''}</Text>
            {j.problems.length > 0 && <ul style={{ margin: '8px 0 0', paddingLeft: 18 }}>{j.problems.map((p) => <li key={p} style={{ color: '#a8071a', fontSize: 13 }}>{p}</li>)}</ul>}
            <div style={{ marginTop: 8 }}>
              <Space style={{ marginBottom: 4 }}><Text strong>Asbestos register</Text>{d.can_manage && j.status !== 'complete' && <Button size="small" icon={<PlusOutlined />} onClick={() => { af.resetFields(); af.setFieldsValue({ status: 'suspected' }); setAsb({ job: j.id }); }}>Add</Button>}</Space>
              <Table size="small" rowKey="id" dataSource={j.asbestos} pagination={false} locale={{ emptyText: 'No asbestos items recorded' }} scroll={{ x: 520 }}
                columns={[{ title: 'Where', dataIndex: 'location' }, { title: 'Material', dataIndex: 'material' },
                  { title: 'Status', render: (_, a) => <Tag color={a.status === 'cleared' || a.status === 'none' ? 'green' : a.status === 'removed' ? 'gold' : 'red'}>{a.status_text}</Tag> },
                  { title: 'Refs', render: (_, a) => <span style={{ fontSize: 12 }}>{[a.sample_ref, a.contractor, a.clearance_ref].filter(Boolean).join(' · ') || '-'}</span> },
                  ...(d.can_manage ? [{ title: '', render: (_, a) => <Button size="small" onClick={() => { af.setFieldsValue(a); setAsb(a); }}>Update</Button> }] : [])]} />
            </div>
          </Card>
        ))}
      </Card>
      <Modal open={!!job} title={job?.id ? `Edit ${job.ref}` : 'Demolition job'} width={720} onCancel={() => setJob(null)} onOk={saveJob} okText="Save" destroyOnClose>
        <Form form={f} layout="vertical">
          <Row gutter={12}>
            <Col span={12}><Form.Item name="title" label="Job" rules={[{ required: true, min: 3 }]}><Input /></Form.Item></Col>
            <Col span={12}><Form.Item name="location" label="Where" rules={[{ required: true, min: 2 }]}><Input /></Form.Item></Col>
          </Row>
          <Row gutter={12}>
            <Col span={12}><Form.Item name="method" label="Method"><Select options={Object.entries(d.methods).map(([k, v]) => ({ value: k, label: v }))} /></Form.Item></Col>
            <Col span={12}><Form.Item name="method_statement" label="Method statement / demolition plan ref"><Input /></Form.Item></Col>
          </Row>
          <Form.Item name="structure" label="Structure (type, height, condition)"><Input /></Form.Item>
          <Form.Item name="engineering_survey" label="Engineering survey (reference and engineer)"><Input placeholder="e.g. ES-4 by R. Mensah CEng, 12 Dec" /></Form.Item>
          <Row gutter={12}>
            <Col span={12}><Form.Item name="asbestos_survey" label="Asbestos survey"><Select options={[{ value: '', label: 'Not done' }, { value: 'done', label: 'Done' }, { value: 'not_required', label: 'Not required' }]} /></Form.Item></Col>
            <Col span={12}><Form.Item name="asbestos_survey_ref" label="Survey reference"><Input /></Form.Item></Col>
          </Row>
          <Form.Item noStyle shouldUpdate={(a, b) => a.asbestos_survey !== b.asbestos_survey}>
            {({ getFieldValue }) => getFieldValue('asbestos_survey') === 'not_required' && <Form.Item name="asbestos_not_required_reason" label="Why no survey is needed"><Input.TextArea rows={2} /></Form.Item>}
          </Form.Item>
          <Text strong>Services</Text>
          <Row gutter={12}>{Object.entries(d.services).map(([k, v]) => <Col key={k} xs={12} md={8}><Form.Item name={`svc_${k}`} label={v}><Select options={Object.entries(d.service_states).map(([s, t]) => ({ value: s, label: t }))} /></Form.Item></Col>)}</Row>
          <Row gutter={12}>
            <Col span={8}><Form.Item name="exclusion_m" label="Exclusion zone (m)"><InputNumber min={0} max={500} style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={16}><Form.Item name="exclusion_how" label="How it is controlled"><Input placeholder="e.g. Heras fencing, banksman, signs" /></Form.Item></Col>
          </Row>
          <Form.Item noStyle shouldUpdate={(a, b) => a.method !== b.method}>
            {({ getFieldValue }) => getFieldValue('method') === 'explosive' && <Form.Item name="specialist" label="Licensed explosives specialist"><Input /></Form.Item>}
          </Form.Item>
        </Form>
      </Modal>
      <Modal open={!!asb} title="Asbestos item" onCancel={() => setAsb(null)} onOk={saveAsb} okText="Save" destroyOnClose>
        <Form form={af} layout="vertical">
          <Row gutter={12}>
            <Col span={12}><Form.Item name="location" label="Where" rules={[{ required: true, min: 2 }]}><Input /></Form.Item></Col>
            <Col span={12}><Form.Item name="material" label="Material" rules={[{ required: true, min: 2 }]}><Input placeholder="e.g. AC roof sheets, pipe lagging" /></Form.Item></Col>
          </Row>
          <Form.Item name="status" label="Status"><Select options={Object.entries(d.asbestos_status).map(([k, v]) => ({ value: k, label: v }))} /></Form.Item>
          <Row gutter={12}>
            <Col span={8}><Form.Item name="sample_ref" label="Sample ref"><Input /></Form.Item></Col>
            <Col span={8}><Form.Item name="contractor" label="Removal contractor"><Input /></Form.Item></Col>
            <Col span={8}><Form.Item name="clearance_ref" label="Clearance cert."><Input /></Form.Item></Col>
          </Row>
          <Form.Item name="note" label="Note"><Input /></Form.Item>
        </Form>
      </Modal>
    </>
  );
};
