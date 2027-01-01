// Legal and other requirements: what applies, who owns it, evaluated on a schedule with evidence. A gap becomes a CAPA action.
// Data: /api/legal*.
import React, { useCallback, useEffect, useState } from 'react';
import { useHistory, useLocation } from 'react-router-dom';
import { Button, Card, Checkbox, Col, Drawer, Form, Input, InputNumber, Modal, Popconfirm, Row, Select, Skeleton, Space, Statistic, Table, Tabs, Tag, Timeline, Typography, message } from 'antd';
import { BookOutlined, PlusOutlined } from '@ant-design/icons';
import { apiDelete, apiGet, apiPost, apiPut } from '../../services/api';
import { LawUpdates, LegalCalendar } from './LawUpdates';
import { errText, Flags, fmt, OwnerDue, ownerDuePayload, PageHead, page } from './common';

const { Text, Paragraph } = Typography;
const ST_COLOR = { compliant: 'green', partial: 'gold', non_compliant: 'red', not_assessed: 'default', not_applicable: 'default' };

const EditDrawer = ({ open, rec, meta, onClose, onSaved }) => {
  const [form] = Form.useForm();
  useEffect(() => { if (open) { form.resetFields(); form.setFieldsValue(rec || { category: 'safety', review_months: 12 }); } }, [open, rec, form]);
  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    try { rec ? await apiPut(`/legal/${rec.id}`, v) : await apiPost('/legal', v); message.success('Saved'); onSaved(); } catch (e) { message.error(errText(e)); }
  };
  return (
    <Drawer open={open} onClose={onClose} width={Math.min(620, window.innerWidth)} title={rec ? rec.title : 'Add a requirement'} extra={<Button type="primary" onClick={save}>Save</Button>} destroyOnClose>
      <Form form={form} layout="vertical">
        <Form.Item name="title" label="Title" rules={[{ required: true, min: 3 }]}><Input /></Form.Item>
        <Space wrap>
          <Form.Item name="reference" label="Reference"><Input placeholder="e.g. 29 CFR 1910.147" /></Form.Item>
          <Form.Item name="jurisdiction" label="Country / scope"><Input placeholder="e.g. Qatar" /></Form.Item>
          <Form.Item name="category" label="Category"><Select style={{ width: 200 }} options={Object.entries(meta.categories || {}).map(([k, l]) => ({ value: k, label: l }))} /></Form.Item>
        </Space>
        <Form.Item name="requirement" label="What it requires of us" rules={[{ required: true, min: 5 }]}><Input.TextArea rows={4} /></Form.Item>
        <Form.Item name="applies_to" label="Applies to (sites, activities)"><Input /></Form.Item>
        <Space wrap>
          <Form.Item name="owner_id" label="Owner"><Select allowClear showSearch optionFilterProp="label" style={{ width: 240 }} options={(meta.people || []).map((p) => ({ value: p.id, label: p.name }))} /></Form.Item>
          <Form.Item name="review_months" label="Evaluate every (months)"><InputNumber min={1} max={60} /></Form.Item>
        </Space>
      </Form>
    </Drawer>
  );
};

const EvalModal = ({ rec, meta, onClose, onSaved }) => {
  const [form] = Form.useForm();
  const status = Form.useWatch('status', form);
  useEffect(() => { if (rec) { form.resetFields(); form.setFieldsValue({ status: 'compliant' }); } }, [rec, form]);
  const gap = status === 'partial' || status === 'non_compliant';
  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    try {
      await apiPost(`/legal/${rec.id}/evaluate`, { status: v.status, evidence: v.evidence, keep_action: v.keep_action, ...(gap ? ownerDuePayload(v) : {}) });
      message.success(gap ? 'Evaluation saved and an action raised in CAPA' : 'Evaluation saved'); onSaved();
    } catch (e) { message.error(errText(e)); }
  };
  return (
    <Modal open={!!rec} onCancel={onClose} onOk={save} okText="Save evaluation" title={rec ? `Evaluate: ${rec.title}` : ''} destroyOnClose width={620}>
      {rec && <Paragraph type="secondary">{rec.requirement}</Paragraph>}
      <Form form={form} layout="vertical">
        <Form.Item name="status" label="Result"><Select options={Object.entries(meta.status || {}).filter(([k]) => k !== 'not_assessed').map(([k, l]) => ({ value: k, label: l }))} /></Form.Item>
        <Form.Item name="evidence" label="What you checked" rules={[{ required: status !== 'not_applicable', min: 5, message: 'Say what you checked' }]}>
          <Input.TextArea rows={3} placeholder="e.g. Reviewed LOTO procedures for lines 1-3, watched an isolation on line 2" />
        </Form.Item>
        {gap && (rec?.capa_id
          ? <Form.Item name="keep_action" valuePropName="checked"><Checkbox>Keep the existing action (CAPA #{rec.capa_id}) instead of raising a new one</Checkbox></Form.Item>
          : null)}
        {gap && <OwnerDue people={meta.people} />}
      </Form>
    </Modal>
  );
};

export default function LegalRegisterPage() {
  const loc = useLocation(); const hist = useHistory();
  const view = new URLSearchParams(loc.search).get('view') || 'register';
  const go = (k) => { const p = new URLSearchParams(loc.search); p.set('view', k); hist.replace(`${loc.pathname}?${p}`); };
  const [d, setD] = useState(null);
  const [edit, setEdit] = useState({ open: false, rec: null });
  const [evalRec, setEvalRec] = useState(null);
  const [lib, setLib] = useState(false);
  const [picked, setPicked] = useState([]);
  const [filter, setFilter] = useState('all');
  const load = useCallback(async () => { try { setD(await apiGet('/legal')); } catch (e) { message.error(errText(e)); setD({ data: [], stats: {} }); } }, []);
  useEffect(() => { load(); }, [load]);
  if (!d) return <div style={page}><Skeleton active /></div>;
  const rows = d.data.filter((o) => filter === 'all' || (filter === 'gaps' ? ['partial', 'non_compliant'].includes(o.status) : o.flags.some((f) => /overdue|Never/.test(f.text))));
  const addLib = async () => {
    try { const r = await apiPost('/legal', { library_keys: picked }); message.success(`${r.added} added`); setLib(false); setPicked([]); load(); } catch (e) { message.error(errText(e)); }
  };
  return (
    <div style={page}>
      <PageHead icon={<BookOutlined />} title="Legal register" text="The laws and standards that apply to you, evaluated on a schedule with evidence. Gaps become tracked actions."
        extra={d.can_manage && <Space wrap><Button onClick={() => setLib(true)}>Add from library</Button><Button type="primary" icon={<PlusOutlined />} onClick={() => setEdit({ open: true, rec: null })}>Add</Button></Space>} />
      <Tabs activeKey={['updates', 'calendar'].includes(view) ? view : 'register'} onChange={go} items={[{ key: 'register', label: 'Your requirements' }, { key: 'updates', label: 'Law updates' }, { key: 'calendar', label: 'Calendar' }]} />
      {view === 'updates' && <LawUpdates onRegister={load} />}
      {view === 'calendar' && <LegalCalendar />}
      {!['updates', 'calendar'].includes(view) && <>
      <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
        <Col xs={12} md={6}><Card size="small"><Statistic title="Requirements" value={d.stats.total || 0} /></Card></Col>
        <Col xs={12} md={6}><Card size="small"><Statistic title="Compliant (of assessed)" value={d.stats.compliance_pct ?? '–'} suffix={d.stats.compliance_pct != null ? '%' : ''} /></Card></Col>
        <Col xs={12} md={6}><Card size="small"><Statistic title="Gaps" value={d.stats.gaps || 0} valueStyle={{ color: d.stats.gaps ? '#cf1322' : undefined }} /></Card></Col>
        <Col xs={12} md={6}><Card size="small"><Statistic title="Evaluation due" value={d.stats.overdue || 0} valueStyle={{ color: d.stats.overdue ? '#d46b08' : undefined }} /></Card></Col>
      </Row>
      <Select value={filter} onChange={setFilter} style={{ width: 200, marginBottom: 8 }} options={[{ value: 'all', label: 'All' }, { value: 'gaps', label: 'Gaps only' }, { value: 'due', label: 'Evaluation due' }]} />
      <Table rowKey="id" dataSource={rows} scroll={{ x: 1000 }} expandable={{ expandedRowRender: (o) => (
        <div><Paragraph>{o.requirement}</Paragraph>{o.evidence && <Paragraph type="secondary">Last evidence: {o.evidence}</Paragraph>}
          {o.history.length > 0 && <Timeline items={o.history.slice().reverse().map((h) => ({ children: `${fmt(h.on)} · ${h.by}: ${d.status[h.status]}${h.evidence ? ` (${h.evidence})` : ''}` }))} />}</div>) }}
        columns={[
          { title: 'Requirement', render: (_, o) => <><Text strong>{o.title}</Text><br /><Text type="secondary">{[o.reference, o.jurisdiction].filter(Boolean).join(' · ')}</Text></> },
          { title: 'Owner', dataIndex: 'owner' },
          { title: 'Status', dataIndex: 'status', render: (s) => <Tag color={ST_COLOR[s]}>{d.status[s]}</Tag> },
          { title: 'Next evaluation', dataIndex: 'next_due', render: fmt },
          { title: 'Attention', render: (_, o) => <Flags flags={o.flags} /> },
          ...(d.can_manage ? [{ title: '', width: 190, render: (_, o) => <Space size={0} wrap>
            <Button type="link" onClick={() => setEvalRec(o)}>Evaluate</Button>
            <Button type="link" onClick={() => setEdit({ open: true, rec: o })}>Edit</Button>
            <Popconfirm title="Remove from the register?" onConfirm={async () => { await apiDelete(`/legal/${o.id}`).catch((e) => message.error(errText(e))); load(); }}><Button type="link" danger>Remove</Button></Popconfirm>
          </Space> }] : []),
        ]} />
      </>}
      <EditDrawer open={edit.open} rec={edit.rec} meta={d} onClose={() => setEdit({ open: false, rec: null })} onSaved={() => { setEdit({ open: false, rec: null }); load(); }} />
      <EvalModal rec={evalRec} meta={d} onClose={() => setEvalRec(null)} onSaved={() => { setEvalRec(null); load(); }} />
      <Modal open={lib} onCancel={() => setLib(false)} onOk={addLib} okButtonProps={{ disabled: !picked.length }} okText={`Add ${picked.length || ''}`} title="Starter library" width={760}>
        <Paragraph type="secondary">Plain summaries of common requirements. Add the ones that apply, then evaluate them. Check the official text: summaries are not legal advice.</Paragraph>
        <Checkbox.Group value={picked} onChange={setPicked} style={{ width: '100%' }}>
          {d.library.map((x) => (
            <div key={x.key} style={{ padding: '6px 0', borderBottom: '1px solid #f0f0f0' }}>
              <Checkbox value={x.key} disabled={x.added}><Text strong>{x.title}</Text> <Text type="secondary">({x.reference}, {x.jurisdiction}){x.added ? ' · already added' : ''}</Text></Checkbox>
              <div style={{ paddingLeft: 24, fontSize: 12, color: '#667' }}>{x.requirement}</div>
            </div>
          ))}
        </Checkbox.Group>
      </Modal>
    </div>
  );
}
