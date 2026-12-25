// Equipment maintenance: service plans (days / hours), hour meter, service log, company due list.
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Card, Checkbox, DatePicker, Empty, Form, Input, InputNumber, Modal, Popconfirm, Select, Space, Switch, Table, Tag, Typography, message } from 'antd';
import { DashboardOutlined, DeleteOutlined, PlusOutlined, ToolOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import equipmentService, { eqErr } from '../../services/equipmentRegisterService';

const { Text } = Typography;
const d = (x) => (x ? dayjs(x).format('D MMM YYYY') : '-');
const h = (x) => (x === null || x === undefined ? '-' : `${Number(x).toLocaleString()} h`);
const every = (p) => [p.every_days && `${p.every_days} day(s)`, p.every_hours && `${p.every_hours} h`].filter(Boolean).join(' or ');
const dueTag = (p) => (p.overdue ? <Tag color={p.critical ? 'red' : 'orange'}>{p.critical ? 'Overdue: do not use' : 'Overdue'}</Tag> : p.soon ? <Tag color="gold">Due soon</Tag> : <Tag color="green">OK</Tag>);
const dueText = (p) => [p.due_on && d(p.due_on), p.due_hours !== null && p.due_hours !== undefined && `at ${h(p.due_hours)}`].filter(Boolean).join(' / ') || (p.every_days ? 'Not done yet' : 'Record the hours it was last done');

export const MaintenanceCard = ({ id, canManage, onChanged }) => {
  const [m, setM] = useState(null);
  const [plan, setPlan] = useState(undefined);   // undefined closed, null new, object edit
  const [done, setDone] = useState(null);        // {plan_id}
  const [meterOpen, setMeterOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [pf] = Form.useForm(); const [df] = Form.useForm(); const [mf] = Form.useForm();
  const load = useCallback(() => { equipmentService.maintenance(id).then((r) => setM(r.data)).catch((x) => message.error(eqErr(x))); }, [id]);
  useEffect(() => { load(); }, [load]);
  const after = (r) => { setM(r.data); onChanged && onChanged(); };
  const run = async (fn, ok) => {
    setBusy(true);
    try { after(await fn()); message.success(ok); return true; } catch (x) { message.error(eqErr(x)); return false; } finally { setBusy(false); }
  };
  useEffect(() => {
    if (plan === undefined) return;
    pf.setFieldsValue(plan ? { ...plan, last_done_on: plan.last_done_on ? dayjs(plan.last_done_on) : null } : { task: '', every_days: null, every_hours: null, critical: false, last_done_on: null, last_done_hours: null });
  }, [plan, pf]);
  const savePlan = async () => {
    const v = await pf.validateFields();
    const body = { ...v, last_done_on: v.last_done_on ? v.last_done_on.format('YYYY-MM-DD') : null };
    if (await run(() => (plan ? equipmentService.savePlan(id, plan.id, body) : equipmentService.addPlan(id, body)), 'Service plan saved')) setPlan(undefined);
  };
  const saveDone = async () => {
    const v = await df.validateFields();
    const body = { ...v, done_on: v.done_on ? v.done_on.format('YYYY-MM-DD') : null };
    if (await run(() => equipmentService.serviceDone(id, body), 'Service recorded')) setDone(null);
  };
  const saveMeter = async () => {
    const v = await mf.validateFields();
    if (await run(() => equipmentService.meter(id, v.hours, v.replaced), 'Hour meter saved')) setMeterOpen(false);
  };
  if (!m) return <Card size="small" title="Maintenance" loading style={{ marginTop: 12, borderRadius: 12 }} />;
  const over = m.plans.filter((p) => p.overdue);
  return (
    <Card size="small" title={<span><ToolOutlined /> Maintenance</span>} style={{ marginTop: 12, borderRadius: 12 }}
      extra={<Space wrap>
        <Button size="small" icon={<DashboardOutlined />} onClick={() => { mf.setFieldsValue({ hours: m.meter?.hours ?? null, replaced: false }); setMeterOpen(true); }}>Hour meter{m.meter ? `: ${h(m.meter.hours)}` : ''}</Button>
        {canManage && <Button size="small" onClick={() => { df.resetFields(); df.setFieldsValue({ plan_id: over[0]?.id ?? m.plans[0]?.id ?? null, done_on: dayjs(), hours: m.meter?.hours ?? null }); setDone({}); }}>Record service</Button>}
        {canManage && <Button size="small" type="primary" icon={<PlusOutlined />} onClick={() => setPlan(null)}>Service plan</Button>}
      </Space>}>
      {over.length > 0 && <Alert type={over.some((p) => p.critical) ? 'error' : 'warning'} showIcon style={{ marginBottom: 8 }}
        message={over.map((p) => `${p.task}: ${p.reason || 'overdue'}`).join(' · ')}
        description={over.some((p) => p.critical) ? 'A critical service is overdue, so the tag says do not use until it is done.' : 'The tag warns that a service is overdue.'} />}
      {m.meter && <Text type="secondary" style={{ fontSize: 12 }}>Meter read {d(m.meter.read_on)}</Text>}
      {!m.plans.length ? <Empty description={canManage ? 'No service plans. Add one, e.g. "250-hour service" or "Annual brake test".' : 'No service plans yet.'} /> : (
        <Table rowKey="id" size="small" pagination={false} dataSource={m.plans} scroll={{ x: 560 }} style={{ marginTop: 6 }} columns={[
          { title: 'Service', dataIndex: 'task', render: (v, p) => <div><Text strong>{v}</Text>{p.critical && <Tag color="red" style={{ marginLeft: 6 }}>critical</Tag>}<div><Text type="secondary" style={{ fontSize: 12 }}>every {every(p)}</Text></div></div> },
          { title: 'Last done', render: (_, p) => <span>{d(p.last_done_on)}{p.last_done_hours !== null && p.last_done_hours !== undefined ? ` · ${h(p.last_done_hours)}` : ''}</span> },
          { title: 'Next due', render: (_, p) => dueText(p) },
          { title: 'State', width: 140, render: (_, p) => dueTag(p) },
          ...(canManage ? [{ title: '', width: 120, render: (_, p) => <Space size={4}>
            <Button size="small" type="link" onClick={() => setPlan(p)}>Edit</Button>
            <Popconfirm title="Remove this service plan?" onConfirm={() => run(() => equipmentService.removePlan(id, p.id), 'Removed')}><Button size="small" type="text" danger icon={<DeleteOutlined />} aria-label={`Remove ${p.task}`} /></Popconfirm>
          </Space> }] : []),
        ]} />
      )}
      {m.log.length > 0 && <>
        <div style={{ margin: '12px 0 4px', display: 'flex', justifyContent: 'space-between' }}><Text strong>Service log</Text>{m.total_cost > 0 && <Text type="secondary">Total cost {m.total_cost.toLocaleString()}</Text>}</div>
        <Table rowKey="id" size="small" pagination={{ pageSize: 8, hideOnSinglePage: true }} dataSource={m.log} scroll={{ x: 560 }} columns={[
          { title: 'Date', width: 110, render: (_, x) => d(x.done_on) },
          { title: 'Work done', render: (_, x) => <div>{x.plan && <Tag>{x.plan}</Tag>}{x.work_done}{x.parts && <div><Text type="secondary" style={{ fontSize: 12 }}>Parts: {x.parts}</Text></div>}</div> },
          { title: 'Hours', width: 90, render: (_, x) => h(x.hours) },
          { title: 'By', width: 120, dataIndex: 'done_by', render: (v) => v || '-' },
          { title: 'Cost', width: 90, render: (_, x) => (x.cost !== null && x.cost !== undefined ? x.cost.toLocaleString() : '-') },
        ]} />
      </>}
      <Modal open={plan !== undefined} title={plan ? `Edit ${plan.task}` : 'Add a service plan'} onCancel={() => setPlan(undefined)} onOk={savePlan} okText="Save" confirmLoading={busy} destroyOnClose>
        <Form form={pf} layout="vertical">
          <Form.Item name="task" label="Service" rules={[{ required: true, message: 'Name the service' }]}><Input maxLength={160} placeholder="250-hour service, brake test, LOLER exam..." /></Form.Item>
          <Space wrap>
            <Form.Item name="every_days" label="Every (days)"><InputNumber min={1} max={3650} placeholder="e.g. 90" /></Form.Item>
            <Form.Item name="every_hours" label="Every (hours run)"><InputNumber min={1} max={100000} placeholder="e.g. 250" /></Form.Item>
          </Space>
          <Text type="secondary" style={{ display: 'block', marginTop: -12, marginBottom: 12, fontSize: 12 }}>Give days, hours, or both: whichever comes first.</Text>
          <Space wrap>
            <Form.Item name="last_done_on" label="Last done on"><DatePicker format="D MMM YYYY" disabledDate={(x) => x && x > dayjs().endOf('day')} /></Form.Item>
            <Form.Item name="last_done_hours" label="Last done at (hours)"><InputNumber min={0} /></Form.Item>
          </Space>
          <Form.Item name="critical" valuePropName="checked" label="Critical" extra="When overdue the tag says DO NOT USE until the service is done (brakes, lifting gear, safety devices).">
            <Switch />
          </Form.Item>
        </Form>
      </Modal>
      <Modal open={!!done} title="Record a service" onCancel={() => setDone(null)} onOk={saveDone} okText="Save" confirmLoading={busy} destroyOnClose>
        <Form form={df} layout="vertical">
          <Form.Item name="plan_id" label="Which service plan"><Select allowClear placeholder="Not on a plan (repair)" options={m.plans.map((p) => ({ value: p.id, label: p.task }))} /></Form.Item>
          <Form.Item name="work_done" label="Work done" rules={[{ required: true, message: 'Describe the work done' }]}><Input.TextArea maxLength={4000} autoSize={{ minRows: 2, maxRows: 5 }} /></Form.Item>
          <Space wrap>
            <Form.Item name="done_on" label="Date"><DatePicker format="D MMM YYYY" disabledDate={(x) => x && x > dayjs().endOf('day')} /></Form.Item>
            <Form.Item name="hours" label="Hour meter"><InputNumber min={0} /></Form.Item>
            <Form.Item name="cost" label="Cost"><InputNumber min={0} /></Form.Item>
          </Space>
          <Form.Item name="parts" label="Parts used"><Input maxLength={2000} /></Form.Item>
          <Form.Item name="done_by" label="Done by"><Input maxLength={120} placeholder="Fitter or service company" /></Form.Item>
        </Form>
      </Modal>
      <Modal open={meterOpen} title="Hour meter reading" onCancel={() => setMeterOpen(false)} onOk={saveMeter} okText="Save" confirmLoading={busy} destroyOnClose>
        <Form form={mf} layout="vertical">
          <Form.Item name="hours" label="Hours on the meter now" rules={[{ required: true, message: 'Give the reading' }]}><InputNumber min={0} style={{ width: 200 }} /></Form.Item>
          <Form.Item name="replaced" valuePropName="checked"><Checkbox>The meter was replaced (reading starts again)</Checkbox></Form.Item>
        </Form>
      </Modal>
    </Card>
  );
};

export const ServiceDueList = ({ refreshKey, onOpen }) => {
  const [due, setDue] = useState(null);
  useEffect(() => { equipmentService.serviceDue().then(setDue).catch(() => setDue(null)); }, [refreshKey]);
  if (!due || !due.data?.length) return null;
  return (
    <Card size="small" style={{ borderRadius: 12, marginBottom: 12 }} title={<span><ToolOutlined /> Service due: {due.overdue} overdue, {due.soon} soon</span>}>
      <Table rowKey={(r) => `${r.equipment_id}-${r.task}`} size="small" pagination={{ pageSize: 5, hideOnSinglePage: true }} dataSource={due.data} scroll={{ x: 620 }}
        onRow={(r) => ({ onClick: () => onOpen(r.equipment_id), style: { cursor: 'pointer' } })} columns={[
          { title: 'Tag', dataIndex: 'tag_no', width: 90, render: (v) => <Text strong>{v}</Text> },
          { title: 'Equipment', dataIndex: 'name', render: (v, r) => <div>{v}{r.location && <div><Text type="secondary" style={{ fontSize: 12 }}>{r.location}</Text></div>}</div> },
          { title: 'Service', dataIndex: 'task' },
          { title: 'Due', render: (_, r) => dueText(r) },
          { title: 'State', width: 150, render: (_, r) => dueTag(r) },
        ]} />
    </Card>
  );
};
