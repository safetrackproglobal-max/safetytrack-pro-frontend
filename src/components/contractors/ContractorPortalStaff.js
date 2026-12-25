// Contractors: the self-service portal for staff. PortalLink = make / copy / e-mail / stop a firm's link.
// ReviewQueue = documents, workers and answers the contractors sent, accepted or rejected with a note.
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Empty, Input, InputNumber, Modal, Popconfirm, Space, Switch, Table, Tag, Typography, message } from 'antd';
import { CopyOutlined } from '@ant-design/icons';
import api from '../../services/api';

const { Text, Paragraph } = Typography;
const errOf = (e, d) => (e && e.response && e.response.data && e.response.data.error) || d;
const KIND = { doc: 'Document', worker: 'Worker', prequal: 'Pre-qualification' };

export function PortalLink({ firmId, hasEmail }) {
  const [links, setLinks] = useState([]);
  const [made, setMade] = useState(null);
  const [days, setDays] = useState(30);
  const [email, setEmail] = useState(true);
  const load = useCallback(() => api.get(`/contractors/${firmId}/portal-link`).then((r) => setLinks(r.data.data)).catch(() => {}), [firmId]);
  useEffect(() => { load(); }, [load]);
  const make = async () => {
    try { const r = await api.post(`/contractors/${firmId}/portal-link`, { days, email: email && hasEmail }); setMade(r.data); load(); }
    catch (e) { message.error(errOf(e, 'Could not make the link.')); }
  };
  const stop = async () => { try { await api.delete(`/contractors/${firmId}/portal-link`); setMade(null); load(); } catch (e) { message.error('Could not stop it.'); } };
  return (
    <div>
      <Paragraph type="secondary">The contractor opens this link without an account, sees what is missing and sends documents, workers and pre-qualification answers. Nothing counts until you accept it in "Waiting for review".</Paragraph>
      {made && <Alert style={{ marginBottom: 12 }} type="success" showIcon message={made.emailed ? 'Link made and e-mailed to the contact' : 'Link made (shown once)'}
        description={<Space><Text code style={{ wordBreak: 'break-all' }}>{made.url}</Text><Button size="small" icon={<CopyOutlined />} onClick={() => { navigator.clipboard && navigator.clipboard.writeText(made.url); message.success('Copied'); }}>Copy</Button></Space>} />}
      {links.length > 0 && <Alert style={{ marginBottom: 12 }} type="info" showIcon message={`A link is live until ${new Date(links[0].expires_at).toLocaleDateString()}, opened ${links[0].uses} times.`}
        action={<Popconfirm title="Stop the link? The contractor can no longer use it." onConfirm={stop}><Button size="small" danger>Stop</Button></Popconfirm>} />}
      <Space wrap>
        <InputNumber addonBefore="Valid for" addonAfter="days" min={1} max={180} value={days} onChange={setDays} />
        <Space size={4}><Switch checked={email && hasEmail} disabled={!hasEmail} onChange={setEmail} /><Text>{hasEmail ? 'E-mail it to the contact' : 'Add a contact e-mail to send it'}</Text></Space>
        <Button type="primary" onClick={make}>{links.length ? 'Make a new link (stops the old one)' : 'Make a portal link'}</Button>
      </Space>
    </div>
  );
}

export function ReviewQueue({ onChanged }) {
  const [rows, setRows] = useState(null);
  const [reject, setReject] = useState(null);
  const [note, setNote] = useState('');
  const load = useCallback(() => api.get('/contractors/portal-queue').then((r) => setRows(r.data.data)).catch(() => setRows([])), []);
  useEffect(() => { load(); }, [load]);
  const act = async (item, action, n) => {
    try { await api.post(`/contractors/portal-items/${item.id}/review`, { action, note: n }); message.success(action === 'accept' ? 'Accepted' : 'Rejected'); setReject(null); setNote(''); load(); if (onChanged) onChanged(); }
    catch (e) { message.error(errOf(e, 'Could not save.')); }
  };
  const open = async (item) => {
    try {
      const r = await api.get(`/contractors/portal-items/${item.id}/file`, { responseType: 'blob' });
      const u = URL.createObjectURL(r.data); window.open(u, '_blank', 'noopener'); setTimeout(() => URL.revokeObjectURL(u), 60000);
    } catch (e) { message.error('Could not open the file.'); }
  };
  if (!rows) return null;
  if (!rows.length) return <Empty description="Nothing waiting for review" />;
  return (
    <>
      <Table size="small" rowKey="id" pagination={{ pageSize: 20 }} dataSource={rows}
        columns={[
          { title: 'Contractor', dataIndex: 'firm' },
          { title: 'What', key: 'k', render: (_, r) => <span><Tag>{KIND[r.kind]}</Tag>{r.summary}</span> },
          { title: 'Details', key: 'd', render: (_, r) => (r.kind === 'prequal'
            ? Object.entries(r.payload.answers || {}).map(([k, v]) => <Tag key={k} color={v === 'yes' ? 'green' : 'red'}>{k}: {v}</Tag>)
            : r.kind === 'doc' ? <span>{r.payload.number ? `No. ${r.payload.number}` : ''}{r.has_file && <Button size="small" type="link" onClick={() => open(r)}>Open file</Button>}</span>
              : <span>{r.payload.phone || ''}</span>) },
          { title: 'Sent', key: 's', render: (_, r) => new Date(r.created_at).toLocaleString() },
          { title: '', key: 'x', render: (_, r) => <Space><Button size="small" type="primary" onClick={() => act(r, 'accept')}>Accept</Button><Button size="small" danger onClick={() => setReject(r)}>Reject</Button></Space> }]} />
      <Modal open={!!reject} title="Reject: tell the contractor why" okText="Reject" onOk={() => act(reject, 'reject', note)} onCancel={() => setReject(null)} okButtonProps={{ danger: true, disabled: !note.trim() }}>
        <Input.TextArea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. The insurance certificate does not show the policy limit." aria-label="Reason" />
      </Modal>
    </>
  );
}
