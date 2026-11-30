// Supplier and contractor evaluation on safety and environmental criteria. A failed or expired evaluation stops the
// contractor at the site gate. Data: /api/supplier-evals.
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Card, Checkbox, Form, Input, InputNumber, Modal, Radio, Select, Skeleton, Space, Table, Tag, Typography, message } from 'antd';
import { PlusOutlined, ShopOutlined } from '@ant-design/icons';
import { apiGet, apiPost } from '../../services/api';
import { errData, errText, fmt, PageHead, page } from './common';

const { Text, Paragraph } = Typography;
const BAND = { approved: ['green', 'Approved'], conditional: ['gold', 'Conditional'], rejected: ['red', 'Rejected'] };
const SCALE = ['0 None', '1 Poor', '2 Basic', '3 Good', '4 Excellent'];

const EvalModal = ({ open, meta, preset, onClose, onSaved }) => {
  const [form] = Form.useForm();
  const [warn, setWarn] = useState(null);
  const firm = Form.useWatch('firm_id', form);
  useEffect(() => { if (open) { form.resetFields(); setWarn(null); if (preset) form.setFieldsValue(preset); } }, [open, preset, form]);
  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    const answers = {}; meta.criteria.forEach((c) => { answers[c.key] = v[`c_${c.key}`]; });
    try {
      const r = await apiPost('/supplier-evals', { firm_id: v.firm_id || null, supplier_name: v.supplier_name, supplies: v.supplies, conditions: v.conditions, answers,
        stats: { trir: v.trir, fatalities_3y: v.fatalities_3y, env_incidents_3y: v.env_incidents_3y, iso45001: !!v.iso45001, iso14001: !!v.iso14001 } });
      const b = r.data.band;
      message[b === 'rejected' ? 'warning' : 'success'](`${r.data.supplier_name}: ${BAND[b][1]} (${r.data.score}/100)`);
      onSaved();
    } catch (e) {
      const x = errData(e);
      if (x.band) setWarn(x); else message.error(errText(e));
    }
  };
  return (
    <Modal open={open} onCancel={onClose} onOk={save} okText="Save evaluation" title="Evaluate a supplier" width={760} destroyOnClose>
      <Form form={form} layout="vertical">
        <Space wrap>
          <Form.Item name="firm_id" label="Contractor on your list (optional)"><Select allowClear showSearch optionFilterProp="label" style={{ width: 260 }}
            options={meta.firms.map((f) => ({ value: f.id, label: `${f.name}${f.trade ? ` · ${f.trade}` : ''}` }))} /></Form.Item>
          {!firm && <Form.Item name="supplier_name" label="Or supplier name" rules={[{ required: !firm, message: 'Name the supplier' }]}><Input style={{ width: 240 }} /></Form.Item>}
        </Space>
        <Form.Item name="supplies" label="What they supply or do"><Input placeholder="e.g. scaffolding, chemicals, waste collection" /></Form.Item>
        {meta.criteria.map((c) => (
          <Form.Item key={c.key} name={`c_${c.key}`} label={`${c.label} (weight ${c.weight})`} rules={[{ required: true, message: 'Score it' }]} style={{ marginBottom: 10 }}>
            <Radio.Group optionType="button" options={SCALE.map((l, i) => ({ value: i, label: l }))} />
          </Form.Item>
        ))}
        <Space wrap>
          <Form.Item name="trir" label="Their TRIR"><InputNumber min={0} step={0.1} /></Form.Item>
          <Form.Item name="fatalities_3y" label="Fatalities (3 years)"><InputNumber min={0} /></Form.Item>
          <Form.Item name="env_incidents_3y" label="Environmental incidents (3 years)"><InputNumber min={0} /></Form.Item>
        </Space>
        <Space wrap>
          <Form.Item name="iso45001" valuePropName="checked"><Checkbox>ISO 45001 certified</Checkbox></Form.Item>
          <Form.Item name="iso14001" valuePropName="checked"><Checkbox>ISO 14001 certified</Checkbox></Form.Item>
        </Space>
        {warn && <Alert type="warning" showIcon style={{ marginBottom: 8 }} message={warn.error} description={(warn.reasons || []).join('. ')} />}
        <Form.Item name="conditions" label="Conditions (needed for a conditional approval)"><Input.TextArea rows={2} placeholder="e.g. supervisor on site at all times; send RAMS 5 days before work" /></Form.Item>
      </Form>
    </Modal>
  );
};

export default function SupplierEvalPage() {
  const [d, setD] = useState(null);
  const [modal, setModal] = useState({ open: false, preset: null });
  const load = useCallback(async () => { try { setD(await apiGet('/supplier-evals')); } catch (e) { message.error(errText(e)); setD({ current: [], history: [], criteria: [], firms: [] }); } }, []);
  useEffect(() => { load(); }, [load]);
  if (!d) return <div style={page}><Skeleton active /></div>;
  const evaluated = new Set(d.current.filter((x) => x.firm_id).map((x) => x.firm_id));
  const never = d.firms.filter((f) => !evaluated.has(f.id));
  const attention = d.current.filter((x) => x.band === 'rejected' || x.expired || x.due_soon);
  return (
    <div style={page}>
      <PageHead icon={<ShopOutlined />} title="Supplier evaluation" text={`Weighted safety and environmental scorecard: ${d.pass}+ approved, ${d.conditional}-${d.pass - 1} conditional, below ${d.conditional} rejected. Valid 12 months.`}
        extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => setModal({ open: true, preset: null })}>Evaluate</Button>} />
      <Alert type="info" showIcon style={{ marginBottom: 12 }} message="A contractor whose latest evaluation is rejected or out of date is refused at the Contractors gate check until a new evaluation passes. Contractors never evaluated follow the gate rules they had before." />
      {attention.length > 0 && <Alert type="warning" showIcon style={{ marginBottom: 12 }} message="Needs attention"
        description={attention.map((x) => <div key={x.id}>{x.supplier_name}: {x.band === 'rejected' ? 'rejected' : x.expired ? `expired ${fmt(x.valid_until)}` : `expires ${fmt(x.valid_until)}`}</div>)} />}
      <Card size="small" title="Current status">
        <Table rowKey="id" dataSource={d.current} scroll={{ x: 800 }} columns={[
          { title: 'Supplier', render: (_, x) => <><Text strong>{x.supplier_name}</Text><br /><Text type="secondary">{x.supplies}</Text></> },
          { title: 'Score', dataIndex: 'score', render: (s) => `${s}/100` },
          { title: 'Result', render: (_, x) => <><Tag color={BAND[x.band][0]}>{BAND[x.band][1]}</Tag>{x.expired && <Tag color="red">expired</Tag>}{x.due_soon && <Tag color="orange">expires soon</Tag>}</> },
          { title: 'Why', render: (_, x) => <Text style={{ fontSize: 12 }}>{x.reasons.join('. ')}{x.conditions ? ` Conditions: ${x.conditions}` : ''}</Text> },
          { title: 'Valid until', dataIndex: 'valid_until', render: fmt },
          { title: '', render: (_, x) => <Button type="link" onClick={() => setModal({ open: true, preset: x.firm_id ? { firm_id: x.firm_id } : { supplier_name: x.supplier_name, supplies: x.supplies } })}>Re-evaluate</Button> },
        ]} />
      </Card>
      {never.length > 0 && <Card size="small" title={`Contractors not evaluated yet (${never.length})`} style={{ marginTop: 12 }}>
        <Space wrap>{never.map((f) => <Button key={f.id} onClick={() => setModal({ open: true, preset: { firm_id: f.id } })}>{f.name}</Button>)}</Space>
      </Card>}
      <Paragraph type="secondary" style={{ marginTop: 12, fontSize: 12 }}>Hard rules: no risk assessments or no evidence of competence means rejected; a fatality in the last 3 years or TRIR above 5 means conditional at best.</Paragraph>
      <EvalModal open={modal.open} preset={modal.preset} meta={d} onClose={() => setModal({ open: false })} onSaved={() => { setModal({ open: false }); load(); }} />
    </div>
  );
}
