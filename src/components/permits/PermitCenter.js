// src/components/permits/PermitCenter.js
// Permit-to-work register with the 12 standard international permit types.
import React, { useCallback, useEffect, useState } from 'react';
import {
  Button, Card, Col, Row, Table, Tag, Space, Input, Select, Modal, message, Typography, Alert, Steps, Tooltip, Empty, Form, DatePicker,
} from 'antd';
import dayjs from 'dayjs';
import { useHistory } from 'react-router-dom';
import {
  PlusOutlined, FilePdfOutlined, SendOutlined, PlayCircleOutlined, PauseCircleOutlined, CheckSquareOutlined,
  StopOutlined, EditOutlined, ReloadOutlined, AppstoreAddOutlined, LinkOutlined, WarningOutlined,
} from '@ant-design/icons';
import { apiGet, apiPost } from '../../services/api';
import PermitLinks from './PermitLinks';
import { CrewButton } from './PermitCrew';
import permitService from '../../services/permitService';
import PermitWizard from './PermitWizard';
import SubmitForApproval from '../submissions/SubmitForApproval';
import { PermitFloodTag } from '../flood/FloodPlanning';
import './Permits.css';

const { Text, Paragraph } = Typography;
export const PERMIT_STATUS = {
  draft: { color: 'default', label: 'Draft' },
  in_approval: { color: 'processing', label: 'In approval' },
  approved: { color: 'cyan', label: 'Approved — ready to activate' },
  active: { color: 'success', label: 'Active' },
  suspended: { color: 'warning', label: 'Suspended' },
  expired: { color: 'error', label: 'Expired' },
  closed: { color: 'default', label: 'Closed' },
  rejected: { color: 'error', label: 'Rejected — edit and resend' },
  cancelled: { color: 'default', label: 'Cancelled' },
};
const RISK_COLOR = { Low: 'green', Medium: 'gold', High: 'volcano', Extreme: 'red' };
const HAZ_LABEL = { excavation: 'Excavation', lifting: 'Lifting', chemical_transfer: 'Chemical transfer', work_at_height: 'Height', hot_work: 'Hot work', confined_space: 'Confined space', electrical: 'Electrical' };

function RaisePermitAction({ permit, onClose }) {
  const [form] = Form.useForm();
  const [people, setPeople] = useState([]);
  const history = useHistory();
  useEffect(() => {
    apiGet('/inspections/people').then((r) => setPeople(r.data || [])).catch(() => {});
    form.setFieldsValue({ title: `Clear what stops permit ${permit.permit_number}`.slice(0, 255), due_date: dayjs().add(2, 'day'), priority: 'high' });
  }, [permit, form]);
  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    try {
      const r = await apiPost('/capa', { ...v, due_date: v.due_date.format('YYYY-MM-DD'), source_type: 'permit', source_id: permit.id });
      message.success(`${r.data?.number || 'Action'} raised`); onClose(); history.push(`/capa?open=${r.data?.id}`);
    } catch (e) { message.error(e?.data?.error || e?.response?.data?.error || e?.message || 'Could not raise the action'); }
  };
  return (
    <Modal open onCancel={onClose} onOk={save} okText="Raise action" title={`Raise an action: ${permit.permit_number}`} destroyOnClose data-testid="permit-raise">
      <Paragraph type="secondary" style={{ fontSize: 12 }}>What stopped the permit becomes the problem statement of the action (CAPA).</Paragraph>
      <Form form={form} layout="vertical">
        <Form.Item name="title" label="What needs fixing" rules={[{ required: true, min: 5 }]}><Input maxLength={255} /></Form.Item>
        <Form.Item name="owner_id" label="Owner" rules={[{ required: true, message: 'Choose the owner' }]}><Select showSearch optionFilterProp="label" options={people.map((p) => ({ value: p.id, label: p.name }))} /></Form.Item>
        <Row gutter={10}>
          <Col span={12}><Form.Item name="due_date" label="Due" rules={[{ required: true }]}><DatePicker style={{ width: '100%' }} /></Form.Item></Col>
          <Col span={12}><Form.Item name="priority" label="Priority"><Select options={['critical', 'high', 'medium', 'low'].map((x) => ({ value: x, label: x }))} /></Form.Item></Col>
        </Row>
      </Form>
    </Modal>
  );
}

const timeLeft = (end) => {
  if (!end) return null;
  const ms = new Date(end) - new Date();
  if (ms <= 0) return 'ended';
  const h = Math.floor(ms / 3600000);
  return h >= 48 ? `${Math.floor(h / 24)} days left` : `${h} h ${Math.floor((ms % 3600000) / 60000)} min left`;
};

function PermitCenter() {
  const [catalog, setCatalog] = useState(null);
  const [permits, setPermits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState({ status: undefined, q: '' });
  const [pickerOpen, setPickerOpen] = useState(false);
  const [wizard, setWizard] = useState(null);        // { type } | { permit }
  const [submitDoc, setSubmitDoc] = useState(null);
  const [gate, setGate] = useState(null);           // {permit, gate, error}
  const [reason, setReason] = useState('');
  const [linksFor, setLinksFor] = useState(null);
  const [why, setWhy] = useState(null);
  const [raiseFor, setRaiseFor] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (filter.status && filter.status !== 'expired') params.status = filter.status;
      if (filter.q) params.q = filter.q;
      let list = (await permitService.list(params)).permits || [];
      if (filter.status === 'expired') list = list.filter((p) => p.status === 'expired');
      setPermits(list);
    } catch (e) { message.error(e.message); }
    finally { setLoading(false); }
  }, [filter]);

  useEffect(() => { permitService.catalog().then(setCatalog).catch((e) => message.error(e.message)); }, []);
  useEffect(() => { load(); }, [load]);

  const openPermit = async (id) => {
    try { setWizard({ permit: (await permitService.get(id)).permit }); } catch (e) { message.error(e.message); }
  };

  const changeStatus = (p, action) => {
    const labels = { activate: 'Activate', suspend: 'Suspend', close: 'Close out', cancel: 'Cancel' };
    let notes = '';
    Modal.confirm({
      title: `${labels[action]} permit ${p.permit_number}?`,
      content: (
        <div>
          {action === 'activate' && <Paragraph>Confirm all precautions are in place and the gas test (if required) is acceptable. Work may start once the permit is active.</Paragraph>}
          {action === 'suspend' && <Paragraph>Work must stop. Use this for alarms, changed conditions or shift breaks. You can activate it again later.</Paragraph>}
          {action === 'close' && <Paragraph>Confirm the work is complete, the area is left safe and clean and isolations are removed.</Paragraph>}
          {action === 'cancel' && <Paragraph>The permit can no longer be used.</Paragraph>}
          <Input.TextArea rows={3} placeholder={action === 'close' ? 'Close-out notes (required)' : 'Notes (optional)'} onChange={(e) => { notes = e.target.value; }} />
        </div>
      ),
      okText: labels[action],
      okButtonProps: { danger: action === 'cancel' || action === 'suspend' },
      onOk: async () => {
        try { await permitService.setStatus(p.id, action, notes); message.success(`Permit ${labels[action].toLowerCase()}d`); load(); }
        catch (e) {
          if (e.data?.code === 'GATE_BLOCKED' && e.data?.gate) { setReason(''); setGate({ permit: p, gate: e.data.gate, error: e.message }); load(); return; }
          message.error(e.message); throw e;
        }
      },
    });
  };

  const columns = [
    {
      title: 'Permit', key: 'p',
      render: (_, p) => (
        <div className="pm-cell">
          <b>{p.permit_number}</b>
          <span>{p.title}</span>
          <Text type="secondary" className="pm-small">{(catalog?.types || []).find((t) => t.key === p.permit_type)?.name || 'Custom permit'}</Text>
          {(p.hazards || []).length > 0 && <div>{p.hazards.map((h) => <Tag key={h} style={{ fontSize: 12, marginTop: 2 }}>{HAZ_LABEL[h] || h}</Tag>)}</div>}
        </div>
      ),
    },
    { title: 'Location', dataIndex: 'location', responsive: ['md'] },
    {
      title: 'Validity', key: 'v', responsive: ['lg'],
      render: (_, p) => (p.start_at ? (
        <div className="pm-small">
          {new Date(p.start_at).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })} → {new Date(p.end_at).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
          {p.status === 'active' && <div><Tag color="green">{timeLeft(p.end_at)}</Tag></div>}
        </div>
      ) : '—'),
    },
    { title: 'Risk', dataIndex: 'risk_level', width: 90, render: (r) => (r ? <Tag color={RISK_COLOR[r]}>{r}</Tag> : '—') },
    { title: 'Rain', key: 'rain', width: 120, render: (_, p) => (p.flood?.level ? <PermitFloodTag flood={p.flood} /> : '—') },
    { title: 'Status', dataIndex: 'status', width: 210, render: (s, p) => (
      <div>
        <Tag color={PERMIT_STATUS[s]?.color}>{PERMIT_STATUS[s]?.label || s}</Tag>
        {p.last_block && <div style={{ marginTop: 4 }}><Tag color="red" icon={<WarningOutlined />}>Blocked</Tag>
          <Button size="small" type="link" style={{ padding: 0 }} onClick={() => setWhy(p)}>View reason</Button>
          <Button size="small" type="link" style={{ padding: '0 0 0 6px' }} onClick={() => setRaiseFor(p)}>Raise action</Button></div>}
        {(p.overrides || []).length > 0 && <div style={{ marginTop: 4 }}><Tag color="orange">Started despite blockers</Tag></div>}
      </div>) },
    {
      title: '', key: 'a', width: 260,
      render: (_, p) => (
        <Space wrap size={4}>
          <Tooltip title={p.editable ? 'Edit' : 'View'}><Button size="small" icon={<EditOutlined />} onClick={() => openPermit(p.id)} /></Tooltip>
          <Tooltip title="Crew, hazards and linked records"><Button size="small" icon={<LinkOutlined />} onClick={() => setLinksFor(p)} aria-label="Crew, hazards and linked records" /></Tooltip>
          {!['closed', 'cancelled'].includes(p.status) && <CrewButton permitId={p.id} name={p.permit_number} crew={p.crew} onChanged={load} />}
          {p.document_id && <Tooltip title="Download permit PDF"><Button size="small" icon={<FilePdfOutlined />} onClick={() => permitService.downloadDocument(p.document_id, `${p.permit_number}.pdf`)} /></Tooltip>}
          {p.editable && p.document_id && <Button size="small" icon={<SendOutlined />} onClick={() => setSubmitDoc({ id: p.document_id, title: `${p.permit_number} — ${p.title}` })}>Send for approval</Button>}
          {['approved', 'suspended'].includes(p.status) && <Button size="small" type="primary" icon={<PlayCircleOutlined />} onClick={() => changeStatus(p, 'activate')}>{p.status === 'suspended' ? 'Resume' : 'Activate'}</Button>}
          {p.status === 'active' && <Button size="small" icon={<PauseCircleOutlined />} onClick={() => changeStatus(p, 'suspend')}>Suspend</Button>}
          {['active', 'suspended', 'approved', 'expired'].includes(p.status) && <Button size="small" icon={<CheckSquareOutlined />} onClick={() => changeStatus(p, 'close')}>Close out</Button>}
          {['draft', 'rejected', 'approved', 'in_approval'].includes(p.status) && <Tooltip title="Cancel permit"><Button size="small" danger icon={<StopOutlined />} onClick={() => changeStatus(p, 'cancel')} /></Tooltip>}
        </Space>
      ),
    },
  ];

  const counts = permits.reduce((m, p) => ({ ...m, [p.status]: (m[p.status] || 0) + 1 }), {});

  return (
    <div>
      <Card style={{ marginBottom: 16 }}>
        <Steps size="small" items={[
          { title: 'Choose permit type', description: 'International standard templates' },
          { title: 'Fill in & assess risk', description: 'Hazards, precautions, gas tests, documents' },
          { title: 'Send for approval', description: 'Area authority, HSE, client sign or stamp' },
          { title: 'Activate → close out', description: 'Suspend any time conditions change' },
        ]} />
      </Card>
      <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
        {['active', 'approved', 'in_approval', 'expired'].map((s) => (
          <Col xs={12} md={6} key={s}>
            <Card size="small" hoverable onClick={() => setFilter((f) => ({ ...f, status: f.status === s ? undefined : s }))} className={filter.status === s ? 'pm-kpi pm-kpi-on' : 'pm-kpi'}>
              <div className="pm-kpi-n">{counts[s] || 0}</div>
              <Tag color={PERMIT_STATUS[s].color}>{PERMIT_STATUS[s].label.split(' —')[0]}</Tag>
            </Card>
          </Col>
        ))}
      </Row>
      <Space style={{ width: '100%', justifyContent: 'space-between', marginBottom: 12 }} wrap>
        <Space wrap>
          <Input.Search allowClear placeholder="Search number, title or location" style={{ width: 280 }} onSearch={(q) => setFilter((f) => ({ ...f, q }))} />
          <Select allowClear placeholder="All statuses" style={{ width: 210 }} value={filter.status}
            onChange={(v) => setFilter((f) => ({ ...f, status: v }))}
            options={Object.entries(PERMIT_STATUS).map(([k, v]) => ({ value: k, label: v.label.split(' —')[0] }))} />
          <Button icon={<ReloadOutlined />} onClick={load} />
        </Space>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setPickerOpen(true)} disabled={!catalog}>New permit</Button>
      </Space>
      <Table rowKey="id" loading={loading} dataSource={permits} columns={columns} scroll={{ x: 900 }} pagination={{ pageSize: 15 }}
        expandable={{
          rowExpandable: (p) => !!p.last_block || (p.overrides || []).length > 0,
          expandedRowRender: (p) => (
            <div data-testid="permit-reasons">
              {p.last_block && <div style={{ marginBottom: 8 }}><Text strong>Start refused {new Date(p.last_block.at).toLocaleString()}{p.last_block.by_name ? ` (tried by ${p.last_block.by_name})` : ''}:</Text>
                <ul style={{ margin: '4px 0 0', paddingLeft: 18 }}>{p.last_block.blockers.map((b) => <li key={b}>{b}</li>)}</ul></div>}
              {(p.overrides || []).map((o) => (
                <div key={o.at} style={{ marginBottom: 6 }}><Text strong>Started despite blockers {new Date(o.at).toLocaleString()}. Reason: </Text><Text>{o.reason}</Text>
                  {(o.blockers || []).length > 0 && <div><Text type="secondary" style={{ fontSize: 12 }}>Blockers at the time: {o.blockers.join(' ')}</Text></div>}</div>
              ))}
            </div>
          ),
        }}
        locale={{ emptyText: <Empty description="No permits yet — click New permit" /> }} />

      <Modal open={pickerOpen} onCancel={() => setPickerOpen(false)} footer={null} width={1000} title="Choose a permit type">
        <Alert type="info" showIcon style={{ marginBottom: 12 }}
          message="Each type comes with its own risk assessment, precautions, required documents, PPE and sign-off roles"
          description="Everything is a starting point — you can change, remove or add items for your job." />
        <Row gutter={[12, 12]}>
          {(catalog?.types || []).map((t) => (
            <Col xs={24} sm={12} lg={8} key={t.key}>
              <Card size="small" hoverable className="pm-type" style={{ borderTopColor: t.color }}
                onClick={() => { setPickerOpen(false); setWizard({ type: t.key }); }}>
                <b>{t.name}</b>
                <Paragraph type="secondary" className="pm-small" ellipsis={{ rows: 3 }}>{t.description}</Paragraph>
                <Space wrap size={4}>
                  {t.gas_test && <Tag color="orange">Gas test</Tag>}
                  <Tag>{t.validity_hours} h</Tag>
                  <Tag>{t.required_documents.length} documents</Tag>
                </Space>
                <div className="pm-std">{t.standards.join(' · ')}</div>
              </Card>
            </Col>
          ))}
          <Col xs={24} sm={12} lg={8}>
            <Card size="small" hoverable className="pm-type" onClick={() => { setPickerOpen(false); setWizard({ type: 'custom' }); }}>
              <b><AppstoreAddOutlined /> Custom permit</b>
              <Paragraph type="secondary" className="pm-small">Start from a blank form and build your own permit type, hazards and checklist.</Paragraph>
            </Card>
          </Col>
        </Row>
      </Modal>

      <PermitWizard open={!!wizard} catalog={catalog} permitType={wizard?.type} permit={wizard?.permit}
        onClose={() => { setWizard(null); load(); }} onSaved={() => load()} />
      <Modal open={!!gate} title={gate ? `${gate.permit.permit_number}: work cannot start yet` : ''} onCancel={() => setGate(null)} okText="Start with this reason"
        okButtonProps={{ danger: true, disabled: reason.trim().length < 10 }} data-testid="permit-gate"
        onOk={async () => {
          try { await permitService.setStatus(gate.permit.id, 'activate', '', { override_reason: reason.trim() }); message.success('Permit active: the reason is recorded and supervisors are told'); setGate(null); load(); }
          catch (e) { message.error(e.message); }
        }}>
        {gate && (<>
          {gate.gate.blockers.map((b) => <Alert key={b} type="error" showIcon style={{ marginBottom: 6 }} message={b} />)}
          {gate.gate.warnings.map((w) => <Alert key={w} type="warning" showIcon style={{ marginBottom: 6 }} message={w} />)}
          {(gate.gate.passed || []).length > 0 && <Paragraph type="secondary" style={{ fontSize: 12 }}>Passed: {gate.gate.passed.join(' ')}</Paragraph>}
          <Paragraph style={{ marginTop: 8 }}>Wait for the conditions to improve, or, as a supervisor, start it with a full reason (at least 10 characters). The reason is kept on the permit and supervisors are told.</Paragraph>
          <Input.TextArea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} placeholder="e.g. Emergency pumping: crew stays out of the trench, pumps running, watch posted" />
        </>)}
      </Modal>
      <PermitLinks permit={linksFor} open={!!linksFor} onClose={() => setLinksFor(null)} onSaved={load} />
      <Modal open={!!why} footer={<Space><Button onClick={() => { setRaiseFor(why); setWhy(null); }}>Raise action</Button><Button type="primary" onClick={() => setWhy(null)}>Close</Button></Space>}
        onCancel={() => setWhy(null)} title={why ? `${why.permit_number}: why work could not start` : ''} data-testid="permit-why">
        {why?.last_block && (<>
          <Paragraph type="secondary" style={{ fontSize: 12 }}>Checked {new Date(why.last_block.at).toLocaleString()}{why.last_block.by_name ? ` when ${why.last_block.by_name} tried to start it` : ''}.</Paragraph>
          {why.last_block.blockers.map((b) => <Alert key={b} type="error" showIcon style={{ marginBottom: 6 }} message={b} />)}
          {(why.last_block.warnings || []).map((w) => <Alert key={w} type="warning" showIcon style={{ marginBottom: 6 }} message={w} />)}
        </>)}
      </Modal>
      {raiseFor && <RaisePermitAction permit={raiseFor} onClose={() => setRaiseFor(null)} />}
      <SubmitForApproval open={!!submitDoc} document={submitDoc} onClose={() => setSubmitDoc(null)} onSubmitted={load} />
    </div>
  );
}

export default PermitCenter;
