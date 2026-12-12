// Compliance frameworks (2026-12-16): switch on ISO 45001 / 14001 / 9001 or your own requirements, link controlled
// documents to each requirement, and see real coverage. A requirement is met only by an approved or published document
// that has not expired.
import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert, Button, Card, Col, Empty, Form, Input, List, Modal, Popconfirm, Progress, Row, Select, Space, Table, Tag, Typography, message,
} from 'antd';
import { DeleteOutlined, LinkOutlined, PlusOutlined, ReloadOutlined, SafetyCertificateOutlined } from '@ant-design/icons';
import api from '../../services/api';
import { errText } from '../../utils/billingStage';

const { Title, Text, Paragraph } = Typography;
const STATE = { met: { color: 'green', label: 'Met' }, pending: { color: 'orange', label: 'Pending approval' }, gap: { color: 'red', label: 'Gap' } };
const DOC_STATE = { ok: 'green', pending: 'orange', expired: 'red' };

function ComplianceFramework({ documents = [] }) {
  const [list, setList] = useState(null);
  const [active, setActive] = useState(null);
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [customOpen, setCustomOpen] = useState(false);
  const [docs, setDocs] = useState(documents);
  const [form] = Form.useForm();
  const canManage = !!list?.can_manage;

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const { data } = await api.get('/documents/compliance/frameworks');
      setList(data);
      setActive((cur) => cur || data.frameworks?.[0]?.id || null);
    } catch (e) { setError(errText(e, 'Could not load the frameworks.')); } finally { setLoading(false); }
  }, []);
  const loadDetail = useCallback(async (id) => {
    if (!id) { setDetail(null); return; }
    try { const { data } = await api.get(`/documents/compliance/frameworks/${id}`); setDetail(data.data); } catch (e) { message.error(errText(e, 'Could not open the framework.')); }
  }, []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { loadDetail(active); }, [active, loadDetail]);
  useEffect(() => {
    if (documents.length) { setDocs(documents); return; }
    api.get('/documents', { params: { limit: 200 } }).then(({ data }) => setDocs(data.documents || [])).catch(() => setDocs([]));
  }, [documents]);

  const switchOn = async (code) => {
    try { const { data } = await api.post('/documents/compliance/frameworks', { code }); message.success('Framework switched on.'); await load(); setActive(data.data.id); } catch (e) { message.error(errText(e, 'Could not switch it on.')); }
  };
  const remove = async (id) => {
    try { await api.delete(`/documents/compliance/frameworks/${id}`); message.success('Framework removed.'); setActive(null); await load(); } catch (e) { message.error(errText(e, 'Could not remove it.')); }
  };
  const link = async (clause, documentId, del = false) => {
    try {
      const { data } = await api.request({ method: del ? 'delete' : 'post', url: `/documents/compliance/frameworks/${active}/links`, data: { clause, document_id: documentId } });
      setDetail(data.data); load();
    } catch (e) { message.error(errText(e, 'Could not change the link.')); }
  };
  const saveCustom = async () => {
    const v = await form.validateFields();
    const requirements = v.reqs.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => {
      const m = l.match(/^([A-Za-z0-9.\-]{1,20})\s+[-:]\s*(.+)$/);
      return m ? { clause: m[1], title: m[2] } : { title: l };
    });
    try {
      const { data } = await api.post('/documents/compliance/frameworks', { name: v.name, requirements });
      setCustomOpen(false); form.resetFields(); message.success('Framework created.'); await load(); setActive(data.data.id);
    } catch (e) { message.error(errText(e, 'Could not create it.')); }
  };

  const fws = list?.frameworks || [];
  const total = fws.reduce((n, f) => n + f.total, 0);
  const met = fws.reduce((n, f) => n + f.met, 0);

  return (
    <div data-testid="frameworks">
      <Space align="center" style={{ justifyContent: 'space-between', width: '100%', marginBottom: 12 }} wrap>
        <div>
          <Title level={4} style={{ margin: 0 }}><SafetyCertificateOutlined /> Compliance frameworks</Title>
          <Text type="secondary">Link your controlled documents to each requirement. A requirement is met only by an approved or published document that has not expired.</Text>
        </div>
        <Button icon={<ReloadOutlined />} onClick={() => { load(); loadDetail(active); }}>Refresh</Button>
      </Space>
      {error && <Alert type="error" showIcon message={error} style={{ marginBottom: 12 }} />}

      <Row gutter={[12, 12]}>
        <Col xs={24} lg={8}>
          <Card size="small" title="Overall coverage" loading={loading && !list}>
            {total ? (
              <>
                <Progress type="dashboard" percent={Math.round((100 * met) / total)} />
                <Paragraph style={{ marginTop: 8 }}>{met} of {total} requirements met across {fws.length} framework(s).</Paragraph>
              </>
            ) : <Paragraph type="secondary">No framework switched on yet.</Paragraph>}
          </Card>
          <Card size="small" title="Your frameworks" style={{ marginTop: 12 }}>
            <List dataSource={fws} locale={{ emptyText: 'None yet' }} renderItem={(f) => (
              <List.Item style={{ cursor: 'pointer', background: f.id === active ? '#e6f4ff' : undefined, paddingLeft: 8 }} onClick={() => setActive(f.id)}
                actions={canManage ? [<Popconfirm key="d" title="Remove this framework and its links?" onConfirm={(e) => { e?.stopPropagation(); remove(f.id); }}><Button size="small" type="text" danger icon={<DeleteOutlined />} onClick={(e) => e.stopPropagation()} /></Popconfirm>] : []}>
                <List.Item.Meta title={f.name} description={<Space size={4} wrap><Tag color="green">{f.met} met</Tag><Tag color="orange">{f.pending} pending</Tag><Tag color="red">{f.gaps} gaps</Tag></Space>} />
              </List.Item>
            )} />
          </Card>
          {canManage && (
            <Card size="small" title="Add a framework" style={{ marginTop: 12 }}>
              <Space direction="vertical" style={{ width: '100%' }}>
                {(list?.catalogue || []).filter((c) => !c.active).map((c) => (
                  <Button key={c.code} block icon={<PlusOutlined />} onClick={() => switchOn(c.code)} style={{ textAlign: 'left', whiteSpace: 'normal', height: 'auto' }}>{c.name} ({c.requirements})</Button>
                ))}
                <Button block type="dashed" icon={<PlusOutlined />} onClick={() => setCustomOpen(true)}>Your own (client, regulator or internal standard)</Button>
              </Space>
              <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 8, marginBottom: 0 }}>The built-in lists name the clauses that ask for documented information, in our own words. Check them against your copy of the standard.</Paragraph>
            </Card>
          )}
        </Col>
        <Col xs={24} lg={16}>
          <Card size="small" title={detail ? `${detail.name} - ${detail.coverage}% covered` : 'Requirements'}>
            {!detail ? <Empty description={fws.length ? 'Choose a framework on the left.' : (canManage ? 'Switch on a framework on the left to start.' : 'Your supervisor has not set up a framework yet.')} /> : (
              <Table rowKey="clause" size="small" pagination={false} dataSource={detail.requirements} scroll={{ x: 640 }} columns={[
                { title: 'Clause', dataIndex: 'clause', width: 70 },
                { title: 'Requirement', dataIndex: 'title' },
                { title: 'Status', dataIndex: 'state', width: 120, render: (s) => <Tag color={STATE[s].color}>{STATE[s].label}</Tag> },
                { title: 'Documents', key: 'docs', render: (_, r) => (
                  <Space direction="vertical" size={4} style={{ width: '100%' }}>
                    {r.documents.map((d) => (
                      <Tag key={d.id} color={DOC_STATE[d.state]} closable={canManage} onClose={(e) => { e.preventDefault(); link(r.clause, d.id, true); }}>
                        {d.title}{d.state === 'expired' ? ' (expired)' : d.state === 'pending' ? ` (${d.status})` : ''}
                      </Tag>
                    ))}
                    {canManage && (
                      <Select size="small" showSearch placeholder={<span><LinkOutlined /> Link a document</span>} value={null} style={{ minWidth: 220 }} optionFilterProp="label"
                        onChange={(id) => id && link(r.clause, id)}
                        options={docs.filter((d) => !r.documents.some((x) => x.id === d.id)).map((d) => ({ value: d.id, label: `${d.title} (${d.status})` }))} />
                    )}
                  </Space>
                ) },
              ]} />
            )}
          </Card>
        </Col>
      </Row>

      <Modal open={customOpen} title="Your own framework" onCancel={() => setCustomOpen(false)} onOk={saveCustom} okText="Create">
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="Name" rules={[{ required: true, whitespace: true }]}><Input maxLength={200} placeholder="e.g. Client HSE requirements 2027" /></Form.Item>
          <Form.Item name="reqs" label="Requirements, one per line" extra='Optional reference first: "C1 - Site induction for every visitor"' rules={[{ required: true, whitespace: true }]}>
            <Input.TextArea rows={8} placeholder={'C1 - Site induction for every visitor\nC2 - Drug and alcohol policy\nC3 - Monthly HSE report to the client'} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

export default ComplianceFramework;
