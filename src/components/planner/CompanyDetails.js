// Company details (letterhead) for planner files, with the per-project switch and an edit form.
import React, { useEffect, useState } from 'react';
import { Button, Form, Input, Modal, Switch, message } from 'antd';
import { EditOutlined } from '@ant-design/icons';
import { Link } from 'react-router-dom';
import { plannerService } from '../../services/plannerService';
import { errorText } from '../../services/siteSafetyService';

export function CompanyForm({ open, value, onClose, onSaved }) {
  const [form] = Form.useForm();
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) { form.resetFields(); form.setFieldsValue(value); } }, [open, value]); // eslint-disable-line
  const save = async (v) => {
    setBusy(true);
    try { onSaved(await plannerService.saveCompany(v)); message.success('Company details saved. New downloads use them.'); onClose(); } catch (e) { message.error(errorText(e)); }
    setBusy(false);
  };
  return (
    <Modal open={open} onCancel={onClose} onOk={() => form.submit()} confirmLoading={busy} okText="Save details" title="Company details on documents" destroyOnClose>
      <Form form={form} layout="vertical" onFinish={save}>
        <Form.Item name="name" label="Company name" rules={[{ required: true, min: 2, message: 'Give the name that must be on the documents' }]}><Input maxLength={200} /></Form.Item>
        <Form.Item name="address" label="Address"><Input maxLength={300} /></Form.Item>
        <div className="hp-form"><Form.Item name="phone" label="Phone"><Input maxLength={60} /></Form.Item><Form.Item name="email" label="E-mail"><Input maxLength={120} /></Form.Item>
          <Form.Item name="website" label="Website"><Input maxLength={200} /></Form.Item><Form.Item name="reg_no" label="Registration number"><Input maxLength={120} /></Form.Item></div>
        <Form.Item name="doc_prefix" label="Start of document numbers" extra="For example ABC gives ABC-0012-0034. Empty gives HSE-0012-0034."><Input maxLength={20} style={{ width: 160 }} /></Form.Item>
      </Form>
    </Modal>
  );
}

export default function CompanyCard({ p, meta, onProject, onCompany }) {
  const [edit, setEdit] = useState(false);
  const [busy, setBusy] = useState('');
  const c = meta.company;
  const set = async (key, v) => {
    setBusy(key);
    try { onProject(await plannerService.save(p.id, { [key]: v })); } catch (e) { message.error(errorText(e)); }
    setBusy('');
  };
  return (
    <section className="hp-card" data-testid="planner-company">
      <h3>Files and company details</h3>
      <div className="hp-switch"><Switch checked={p.use_company} loading={busy === 'use_company'} onChange={(v) => set('use_company', v)} aria-label="Put my company details on the files" />
        <div><b>Put my company details on the files</b>
          {p.use_company ? <p>{[c.name || 'No company name yet', c.address, c.phone, c.email].filter(Boolean).join(', ')} <Button type="link" size="small" icon={<EditOutlined />} onClick={() => setEdit(true)}>Edit company details</Button>{meta.has_company && <Link to="/profile">Change logo</Link>}</p>
            : <p>Files carry the project name only. Your company name is not sent to the AI.</p>}</div></div>
      <div className="hp-switch"><Switch checked={p.keep_in_dm} loading={busy === 'keep_in_dm'} onChange={(v) => set('keep_in_dm', v)} aria-label="Also save finished documents to Document management" />
        <div><b>Also save finished documents to Document management</b><p>{p.keep_in_dm ? 'Each new document is saved there as a draft, ready for approval and signatures.' : 'Off: documents stay here in the project, where you can open, edit and download them at any time. You can still save one by one.'}</p></div></div>
      <CompanyForm open={edit} value={c} onClose={() => setEdit(false)} onSaved={onCompany} />
    </section>
  );
}
