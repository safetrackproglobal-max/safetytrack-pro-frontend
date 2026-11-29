// Share the safety record with a client: a private read-only link to chosen audit-pack modules, no names of people.
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Card, Checkbox, Col, Empty, Form, Input, InputNumber, Modal, Popconfirm, Row, Skeleton, Space, Table, Tag, Typography, message } from 'antd';
import { CopyOutlined, LinkOutlined, PlusOutlined, StopOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { apiDelete, apiGet, apiPost } from '../../services/api';

const { Text, Paragraph } = Typography;
const err = (e) => e?.data?.error || e?.response?.data?.error || e?.message || 'Something went wrong';
const STATE = { active: 'green', expired: 'default', revoked: 'red' };

const ShareRecord = () => {
  const [d, setD] = useState(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [link, setLink] = useState(null);
  const [views, setViews] = useState(null);
  const [form] = Form.useForm();
  const load = useCallback(() => apiGet('/safety-shares').then(setD).catch((e) => { setD({ data: [], modules: [], denied: err(e) }); }), []);
  useEffect(() => { load(); }, [load]);
  const create = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    setBusy(true);
    try { const r = await apiPost('/safety-shares', v); setOpen(false); setLink(r.link); load(); } catch (e) { message.error(err(e)); } finally { setBusy(false); }
  };
  const copy = () => { try { navigator.clipboard.writeText(link); message.success('Link copied'); } catch (e) { message.info('Select the link and copy it'); } };
  if (!d) return <Skeleton active />;
  if (d.denied) return <Alert type="info" showIcon message={d.denied} />;
  const groups = {};
  (d.modules || []).forEach((m) => { (groups[m.group] = groups[m.group] || []).push(m); });
  return (
    <>
      <Alert type="info" showIcon style={{ marginBottom: 12 }} message="Show clients your safety record without sending spreadsheets"
        description="Send a private, read-only link to live figures from the modules you choose. Names of people are never shared, modules with personal data cannot be shared, and you see every time it is opened. You can withdraw it at any time." />
      <Space style={{ marginBottom: 12 }}><Button type="primary" icon={<PlusOutlined />} onClick={() => { form.resetFields(); setOpen(true); }}>Share with a client</Button></Space>
      <Table size="small" rowKey="id" dataSource={d.data || []} pagination={false} scroll={{ x: 720 }} locale={{ emptyText: <Empty description="Nothing shared yet" /> }}
        columns={[
          { title: 'Client', dataIndex: 'client_name' },
          { title: 'Modules', dataIndex: 'modules', render: (m) => `${m.length}` , width: 80 },
          { title: 'Expires', dataIndex: 'expires_at', width: 120, render: (x) => dayjs(x).format('D MMM YYYY') },
          { title: 'Opened', width: 160, render: (_, s) => (s.view_count ? `${s.view_count}x, last ${dayjs(s.last_viewed_at).format('D MMM HH:mm')}` : <Text type="secondary">not yet</Text>) },
          { title: 'State', dataIndex: 'state', width: 90, render: (x) => <Tag color={STATE[x]}>{x}</Tag> },
          { title: '', width: 190, render: (_, s) => (
            <Space>
              <Button size="small" onClick={() => apiGet(`/safety-shares/${s.id}`).then((r) => setViews(r)).catch((e) => message.error(err(e)))}>Views</Button>
              {s.state === 'active' && <Popconfirm title={`Withdraw the link for ${s.client_name}?`} onConfirm={() => apiDelete(`/safety-shares/${s.id}`).then(load).catch((e) => message.error(err(e)))}>
                <Button size="small" danger icon={<StopOutlined />}>Withdraw</Button></Popconfirm>}
            </Space>) },
        ]} />
      <Modal open={open} onCancel={() => setOpen(false)} onOk={create} confirmLoading={busy} okText="Create link" title="Share your safety record" width={720} destroyOnClose>
        <Form form={form} layout="vertical" initialValues={{ period_days: 365, valid_days: 90, include_gaps: true, modules: ['capa', 'inspections', 'inspection_actions', 'equipment', 'permits'] }}>
          <Row gutter={12}>
            <Col xs={24} md={12}><Form.Item name="client_name" label="Client" rules={[{ required: true, min: 2 }]}><Input maxLength={160} /></Form.Item></Col>
            <Col xs={24} md={12}><Form.Item name="client_email" label="Client e-mail (for your records)"><Input maxLength={200} /></Form.Item></Col>
            <Col xs={12}><Form.Item name="period_days" label="Show the last (days)"><InputNumber min={30} max={1098} style={{ width: '100%' }} /></Form.Item></Col>
            <Col xs={12}><Form.Item name="valid_days" label="Link valid for (days)"><InputNumber min={1} max={365} style={{ width: '100%' }} /></Form.Item></Col>
          </Row>
          <Form.Item name="message" label="Note to the client"><Input.TextArea rows={2} maxLength={1000} /></Form.Item>
          <Form.Item name="include_gaps" valuePropName="checked"><Checkbox>Include our open points (honest, and clients trust it more)</Checkbox></Form.Item>
          <Form.Item name="modules" label="Modules" rules={[{ required: true, message: 'Choose at least one' }]}>
            <Checkbox.Group style={{ width: '100%' }}>
              <Row gutter={[8, 8]}>
                {Object.entries(groups).map(([g, ms]) => (
                  <Col xs={24} md={12} key={g}><Text strong>{g}</Text>{ms.map((m) => <div key={m.key}><Checkbox value={m.key}>{m.label}</Checkbox></div>)}</Col>
                ))}
              </Row>
            </Checkbox.Group>
          </Form.Item>
        </Form>
      </Modal>
      <Modal open={!!link} onCancel={() => setLink(null)} footer={null} title="Link created">
        <Paragraph>Copy it now: for security it is shown only once.</Paragraph>
        <Space.Compact style={{ width: '100%' }}><Input value={link || ''} readOnly prefix={<LinkOutlined />} /><Button icon={<CopyOutlined />} onClick={copy}>Copy</Button></Space.Compact>
      </Modal>
      <Modal open={!!views} onCancel={() => setViews(null)} footer={null} title={`Views: ${views?.data?.client_name || ''}`}>
        {(views?.views || []).length === 0 ? <Empty description="Not opened yet" /> : (
          <ul>{views.views.map((v) => <li key={v.at + v.kind}>{dayjs(v.at).format('D MMM YYYY HH:mm')} · {v.kind === 'pdf' ? 'downloaded the PDF' : 'opened the page'}</li>)}</ul>
        )}
      </Modal>
    </>
  );
};

export default ShareRecord;
