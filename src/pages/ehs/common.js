// Shared bits for the EHS pages (emissions, legal register, surveys, suppliers, emergency plans, forms, ergonomics, import).
import React from 'react';
import { Alert, DatePicker, Form, Select, Space, Tag, Typography } from 'antd';
import dayjs from 'dayjs';

export const errText = (e, f = 'Something went wrong') =>
  e?.response?.data?.error || e?.data?.error || e?.details?.error || e?.message || f;
export const errData = (e) => e?.response?.data || e?.data || e?.details || {};
export const fmt = (d) => (d ? dayjs(d).format('D MMM YYYY') : '');
export const LEVEL_COLOR = { critical: 'red', warning: 'orange', info: 'blue' };

export const Flags = ({ flags }) => (
  <Space direction="vertical" size={2}>
    {(flags || []).map((f, i) => <Tag key={i} color={LEVEL_COLOR[f.level]} style={{ whiteSpace: 'normal', margin: 0 }}>{f.text}</Tag>)}
  </Space>
);

export const FlagAlerts = ({ flags }) => {
  const list = (flags || []).filter((f) => f.level !== 'info');
  if (!list.length) return null;
  const crit = list.some((f) => f.level === 'critical');
  return (
    <Alert style={{ marginBottom: 12 }} showIcon type={crit ? 'error' : 'warning'}
      message={`${list.length} thing${list.length > 1 ? 's' : ''} need attention`}
      description={<ul style={{ margin: 0, paddingLeft: 18 }}>{list.map((f, i) => <li key={i}>{f.text}</li>)}</ul>} />
  );
};

// Owner + due date for the CAPA action a finding raises (used inside an antd Form)
export const OwnerDue = ({ people, label = 'Who will fix it' }) => (
  <Space wrap align="start">
    <Form.Item name="owner_id" label={label} rules={[{ required: true, message: 'Choose an owner' }]} style={{ minWidth: 220 }}>
      <Select showSearch optionFilterProp="label" options={(people || []).map((p) => ({ value: p.id, label: p.name }))} />
    </Form.Item>
    <Form.Item name="due_date" label="Due" initialValue={dayjs().add(14, 'day')}>
      <DatePicker />
    </Form.Item>
  </Space>
);

export const ownerDuePayload = (v) => ({ owner_id: v.owner_id, due_date: v.due_date ? v.due_date.format('YYYY-MM-DD') : undefined });

export const PageHead = ({ icon, title, text, extra }) => (
  <Space align="center" style={{ justifyContent: 'space-between', width: '100%', marginBottom: 12 }} wrap>
    <div>
      <Typography.Title level={3} style={{ margin: 0 }}>{icon} {title}</Typography.Title>
      {text && <Typography.Text type="secondary">{text}</Typography.Text>}
    </div>
    {extra}
  </Space>
);

export const page = { padding: 16, maxWidth: 1400, margin: '0 auto' };

export const saveBlob = (blob, name) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
};
