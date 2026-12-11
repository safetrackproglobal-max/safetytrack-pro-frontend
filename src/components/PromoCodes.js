// SafetyPro team: discount codes. The server checks and applies every code; one use per user and per company.
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Checkbox, DatePicker, Form, Input, InputNumber, Modal, Space, Switch, Table, Tag, Typography, message } from 'antd';
import { PlusOutlined, ReloadOutlined } from '@ant-design/icons';
import api from '../services/api';
import { errText } from '../utils/billingStage';

const { Text } = Typography;
const PLANS = [{ label: 'Basic', value: 'basic' }, { label: 'Pro', value: 'pro' }, { label: 'Enterprise', value: 'enterprise' }];
const PERIODS = [{ label: 'Monthly', value: '1_month' }, { label: '6 months', value: '6_month' }, { label: '1 year', value: '1_year' }];
const day = (iso) => (iso ? new Date(`${iso.replace(/Z$/, '')}Z`).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '');

function PromoCodes() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm();

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const { data } = await api.get('/admin/promo-codes');
      setRows(data.data || []);
    } catch (e) {
      setError(errText(e, 'Could not load promo codes.'));
    } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const save = async (v) => {
    setSaving(true);
    try {
      await api.post('/admin/promo-codes', {
        code: v.code, percent_off: v.percent_off, plans: v.plans || [], durations: v.durations || [], note: v.note || '',
        starts_at: v.starts_at ? v.starts_at.format('YYYY-MM-DD') : null, expires_at: v.expires_at ? v.expires_at.format('YYYY-MM-DD') : null,
        max_uses: v.max_uses || null,
      });
      message.success('Promo code created');
      setOpen(false); form.resetFields(); load();
    } catch (e) {
      message.error(errText(e, 'Could not save the promo code.'));
    } finally { setSaving(false); }
  };

  const toggle = async (row, active) => {
    try {
      await api.put(`/admin/promo-codes/${row.id}`, { active });
      message.success(active ? 'Code switched on' : 'Code switched off');
      load();
    } catch (e) { message.error(errText(e, 'Could not change the code.')); }
  };

  const columns = [
    { title: 'Code', dataIndex: 'code', render: (c, r) => <Space direction="vertical" size={0}><Text strong copyable>{c}</Text>{r.note && <Text type="secondary" style={{ fontSize: 12 }}>{r.note}</Text>}</Space> },
    { title: 'Off', dataIndex: 'percent_off', render: (p) => `${p}%` },
    { title: 'Plans', dataIndex: 'plans', render: (p) => (p.length ? p.map((x) => <Tag key={x}>{x}</Tag>) : 'All') },
    { title: 'Billing', dataIndex: 'durations', render: (d) => (d.length ? d.map((x) => <Tag key={x}>{PERIODS.find((y) => y.value === x)?.label || x}</Tag>) : 'All') },
    { title: 'Valid', render: (_, r) => (r.starts_at || r.expires_at ? `${r.starts_at ? day(r.starts_at) : 'now'} to ${r.expires_at ? day(r.expires_at) : 'no end'}` : 'No end') },
    { title: 'Used', render: (_, r) => `${r.used_count}${r.max_uses ? ` / ${r.max_uses}` : ''}` },
    { title: 'On', dataIndex: 'active', render: (a, r) => <Switch checked={a} onChange={(v) => toggle(r, v)} aria-label={`Switch ${r.code}`} /> },
  ];

  return (
    <div>
      <Alert type="info" showIcon style={{ marginBottom: 12 }}
        message="Promo codes take a percentage off the listed price."
        description="They never apply on top of a price agreed with a company. Each person and each company can use a code once. A use is counted only when the payment is confirmed." />
      {error && <Alert type="error" showIcon message={error} style={{ marginBottom: 12 }} />}
      <Space style={{ marginBottom: 12 }}>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setOpen(true)}>New promo code</Button>
        <Button icon={<ReloadOutlined />} onClick={load}>Refresh</Button>
      </Space>
      <Table rowKey="id" size="small" loading={loading} dataSource={rows} columns={columns} pagination={{ pageSize: 20 }} scroll={{ x: 760 }} />
      <Modal title="New promo code" open={open} onCancel={() => setOpen(false)} footer={null} destroyOnClose>
        <Form form={form} layout="vertical" onFinish={save} initialValues={{ percent_off: 10 }}>
          <Form.Item name="code" label="Code" rules={[{ required: true, pattern: /^[A-Za-z0-9][A-Za-z0-9-]{2,31}$/, message: '3 to 32 letters, numbers or dashes' }]}>
            <Input placeholder="LAUNCH20" maxLength={32} style={{ textTransform: 'uppercase' }} />
          </Form.Item>
          <Form.Item name="percent_off" label="Percent off" rules={[{ required: true }]}><InputNumber min={1} max={90} precision={0} addonAfter="%" /></Form.Item>
          <Form.Item name="plans" label="Plans (none ticked = all)"><Checkbox.Group options={PLANS} /></Form.Item>
          <Form.Item name="durations" label="Billing periods (none ticked = all)"><Checkbox.Group options={PERIODS} /></Form.Item>
          <Space wrap>
            <Form.Item name="starts_at" label="Starts"><DatePicker /></Form.Item>
            <Form.Item name="expires_at" label="Last day"><DatePicker /></Form.Item>
            <Form.Item name="max_uses" label="Total uses (empty = no limit)"><InputNumber min={1} max={100000} precision={0} /></Form.Item>
          </Space>
          <Form.Item name="note" label="Note (only the team sees it)"><Input maxLength={300} /></Form.Item>
          <Button type="primary" htmlType="submit" loading={saving} block>Create code</Button>
        </Form>
      </Modal>
    </div>
  );
}

export default PromoCodes;
