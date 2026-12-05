// Oil & gas part 4 inside HSE > Oil & Gas: asset integrity. Plant register of static equipment and safety-critical
// elements by unit, UT thickness readings with corrosion rate and remaining life, inspections, deferrals with
// independent approval, CAPA from an asset problem. Data: /api/og/integrity*.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useHistory } from 'react-router-dom';
import {
  Alert, Button, Card, Checkbox, Col, DatePicker, Descriptions, Drawer, Empty, Form, Input, InputNumber, Modal, Row, Segmented, Select, Space, Statistic, Table, Tabs, Tag, Typography, message,
} from 'antd';
import dayjs from 'dayjs';
import { PlusOutlined, ReloadOutlined } from '@ant-design/icons';
import { apiGet, apiPost, apiPut } from '../../../../services/api';

const { Text, Paragraph } = Typography;
const err = (e) => e?.data?.error || e?.response?.data?.error || e?.message || 'Something went wrong';
const LVL = { red: 'red', amber: 'orange', green: 'green', grey: 'default' };
const STATE = { below_tmin: 'Below minimum thickness', rl_short: 'Remaining life under 2 years', overdue: 'Inspection overdue', rl_watch: 'Remaining life under 5 years',
  deferred: 'Deferred', due_soon: 'Due within 30 days', no_data: 'Not inspected yet', ok: 'In date', out: 'Out of service', retired: 'Retired' };
const fmt = (v, u = '') => (v === null || v === undefined ? '-' : `${v}${u}`);
const d10 = (d) => (d ? d.format('YYYY-MM-DD') : null);

const AssetForm = ({ form, types }) => (
  <Form form={form} layout="vertical" initialValues={{ sce: true }}>
    <Row gutter={10}>
      <Col xs={12} md={8}><Form.Item name="tag" label="Tag" rules={[{ required: true, min: 2 }]}><Input maxLength={60} placeholder="V-101" /></Form.Item></Col>
      <Col xs={12} md={16}><Form.Item name="name" label="Name" rules={[{ required: true, min: 2 }]}><Input maxLength={200} placeholder="HP separator" /></Form.Item></Col>
      <Col xs={24} md={12}><Form.Item name="asset_type" label="Type" rules={[{ required: true }]}><Select options={types.map((t) => ({ value: t.id, label: `${t.name} (default ${t.default_months} months)` }))} /></Form.Item></Col>
      <Col xs={24} md={12}><Form.Item name="unit" label="Unit / area"><Input maxLength={120} placeholder="Unit 1, Tank farm" /></Form.Item></Col>
      <Col xs={24} md={12}><Form.Item name="service" label="Service (fluid)"><Input maxLength={160} /></Form.Item></Col>
      <Col xs={24} md={12}><Form.Item name="material" label="Material"><Input maxLength={120} placeholder="SA-516-70" /></Form.Item></Col>
      <Col xs={12} md={6}><Form.Item name="design_pressure_bar" label="Design pressure (bar)"><InputNumber style={{ width: '100%' }} /></Form.Item></Col>
      <Col xs={12} md={6}><Form.Item name="design_temp_c" label="Design temp (°C)"><InputNumber style={{ width: '100%' }} /></Form.Item></Col>
      <Col xs={12} md={6}><Form.Item name="nominal_thk_mm" label="Nominal thickness (mm)"><InputNumber min={0.1} style={{ width: '100%' }} /></Form.Item></Col>
      <Col xs={12} md={6}><Form.Item name="min_thk_mm" label="Minimum thickness (mm)" extra="From the design calculation"><InputNumber min={0.1} style={{ width: '100%' }} /></Form.Item></Col>
      <Col xs={12} md={8}><Form.Item name="inspect_every_months" label="Inspect every (months)" extra="From your inspection plan"><InputNumber min={1} max={240} style={{ width: '100%' }} /></Form.Item></Col>
      <Col xs={12} md={8}><Form.Item name="last_inspected" label="Last inspected"><DatePicker style={{ width: '100%' }} disabledDate={(x) => x && x > dayjs()} /></Form.Item></Col>
      <Col xs={24} md={8} style={{ display: 'flex', alignItems: 'center' }}><Form.Item name="sce" valuePropName="checked" style={{ marginBottom: 0 }}><Checkbox>Safety-critical element</Checkbox></Form.Item></Col>
    </Row>
  </Form>
);

const RaiseCapa = ({ asset, onClose }) => {
  const [form] = Form.useForm();
  const [people, setPeople] = useState([]);
  const history = useHistory();
  useEffect(() => {
    apiGet('/inspections/people').then((r) => setPeople(r.data || [])).catch(() => {});
    form.setFieldsValue({ title: `Fix integrity problem on ${asset.tag}`, due_date: dayjs().add(14, 'day'), priority: asset.level === 'red' ? 'critical' : 'high' });
  }, [asset, form]);
  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    try {
      const r = await apiPost('/capa', { ...v, due_date: d10(v.due_date), source_type: 'integrity', source_id: asset.id });
      message.success(`${r.data.number || 'CAPA'} raised`); onClose(); history.push(`/capa?open=${r.data.id}`);
    } catch (e) { message.error(err(e)); }
  };
  return (
    <Modal open onCancel={onClose} onOk={save} okText="Raise CAPA" title={`Raise a CAPA for ${asset.tag}`} destroyOnClose>
      <Form form={form} layout="vertical">
        <Form.Item name="title" label="What needs fixing" rules={[{ required: true, min: 5 }]}><Input maxLength={255} /></Form.Item>
        <Form.Item name="owner_id" label="Owner" rules={[{ required: true }]}><Select showSearch optionFilterProp="label" options={people.map((p) => ({ value: p.id, label: p.name }))} /></Form.Item>
        <Row gutter={10}>
          <Col span={12}><Form.Item name="due_date" label="Due" rules={[{ required: true }]}><DatePicker style={{ width: '100%' }} /></Form.Item></Col>
          <Col span={12}><Form.Item name="priority" label="Priority"><Select options={['critical', 'high', 'medium', 'low'].map((x) => ({ value: x, label: x }))} /></Form.Item></Col>
        </Row>
      </Form>
    </Modal>
  );
};

const Readings = ({ a, canManage, onChanged }) => {
  const [rows, setRows] = useState('');
  const [one, setOne] = useState({ cml: '', mm: null, on: dayjs() });
  const add = async (body) => {
    try { const r = await apiPost(`/og/integrity/${a.id}/readings`, body); message.success(`${r.added} reading(s) added`); setRows(''); setOne({ cml: '', mm: null, on: dayjs() }); onChanged(); } catch (e) { message.error(err(e)); }
  };
  return (
    <div>
      <Table rowKey="cml" size="small" pagination={false} dataSource={a.cmls} scroll={{ x: 820 }} locale={{ emptyText: <Empty description="No thickness readings yet" /> }}
        columns={[
          { title: 'CML', dataIndex: 'cml', render: (v, c) => <span><Text strong>{v}</Text>{c.below_tmin && <Tag color="red" style={{ marginLeft: 6 }}>below minimum</Tag>}</span> },
          { title: 'Readings', dataIndex: 'readings' }, { title: 'Last (mm)', render: (_, c) => `${c.last_mm} on ${c.last_on}` },
          { title: 'Long-term mm/y', dataIndex: 'lt_rate', render: (v) => fmt(v) }, { title: 'Short-term mm/y', dataIndex: 'st_rate', render: (v) => fmt(v) },
          { title: 'Rate used', dataIndex: 'rate', render: (v) => <Text strong>{fmt(v)}</Text> },
          { title: 'Remaining life', dataIndex: 'remaining_life_y', render: (v) => (v === null ? '-' : <Tag color={v < 2 ? 'red' : v < 5 ? 'orange' : 'green'}>{v} years</Tag>) },
          { title: 'Next UT by', dataIndex: 'next_ut_by', render: (v) => fmt(v) },
        ]} />
      <Card size="small" title="Add readings" style={{ marginTop: 12, borderRadius: 10 }}>
        <Space wrap style={{ marginBottom: 8 }}>
          <Input placeholder="CML (e.g. CML-1)" value={one.cml} onChange={(e) => setOne({ ...one, cml: e.target.value })} style={{ width: 150 }} />
          <InputNumber placeholder="mm" min={0.1} value={one.mm} onChange={(v) => setOne({ ...one, mm: v })} />
          <DatePicker value={one.on} onChange={(v) => setOne({ ...one, on: v })} disabledDate={(x) => x && x > dayjs()} />
          <Button onClick={() => add({ cml: one.cml, thickness_mm: one.mm, measured_on: d10(one.on) })} disabled={!one.cml || !one.mm}>Add</Button>
        </Space>
        <Input.TextArea rows={3} value={rows} onChange={(e) => setRows(e.target.value)} placeholder={'Or paste from the UT survey sheet, one per line:\nCML-1, 2026-11-20, 9.8'} />
        <Button style={{ marginTop: 8 }} onClick={() => add({ rows })} disabled={!rows.trim()}>Add pasted readings</Button>
        {!canManage && <Paragraph type="secondary" style={{ fontSize: 12, marginBottom: 0 }}>Anyone can add readings; supervisors can correct them.</Paragraph>}
      </Card>
    </div>
  );
};

const Inspections = ({ a, meta, canManage, onChanged }) => {
  const [form] = Form.useForm();
  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    try { await apiPost(`/og/integrity/${a.id}/inspections`, { ...v, done_on: d10(v.done_on) }); message.success('Inspection recorded'); form.resetFields(); onChanged(); } catch (e) { message.error(err(e)); }
  };
  return (
    <div>
      <Table rowKey="id" size="small" pagination={false} dataSource={a.inspections} locale={{ emptyText: <Empty description="No inspections recorded here yet" /> }} scroll={{ x: 640 }}
        columns={[{ title: 'Date', dataIndex: 'done_on' }, { title: 'Type', dataIndex: 'kind_name' },
          { title: 'Result', render: (_, i) => <Tag color={i.result === 'pass' ? 'green' : i.result === 'repair' ? 'orange' : 'red'}>{i.result_name}</Tag> },
          { title: 'Findings', dataIndex: 'findings', render: (v) => v || '-' }, { title: 'Inspector', dataIndex: 'inspector', render: (v) => v || '-' }]} />
      {canManage && (
        <Card size="small" title="Record an inspection" style={{ marginTop: 12, borderRadius: 10 }}>
          <Form form={form} layout="vertical" initialValues={{ done_on: dayjs(), kind: 'external', result: 'pass' }}>
            <Row gutter={10}>
              <Col xs={12} md={6}><Form.Item name="done_on" label="Date" rules={[{ required: true }]}><DatePicker style={{ width: '100%' }} disabledDate={(x) => x && x > dayjs()} /></Form.Item></Col>
              <Col xs={12} md={6}><Form.Item name="kind" label="Type"><Select options={Object.entries(meta.inspection_kinds || {}).map(([value, label]) => ({ value, label }))} /></Form.Item></Col>
              <Col xs={12} md={6}><Form.Item name="result" label="Result"><Select options={Object.entries(meta.results || {}).map(([value, label]) => ({ value, label }))} /></Form.Item></Col>
              <Col xs={12} md={6}><Form.Item name="inspector" label="Inspector"><Input maxLength={120} /></Form.Item></Col>
              <Col xs={24}><Form.Item name="findings" label="Findings"><Input.TextArea rows={2} maxLength={3000} /></Form.Item></Col>
            </Row>
            <Button type="primary" onClick={save}>Save inspection</Button>
          </Form>
        </Card>
      )}
    </div>
  );
};

const Deferrals = ({ a, me, canManage, onChanged }) => {
  const [form] = Form.useForm();
  const open = a.deferrals.find((x) => ['requested', 'approved'].includes(x.status));
  const ask = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    try { await apiPost(`/og/integrity/${a.id}/deferrals`, { ...v, new_due: d10(v.new_due) }); message.success('Deferral requested: another supervisor must approve it'); form.resetFields(); onChanged(); } catch (e) { message.error(err(e)); }
  };
  const decide = async (x, decision) => {
    let note = '';
    if (decision === 'reject') { note = window.prompt('Why is it rejected?') || ''; if (note.trim().length < 5) return; }
    try { await apiPut(`/og/integrity/deferrals/${x.id}`, { decision, note }); onChanged(); } catch (e) { message.error(err(e)); }
  };
  return (
    <div>
      {a.deferrals.length === 0 && <Empty description="No deferrals" />}
      {a.deferrals.map((x) => (
        <Card key={x.id} size="small" style={{ marginBottom: 8, borderRadius: 10 }}
          title={<Space wrap><Tag color={{ requested: 'gold', approved: 'orange', rejected: 'red', closed: 'default' }[x.status]}>{x.status}</Tag><Text>{fmt(x.old_due)} → {x.new_due}</Text></Space>}
          extra={x.status === 'requested' && canManage && (
            <Space><Button size="small" type="primary" onClick={() => decide(x, 'approve')}>Approve</Button><Button size="small" danger onClick={() => decide(x, 'reject')}>Reject</Button></Space>)}>
          <div><Text type="secondary">Reason:</Text> {x.reason}</div>
          <div><Text type="secondary">Risk:</Text> {x.risk}</div>
          <div><Text type="secondary">Extra measures:</Text> {x.mitigation}</div>
          <div><Text type="secondary" style={{ fontSize: 12 }}>Asked by {x.requested_by || '-'}{x.decided_by ? `, decided by ${x.decided_by}` : ''}{x.decision_note ? `: ${x.decision_note}` : ''}</Text></div>
        </Card>
      ))}
      {!open && a.status === 'in_service' && a.state !== 'below_tmin' && (
        <Card size="small" title="Ask to defer the inspection" style={{ marginTop: 8, borderRadius: 10 }}>
          <Form form={form} layout="vertical">
            <Form.Item name="new_due" label="New due date" rules={[{ required: true }]} extra="At most 180 days after the current due date; never after the thickness date set by remaining life">
              <DatePicker disabledDate={(x) => x && x < dayjs()} />
            </Form.Item>
            <Form.Item name="reason" label="Why it cannot be done on time" rules={[{ required: true, min: 10 }]}><Input.TextArea rows={2} maxLength={2000} /></Form.Item>
            <Form.Item name="risk" label="Risk of running longer" rules={[{ required: true, min: 10 }]}><Input.TextArea rows={2} maxLength={2000} /></Form.Item>
            <Form.Item name="mitigation" label="Extra measures until the inspection" rules={[{ required: true, min: 10 }]}><Input.TextArea rows={2} maxLength={2000} /></Form.Item>
            <Button onClick={ask}>Request deferral</Button>
          </Form>
        </Card>
      )}
    </div>
  );
};

const AssetDrawer = ({ id, meta, onClose, onChanged }) => {
  const [d, setD] = useState(null);
  const [capa, setCapa] = useState(false);
  const [editing, setEditing] = useState(false);
  const [form] = Form.useForm();
  const load = useCallback(() => apiGet(`/og/integrity/${id}`).then(setD).catch((e) => message.error(err(e))), [id]);
  useEffect(() => { load(); }, [load]);
  const changed = () => { load(); onChanged(); };
  if (!d) return <Drawer open onClose={onClose} width={Math.min(1000, window.innerWidth)} loading />;
  const a = d.data;
  const saveEdit = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    try { await apiPut(`/og/integrity/${a.id}`, { ...v, last_inspected: d10(v.last_inspected) }); setEditing(false); changed(); } catch (e) { message.error(err(e)); }
  };
  const setStatus = async (status) => { try { await apiPut(`/og/integrity/${a.id}`, { status }); changed(); } catch (e) { message.error(err(e)); } };
  return (
    <Drawer open onClose={onClose} width={Math.min(1000, window.innerWidth)} title={<Space wrap><Text strong>{a.tag}</Text><span>{a.name}</span><Tag color={LVL[a.level]}>{STATE[a.state]}</Tag></Space>}
      extra={d.can_manage && <Space wrap>
        <Button onClick={() => setCapa(true)}>Raise CAPA</Button>
        <Button onClick={() => { form.setFieldsValue({ ...a, last_inspected: a.last_inspected ? dayjs(a.last_inspected) : null }); setEditing(true); }}>Edit</Button>
        {a.status === 'in_service' ? <Button danger onClick={() => setStatus('out_of_service')}>Out of service</Button> : <Button onClick={() => setStatus('in_service')}>Back in service</Button>}
      </Space>}>
      {a.reasons.map((r) => <Alert key={r} type={a.level === 'red' ? 'error' : a.level === 'amber' ? 'warning' : 'info'} showIcon style={{ marginBottom: 6 }} message={r} />)}
      <Descriptions size="small" column={{ xs: 1, sm: 2, md: 3 }} style={{ marginBottom: 12 }} items={[
        { key: 't', label: 'Type', children: a.type_name }, { key: 'u', label: 'Unit', children: a.unit || '-' }, { key: 's', label: 'Service', children: a.service || '-' },
        { key: 'm', label: 'Material', children: a.material || '-' }, { key: 'p', label: 'Design', children: `${fmt(a.design_pressure_bar, ' bar')} / ${fmt(a.design_temp_c, ' °C')}` },
        { key: 'th', label: 'Thickness', children: `nominal ${fmt(a.nominal_thk_mm, ' mm')}, minimum ${fmt(a.min_thk_mm, ' mm')}` },
        { key: 'i', label: 'Interval', children: fmt(a.inspect_every_months, ' months') }, { key: 'l', label: 'Last inspected', children: fmt(a.last_inspected) },
        { key: 'd', label: 'Next due', children: <span>{fmt(a.due)}{a.ut_due && a.due === a.ut_due ? <Text type="secondary"> (set by remaining life)</Text> : null}</span> },
      ]} />
      <Tabs items={[
        { key: 'r', label: `Thickness (${a.cml_count} CMLs)`, children: <Readings a={a} canManage={d.can_manage} onChanged={changed} /> },
        { key: 'i', label: `Inspections (${a.inspections.length})`, children: <Inspections a={a} meta={meta} canManage={d.can_manage} onChanged={changed} /> },
        { key: 'd', label: `Deferrals (${a.deferrals.length})`, children: <Deferrals a={a} me={d.me} canManage={d.can_manage} onChanged={changed} /> },
      ]} />
      <Modal open={editing} onCancel={() => setEditing(false)} onOk={saveEdit} title={`Edit ${a.tag}`} width={760} destroyOnClose><AssetForm form={form} types={meta.types || []} /></Modal>
      {capa && <RaiseCapa asset={a} onClose={() => setCapa(false)} />}
    </Drawer>
  );
};

export const AssetIntegrity = () => {
  const [d, setD] = useState(null);
  const [lvl, setLvl] = useState('all');
  const [unit, setUnit] = useState(null);
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(null);
  const [adding, setAdding] = useState(false);
  const [form] = Form.useForm();
  const load = useCallback(() => apiGet('/og/integrity').then(setD).catch((e) => { message.error(err(e)); setD({ data: [], stats: {}, units: [], shortest_life: [], types: [] }); }), []);
  useEffect(() => { load(); }, [load]);
  const rows = useMemo(() => (d?.data || []).filter((r) => (lvl === 'all' || r.level === lvl) && (!unit || (r.unit || 'No unit') === unit)
    && `${r.tag} ${r.name} ${r.service || ''}`.toLowerCase().includes(q.trim().toLowerCase())), [d, lvl, unit, q]);
  const add = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    try { await apiPost('/og/integrity', { ...v, last_inspected: d10(v.last_inspected) }); message.success('Added to the register'); setAdding(false); form.resetFields(); load(); } catch (e) { message.error(err(e)); }
  };
  if (!d) return <Card loading style={{ borderRadius: 16 }} />;
  const s = d.stats || {};
  return (
    <Card style={{ borderRadius: 16 }}>
      <Paragraph>Static equipment and safety-critical elements by unit. Thickness readings give the corrosion rate and the remaining life; inspections and approved deferrals set the next due date. Red means act now.</Paragraph>
      <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
        {[['Equipment', s.assets], ['Safety-critical in date', s.sce_compliance_pct === null || s.sce_compliance_pct === undefined ? 'no data' : `${s.sce_compliance_pct}%`],
          ['Inspections overdue', s.overdue, s.overdue ? '#cf1322' : undefined], ['Below minimum thickness', s.below_tmin, s.below_tmin ? '#cf1322' : undefined],
          ['Remaining life under 2 years', s.rl_short, s.rl_short ? '#cf1322' : undefined], ['Deferrals waiting', s.deferrals_waiting, s.deferrals_waiting ? '#d48806' : undefined]]
          .map(([t, v, c]) => <Col xs={12} md={8} xl={4} key={t}><Card size="small" style={{ borderRadius: 12 }}><Statistic title={t} value={v ?? 0} valueStyle={{ color: c }} /></Card></Col>)}
      </Row>
      <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
        <Col xs={24} lg={12}>
          <Card size="small" title="By unit" style={{ borderRadius: 12, height: '100%' }}>
            {d.units.length ? <Space wrap>{d.units.map((u) => (
              <Tag key={u.unit} style={{ cursor: 'pointer', padding: '4px 8px' }} color={u.red ? 'red' : u.amber ? 'orange' : 'green'} onClick={() => setUnit(unit === u.unit ? null : u.unit)}>
                {u.unit}: {u.total} items{u.red ? `, ${u.red} red` : ''}{u.amber ? `, ${u.amber} amber` : ''}
              </Tag>))}</Space> : <Text type="secondary">No equipment yet</Text>}
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card size="small" title="Shortest remaining life" style={{ borderRadius: 12, height: '100%' }}>
            {d.shortest_life.length ? d.shortest_life.map((x) => (
              <div key={x.id} style={{ cursor: 'pointer' }} onClick={() => setOpen(x.id)}>
                <Tag color={x.remaining_life_y < 2 ? 'red' : x.remaining_life_y < 5 ? 'orange' : 'green'}>{x.remaining_life_y} y</Tag><Text strong>{x.tag}</Text> {x.name} <Text type="secondary">({x.cml}, {x.rate} mm/y)</Text>
              </div>)) : <Text type="secondary">Add thickness readings and minimum thickness to see remaining life.</Text>}
          </Card>
        </Col>
      </Row>
      <Space wrap style={{ marginBottom: 12 }}>
        {d.can_manage && <Button type="primary" icon={<PlusOutlined />} onClick={() => setAdding(true)}>Add equipment</Button>}
        <Segmented value={lvl} onChange={setLvl} options={[{ value: 'all', label: 'All' }, { value: 'red', label: 'Red' }, { value: 'amber', label: 'Amber' }, { value: 'green', label: 'Green' }]} />
        {unit && <Tag closable onClose={() => setUnit(null)}>Unit: {unit}</Tag>}
        <Input.Search allowClear placeholder="Search tag or name" value={q} onChange={(e) => setQ(e.target.value)} style={{ width: 220 }} />
        <Button icon={<ReloadOutlined />} onClick={load}>Refresh</Button>
      </Space>
      <Table rowKey="id" size="small" dataSource={rows} pagination={{ pageSize: 20, showSizeChanger: false }} scroll={{ x: 900 }}
        locale={{ emptyText: <Empty description="No equipment in the register yet" /> }} onRow={(r) => ({ onClick: () => setOpen(r.id), style: { cursor: 'pointer' } })}
        columns={[
          { title: 'Tag', dataIndex: 'tag', render: (v, r) => <span><Text strong>{v}</Text>{r.sce && <Tag color="blue" style={{ marginLeft: 6 }}>SCE</Tag>}</span> },
          { title: 'Name', dataIndex: 'name' }, { title: 'Unit', dataIndex: 'unit', render: (v) => v || '-' }, { title: 'Type', dataIndex: 'type_name' },
          { title: 'State', render: (_, r) => <div><Tag color={LVL[r.level]}>{STATE[r.state]}</Tag>{r.reasons[0] && <div><Text type="secondary" style={{ fontSize: 12 }}>{r.reasons[0]}</Text></div>}</div> },
          { title: 'Next due', dataIndex: 'due', render: (v) => fmt(v) },
          { title: 'Remaining life', render: (_, r) => (r.worst_cml?.remaining_life_y != null ? `${r.worst_cml.remaining_life_y} y (${r.worst_cml.cml})` : '-') },
        ]} />
      <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 8 }}>{d.method}</Paragraph>
      <Modal open={adding} onCancel={() => setAdding(false)} onOk={add} okText="Add" title="Add equipment to the register" width={760} destroyOnClose><AssetForm form={form} types={d.types || []} /></Modal>
      {open && <AssetDrawer id={open} meta={d} onClose={() => setOpen(null)} onChanged={load} />}
    </Card>
  );
};
