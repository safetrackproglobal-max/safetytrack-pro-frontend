// Oil & gas part 3 inside HSE > Oil & Gas: IOGP Life-Saving Rules (checks run from a permit, start gate), the company's
// injury rates against the IOGP 2024 benchmark, and process safety events (Tier 1 / 2 / 3, rates, repeat equipment, CAPA).
// Data: /api/og/life-saving-rules, /api/og/settings, /api/og/benchmark, /api/og/pse, /api/og/pse-materials, /api/capa.
import React, { useCallback, useEffect, useState } from 'react';
import { useHistory } from 'react-router-dom';
import {
  Alert, Button, Card, Checkbox, Col, DatePicker, Empty, Form, Input, InputNumber, List, Modal, Row, Select, Space, Statistic, Switch, Table, Tag, Typography, message,
} from 'antd';
import dayjs from 'dayjs';
import { PlusOutlined, ReloadOutlined } from '@ant-design/icons';
import { apiDelete, apiGet, apiPost, apiPut } from '../../../../services/api';

const { Text, Paragraph } = Typography;
const err = (e) => e?.data?.error || e?.response?.data?.error || e?.message || 'Something went wrong';
const dt = (x) => (x ? dayjs(x).format('D MMM YYYY HH:mm') : '-');
const num = (v, d = 2) => (v === null || v === undefined ? 'not measured' : Number(v).toLocaleString(undefined, { maximumFractionDigits: d }));
const TIER_COLOR = { 1: 'red', 2: 'orange', 3: 'blue' };
const Source = ({ children }) => <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 12, marginBottom: 0 }}>Source: {children}</Paragraph>;

// ------------------------------------------------------------------ IOGP Life-Saving Rules
export const LifeSavingRules = () => {
  const history = useHistory();
  const [d, setD] = useState(null);
  const [s, setS] = useState(null);
  const load = useCallback(() => {
    apiGet('/og/life-saving-rules').then((r) => setD(r.data)).catch((e) => message.error(err(e)));
    apiGet('/og/settings').then((r) => setS(r)).catch(() => {});
  }, []);
  useEffect(() => { load(); }, [load]);
  const toggle = async (v) => {
    try { await apiPut('/og/settings', { require_lsr_check: v }); message.success(v ? 'Permits now need a passing check before work starts' : 'A missing check is now a warning only'); load(); } catch (e) { message.error(err(e)); }
  };
  if (!d) return <Card loading style={{ borderRadius: 16 }} />;
  const years = Object.keys(d.fatal_incidents_by_year);
  return (
    <Card style={{ borderRadius: 16 }}>
      <Paragraph>The nine IOGP Life-Saving Rules cover the activities that killed most people in the oil and gas industry. Each rule has a short check in Ready Check. Workers run it on their phone before work; when they start it from a permit (Permits and isolations, open a permit), the permit start gate shows who passed and what was missing.</Paragraph>
      {s && (
        <Card size="small" style={{ borderRadius: 12, marginBottom: 16 }}>
          <Space wrap align="center">
            <Switch checked={!!s.data?.require_lsr_check} onChange={toggle} disabled={!s.can_manage} />
            <Text strong>Block permit start until a Life-Saving Rules check has passed in the last 12 hours</Text>
            {!s.can_manage && <Text type="secondary">(supervisors and admins can change this)</Text>}
          </Space>
          <div><Text type="secondary" style={{ fontSize: 12 }}>Off: a missing check is shown as a warning. A check where a worker answered No always blocks until a new check passes.</Text></div>
        </Card>
      )}
      <Row gutter={[12, 12]}>
        {d.rules.map((r) => (
          <Col xs={24} md={12} xl={8} key={r.key}>
            <Card size="small" style={{ borderRadius: 12, height: '100%' }} title={r.name}
              extra={<Button size="small" type="primary" onClick={() => history.push(`/ready-check?task=${r.task}`)}>Run check</Button>}>
              <Text strong>{r.rule}</Text>
              <ul style={{ paddingLeft: 18, margin: '8px 0' }}>{r.statements.map((x) => <li key={x} style={{ fontSize: 13 }}>{x}</li>)}</ul>
              <Text type="secondary" style={{ fontSize: 12 }}>IOGP fatal incidents linked to this rule, {years[0]}-{years[years.length - 1]}: {years.map((y) => r.fatal_incidents[y]).join(', ')} ({r.fatal_incidents_5y} in total)</Text>
            </Card>
          </Col>
        ))}
      </Row>
      <Alert type="info" showIcon style={{ marginTop: 12 }} message={d.note} />
      <Source>{d.source}. Fatal incident counts: {d.data_source}. Reproduced with acknowledgement to IOGP.</Source>
    </Card>
  );
};

// ------------------------------------------------------------------ benchmark against IOGP
export const Benchmark = () => {
  const [year, setYear] = useState(dayjs().year());
  const [d, setD] = useState(null);
  const [error, setError] = useState(null);
  useEffect(() => {
    setD(null); setError(null);
    apiGet(`/og/benchmark?year=${year}`).then((r) => setD(r.data)).catch((e) => setError(err(e)));
  }, [year]);
  if (error) return <Card style={{ borderRadius: 16 }}><Alert type="warning" showIcon message={error} /></Card>;
  if (!d) return <Card loading style={{ borderRadius: 16 }} />;
  const tri = d.triangle;
  return (
    <Card style={{ borderRadius: 16 }}>
      <Space wrap style={{ marginBottom: 12 }}>
        <Text>Year</Text>
        <Select value={year} onChange={setYear} style={{ width: 110 }} options={d.years.slice().reverse().map((y) => ({ value: y, label: y }))} />
        <Text type="secondary">Rates use your recorded work hours and the injury outcome of each incident.</Text>
      </Space>
      {d.notes.map((n) => <Alert key={n} type="warning" showIcon style={{ marginBottom: 8 }} message={n} />)}
      <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
        <Col xs={12} md={6}><Card size="small" style={{ borderRadius: 12 }}><Statistic title="Work hours" value={d.hours} /></Card></Col>
        <Col xs={12} md={6}><Card size="small" style={{ borderRadius: 12 }}><Statistic title="Incidents (classified)" value={`${d.incidents} (${d.classified})`} /></Card></Col>
        <Col xs={12} md={6}><Card size="small" style={{ borderRadius: 12 }}><Statistic title="Lost time injuries" value={d.counts.lti} /></Card></Col>
        <Col xs={12} md={6}><Card size="small" style={{ borderRadius: 12 }}><Statistic title="Fatalities" value={d.counts.fatalities} /></Card></Col>
      </Row>
      <Table rowKey="key" size="small" pagination={false} dataSource={d.rates} style={{ marginBottom: 16 }} scroll={{ x: 640 }}
        columns={[
          { title: 'Rate', dataIndex: 'label' },
          { title: 'Your company', dataIndex: 'company', render: (v) => <Text strong>{num(v)}</Text> },
          { title: 'IOGP members 2024', dataIndex: 'iogp_2024' },
          { title: 'Compared', render: (_, r) => (r.times_iogp === null || r.times_iogp === undefined ? '-' : (
            <Tag color={r.times_iogp > 1 ? 'red' : 'green'}>{r.times_iogp > 1 ? `${r.times_iogp} times IOGP` : r.company === 0 ? 'none recorded' : `${r.times_iogp} of IOGP`}</Tag>)) },
        ]} />
      <Card size="small" title="Incident pyramid" style={{ borderRadius: 12, marginBottom: 16 }}>
        <Paragraph style={{ marginBottom: 4 }}>Your company: {tri.company.fatalities} fatalities, {tri.company.lti} lost time injuries, {tri.company.tri} recordable injuries.</Paragraph>
        <Paragraph style={{ marginBottom: 0 }}>IOGP members 2024: {tri.iogp_2024.fatalities} fatalities, {tri.iogp_2024.lti.toLocaleString()} lost time injuries, {tri.iogp_2024.tri.toLocaleString()} recordable injuries (about 31 lost time injuries and 96 recordables for every fatality).</Paragraph>
      </Card>
      <Card size="small" title="What hurts people: your injuries against IOGP" style={{ borderRadius: 12, marginBottom: 16 }}>
        <Paragraph type="secondary" style={{ fontSize: 12 }}>{d.cause_method} "Lost time injuries per fatality" shows how deadly each cause is: the lower the number, the more often it kills.</Paragraph>
        <Table rowKey="key" size="small" pagination={false} dataSource={d.causes} scroll={{ x: 720 }}
          columns={[
            { title: 'Cause', dataIndex: 'name' },
            { title: 'Your recordables', dataIndex: 'company_recordable', render: (v, r) => (v ? `${v}${r.company_pct !== null ? ` (${r.company_pct}%)` : ''}` : '-') },
            { title: 'IOGP share of lost work day cases', dataIndex: 'iogp_lwdc_pct', render: (v) => (v === null ? 'not in table' : `${v}%`) },
            { title: 'IOGP lost time injuries per fatality', dataIndex: 'iogp_lti_per_fatality', render: (v, r) => (v ? <Tag color={v <= 10 ? 'red' : v <= 40 ? 'orange' : 'default'}>{v} : 1</Tag> : (r.iogp_fatal === 0 ? 'no fatalities' : '-')) },
          ]} />
      </Card>
      <Card size="small" title="Life-Saving Rules: where your controls were missing" style={{ borderRadius: 12 }}>
        <Table rowKey="key" size="small" pagination={false} dataSource={d.life_saving_rules} scroll={{ x: 760 }}
          columns={[
            { title: 'Rule', dataIndex: 'name' },
            { title: 'Your checks', dataIndex: 'checks' },
            { title: 'Stopped (missing controls)', render: (_, r) => (r.checks ? `${r.stops} (${r.stop_pct}%)` : 'no checks run') },
            { title: 'Most often missing', render: (_, r) => (r.top_missing.length ? r.top_missing.map((m) => <div key={m.control} style={{ fontSize: 12 }}>{m.control} ({m.times})</div>) : '-') },
            { title: 'IOGP fatal incidents 2024 / 5 years', render: (_, r) => `${r.iogp_fatal_2024} / ${r.iogp_fatal_5y}` },
          ]} />
      </Card>
      <Source>{d.source}: {d.iogp.hours_million.toLocaleString()} million hours from {d.iogp.companies} member companies in {d.iogp.countries} countries. Fatal accident rate 2024: onshore {d.iogp.far_onshore}, offshore {d.iogp.far_offshore}, company staff {d.iogp.far_company}, contractors {d.iogp.far_contractor}. Reproduced with acknowledgement to IOGP.</Source>
    </Card>
  );
};

// ------------------------------------------------------------------ process safety events
const PseForm = ({ form, materials, injuryTypes }) => (
  <Form form={form} layout="vertical">
    <Row gutter={10}>
      <Col xs={24} md={12}><Form.Item name="occurred_at" label="When" rules={[{ required: true, message: 'Give the date and time' }]}><DatePicker showTime style={{ width: '100%' }} disabledDate={(x) => x && x > dayjs().endOf('day')} /></Form.Item></Col>
      <Col xs={24} md={12}><Form.Item name="location" label="Where (unit, area)"><Input maxLength={200} /></Form.Item></Col>
      <Col xs={24} md={12}><Form.Item name="equipment_tag" label="Equipment tag" extra="Used to find equipment that leaks again"><Input maxLength={80} placeholder="for example V-101" /></Form.Item></Col>
      <Col xs={24} md={12}><Form.Item name="material_id" label="Material released" extra={materials.length ? null : 'Supervisors add materials and their threshold quantities below.'}>
        <Select allowClear options={materials.map((m) => ({ value: m.id, label: m.name }))} /></Form.Item></Col>
      <Col xs={24} md={8}><Form.Item name="released_kg" label="Total released (kg)"><InputNumber min={0} style={{ width: '100%' }} /></Form.Item></Col>
      <Col xs={24} md={8}><Form.Item name="duration_min" label="Over how many minutes"><InputNumber min={0} max={86400} style={{ width: '100%' }} /></Form.Item></Col>
      <Col xs={24} md={8}><Form.Item name="max_hour_kg" label="Most in any one hour (kg)" extra="If known; otherwise an even rate is assumed"><InputNumber min={0} style={{ width: '100%' }} /></Form.Item></Col>
      <Col xs={24} md={12}><Form.Item name="injury" label="Worst injury" initialValue="none"><Select options={Object.entries(injuryTypes).map(([value, label]) => ({ value, label }))} /></Form.Item></Col>
      <Col xs={24} md={12}><Form.Item name="fire_cost" label="Fire or explosion direct cost (if any)"><InputNumber min={0} style={{ width: '100%' }} /></Form.Item></Col>
      <Col xs={24} md={12}><Form.Item name="fire" valuePropName="checked"><Checkbox>There was a fire or explosion</Checkbox></Form.Item></Col>
      <Col xs={24} md={12}><Form.Item name="community" valuePropName="checked"><Checkbox>Officials declared a community evacuation or shelter in place</Checkbox></Form.Item></Col>
      <Col xs={24}><Form.Item name="description" label="What happened" rules={[{ required: true, min: 10, message: 'Describe what was released and how (10+ characters)' }]}><Input.TextArea rows={3} maxLength={3000} /></Form.Item></Col>
      <Col xs={24}><Form.Item name="immediate_action" label="What was done straight away"><Input.TextArea rows={2} maxLength={3000} /></Form.Item></Col>
    </Row>
  </Form>
);

const CapaModal = ({ event, onClose }) => {
  const [form] = Form.useForm();
  const [people, setPeople] = useState([]);
  const [busy, setBusy] = useState(false);
  const history = useHistory();
  useEffect(() => {
    apiGet('/inspections/people').then((r) => setPeople(r.data || [])).catch(() => {});
    form.setFieldsValue({ title: `Stop releases from ${event.equipment_tag || event.location || 'this equipment'}`.slice(0, 200), due_date: dayjs().add(event.tier === 1 ? 7 : 14, 'day'), priority: event.tier === 1 ? 'critical' : 'high' });
  }, [event, form]);
  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    setBusy(true);
    try {
      const r = await apiPost('/capa', { ...v, due_date: v.due_date.format('YYYY-MM-DD'), source_type: 'pse', source_id: event.id });
      message.success(`${r.data.number || 'CAPA'} raised`); onClose(); history.push(`/capa?open=${r.data.id}`);
    } catch (e) { message.error(err(e)); } finally { setBusy(false); }
  };
  return (
    <Modal open onCancel={onClose} onOk={save} confirmLoading={busy} okText="Raise CAPA" title="Raise a CAPA from this event" destroyOnClose>
      <Paragraph type="secondary">The problem text is filled from the event, including how many times this equipment had events in the last 12 months.</Paragraph>
      <Form form={form} layout="vertical">
        <Form.Item name="title" label="What needs fixing" rules={[{ required: true, min: 5 }]}><Input maxLength={255} /></Form.Item>
        <Form.Item name="owner_id" label="Owner" rules={[{ required: true, message: 'Choose who owns it' }]}><Select showSearch optionFilterProp="label" options={people.map((p) => ({ value: p.id, label: p.name }))} /></Form.Item>
        <Row gutter={10}>
          <Col span={12}><Form.Item name="due_date" label="Due" rules={[{ required: true }]}><DatePicker style={{ width: '100%' }} /></Form.Item></Col>
          <Col span={12}><Form.Item name="priority" label="Priority"><Select options={['critical', 'high', 'medium', 'low'].map((x) => ({ value: x, label: x }))} /></Form.Item></Col>
        </Row>
      </Form>
    </Modal>
  );
};

const Materials = ({ rows, canManage, onChanged, settings }) => {
  const [edit, setEdit] = useState(null);
  const [form] = Form.useForm();
  const [costs, setCosts] = useState({});
  useEffect(() => { setCosts({ t1: settings?.pse_fire_cost_tier1, t2: settings?.pse_fire_cost_tier2, cur: settings?.currency || 'USD' }); }, [settings]);
  const open = (m) => { setEdit(m || {}); form.resetFields(); if (m) form.setFieldsValue(m); };
  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    try {
      if (edit.id) await apiPut(`/og/pse-materials/${edit.id}`, v); else await apiPost('/og/pse-materials', v);
      setEdit(null); onChanged();
    } catch (e) { message.error(err(e)); }
  };
  const del = (m) => Modal.confirm({ title: `Delete ${m.name}?`, content: 'Events keep the material name but are no longer compared with its thresholds.', okType: 'danger',
    onOk: async () => { try { await apiDelete(`/og/pse-materials/${m.id}`); onChanged(); } catch (e) { message.error(err(e)); } } });
  const saveCosts = async () => {
    try { await apiPut('/og/settings', { pse_fire_cost_tier1: costs.t1 ?? null, pse_fire_cost_tier2: costs.t2 ?? null, currency: costs.cur }); message.success('Fire cost thresholds saved'); onChanged(); } catch (e) { message.error(err(e)); }
  };
  return (
    <Card size="small" style={{ borderRadius: 12, marginTop: 16 }} title="Materials and threshold quantities"
      extra={canManage && <Button size="small" icon={<PlusOutlined />} onClick={() => open(null)}>Add material</Button>}>
      <Paragraph type="secondary" style={{ fontSize: 12 }}>API RP 754 classes a release by the amount lost in any one hour against a threshold quantity for that material. The API table is copyrighted, so enter the thresholds from your own copy of RP 754 or your company standard, and say which.</Paragraph>
      <Table rowKey="id" size="small" dataSource={rows} pagination={false} locale={{ emptyText: <Empty description="No materials yet" /> }} scroll={{ x: 600 }}
        columns={[
          { title: 'Material', dataIndex: 'name' }, { title: 'Tier 1 from (kg in 1 h)', dataIndex: 'tier1_kg', render: (v) => num(v, 1) },
          { title: 'Tier 2 from (kg in 1 h)', dataIndex: 'tier2_kg', render: (v) => num(v, 1) }, { title: 'Basis', dataIndex: 'basis' },
          ...(canManage ? [{ title: '', width: 130, render: (_, m) => <Space><Button size="small" onClick={() => open(m)}>Edit</Button><Button size="small" danger onClick={() => del(m)}>Delete</Button></Space> }] : []),
        ]} />
      {canManage && (
        <Space wrap style={{ marginTop: 12 }}>
          <Text>Fire or explosion direct cost: Tier 1 from</Text>
          <InputNumber min={0} value={costs.t1} onChange={(v) => setCosts((c) => ({ ...c, t1: v }))} />
          <Text>Tier 2 from</Text>
          <InputNumber min={0} value={costs.t2} onChange={(v) => setCosts((c) => ({ ...c, t2: v }))} />
          <Input value={costs.cur} onChange={(e) => setCosts((c) => ({ ...c, cur: e.target.value }))} style={{ width: 80 }} maxLength={8} />
          <Button size="small" onClick={saveCosts}>Save</Button>
        </Space>
      )}
      <Modal open={!!edit} onCancel={() => setEdit(null)} onOk={save} title={edit?.id ? 'Edit material' : 'Add material'} destroyOnClose>
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="Material" rules={[{ required: true, min: 2 }]}><Input maxLength={160} placeholder="for example Crude oil, Natural gas, H2S" /></Form.Item>
          <Row gutter={10}>
            <Col span={12}><Form.Item name="tier1_kg" label="Tier 1 threshold (kg in 1 h)"><InputNumber min={0} style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={12}><Form.Item name="tier2_kg" label="Tier 2 threshold (kg in 1 h)"><InputNumber min={0} style={{ width: '100%' }} /></Form.Item></Col>
          </Row>
          <Form.Item name="basis" label="Where these numbers come from" rules={[{ required: true, min: 3 }]}><Input maxLength={300} placeholder="for example API RP 754 3rd ed. table 1, our copy" /></Form.Item>
        </Form>
      </Modal>
    </Card>
  );
};

export const ProcessSafety = () => {
  const [year, setYear] = useState(dayjs().year());
  const [d, setD] = useState(null);
  const [mats, setMats] = useState({ data: [], can_manage: false });
  const [settings, setSettings] = useState(null);
  const [adding, setAdding] = useState(false);
  const [capa, setCapa] = useState(null);
  const [busy, setBusy] = useState(false);
  const [form] = Form.useForm();
  const load = useCallback(() => {
    apiGet(`/og/pse?year=${year}`).then(setD).catch((e) => { message.error(err(e)); setD({ data: [], years: [year], injury_types: {} }); });
    apiGet('/og/pse-materials').then(setMats).catch(() => {});
    apiGet('/og/settings').then((r) => setSettings(r.data)).catch(() => {});
  }, [year]);
  useEffect(() => { load(); }, [load]);
  const report = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    setBusy(true);
    try {
      const r = await apiPost('/og/pse', { ...v, occurred_at: v.occurred_at.toISOString() });
      Modal.info({ title: `Recorded as Tier ${r.data.tier}`, content: <ul style={{ paddingLeft: 18 }}>{r.data.tier_reasons.map((x) => <li key={x}>{x}</li>)}</ul> });
      setAdding(false); form.resetFields(); load();
    } catch (e) { message.error(err(e)); } finally { setBusy(false); }
  };
  const act = async (e, action) => { try { await apiPut(`/og/pse/${e.id}`, { action }); load(); } catch (x) { message.error(err(x)); } };
  const del = (e) => Modal.confirm({ title: 'Delete this event?', okType: 'danger', onOk: async () => { try { await apiDelete(`/og/pse/${e.id}`); load(); } catch (x) { message.error(err(x)); } } });
  if (!d) return <Card loading style={{ borderRadius: 16 }} />;
  const s = d.stats;
  return (
    <Card style={{ borderRadius: 16 }}>
      <Paragraph>A process safety event is a loss of primary containment: oil, gas or chemicals escaping from where they should be. Each event is put in a tier (API RP 754 / IOGP 456): Tier 1 and 2 by consequence or by the amount released in one hour; everything else is Tier 3. Anyone can report; supervisors see all events and the rates.</Paragraph>
      <Space wrap style={{ marginBottom: 12 }}>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setAdding(true)}>Report an event</Button>
        <Select value={year} onChange={setYear} style={{ width: 110 }} options={(d.years || [year]).slice().reverse().map((y) => ({ value: y, label: y }))} />
        <Button icon={<ReloadOutlined />} onClick={load}>Refresh</Button>
      </Space>
      {s && (
        <>
          {s.note && <Alert type="warning" showIcon style={{ marginBottom: 8 }} message={s.note} />}
          <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
            {[1, 2, 3].map((t) => (
              <Col xs={12} md={6} key={t}><Card size="small" style={{ borderRadius: 12 }}><Statistic title={`Tier ${t} events`} value={s.tiers[t] ?? s.tiers[String(t)] ?? 0} valueStyle={{ color: t === 1 ? '#cf1322' : undefined }} /></Card></Col>
            ))}
            <Col xs={12} md={6}><Card size="small" style={{ borderRadius: 12 }}><Statistic title="Open" value={s.open} /></Card></Col>
          </Row>
          <Paragraph>Tier 1 rate: <Text strong>{num(s.rates?.tier1)}</Text>, Tier 2 rate: <Text strong>{num(s.rates?.tier2)}</Text> {s.rates ? `(${s.rate_basis}; ${s.hours.toLocaleString()} hours)` : ''}</Paragraph>
          {s.repeat_equipment.length > 0 && (
            <Alert type="error" showIcon style={{ marginBottom: 12 }} message="Equipment with more than one event in 12 months"
              description={s.repeat_equipment.map((x) => `${x.equipment_tag}: ${x.events} events, last ${dt(x.last)}`).join(' | ')} />
          )}
        </>
      )}
      <Table rowKey="id" size="small" dataSource={d.data} pagination={{ pageSize: 15, showSizeChanger: false }} scroll={{ x: 900 }}
        locale={{ emptyText: <Empty description="No process safety events in this year" /> }}
        expandable={{ expandedRowRender: (e) => (
          <div>
            <Paragraph style={{ marginBottom: 4 }}>{e.description}</Paragraph>
            {e.immediate_action && <Paragraph style={{ marginBottom: 4 }}>Done straight away: {e.immediate_action}</Paragraph>}
            <List size="small" header={<Text strong>Why Tier {e.tier}</Text>} dataSource={e.tier_reasons} renderItem={(x) => <List.Item>{x}</List.Item>} />
          </div>
        ) }}
        columns={[
          { title: 'When', render: (_, e) => dt(e.occurred_at) },
          { title: 'Tier', dataIndex: 'tier', render: (t) => <Tag color={TIER_COLOR[t]}>Tier {t}</Tag> },
          { title: 'Where', render: (_, e) => <div>{e.location || '-'}{e.equipment_tag && <div><Tag>{e.equipment_tag}</Tag></div>}</div> },
          { title: 'Material', render: (_, e) => <div>{e.material || '-'}{e.released_kg !== null && <div><Text type="secondary" style={{ fontSize: 12 }}>{num(e.released_kg, 1)} kg</Text></div>}</div> },
          { title: 'Injury', dataIndex: 'injury', render: (v) => (v === 'none' ? '-' : <Tag color={['lost_time', 'fatality'].includes(v) ? 'red' : 'orange'}>{v.replace('_', ' ')}</Tag>) },
          { title: 'Status', dataIndex: 'status', render: (v) => <Tag color={v === 'open' ? 'gold' : 'green'}>{v}</Tag> },
          ...(d.can_manage ? [{ title: '', width: 250, render: (_, e) => (
            <Space wrap>
              <Button size="small" onClick={() => setCapa(e)}>Raise CAPA</Button>
              <Button size="small" onClick={() => act(e, e.status === 'open' ? 'close' : 'reopen')}>{e.status === 'open' ? 'Close' : 'Reopen'}</Button>
              <Button size="small" danger onClick={() => del(e)}>Delete</Button>
            </Space>
          ) }] : []),
        ]} />
      {(mats.can_manage || mats.data.length > 0) && <Materials rows={mats.data} canManage={mats.can_manage} onChanged={load} settings={settings} />}
      <Modal open={adding} onCancel={() => setAdding(false)} onOk={report} confirmLoading={busy} okText="Record event" title="Report a process safety event" width={760} destroyOnClose>
        <PseForm form={form} materials={mats.data} injuryTypes={d.injury_types || {}} />
      </Modal>
      {capa && <CapaModal event={capa} onClose={() => setCapa(null)} />}
      <Source>API RP 754 (Process Safety Performance Indicators for the Refining and Petrochemical Industries) and IOGP Report 456 (Process safety: recommended practice on Key Performance Indicators). Tiering here is a guide; confirm Tier 1 and 2 events against your own copy of the standard.</Source>
    </Card>
  );
};
