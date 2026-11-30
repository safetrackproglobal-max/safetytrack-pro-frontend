// Emergency response plans per site: procedures, contacts, assembly points, first aiders / fire wardens per shift with
// coverage checks, drills with evacuation time and head count (problems become CAPA actions), and a QR card for the site.
// Data: /api/emergency-plans*.
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Card, Col, DatePicker, Drawer, Empty, Form, Input, InputNumber, List, Modal, Popconfirm, QRCode, Row, Select, Skeleton, Space, Table, Tabs, Tag, Typography, message } from 'antd';
import { AlertOutlined, MinusCircleOutlined, PlusOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { apiDelete, apiGet, apiPost, apiPut } from '../../services/api';
import { errData, errText, FlagAlerts, fmt, OwnerDue, ownerDuePayload, PageHead, page } from './common';

const { Text, Paragraph, Title } = Typography;

const ListField = ({ name, label, children, add }) => (
  <Form.List name={name}>
    {(fields, { add: doAdd, remove }) => (
      <>
        <Text strong>{label}</Text>
        {fields.map((f) => (
          <Space key={f.key} align="baseline" wrap style={{ display: 'flex', marginTop: 6 }}>
            {children(f)}
            <MinusCircleOutlined onClick={() => remove(f.name)} aria-label="Remove" />
          </Space>
        ))}
        <Button type="dashed" size="small" icon={<PlusOutlined />} onClick={() => doAdd(add)} style={{ display: 'block', margin: '6px 0 14px' }}>Add</Button>
      </>
    )}
  </Form.List>
);

const PlanDrawer = ({ open, plan, templates, onClose, onSaved }) => {
  const [form] = Form.useForm();
  useEffect(() => {
    if (!open) return;
    form.resetFields();
    const p = plan || { workers_on_site: 0, first_aider_ratio: 50, warden_ratio: 50, review_months: 12, drill_months: 6, target_evac_min: 5 };
    form.setFieldsValue({
      ...p, last_reviewed: p.last_reviewed ? dayjs(p.last_reviewed) : null,
      assembly_points: (p.assembly_points || []).map((x) => ({ v: x })),
      responders: (p.responders || []).map((r) => ({ ...r, valid_until: r.valid_until ? dayjs(r.valid_until) : null })),
      scenarios: (p.scenarios || []).map((s) => ({ ...s, steps: s.steps.join('\n') })),
    });
  }, [open, plan, form]);
  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    const body = {
      ...v, last_reviewed: v.last_reviewed ? v.last_reviewed.format('YYYY-MM-DD') : null,
      assembly_points: (v.assembly_points || []).map((x) => x?.v).filter(Boolean),
      responders: (v.responders || []).map((r) => ({ ...r, valid_until: r?.valid_until ? r.valid_until.format('YYYY-MM-DD') : null })),
      scenarios: (v.scenarios || []).map((s) => ({ ...s, steps: String(s?.steps || '').split('\n').map((x) => x.trim()).filter(Boolean) })),
    };
    try { plan ? await apiPut(`/emergency-plans/${plan.id}`, body) : await apiPost('/emergency-plans', body); message.success('Plan saved'); onSaved(); } catch (e) { message.error(errText(e)); }
  };
  const addScenario = (key) => {
    const t = templates.find((x) => x.key === key);
    if (!t) return;
    const cur = form.getFieldValue('scenarios') || [];
    if (cur.some((s) => s?.key === key)) return;
    form.setFieldsValue({ scenarios: [...cur, { key, title: t.title, steps: t.steps.join('\n') }] });
  };
  return (
    <Drawer open={open} onClose={onClose} width={Math.min(820, window.innerWidth)} title={plan ? plan.site : 'New emergency plan'} extra={<Button type="primary" onClick={save}>Save</Button>} destroyOnClose>
      <Form form={form} layout="vertical">
        <Space wrap>
          <Form.Item name="site" label="Site" rules={[{ required: true }]}><Input style={{ width: 240 }} /></Form.Item>
          <Form.Item name="address" label="Address / directions for responders"><Input style={{ width: 360 }} /></Form.Item>
        </Space>
        <Space wrap>
          <Form.Item name="workers_on_site" label="Workers on the biggest shift"><InputNumber min={0} /></Form.Item>
          <Form.Item name="first_aider_ratio" label="Workers per first aider" extra="From your first-aid needs assessment"><InputNumber min={1} /></Form.Item>
          <Form.Item name="warden_ratio" label="Workers per fire warden"><InputNumber min={1} /></Form.Item>
        </Space>
        <Space wrap>
          <Form.Item name="drill_months" label="Drill every (months)"><InputNumber min={1} max={36} /></Form.Item>
          <Form.Item name="target_evac_min" label="Target evacuation (min)"><InputNumber min={0.5} step={0.5} /></Form.Item>
          <Form.Item name="review_months" label="Review every (months)"><InputNumber min={1} max={60} /></Form.Item>
          <Form.Item name="last_reviewed" label="Last reviewed"><DatePicker /></Form.Item>
        </Space>
        <ListField name="assembly_points" label="Assembly points" add={{}}>{(f) => <Form.Item name={[f.name, 'v']} noStyle><Input placeholder="Car park B, by the gate" style={{ width: 360 }} /></Form.Item>}</ListField>
        <ListField name="contacts" label="Emergency contacts" add={{}}>{(f) => <>
          <Form.Item name={[f.name, 'role']} noStyle><Input placeholder="Fire / Ambulance / Site manager" style={{ width: 200 }} /></Form.Item>
          <Form.Item name={[f.name, 'name']} noStyle><Input placeholder="Name" style={{ width: 160 }} /></Form.Item>
          <Form.Item name={[f.name, 'phone']} noStyle rules={[{ required: true, message: 'Phone' }]}><Input placeholder="Phone" style={{ width: 140 }} /></Form.Item></>}</ListField>
        <ListField name="responders" label="First aiders and fire wardens" add={{ role: 'first_aider' }}>{(f) => <>
          <Form.Item name={[f.name, 'name']} noStyle><Input placeholder="Name" style={{ width: 160 }} /></Form.Item>
          <Form.Item name={[f.name, 'role']} noStyle><Select style={{ width: 140 }} options={[{ value: 'first_aider', label: 'First aider' }, { value: 'fire_warden', label: 'Fire warden' }]} /></Form.Item>
          <Form.Item name={[f.name, 'shift']} noStyle><Input placeholder="Shift (Day / Night)" style={{ width: 130 }} /></Form.Item>
          <Form.Item name={[f.name, 'valid_until']} noStyle><DatePicker placeholder="Certificate valid until" /></Form.Item></>}</ListField>
        <Space wrap style={{ marginBottom: 8 }}><Text strong>Procedures</Text>
          <Select placeholder="Add a standard procedure" style={{ width: 280 }} value={null} onChange={addScenario} options={templates.map((t) => ({ value: t.key, label: t.title }))} /></Space>
        <Form.List name="scenarios">
          {(fields, { remove }) => fields.map((f) => (
            <Card key={f.key} size="small" style={{ marginBottom: 8 }} extra={<MinusCircleOutlined onClick={() => remove(f.name)} />}
              title={<Form.Item name={[f.name, 'title']} noStyle><Input bordered={false} style={{ fontWeight: 600 }} /></Form.Item>}>
              <Form.Item name={[f.name, 'key']} hidden><Input /></Form.Item>
              <Form.Item name={[f.name, 'steps']} noStyle><Input.TextArea rows={4} placeholder="One step per line" /></Form.Item>
            </Card>))}
        </Form.List>
      </Form>
    </Drawer>
  );
};

const DrillModal = ({ plan, people, onClose, onSaved }) => {
  const [form] = Form.useForm();
  const [needOwner, setNeedOwner] = useState('');
  useEffect(() => { if (plan) { form.resetFields(); setNeedOwner(''); form.setFieldsValue({ held_on: dayjs(), scenario: 'fire' }); } }, [plan, form]);
  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    try {
      await apiPost(`/emergency-plans/${plan.id}/drills`, { ...v, held_on: v.held_on.format('YYYY-MM-DD'), ...(needOwner ? ownerDuePayload(v) : {}) });
      message.success(needOwner ? 'Drill saved and an action raised' : 'Drill saved'); onSaved();
    } catch (e) { const x = errData(e); if (x.needs_action) setNeedOwner(x.error); else message.error(errText(e)); }
  };
  return (
    <Modal open={!!plan} onCancel={onClose} onOk={save} okText="Save drill" title={plan ? `Drill at ${plan.site}` : ''} destroyOnClose>
      <Form form={form} layout="vertical">
        <Space wrap>
          <Form.Item name="held_on" label="Date"><DatePicker disabledDate={(d) => d && d.isAfter(dayjs(), 'day')} /></Form.Item>
          <Form.Item name="scenario" label="Scenario"><Input style={{ width: 160 }} /></Form.Item>
          <Form.Item name="evac_minutes" label="Evacuation time (min)"><InputNumber min={0} step={0.5} /></Form.Item>
        </Space>
        <Space wrap>
          <Form.Item name="people_present" label="People on site"><InputNumber min={0} /></Form.Item>
          <Form.Item name="people_accounted" label="Accounted for at the assembly point"><InputNumber min={0} /></Form.Item>
        </Space>
        <Form.Item name="issues" label="What went wrong or could be better"><Input.TextArea rows={3} /></Form.Item>
        {needOwner && <><Alert type="error" showIcon message={needOwner} style={{ marginBottom: 8 }} /><OwnerDue people={people} /></>}
      </Form>
    </Modal>
  );
};

export default function EmergencyPlansPage() {
  const [d, setD] = useState(null);
  const [edit, setEdit] = useState({ open: false, plan: null });
  const [drill, setDrill] = useState(null);
  const [qr, setQr] = useState(null);
  const load = useCallback(async () => { try { setD(await apiGet('/emergency-plans')); } catch (e) { message.error(errText(e)); setD({ data: [], templates: [] }); } }, []);
  useEffect(() => { load(); }, [load]);
  if (!d) return <div style={page}><Skeleton active /></div>;
  return (
    <div style={page}>
      <PageHead icon={<AlertOutlined />} title="Emergency response plans" text="One plan per site: what to do, who responds on each shift, and drills that prove it works."
        extra={d.can_manage && <Button type="primary" icon={<PlusOutlined />} onClick={() => setEdit({ open: true, plan: null })}>New plan</Button>} />
      {d.data.length === 0 ? <Empty description="No emergency plans yet" /> : (
        <Tabs items={d.data.map((p) => ({ key: String(p.id), label: <span>{p.site} {p.flags.some((f) => f.level === 'critical') && <Tag color="red">!</Tag>}</span>, children: (
          <div>
            <FlagAlerts flags={p.flags} />
            {d.can_manage && <Space wrap style={{ marginBottom: 12 }}>
              <Button onClick={() => setEdit({ open: true, plan: p })}>Edit plan</Button>
              <Button type="primary" onClick={() => setDrill(p)}>Record a drill</Button>
              <Button onClick={() => setQr(p)}>QR card for the site</Button>
              <Popconfirm title="Delete this plan and its drills?" onConfirm={async () => { await apiDelete(`/emergency-plans/${p.id}`).catch((e) => message.error(errText(e))); load(); }}><Button danger>Delete</Button></Popconfirm>
            </Space>}
            <Row gutter={[12, 12]}>
              <Col xs={24} md={8}>
                <Card size="small" title="Assembly points">{p.assembly_points.map((a) => <div key={a}>📍 {a}</div>)}</Card>
                <Card size="small" title="Contacts" style={{ marginTop: 12 }}>{p.contacts.map((c, i) => <div key={i}><Text strong>{c.role}</Text> {c.name} <a href={`tel:${c.phone}`}>{c.phone}</a></div>)}</Card>
                <Card size="small" title={`Responders (${p.workers_on_site} on biggest shift)`} style={{ marginTop: 12 }}>
                  {p.responders.map((r, i) => <div key={i}>{r.name} · {r.role === 'first_aider' ? 'First aider' : 'Fire warden'}{r.shift ? ` · ${r.shift}` : ''}{r.valid_until ? ` · until ${fmt(r.valid_until)}` : ''}</div>)}
                </Card>
              </Col>
              <Col xs={24} md={16}>
                <Card size="small" title="Procedures">
                  <List dataSource={p.scenarios} renderItem={(s) => <List.Item><div><Title level={5} style={{ margin: 0 }}>{s.title}</Title><ol style={{ margin: '4px 0 0', paddingLeft: 20 }}>{s.steps.map((x, i) => <li key={i}>{x}</li>)}</ol></div></List.Item>} />
                </Card>
                <Card size="small" title="Drills" style={{ marginTop: 12 }}>
                  <Table rowKey="id" size="small" dataSource={p.drills} pagination={false} scroll={{ x: 600 }} columns={[
                    { title: 'Date', dataIndex: 'held_on', render: fmt }, { title: 'Scenario', dataIndex: 'scenario' },
                    { title: 'Time', dataIndex: 'evac_minutes', render: (m) => (m == null ? '' : <Tag color={m > p.target_evac_min ? 'orange' : 'green'}>{m} min</Tag>) },
                    { title: 'Head count', render: (_, x) => (x.people_present == null ? '' : <Tag color={x.people_accounted < x.people_present ? 'red' : 'green'}>{x.people_accounted}/{x.people_present}</Tag>) },
                    { title: 'Issues', dataIndex: 'issues' }, { title: 'Action', dataIndex: 'capa_id', render: (c) => (c ? `CAPA #${c}` : '') },
                  ]} />
                </Card>
              </Col>
            </Row>
          </div>) }))} />
      )}
      <PlanDrawer open={edit.open} plan={edit.plan} templates={d.templates} onClose={() => setEdit({ open: false })} onSaved={() => { setEdit({ open: false }); load(); }} />
      <DrillModal plan={drill} people={d.people} onClose={() => setDrill(null)} onSaved={() => { setDrill(null); load(); }} />
      <Modal open={!!qr} onCancel={() => setQr(null)} footer={<Button onClick={() => window.print()}>Print</Button>} title="Site emergency card">
        {qr && <div style={{ textAlign: 'center' }}>
          <Title level={4}>{qr.site}: in an emergency, scan</Title>
          <div style={{ display: 'flex', justifyContent: 'center' }}><QRCode value={`${window.location.origin}/emergency/${qr.public_token}`} size={220} /></div>
          <Paragraph type="secondary" style={{ marginTop: 8 }}>Opens the procedures, assembly points and contacts on any phone, without a login. Contact names and numbers on the plan are shown publicly.</Paragraph>
        </div>}
      </Modal>
    </div>
  );
}
