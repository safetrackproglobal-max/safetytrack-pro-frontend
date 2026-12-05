// Construction: temporary works control (BS 5975). Register by category, design and independent check, permit to load
// after a pre-load inspection, concrete results and permit to strike, change control. Data: /api/cn/temp-works.
import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert, Button, Card, Col, DatePicker, Descriptions, Drawer, Empty, Form, Input, InputNumber, Modal, Radio, Row, Select, Space, Statistic, Steps, Table, Tag, Timeline, Typography, message,
} from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { apiGet, apiPost } from '../../../../services/api';

const { Text, Paragraph } = Typography;
const err = (e) => e?.data?.error || e?.response?.data?.error || e?.message || 'Something went wrong';
const STEPS = ['proposed', 'designed', 'checked', 'loaded', 'struck', 'removed'];
const ST = { proposed: ['default', 'Proposed'], designed: ['gold', 'Waiting for check'], checked: ['blue', 'Checked: waiting for permit to load'],
  loaded: ['orange', 'Loaded (permit to load)'], struck: ['green', 'Struck'], removed: ['default', 'Removed'], cancelled: ['default', 'Cancelled'] };
const d10 = (d) => (d ? d.format('YYYY-MM-DD') : null);

const ActionForm = ({ t, meta, onDone }) => {
  const [form] = Form.useForm();
  const [busy, setBusy] = useState(false);
  const run = async (action, extra = {}) => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    setBusy(true);
    try {
      const body = { action, ...v, ...extra };
      ['pour_on', 'on'].forEach((k) => { if (body[k]) body[k] = d10(body[k]); });
      await apiPost(`/cn/temp-works/${t.id}`, body); message.success('Saved'); form.resetFields(); onDone();
    } catch (e) { message.error(err(e)); } finally { setBusy(false); }
  };
  if (t.status === 'proposed' || t.status === 'designed') {
    return (
      <Form form={form} layout="vertical" initialValues={{ designer: t.designer, designer_org: t.designer_org, design_ref: t.design_ref, required_mpa: t.required_mpa, min_age_days: t.min_age_days }}>
        {t.status === 'proposed' ? (
          <Row gutter={10}>
            <Col xs={24} md={8}><Form.Item name="designer" label="Designer" rules={[{ required: true }]}><Input maxLength={160} /></Form.Item></Col>
            <Col xs={24} md={8}><Form.Item name="designer_org" label="Designer's organisation"><Input maxLength={160} /></Form.Item></Col>
            <Col xs={24} md={8}><Form.Item name="design_ref" label="Drawing / calculation ref" rules={[{ required: true }]}><Input maxLength={160} /></Form.Item></Col>
            <Col xs={12} md={8}><Form.Item name="required_mpa" label="Strike at (MPa)" extra="Concrete strength from the design"><InputNumber min={1} max={100} style={{ width: '100%' }} /></Form.Item></Col>
            <Col xs={12} md={8}><Form.Item name="min_age_days" label="and not before (days)"><InputNumber min={0} max={60} style={{ width: '100%' }} /></Form.Item></Col>
            <Col xs={24}><Button type="primary" loading={busy} onClick={() => run('design')}>Record the design</Button></Col>
          </Row>
        ) : (
          <Row gutter={10}>
            <Col xs={24}><Alert type="info" showIcon style={{ marginBottom: 8 }} message={meta.categories[t.category]} /></Col>
            <Col xs={24} md={8}><Form.Item name="checker" label="Checked by" rules={[{ required: true }]}><Input maxLength={160} /></Form.Item></Col>
            <Col xs={24} md={8}><Form.Item name="checker_org" label="Checker's organisation"><Input maxLength={160} /></Form.Item></Col>
            <Col xs={24} md={8}><Form.Item name="check_ref" label="Check certificate ref"><Input maxLength={160} /></Form.Item></Col>
            <Col xs={24}><Button type="primary" loading={busy} onClick={() => run('check')}>Record the design check</Button></Col>
          </Row>
        )}
      </Form>
    );
  }
  if (t.status === 'checked') {
    return (
      <Form form={form} layout="vertical">
        <Text strong>Pre-load inspection: every item must be confirmed</Text>
        {meta.preload_items.map((p) => (
          <Form.Item key={p.key} name={['answers', p.key]} label={p.text} rules={[{ required: true, message: 'Answer' }]} style={{ marginBottom: 6 }}>
            <Radio.Group options={[{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No' }]} />
          </Form.Item>
        ))}
        <Row gutter={10}>
          <Col xs={24} md={8}><Form.Item name="erected_by" label="Erected by (gang / supervisor)"><Input maxLength={160} /></Form.Item></Col>
          <Col xs={12} md={8}><Form.Item name="pour_on" label="Concrete pour date"><DatePicker style={{ width: '100%' }} /></Form.Item></Col>
          <Col xs={12} md={8}><Form.Item name="signed_name" label="Your name (signs the permit)" rules={[{ required: true }]}><Input maxLength={120} /></Form.Item></Col>
        </Row>
        <Button type="primary" danger loading={busy} onClick={() => run('load')}>Issue permit to load</Button>
      </Form>
    );
  }
  if (t.status === 'loaded') {
    return (
      <div>
        <Card size="small" title="Concrete results" style={{ borderRadius: 10, marginBottom: 8 }}>
          <Form form={form} layout="inline">
            <Form.Item name="on" rules={[{ required: true }]}><DatePicker placeholder="Test date" disabledDate={(x) => x && x > dayjs()} /></Form.Item>
            <Form.Item name="mpa" rules={[{ required: true }]}><InputNumber placeholder="MPa" min={0.1} max={150} /></Form.Item>
            <Form.Item name="ref"><Input placeholder="Cube set" maxLength={80} /></Form.Item>
            <Button loading={busy} onClick={() => run('test')}>Add result</Button>
          </Form>
        </Card>
        <Space wrap>
          <Button type="primary" onClick={async () => { try { await apiPost(`/cn/temp-works/${t.id}`, { action: 'strike' }); message.success('Permit to strike issued'); onDone(); } catch (e) { message.error(err(e)); } }}>Issue permit to strike</Button>
          <Button onClick={() => {
            let txt = '';
            Modal.confirm({ title: "Strike on the designer's written approval", content: <Input.TextArea rows={3} onChange={(e) => { txt = e.target.value; }} placeholder="Who approved, when, and on what conditions" />,
              onOk: async () => { try { await apiPost(`/cn/temp-works/${t.id}`, { action: 'strike', designer_approval: txt }); onDone(); } catch (e) { message.error(err(e)); throw e; } } });
          }}>Strike on designer approval</Button>
        </Space>
      </div>
    );
  }
  if (t.status === 'struck') return <Button onClick={async () => { try { await apiPost(`/cn/temp-works/${t.id}`, { action: 'remove' }); onDone(); } catch (e) { message.error(err(e)); } }}>Record removal from site</Button>;
  return null;
};

const TwDrawer = ({ t, meta, onClose, onChanged }) => {
  const change = () => {
    let txt = '';
    Modal.confirm({ title: 'Record a change', content: <div><Paragraph>Any change after the check sends it back for a new check; a permit to load is withdrawn and supervisors are told.</Paragraph><Input.TextArea rows={3} onChange={(e) => { txt = e.target.value; }} /></div>,
      okText: 'Record change', okButtonProps: { danger: true },
      onOk: async () => { try { await apiPost(`/cn/temp-works/${t.id}`, { action: 'change', note: txt }); onChanged(); } catch (e) { message.error(err(e)); throw e; } } });
  };
  const cur = Math.max(0, STEPS.indexOf(t.status));
  return (
    <Drawer open onClose={onClose} width={Math.min(900, window.innerWidth)} title={<Space wrap><Text strong>{t.ref}</Text>{t.title}<Tag color={ST[t.status][0]}>{ST[t.status][1]}</Tag></Space>}
      extra={meta.can_manage && ['checked', 'loaded'].includes(t.status) && <Button danger onClick={change}>Record a change</Button>}>
      <Steps size="small" current={cur} style={{ marginBottom: 12 }} items={['Proposed', 'Designed', 'Checked', 'Loaded', 'Struck', 'Removed'].map((x) => ({ title: x }))} />
      <Alert type={t.status === 'loaded' && t.next.startsWith('Strength reached') ? 'success' : 'info'} showIcon message={t.next} style={{ marginBottom: 12 }} />
      <Descriptions size="small" column={{ xs: 1, sm: 2 }} style={{ marginBottom: 12 }} items={[
        { key: 'k', label: 'Type', children: t.kind_name }, { key: 'c', label: 'Check category', children: t.category_name },
        { key: 's', label: 'Site', children: t.site || '-' }, { key: 'd', label: 'Design', children: t.designer ? `${t.designer} (${t.designer_org || '-'}), ${t.design_ref}` : '-' },
        { key: 'ch', label: 'Check', children: t.checker ? `${t.checker} (${t.checker_org || '-'}), ${t.check_ref || 'site check'}` : '-' },
        { key: 'st', label: 'Strike criteria', children: t.required_mpa ? `${t.required_mpa} MPa${t.min_age_days ? `, ${t.min_age_days} days` : ''}` : 'not set' },
        { key: 'r', label: 'Concrete', children: t.best_mpa != null ? `best ${t.best_mpa} MPa, age ${t.age_days ?? '?'} days` : (t.pour_on ? `poured ${t.pour_on}` : '-') },
        { key: 'l', label: 'Permit to load', children: t.load_at ? `${t.preload?.signed_name || t.load_by} ${dayjs(t.load_at).format('D MMM HH:mm')}` : '-' },
        { key: 'x', label: 'Permit to strike', children: t.strike_at ? `${t.strike_by} ${dayjs(t.strike_at).format('D MMM')}: ${t.strike_basis}` : '-' },
      ]} />
      {meta.can_manage || t.status === 'loaded' ? <Card size="small" style={{ borderRadius: 10, marginBottom: 12 }}><ActionForm t={t} meta={meta} onDone={onChanged} /></Card> : null}
      <Text strong>History</Text>
      <Timeline style={{ marginTop: 8 }} items={t.log.map((l) => ({ children: <span>{l.text} <Text type="secondary" style={{ fontSize: 12 }}>{l.by || ''} {dayjs(l.at).format('D MMM HH:mm')}</Text></span> }))} />
    </Drawer>
  );
};

export const TempWorks = () => {
  const [d, setD] = useState(null);
  const [open, setOpen] = useState(null);
  const [adding, setAdding] = useState(false);
  const [form] = Form.useForm();
  const load = useCallback(() => apiGet('/cn/temp-works').then(setD).catch((e) => { message.error(err(e)); setD({ data: [], stats: {}, kinds: {}, categories: {}, preload_items: [] }); }), []);
  useEffect(() => { load(); }, [load]);
  if (!d) return <Card loading style={{ borderRadius: 16 }} />;
  const s = d.stats || {};
  const add = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    try { await apiPost('/cn/temp-works', v); setAdding(false); form.resetFields(); load(); } catch (e) { message.error(err(e)); }
  };
  const cur = open && d.data.find((x) => x.id === open);
  return (
    <Card style={{ borderRadius: 16 }}>
      <Paragraph>Formwork, falsework, props, excavation support and crane bases collapse when they are loaded before they are checked, changed after the check, or struck before the concrete can carry itself. Each item here must be designed, independently checked for its category, inspected before a permit to load, and only struck when the concrete results (or the designer in writing) allow it.</Paragraph>
      <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
        {[['Live items', s.live], ['Waiting for design check', s.awaiting_check, '#d48806'], ['Waiting for permit to load', s.awaiting_load_permit], ['Loaded now', s.loaded], ['Ready to strike', s.ready_to_strike, '#389e0d']]
          .map(([t, v, c]) => <Col xs={12} md={8} xl={4} key={t}><Card size="small" style={{ borderRadius: 12 }}><Statistic title={t} value={v ?? 0} valueStyle={{ color: v ? c : undefined }} /></Card></Col>)}
      </Row>
      {d.can_manage && <Button type="primary" icon={<PlusOutlined />} onClick={() => setAdding(true)} style={{ marginBottom: 12 }}>Register temporary works</Button>}
      <Table rowKey="id" size="small" dataSource={d.data} pagination={{ pageSize: 20, showSizeChanger: false }} scroll={{ x: 760 }} locale={{ emptyText: <Empty description="No temporary works registered" /> }}
        onRow={(r) => ({ onClick: () => setOpen(r.id), style: { cursor: 'pointer' } })}
        columns={[{ title: 'Ref', dataIndex: 'ref' }, { title: 'Item', dataIndex: 'title' }, { title: 'Type', dataIndex: 'kind_name' }, { title: 'Cat.', dataIndex: 'category' },
          { title: 'Status', render: (_, r) => <Tag color={ST[r.status][0]}>{ST[r.status][1]}</Tag> }, { title: 'Next', dataIndex: 'next', render: (v) => <Text style={{ fontSize: 12 }}>{v}</Text> }]} />
      <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 8 }}>{d.basis}</Paragraph>
      <Modal open={adding} onCancel={() => setAdding(false)} onOk={add} title="Register temporary works" destroyOnClose>
        <Form form={form} layout="vertical">
          <Form.Item name="title" label="What and where" rules={[{ required: true, min: 3 }]}><Input maxLength={200} placeholder="Level 2 slab falsework, bay C" /></Form.Item>
          <Form.Item name="site" label="Site"><Input maxLength={200} /></Form.Item>
          <Form.Item name="kind" label="Type" rules={[{ required: true }]}><Select options={Object.entries(d.kinds).map(([value, label]) => ({ value, label }))} /></Form.Item>
          <Form.Item name="category" label="Design check category" rules={[{ required: true }]}><Select options={Object.entries(d.categories).map(([value, label]) => ({ value, label }))} /></Form.Item>
        </Form>
      </Modal>
      {cur && <TwDrawer t={cur} meta={d} onClose={() => setOpen(null)} onChanged={load} />}
    </Card>
  );
};
