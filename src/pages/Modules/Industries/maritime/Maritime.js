// Maritime: enclosed space register and entry log (entry refused unless the atmosphere meets the company's limits, an
// attendant is named, rescue gear is ready and the space is ventilated) and rescue drills per vessel (SOLAS III/19).
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Card, Checkbox, Col, DatePicker, Empty, Form, Input, InputNumber, Modal, Row, Select, Skeleton, Space, Table, Tag, Typography, message } from 'antd';
import { AlertOutlined, PlusOutlined, SettingOutlined, TeamOutlined } from '@ant-design/icons';
import OpRegister from '../../../../components/registers/OpRegister';
import dayjs from 'dayjs';
import { apiGet, apiPost, apiPut } from '../../../../services/api';

const { Text, Paragraph } = Typography;
const err = (e) => e?.data?.error || e?.response?.data?.error || e?.message || 'Something went wrong';

const EntryModal = ({ space, onClose, onDone }) => {
  const [form] = Form.useForm();
  const [busy, setBusy] = useState(false);
  const [reasons, setReasons] = useState([]);
  const submit = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    setBusy(true); setReasons([]);
    try {
      await apiPost('/maritime/entries', { ...v, space_id: space.id, entrants: (v.entrants || '').split(',').map((x) => x.trim()).filter(Boolean) });
      message.success('Entry authorised'); onDone();
    } catch (e) { setReasons(e?.data?.reasons || [err(e)]); } finally { setBusy(false); }
  };
  return (
    <Modal open onCancel={onClose} onOk={submit} confirmLoading={busy} okText="Authorise entry" width={640} title={`Entry: ${space.vessel}, ${space.name}`}>
      {reasons.length > 0 && <Alert type="error" showIcon style={{ marginBottom: 12 }} message="NO ENTRY" description={<ul style={{ margin: 0 }}>{reasons.map((r) => <li key={r}>{r}</li>)}</ul>} />}
      <Form form={form} layout="vertical">
        <Form.Item name="purpose" label="Purpose" rules={[{ required: true, min: 3 }]}><Input maxLength={300} /></Form.Item>
        <Form.Item name="entrants" label="Who goes in (comma separated)" rules={[{ required: true }]}><Input maxLength={600} /></Form.Item>
        <Row gutter={12}>
          <Col xs={24} md={12}><Form.Item name="attendant" label="Attendant at the entrance" rules={[{ required: true, min: 2 }]}><Input maxLength={120} /></Form.Item></Col>
          <Col xs={24} md={12}><Form.Item name="comms" label="Communications"><Input maxLength={120} placeholder="e.g. UHF channel 3, checks every 15 min" /></Form.Item></Col>
        </Row>
        <Text strong>Atmosphere test</Text>
        <Row gutter={12} style={{ marginTop: 6 }}>
          <Col xs={12} md={6}><Form.Item name="o2" label="O2 %"><InputNumber min={0} max={30} step={0.1} style={{ width: '100%' }} /></Form.Item></Col>
          <Col xs={12} md={6}><Form.Item name="lfl" label="Flammable % LFL"><InputNumber min={0} max={100} step={0.1} style={{ width: '100%' }} /></Form.Item></Col>
          <Col xs={12} md={6}><Form.Item name="h2s" label="H2S ppm"><InputNumber min={0} max={1000} style={{ width: '100%' }} /></Form.Item></Col>
          <Col xs={12} md={6}><Form.Item name="co" label="CO ppm"><InputNumber min={0} max={5000} style={{ width: '100%' }} /></Form.Item></Col>
        </Row>
        <Form.Item name="tested_by" label="Tested by"><Input maxLength={120} /></Form.Item>
        <Form.Item name="ventilated" valuePropName="checked"><Checkbox>The space has been ventilated</Checkbox></Form.Item>
        <Form.Item name="rescue_ready" valuePropName="checked"><Checkbox>Rescue and resuscitation equipment is ready at the entrance</Checkbox></Form.Item>
      </Form>
    </Modal>
  );
};

export const Spaces = () => {
  const [d, setD] = useState(null);
  const [entry, setEntry] = useState(null);
  const [adding, setAdding] = useState(false);
  const [form] = Form.useForm();
  const load = useCallback(() => apiGet('/maritime/spaces').then(setD).catch((e) => { message.error(err(e)); setD({ data: [] }); }), []);
  useEffect(() => { load(); }, [load]);
  const add = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    try { await apiPost('/maritime/spaces', v); setAdding(false); form.resetFields(); load(); } catch (e) { message.error(err(e)); }
  };
  const act = (e, action) => {
    if (action === 'abort') {
      const note = window.prompt('Why is the entry being stopped?', 'Gas alarm');
      if (note) apiPut(`/maritime/entries/${e.id}`, { action, note }).then(load).catch((x) => message.error(err(x)));
    } else {
      Modal.confirm({ title: 'Everyone is out and accounted for?', onOk: () => apiPut(`/maritime/entries/${e.id}`, { action: 'close', all_out: true }).then(load).catch((x) => message.error(err(x))) });
    }
  };
  if (!d) return <Skeleton active />;
  const vessels = [...new Set((d.data || []).map((s) => s.vessel))];
  return (
    <>
      {!d.limits_set && <Alert type="warning" showIcon style={{ marginBottom: 12 }} message="Set your atmosphere limits in the Settings tab before entries can be authorised." />}
      <Space wrap style={{ marginBottom: 12 }}>{d.can_manage && <Button type="primary" icon={<PlusOutlined />} onClick={() => setAdding(true)}>Register an enclosed space</Button>}</Space>
      {(d.data || []).length === 0 ? <Card style={{ borderRadius: 12 }}><Empty description="No enclosed spaces registered" /></Card> : vessels.map((v) => (
        <Card key={v} size="small" title={v} style={{ borderRadius: 12, marginBottom: 12 }}>
          <Row gutter={[12, 12]}>
            {d.data.filter((s) => s.vessel === v).map((s) => (
              <Col xs={24} md={12} xl={8} key={s.id}>
                <Card size="small" style={{ borderRadius: 10, borderColor: s.open_entries.length ? '#d46b08' : undefined }}
                  title={s.name} extra={s.open_entries.length ? <Tag color="orange">PEOPLE INSIDE</Tag> : <Tag>{d.kinds[s.kind]}</Tag>}>
                  {s.hazards && <Paragraph type="secondary" style={{ marginBottom: 6 }}>{s.hazards}</Paragraph>}
                  {s.open_entries.map((e) => (
                    <div key={e.id} style={{ marginBottom: 6 }}>
                      <TeamOutlined /> {e.entrants.join(', ')} · attendant {e.attendant} · {e.minutes_in} min
                      <Space style={{ marginTop: 4 }}>
                        <Button size="small" onClick={() => act(e, 'close')}>All out</Button>
                        <Button size="small" danger icon={<AlertOutlined />} onClick={() => act(e, 'abort')}>Stop entry</Button>
                      </Space>
                    </div>
                  ))}
                  {!s.open_entries.length && d.can_manage && <Button size="small" type="primary" onClick={() => setEntry(s)}>Authorise entry</Button>}
                </Card>
              </Col>
            ))}
          </Row>
        </Card>
      ))}
      {entry && <EntryModal space={entry} onClose={() => setEntry(null)} onDone={() => { setEntry(null); load(); }} />}
      <Modal open={adding} onCancel={() => setAdding(false)} onOk={add} title="Register an enclosed space">
        <Form form={form} layout="vertical" initialValues={{ kind: 'tank' }}>
          <Form.Item name="vessel" label="Vessel" rules={[{ required: true, min: 2 }]}><Input maxLength={120} /></Form.Item>
          <Form.Item name="name" label="Space" rules={[{ required: true, min: 2 }]}><Input maxLength={160} placeholder="e.g. No. 3 port ballast tank" /></Form.Item>
          <Form.Item name="kind" label="Type"><Select options={Object.entries(d.kinds || {}).map(([value, label]) => ({ value, label }))} /></Form.Item>
          <Form.Item name="hazards" label="Known hazards"><Input.TextArea rows={2} maxLength={2000} placeholder="e.g. low oxygen from rusting steel, cargo vapours" /></Form.Item>
        </Form>
      </Modal>
    </>
  );
};

export const Drills = () => {
  const [d, setD] = useState(null);
  const [adding, setAdding] = useState(false);
  const [form] = Form.useForm();
  const load = useCallback(() => apiGet('/maritime/drills').then(setD).catch((e) => { message.error(err(e)); setD({ data: [], status: [] }); }), []);
  useEffect(() => { load(); }, [load]);
  const add = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    try { await apiPost('/maritime/drills', { ...v, held_on: v.held_on.format('YYYY-MM-DD') }); setAdding(false); form.resetFields(); load(); } catch (e) { message.error(err(e)); }
  };
  if (!d) return <Skeleton active />;
  return (
    <>
      <Alert type="info" showIcon style={{ marginBottom: 12 }} message="SOLAS III/19: crew with enclosed space entry or rescue duties drill at least every two months." />
      <Space style={{ marginBottom: 12 }}>{d.can_manage && <Button type="primary" icon={<PlusOutlined />} onClick={() => setAdding(true)}>Record a drill</Button>}</Space>
      <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
        {(d.status || []).map((v) => (
          <Col xs={24} sm={12} xl={6} key={v.vessel}>
            <Card size="small" style={{ borderRadius: 12, borderColor: v.overdue ? '#cf1322' : '#389e0d' }} title={v.vessel}
              extra={<Tag color={v.overdue ? 'red' : 'green'}>{v.overdue ? 'OVERDUE' : `${v.days_left} days left`}</Tag>}>
              <Text type="secondary">{v.last ? `Last drill ${dayjs(v.last).format('D MMM YYYY')}, next by ${dayjs(v.due).format('D MMM YYYY')}` : 'No drill recorded'}</Text>
            </Card>
          </Col>
        ))}
      </Row>
      <Table size="small" rowKey="id" dataSource={d.data || []} pagination={{ pageSize: 20 }} scroll={{ x: 640 }} locale={{ emptyText: <Empty description="No drills yet" /> }}
        columns={[{ title: 'Date', dataIndex: 'held_on', width: 110 }, { title: 'Vessel', dataIndex: 'vessel', width: 140 }, { title: 'Scenario', dataIndex: 'scenario' },
          { title: 'People', dataIndex: 'participants', width: 80 }, { title: 'Equipment checked', dataIndex: 'equipment_checked', width: 140, render: (v) => (v ? 'yes' : 'no') },
          { title: 'Lessons', dataIndex: 'lessons' }]} />
      <Modal open={adding} onCancel={() => setAdding(false)} onOk={add} title="Record an enclosed space entry and rescue drill">
        <Form form={form} layout="vertical">
          <Form.Item name="vessel" label="Vessel" rules={[{ required: true, min: 2 }]}><Input maxLength={120} /></Form.Item>
          <Form.Item name="held_on" label="Date" rules={[{ required: true }]}><DatePicker style={{ width: '100%' }} disabledDate={(x) => x.isAfter(dayjs())} /></Form.Item>
          <Form.Item name="scenario" label="Scenario" rules={[{ required: true, min: 5 }]}><Input maxLength={300} /></Form.Item>
          <Form.Item name="participants" label="Participants" rules={[{ required: true }]}><InputNumber min={1} max={200} style={{ width: '100%' }} /></Form.Item>
          <Form.Item name="equipment_checked" valuePropName="checked"><Checkbox>PPE, communication, gas detection and rescue equipment checked and used</Checkbox></Form.Item>
          <Form.Item name="lessons" label="Lessons learned"><Input.TextArea rows={2} maxLength={2000} /></Form.Item>
        </Form>
      </Modal>
    </>
  );
};

export const MaritimeSettings = () => {
  const [d, setD] = useState(null);
  const [form] = Form.useForm();
  useEffect(() => { apiGet('/maritime/settings').then((r) => { setD(r); form.setFieldsValue({ ...(r.data.limits || {}), drill_interval_days: r.data.drill_interval_days }); }).catch((e) => message.error(err(e))); }, [form]);
  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    const { drill_interval_days: days, ...limits } = v;
    try { await apiPut('/maritime/settings', { limits, drill_interval_days: days }); message.success('Saved'); } catch (e) { message.error(err(e)); }
  };
  if (!d) return <Skeleton active />;
  return (
    <Card style={{ borderRadius: 12, maxWidth: 680 }} title={<span><SettingOutlined /> Entry limits and drill interval</span>}>
      <Paragraph type="secondary">{d.note}</Paragraph>
      <Form form={form} layout="vertical" disabled={!d.can_manage}>
        <Row gutter={12}>
          {Object.entries(d.limit_names || {}).map(([k, label]) => (
            <Col xs={12} md={8} key={k}><Form.Item name={k} label={label} rules={k === 'o2_min' ? [{ required: true }] : []}><InputNumber step={0.1} style={{ width: '100%' }} /></Form.Item></Col>
          ))}
          <Col xs={12} md={8}><Form.Item name="drill_interval_days" label="Drill every (days)"><InputNumber min={7} max={92} style={{ width: '100%' }} /></Form.Item></Col>
        </Row>
        {d.can_manage && <Button type="primary" onClick={save}>Save</Button>}
      </Form>
    </Card>
  );
};

export const useMaritimeTabs = (enabled) => (enabled ? [
  { key: 'vessels', label: 'Vessels', children: <OpRegister reg="vessel" /> },
  { key: 'passage', label: 'Passage plans', children: <OpRegister reg="passage" /> },
  { key: 'charts', label: 'Charts', children: <OpRegister reg="chart" /> },
  { key: 'cargo', label: 'Loading and stability', children: <OpRegister reg="cargo" /> },
  { key: 'ballast', label: 'Ballast water', children: <OpRegister reg="ballast" /> },
  { key: 'psc', label: 'Port State Control', children: <OpRegister reg="psc" /> },
  { key: 'rest', label: 'Hours of rest', children: <OpRegister reg="rest" /> },
  { key: 'spaces', label: <span><TeamOutlined /> Enclosed spaces</span>, children: <Spaces /> },
  { key: 'drills', label: <span><AlertOutlined /> Entry & rescue drills</span>, children: <Drills /> },
  { key: 'msettings', label: <span><SettingOutlined /> Limits</span>, children: <MaritimeSettings /> },
] : []);
