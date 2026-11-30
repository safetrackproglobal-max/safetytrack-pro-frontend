// Custom forms: safety staff build a form with rules ("if the answer is No -> raise an action"); anyone fills it from a
// phone; rule hits alert staff or raise a CAPA action. Data: /api/forms*.
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Card, Checkbox, DatePicker, Drawer, Empty, Form, Input, InputNumber, List, Modal, Radio, Select, Skeleton, Space, Table, Tag, Typography, message } from 'antd';
import { FormOutlined, MinusCircleOutlined, PlusOutlined } from '@ant-design/icons';
import api, { apiDelete, apiGet, apiPost, apiPut } from '../../services/api';
import { errText, fmt, PageHead, page, saveBlob } from './common';

const { Text, Paragraph } = Typography;
const TYPES = [['yesno', 'Yes / No / N/A'], ['number', 'Number'], ['select', 'Pick from a list'], ['text', 'Short text'], ['textarea', 'Long text'], ['date', 'Date']];
const OPS = [['eq', 'is'], ['ne', 'is not'], ['lt', 'is less than'], ['gt', 'is more than']];

const Builder = ({ open, rec, people, onClose, onSaved }) => {
  const [form] = Form.useForm();
  useEffect(() => {
    if (!open) return;
    form.resetFields();
    form.setFieldsValue(rec ? { ...rec, fields: rec.fields.map((f) => ({ ...f, options: (f.options || []).join(', '), has_rule: !!f.rule, ...(f.rule ? { op: f.rule.op, value: f.rule.value, level: f.rule.level, message: f.rule.message } : {}) })) }
      : { fields: [{ type: 'yesno', label: '', required: true }] });
  }, [open, rec, form]);
  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    const body = { title: v.title, description: v.description, owner_id: v.owner_id || null,
      fields: (v.fields || []).map((f) => ({ label: f.label, type: f.type, required: !!f.required,
        options: f.type === 'select' ? String(f.options || '').split(',').map((s) => s.trim()).filter(Boolean) : [],
        rule: f.has_rule ? { op: f.op, value: f.value, level: f.level || 'alert', message: f.message } : null })) };
    try { rec ? await apiPut(`/forms/${rec.id}`, body) : await apiPost('/forms', body); message.success('Form saved'); onSaved(); } catch (e) { message.error(errText(e)); }
  };
  return (
    <Drawer open={open} onClose={onClose} width={Math.min(860, window.innerWidth)} title={rec ? `Edit: ${rec.title}` : 'New form'} extra={<Button type="primary" onClick={save}>Save</Button>} destroyOnClose>
      <Form form={form} layout="vertical">
        <Form.Item name="title" label="Title" rules={[{ required: true, min: 3 }]}><Input placeholder="e.g. Daily eyewash and shower check" /></Form.Item>
        <Form.Item name="description" label="Instructions"><Input.TextArea rows={2} /></Form.Item>
        <Form.Item name="owner_id" label="Who receives actions raised by this form"><Select allowClear showSearch optionFilterProp="label" options={people.map((p) => ({ value: p.id, label: p.name }))} /></Form.Item>
        <Form.List name="fields">
          {(fields, { add, remove, move }) => (
            <>
              {fields.map((f, i) => (
                <Card key={f.key} size="small" style={{ marginBottom: 8 }} title={`Question ${i + 1}`}
                  extra={<Space>{i > 0 && <Button size="small" onClick={() => move(i, i - 1)}>↑</Button>}<MinusCircleOutlined onClick={() => remove(f.name)} /></Space>}>
                  <Space wrap align="start">
                    <Form.Item name={[f.name, 'label']} rules={[{ required: true, message: 'Question text' }]} style={{ minWidth: 300 }}><Input placeholder="Question" /></Form.Item>
                    <Form.Item name={[f.name, 'type']}><Select style={{ width: 170 }} options={TYPES.map(([v, l]) => ({ value: v, label: l }))} /></Form.Item>
                    <Form.Item name={[f.name, 'required']} valuePropName="checked"><Checkbox>Required</Checkbox></Form.Item>
                  </Space>
                  <Form.Item noStyle shouldUpdate>{() => form.getFieldValue(['fields', f.name, 'type']) === 'select' &&
                    <Form.Item name={[f.name, 'options']} label="Choices (comma separated)"><Input /></Form.Item>}</Form.Item>
                  <Form.Item name={[f.name, 'has_rule']} valuePropName="checked" style={{ marginBottom: 4 }}><Checkbox>Add a rule</Checkbox></Form.Item>
                  <Form.Item noStyle shouldUpdate>{() => form.getFieldValue(['fields', f.name, 'has_rule']) && (
                    <Space wrap>
                      <Text>If the answer</Text>
                      <Form.Item name={[f.name, 'op']} initialValue="eq" noStyle><Select style={{ width: 140 }} options={OPS.map(([v, l]) => ({ value: v, label: l }))} /></Form.Item>
                      <Form.Item name={[f.name, 'value']} noStyle rules={[{ required: true }]}><Input style={{ width: 110 }} placeholder="no / 16" /></Form.Item>
                      <Text>then</Text>
                      <Form.Item name={[f.name, 'level']} initialValue="alert" noStyle><Select style={{ width: 200 }} options={[{ value: 'alert', label: 'alert safety staff' }, { value: 'action', label: 'raise a CAPA action' }]} /></Form.Item>
                      <Form.Item name={[f.name, 'message']} noStyle><Input style={{ width: 240 }} placeholder="What it means, e.g. Eyewash out of order" /></Form.Item>
                    </Space>)}</Form.Item>
                </Card>
              ))}
              <Button type="dashed" icon={<PlusOutlined />} onClick={() => add({ type: 'yesno', required: true })} block>Add question</Button>
            </>
          )}
        </Form.List>
      </Form>
    </Drawer>
  );
};

const Fill = ({ rec, onClose }) => {
  const [form] = Form.useForm();
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (rec) form.resetFields(); }, [rec, form]);
  const send = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    const answers = {};
    Object.entries(v).forEach(([k, x]) => { answers[k] = x && x.format ? x.format('YYYY-MM-DD') : x; });
    setBusy(true);
    try {
      const r = await apiPost(`/forms/${rec.id}/submit`, { answers });
      if (r.hits?.length) Modal.warning({ title: 'Sent: safety staff have been told', content: <ul>{r.hits.map((h, i) => <li key={i}>{h.message}</li>)}</ul> });
      else message.success('Sent');
      onClose();
    } catch (e) { message.error(errText(e)); } finally { setBusy(false); }
  };
  return (
    <Modal open={!!rec} onCancel={onClose} onOk={send} confirmLoading={busy} okText="Send" title={rec?.title} destroyOnClose>
      {rec?.description && <Paragraph type="secondary">{rec.description}</Paragraph>}
      <Form form={form} layout="vertical">
        {(rec?.fields || []).map((f) => (
          <Form.Item key={f.id} name={f.id} label={f.label} rules={[{ required: f.required, message: 'Answer this' }]}>
            {f.type === 'yesno' ? <Radio.Group optionType="button" options={[{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No' }, { value: 'n/a', label: 'N/A' }]} />
              : f.type === 'number' ? <InputNumber style={{ width: '100%' }} />
                : f.type === 'select' ? <Select options={f.options.map((o) => ({ value: o, label: o }))} />
                  : f.type === 'date' ? <DatePicker />
                    : f.type === 'textarea' ? <Input.TextArea rows={3} /> : <Input />}
          </Form.Item>
        ))}
      </Form>
    </Modal>
  );
};

const Results = ({ rec, onClose }) => {
  const [d, setD] = useState(null);
  useEffect(() => { if (rec) apiGet(`/forms/${rec.id}`).then(setD).catch((e) => message.error(errText(e))); else setD(null); }, [rec]);
  const csv = async () => {
    try { const r = await api.get(`/forms/${rec.id}/export.csv`, { responseType: 'blob' }); saveBlob(r.data, `form_${rec.id}.csv`); } catch (e) { message.error('Download failed'); }
  };
  const fields = d?.data?.fields || [];
  return (
    <Drawer open={!!rec} onClose={onClose} width={Math.min(1100, window.innerWidth)} title={rec ? `Answers: ${rec.title}` : ''} extra={<Button onClick={csv}>Download CSV</Button>}>
      {!d ? <Skeleton active /> : (
        <Table rowKey="id" size="small" dataSource={d.submissions} scroll={{ x: 300 + fields.length * 160 }}
          rowClassName={(s) => (s.hits.length ? 'ant-table-row-selected' : '')}
          columns={[{ title: 'When', dataIndex: 'at', render: (a) => fmt(a), width: 110 }, { title: 'By', dataIndex: 'by', width: 120 },
            ...fields.map((f) => ({ title: f.label, render: (_, s) => String(s.answers[f.id] ?? '') })),
            { title: 'Flags', render: (_, s) => s.hits.map((h, i) => <Tag key={i} color={h.level === 'action' ? 'red' : 'orange'}>{h.message}</Tag>) }]} />
      )}
    </Drawer>
  );
};

export default function FormsPage() {
  const [d, setD] = useState(null);
  const [build, setBuild] = useState({ open: false, rec: null });
  const [fill, setFill] = useState(null);
  const [res, setRes] = useState(null);
  const load = useCallback(async () => { try { setD(await apiGet('/forms')); } catch (e) { message.error(errText(e)); setD({ data: [] }); } }, []);
  useEffect(() => { load(); }, [load]);
  if (!d) return <div style={page}><Skeleton active /></div>;
  return (
    <div style={page}>
      <PageHead icon={<FormOutlined />} title="Forms" text="Build your own checks and records. Answers that break a rule alert safety staff or raise an action."
        extra={d.can_manage && <Button type="primary" icon={<PlusOutlined />} onClick={() => setBuild({ open: true, rec: null })}>New form</Button>} />
      {d.data.length === 0 ? <Empty description="No forms yet" /> : (
        <List grid={{ gutter: 12, xs: 1, md: 2, lg: 3 }} dataSource={d.data} renderItem={(f) => (
          <List.Item>
            <Card title={f.title} extra={f.status !== 'active' && <Tag>archived</Tag>}
              actions={[<Button key="f" type="link" disabled={f.status !== 'active'} onClick={() => setFill(f)}>Fill in</Button>,
                ...(d.can_manage ? [<Button key="r" type="link" onClick={() => setRes(f)}>Answers</Button>, <Button key="e" type="link" onClick={() => setBuild({ open: true, rec: f })}>Edit</Button>,
                  <Button key="a" type="link" danger={f.status === 'active'} onClick={async () => { f.status === 'active' ? await apiDelete(`/forms/${f.id}`) : await apiPut(`/forms/${f.id}`, { status: 'active' }); load(); }}>{f.status === 'active' ? 'Archive' : 'Restore'}</Button>] : [])]}>
              <Text type="secondary">{f.fields.length} questions · {f.fields.filter((x) => x.rule).length} rules</Text>
              {d.can_manage && <div><Text>{f.submissions} answers</Text>{f.flagged > 0 && <Tag color="orange" style={{ marginLeft: 8 }}>{f.flagged} flagged</Tag>}</div>}
            </Card>
          </List.Item>)} />
      )}
      {d.can_manage && d.data.some((f) => f.fields.some((x) => x.rule?.level === 'action')) && <Alert style={{ marginTop: 12 }} type="info" showIcon message="Actions raised by forms appear in CAPA & Audit with the answers that triggered them." />}
      <Builder open={build.open} rec={build.rec} people={d.people || []} onClose={() => setBuild({ open: false })} onSaved={() => { setBuild({ open: false }); load(); }} />
      <Fill rec={fill} onClose={() => { setFill(null); load(); }} />
      <Results rec={res} onClose={() => setRes(null)} />
    </div>
  );
}
