// Public contractor portal (/contractor-portal/:token): no account. The contractor sees what is missing and sends
// pre-qualification answers, documents and workers for the company to review. Backend: /api/public/contractor-portal/<token>.
import React, { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Alert, Button, Card, DatePicker, Input, Radio, Result, Select, Skeleton, Space, Table, Tag, Typography, Upload, message } from 'antd';
import { UploadOutlined, CheckCircleFilled, ExclamationCircleFilled } from '@ant-design/icons';
import api from '../services/api';

const { Title, Text, Paragraph } = Typography;
const errOf = (e, d) => (e && e.response && e.response.data && e.response.data.error) || d;
const STATE = { valid: ['green', 'valid'], expiring: ['orange', 'expires soon'], expired: ['red', 'expired'] };
const SUB = { pending: ['blue', 'waiting for review'], accepted: ['green', 'accepted'], rejected: ['red', 'not accepted'] };

export default function ContractorPortalPage() {
  const { token } = useParams();
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  const [ans, setAns] = useState({});
  const [doc, setDoc] = useState({ doc_type: 'insurance' });
  const [file, setFile] = useState(null);
  const [worker, setWorker] = useState({});
  const [busy, setBusy] = useState('');
  const base = `/public/contractor-portal/${encodeURIComponent(token)}`;
  const load = useCallback(() => api.get(base).then((r) => { setD(r.data.data); setAns(Object.fromEntries(r.data.data.prequal.map((q) => [q.key, q.answer]))); })
    .catch((e) => setErr(errOf(e, 'This link is not valid or has expired.'))), [base]);
  useEffect(() => { load(); }, [load]);
  const done = (r) => { message.success(r.data.message || 'Sent'); setD(r.data.data); };
  const sendPrequal = async () => { setBusy('pq'); try { done(await api.post(`${base}/prequal`, { answers: ans })); } catch (e) { message.error(errOf(e, 'Could not send.')); } setBusy(''); };
  const sendDoc = async () => {
    const fd = new FormData();
    Object.entries(doc).forEach(([k, v]) => { if (v) fd.append(k, v); });
    if (file) fd.append('file', file);
    setBusy('doc');
    try { done(await api.post(`${base}/docs`, fd, { headers: { 'Content-Type': 'multipart/form-data' } })); setFile(null); setDoc({ doc_type: doc.doc_type }); }
    catch (e) { message.error(errOf(e, 'Could not send the document.')); }
    setBusy('');
  };
  const sendWorker = async () => { setBusy('w'); try { done(await api.post(`${base}/workers`, worker)); setWorker({}); } catch (e) { message.error(errOf(e, 'Could not send.')); } setBusy(''); };
  if (err) return <Result status="404" title="Link not available" subTitle={err} />;
  if (!d) return <div style={{ padding: 24 }}><Skeleton active /></div>;
  const types = doc.worker_id ? d.worker_doc_types : d.firm_doc_types;
  return (
    <div style={{ maxWidth: 880, margin: '0 auto', padding: '24px 16px' }} data-testid="contractor-portal">
      <Title level={2} style={{ marginBottom: 0 }}>{d.firm}</Title>
      <Text type="secondary">Documents and workers for {d.company} · link valid until {new Date(d.expires_at).toLocaleDateString()}</Text>
      {d.issues.length ? (
        <Alert style={{ margin: '16px 0' }} type="warning" showIcon icon={<ExclamationCircleFilled />} message="Before your team can work on site" description={d.issues.map((i) => <div key={i}>{i}</div>)} />
      ) : <Alert style={{ margin: '16px 0' }} type="success" showIcon icon={<CheckCircleFilled />} message={d.status === 'approved' ? 'Your company is approved.' : 'Everything is sent. The company will review and approve.'} />}
      <Card title="1. Pre-qualification" style={{ marginBottom: 16 }}>
        {d.prequal.map((q) => (
          <div key={q.key} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '6px 0', borderBottom: '1px solid #f0f0f0', flexWrap: 'wrap' }}>
            <Text>{q.text}</Text>
            <Radio.Group value={ans[q.key]} onChange={(e) => setAns({ ...ans, [q.key]: e.target.value })} options={[{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No' }]} optionType="button" aria-label={q.text} />
          </div>
        ))}
        <Button style={{ marginTop: 12 }} type="primary" loading={busy === 'pq'} disabled={d.prequal.some((q) => !ans[q.key])} onClick={sendPrequal}>Send answers</Button>
      </Card>
      <Card title="2. Documents" style={{ marginBottom: 16 }}>
        <Table size="small" rowKey={(r, i) => i} pagination={false} dataSource={d.documents} locale={{ emptyText: 'No documents on file yet' }}
          columns={[{ title: 'Document', key: 't', render: (_, r) => <span>{r.label}{r.worker ? <Text type="secondary"> · {r.worker}</Text> : null}</span> },
            { title: 'Expires', dataIndex: 'expires_on', render: (v) => v || 'no expiry' }, { title: '', key: 's', render: (_, r) => <Tag color={STATE[r.state][0]}>{STATE[r.state][1]}</Tag> }]} />
        <Space direction="vertical" style={{ width: '100%', marginTop: 12 }}>
          <Text strong>Send a document</Text>
          <Space wrap>
            <Select style={{ width: 220 }} allowClear placeholder="For the company (or choose a worker)" value={doc.worker_id} onChange={(v) => setDoc({ ...doc, worker_id: v, doc_type: v ? 'certificate' : 'insurance' })} options={d.workers.map((w) => ({ value: w.id, label: w.name }))} aria-label="Worker" />
            <Select style={{ width: 240 }} value={doc.doc_type} onChange={(v) => setDoc({ ...doc, doc_type: v })} options={Object.entries(types).map(([k, l]) => ({ value: k, label: l }))} aria-label="Document type" />
            <Input style={{ width: 180 }} placeholder="Number (optional)" value={doc.number || ''} onChange={(e) => setDoc({ ...doc, number: e.target.value })} />
            <DatePicker placeholder="Expires on" onChange={(v) => setDoc({ ...doc, expires_on: v ? v.format('YYYY-MM-DD') : null })} />
          </Space>
          <Space wrap>
            <Upload accept=".pdf,.png,.jpg,.jpeg" maxCount={1} beforeUpload={(f) => { setFile(f); return false; }} onRemove={() => setFile(null)} fileList={file ? [file] : []}>
              <Button icon={<UploadOutlined />}>Choose the file (PDF, PNG or JPG, up to 10 MB)</Button>
            </Upload>
            <Button type="primary" loading={busy === 'doc'} disabled={!file} onClick={sendDoc}>Send document</Button>
          </Space>
        </Space>
      </Card>
      <Card title="3. Workers" style={{ marginBottom: 16 }}>
        <Table size="small" rowKey="id" pagination={false} dataSource={d.workers} locale={{ emptyText: 'No workers on file yet' }}
          columns={[{ title: 'Name', dataIndex: 'name' }, { title: 'Role', dataIndex: 'role' },
            { title: 'Still needed', key: 'i', render: (_, w) => (w.issues.length ? w.issues.join('; ') : <Tag color="green">ready</Tag>) }]} />
        <Space wrap style={{ marginTop: 12 }}>
          <Input placeholder="Full name" value={worker.name || ''} onChange={(e) => setWorker({ ...worker, name: e.target.value })} aria-label="Worker name" />
          <Input placeholder="Role (e.g. scaffolder)" value={worker.role || ''} onChange={(e) => setWorker({ ...worker, role: e.target.value })} />
          <Input placeholder="Phone" value={worker.phone || ''} onChange={(e) => setWorker({ ...worker, phone: e.target.value })} />
          <Button loading={busy === 'w'} disabled={!worker.name} onClick={sendWorker}>Add worker</Button>
        </Space>
        <Paragraph type="secondary" style={{ marginTop: 8, fontSize: 12 }}>Site induction is done on site by the company.</Paragraph>
      </Card>
      <Card title="What you sent">
        <Table size="small" rowKey="id" pagination={{ pageSize: 10 }} dataSource={d.submissions} locale={{ emptyText: 'Nothing sent yet' }}
          columns={[{ title: 'Item', dataIndex: 'summary' }, { title: 'Sent', key: 'c', render: (_, s) => new Date(s.created_at).toLocaleString() },
            { title: 'State', key: 's', render: (_, s) => <span><Tag color={SUB[s.state][0]}>{SUB[s.state][1]}</Tag>{s.note ? <div><Text type="secondary">{s.note}</Text></div> : null}</span> }]} />
      </Card>
    </div>
  );
}
