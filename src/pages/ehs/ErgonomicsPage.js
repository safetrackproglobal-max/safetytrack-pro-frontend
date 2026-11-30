// Ergonomics: RULA (upper body, seated or standing tasks) and REBA (whole body, handling) scored on the server from the
// standard tables. A high score needs an owner and becomes a CAPA action; a re-assessment after the change shows before / after.
// The NIOSH lifting equation lives in HSE > General Industry. Data: /api/ergonomics.
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Card, Checkbox, Col, Form, Input, Modal, Radio, Row, Select, Skeleton, Space, Statistic, Table, Tag, Typography, message } from 'antd';
import { PlusOutlined, UserSwitchOutlined } from '@ant-design/icons';
import { apiDelete, apiGet, apiPost } from '../../services/api';
import { errData, errText, fmt, OwnerDue, ownerDuePayload, PageHead, page } from './common';

const { Text, Paragraph, Title } = Typography;
const ARM = [[1, '20° back to 20° forward'], [2, 'More than 20° back, or 20-45° forward'], [3, '45-90° forward'], [4, 'More than 90° forward']];
const RULA = [
  ['Upper arm', [['upper_arm', ARM]], [['shoulder_raised', 'Shoulder raised'], ['arm_abducted', 'Arm out to the side'], ['arm_supported', 'Arm supported or leaning (-1)']]],
  ['Lower arm', [['lower_arm', [[1, '60-100° bent'], [2, 'Less than 60° or more than 100°']]]], [['lower_arm_out', 'Working across the body or out to the side']]],
  ['Wrist', [['wrist', [[1, 'Straight'], [2, 'Bent up to 15°'], [3, 'Bent more than 15°']]], ['wrist_twist', [[1, 'Twisted mainly mid-range'], [2, 'Twisted near the end of range']]]], [['wrist_bent', 'Bent sideways']]],
  ['Arm load and use', [['force_a', [[0, 'Under 2 kg, now and then'], [1, '2-10 kg, now and then'], [2, '2-10 kg held or repeated'], [3, 'Over 10 kg held or repeated, or shock']]]], [['muscle_a', 'Held more than 1 min or repeated more than 4 times a minute']]],
  ['Neck', [['neck', [[1, '0-10° forward'], [2, '10-20° forward'], [3, 'More than 20° forward'], [4, 'Bent back']]]], [['neck_twist', 'Twisted'], ['neck_side', 'Bent sideways']]],
  ['Trunk', [['trunk', [[1, 'Upright or well supported seated'], [2, '0-20° forward'], [3, '20-60° forward'], [4, 'More than 60° forward']]]], [['trunk_twist', 'Twisted'], ['trunk_side', 'Bent sideways']]],
  ['Legs, body load and use', [['legs', [[1, 'Legs and feet supported, weight even'], [2, 'Not supported or uneven']]], ['force_b', [[0, 'Under 2 kg, now and then'], [1, '2-10 kg, now and then'], [2, '2-10 kg held or repeated'], [3, 'Over 10 kg held or repeated, or shock']]]], [['muscle_b', 'Held more than 1 min or repeated more than 4 times a minute']]],
];
const REBA = [
  ['Trunk', [['trunk', [[1, 'Upright'], [2, '0-20° forward or back'], [3, '20-60° forward, or more than 20° back'], [4, 'More than 60° forward']]]], [['trunk_twist', 'Twisted or bent sideways']]],
  ['Neck', [['neck', [[1, '0-20° forward'], [2, 'More than 20° forward, or bent back']]]], [['neck_twist', 'Twisted or bent sideways']]],
  ['Legs', [['legs', [[1, 'Both feet, walking or sitting'], [2, 'One leg, or unstable']]], ['knee_bend', [[0, 'Knees fairly straight'], [1, 'Knees bent 30-60°'], [2, 'Knees bent more than 60°']]]], []],
  ['Load', [['load', [[0, 'Under 5 kg'], [1, '5-10 kg'], [2, 'Over 10 kg']]]], [['shock', 'Shock or sudden force']]],
  ['Upper arm', [['upper_arm', ARM]], [['shoulder_raised', 'Shoulder raised'], ['arm_abducted', 'Arm out to the side'], ['arm_supported', 'Arm supported or leaning (-1)']]],
  ['Lower arm and wrist', [['lower_arm', [[1, '60-100° bent'], [2, 'Less than 60° or more than 100°']]], ['wrist', [[1, 'Bent 0-15°'], [2, 'Bent more than 15°']]]], [['wrist_twist', 'Wrist twisted or bent sideways']]],
  ['Grip and activity', [['coupling', [[0, 'Good handle or grip'], [1, 'Fair grip'], [2, 'Poor grip'], [3, 'Unsafe, no handle']]]], [['activity', 'One or more body parts held still more than 1 min / small movements repeated more than 4 times a minute / rapid large changes or unstable base (tick = 1)']]],
];
const LV_COLOR = { acceptable: 'green', negligible: 'green', investigate: 'gold', low: 'gold', change_soon: 'orange', medium: 'orange', high: 'red', change_now: 'red', very_high: 'red' };

const AssessModal = ({ open, previous, people, onClose, onSaved }) => {
  const [form] = Form.useForm();
  const [need, setNeed] = useState(null);
  const method = Form.useWatch('method', form) || 'rula';
  useEffect(() => { if (open) { form.resetFields(); setNeed(null); form.setFieldsValue(previous ? { method: previous.method, task: previous.task, location: previous.location } : { method: 'rula' }); } }, [open, previous, form]);
  const sections = method === 'rula' ? RULA : REBA;
  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    const inputs = {};
    sections.forEach(([, sel, ticks]) => { sel.forEach(([k]) => { inputs[k] = v[k]; }); ticks.forEach(([k]) => { inputs[k] = v[k] ? 1 : 0; }); });
    try {
      const r = await apiPost('/ergonomics', { method, task: v.task, location: v.location, notes: v.notes, inputs, previous_id: previous?.id, ...(need ? ownerDuePayload(v) : {}) });
      const x = r.data;
      message[x.needs_change ? 'warning' : 'success'](`${method.toUpperCase()} ${x.score}: ${x.level_text}${x.before ? ` (was ${x.before.score})` : ''}`);
      onSaved();
    } catch (e) { const x = errData(e); if (x.needs_action) setNeed(x); else message.error(errText(e)); }
  };
  return (
    <Modal open={open} onCancel={onClose} onOk={save} okText="Score and save" width={820} destroyOnClose title={previous ? `Re-assess after changes: ${previous.task}` : 'New posture assessment'}>
      <Form form={form} layout="vertical">
        <Space wrap>
          <Form.Item name="method" label="Method"><Radio.Group optionType="button" disabled={!!previous} options={[{ value: 'rula', label: 'RULA (upper body)' }, { value: 'reba', label: 'REBA (whole body)' }]} /></Form.Item>
          <Form.Item name="task" label="Task" rules={[{ required: true, min: 3 }]}><Input style={{ width: 260 }} /></Form.Item>
          <Form.Item name="location" label="Where"><Input style={{ width: 180 }} /></Form.Item>
        </Space>
        <Paragraph type="secondary">Watch the task and score the worst posture held or repeated most. Score the side under more load.</Paragraph>
        <Row gutter={12}>
          {sections.map(([title, sel, ticks]) => (
            <Col xs={24} md={12} key={title}>
              <Card size="small" title={title} style={{ marginBottom: 10 }}>
                {sel.map(([k, opts]) => (
                  <Form.Item key={k} name={k} initialValue={opts[0][0]} style={{ marginBottom: 8 }}>
                    <Select options={opts.map(([val, label]) => ({ value: val, label }))} />
                  </Form.Item>
                ))}
                {ticks.map(([k, label]) => (k === 'activity'
                  ? <Form.Item key={k} name={k} initialValue={0} label="Activity (0-3)" style={{ marginBottom: 0 }}><Radio.Group options={[0, 1, 2, 3]} /></Form.Item>
                  : <Form.Item key={k} name={k} valuePropName="checked" style={{ marginBottom: 2 }}><Checkbox>{label}</Checkbox></Form.Item>))}
              </Card>
            </Col>
          ))}
        </Row>
        <Form.Item name="notes" label="Notes"><Input.TextArea rows={2} placeholder="What makes the posture bad, ideas to fix it" /></Form.Item>
        {need && <><Alert type="error" showIcon message={need.error} style={{ marginBottom: 8 }} /><OwnerDue people={people} /></>}
      </Form>
    </Modal>
  );
};

export default function ErgonomicsPage() {
  const [d, setD] = useState(null);
  const [modal, setModal] = useState({ open: false, previous: null });
  const load = useCallback(async () => { try { setD(await apiGet('/ergonomics')); } catch (e) { message.error(errText(e)); setD({ data: [] }); } }, []);
  useEffect(() => { load(); }, [load]);
  if (!d) return <div style={page}><Skeleton active /></div>;
  return (
    <div style={page}>
      <PageHead icon={<UserSwitchOutlined />} title="Ergonomics" text="Score awkward postures with RULA or REBA. High scores become actions, and a re-check after the change shows it worked."
        extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => setModal({ open: true, previous: null })}>New assessment</Button>} />
      <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
        <Col xs={12} md={6}><Card size="small"><Statistic title="Assessments" value={d.data.length} /></Card></Col>
        <Col xs={12} md={6}><Card size="small"><Statistic title="High scores not yet re-checked" value={d.open_high || 0} valueStyle={{ color: d.open_high ? '#cf1322' : undefined }} /></Card></Col>
      </Row>
      <Table rowKey="id" dataSource={d.data} scroll={{ x: 800 }} columns={[
        { title: 'Task', render: (_, e) => <><Text strong>{e.task}</Text><br /><Text type="secondary">{e.location}</Text></> },
        { title: 'Method', dataIndex: 'method', render: (m) => m.toUpperCase() },
        { title: 'Score', render: (_, e) => <><Title level={4} style={{ margin: 0, display: 'inline' }}>{e.score}</Title> <Tag color={LV_COLOR[e.level]}>{e.level_text}</Tag></> },
        { title: 'Follow-up', render: (_, e) => (<>{e.capa_id && <Tag>CAPA #{e.capa_id}</Tag>}{e.previous_id && <Tag color="blue">re-check</Tag>}{e.needs_change && !e.rechecked && <Tag color="red">needs re-check after change</Tag>}{e.rechecked && <Tag color="green">re-checked</Tag>}</>) },
        { title: 'By', render: (_, e) => <><Text>{e.by}</Text><br /><Text type="secondary">{fmt(e.created_at)}</Text></> },
        { title: '', render: (_, e) => <Space size={0}>{e.needs_change && <Button type="link" onClick={() => setModal({ open: true, previous: e })}>Re-assess</Button>}
          <Button type="link" danger onClick={async () => { try { await apiDelete(`/ergonomics/${e.id}`); load(); } catch (x) { message.error(errText(x)); } }}>Delete</Button></Space> },
      ]} />
      <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 8 }}>RULA: McAtamney and Corlett (1993). REBA: Hignett and McAtamney (2000). Scores come from the published tables. For lifting and lowering limits use the NIOSH equation in HSE &gt; General Industry.</Paragraph>
      <AssessModal open={modal.open} previous={modal.previous} people={d.people || []} onClose={() => setModal({ open: false })} onSaved={() => { setModal({ open: false }); load(); }} />
    </div>
  );
}
