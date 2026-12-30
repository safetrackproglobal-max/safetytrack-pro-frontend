// A small question before a change that the audit trail must explain. ask: { title, text, warn, fields: [{name, label, hint, rows, value, options}], ok, run(values) }
import React, { useEffect, useState } from 'react';
import { Alert, AutoComplete, Form, Input, Modal } from 'antd';

export default function Reason({ ask, onClose }) {
  const [form] = Form.useForm();
  const [busy, setBusy] = useState(false);
  const fields = ask?.fields || [{ name: 'reason', label: 'Reason', rows: 3 }];
  useEffect(() => { if (ask) { form.resetFields(); form.setFieldsValue(Object.fromEntries(fields.map((f) => [f.name, f.value || '']))); } }, [ask]); // eslint-disable-line
  const ok = async () => {
    const v = await form.validateFields().catch(() => null); if (!v) return;
    setBusy(true);
    try { if (await ask.run(v)) onClose(); } finally { setBusy(false); }
  };
  return (
    <Modal open={!!ask} title={ask?.title} okText={ask?.ok || 'Save'} confirmLoading={busy} onCancel={onClose} onOk={ok} forceRender>
      {ask?.warn && <Alert type="warning" showIcon message={ask.warn} style={{ marginBottom: 12 }} />}
      {ask?.text && <p>{ask.text}</p>}
      <Form form={form} layout="vertical">
        {fields.map((f) => (
          <Form.Item key={f.name} name={f.name} label={f.label} extra={f.hint} rules={f.optional ? [] : [{ required: true, whitespace: true, min: 3, message: 'Fill this in' }]}>
            {f.options ? <AutoComplete options={f.options.map((value) => ({ value }))} filterOption={(q, o) => o.value.toLowerCase().includes(q.toLowerCase())} maxLength={f.max || 200} /> : <Input.TextArea autoSize={{ minRows: f.rows || 1, maxRows: 8 }} maxLength={f.max || 1000} />}
          </Form.Item>))}
      </Form>
    </Modal>
  );
}
