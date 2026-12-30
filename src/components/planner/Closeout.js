// Closing the project: checklist, lessons learned, handing over open actions, the close-out report and its two signatures.
import React, { useState } from 'react';
import { Alert, Button, Checkbox, Form, Input, Modal, Popconfirm, Select, Spin, Tag, message } from 'antd';
import { CheckCircleTwoTone, ClockCircleOutlined, DeleteOutlined, FileTextOutlined, FlagOutlined } from '@ant-design/icons';
import { plannerService } from '../../services/plannerService';
import { errorText } from '../../services/siteSafetyService';
import { when } from './planUtil';

const WHO = { pm: 'project manager', hse: 'HSE manager' };

export default function Closeout({ p, s, meta, locked, save, setAsk, openDoc, refresh }) {
  const [lesson, setLesson] = useState(''); const [fmt, setFmt] = useState('docx'); const [busy, setBusy] = useState(''); const [sign, setSign] = useState(null); const [form] = Form.useForm();
  const act = async (fn, ok) => { const r = await save(fn, ok); if (r) refresh(); return r; };
  const rows = s.closing || []; const left = rows.filter((x) => !x.ok);
  const capa = rows.find((x) => x.key === 'capa'); const report = rows.find((x) => x.key === 'report'); const signed = rows.find((x) => x.key === 'signed')?.signed || [];
  const doc = p.documents.find((d) => d.id === p.closeout?.doc_id);
  const make = async (ai) => {
    setBusy(ai ? 'ai' : 'own');
    try { const d = await plannerService.report(p.id, { kind: 'closeout', fmt, ...(ai ? {} : { ai: false }) }); await act(() => plannerService.site(p.id)); openDoc(d.id); } catch (e) { message.error(errorText(e), 8); }
    setBusy('');
  };
  const doSign = async () => { const v = await form.validateFields().catch(() => null); if (!v) return; if (await act(() => plannerService.closeout(p.id, { sign, role: v.role, confirm: true }), 'Signed')) setSign(null); };
  const lessons = p.closeout?.lessons || [];
  return (
    <div className="hp-day" data-testid="planner-closeout">
      <div>
        <section className="hp-card"><h3>Before the project is closed</h3>
          {rows.map((x) => <div key={x.key} className="hp-check">{x.ok ? <CheckCircleTwoTone twoToneColor="#008a17" /> : <ClockCircleOutlined style={{ color: '#b45309' }} />}<div><b>{x.label}</b><small>{x.ok ? 'Done' : 'Open'}{x.detail ? `. ${x.detail}` : ''}</small></div></div>)}
          {!locked && (left.length ? <Alert type="info" showIcon message={`${left.length} of ${rows.length} points are still open. The project can be closed when all are done.`} />
            : <Popconfirm title="Close the project?" description="The record becomes read only. You can open it again with a reason." onConfirm={() => act(() => plannerService.changeSite(p.id, { finished: true }), 'The project is closed')}><Button type="primary" size="large" icon={<FlagOutlined />}>Close the project</Button></Popconfirm>)}</section>
        <section className="hp-card" data-testid="planner-closeout-report"><h3>Close-out report</h3><p>All figures come from the records of this project: activities, daily log, incidents, corrective actions, talks, training and permits. What nobody recorded is shown as not recorded.</p>
          {doc && <p><button type="button" className="hp-linkish" onClick={() => openDoc(doc.id)}><FileTextOutlined /> {doc.title}, version {doc.version}</button> {doc.job.status === 'working' && <Spin size="small" />}</p>}
          {!locked && <div className="hp-daybar"><Select value={fmt} onChange={setFmt} style={{ width: 140 }} aria-label="File type" options={Object.entries(meta.formats).map(([value, label]) => ({ value, label }))} />
            <Button type={doc ? 'default' : 'primary'} loading={busy === 'ai'} disabled={!meta.pro || !!busy} onClick={() => make(true)}>{doc ? 'Write a new report' : 'Write the report'}</Button><Button loading={busy === 'own'} disabled={!meta.pro || !!busy} onClick={() => make(false)}>From the records only, without AI</Button></div>}
          {doc && !locked && <p className="hp-dim">A new report needs new signatures.</p>}
          <div className="hp-signs">{Object.entries(WHO).map(([k, label]) => { const x = p.closeout?.signs?.[k]; const good = signed.includes(k); return (
            <div key={k}><b>Signature of the {label}</b>{good && x ? <p><Tag color="green">Signed</Tag> {x.name}, {x.role}, {when(x.at)}</p> : <p className="hp-dim">{x ? 'The report changed after this signature.' : 'Not signed yet.'}</p>}
              {!good && !locked && <Button disabled={!report?.ok} onClick={() => { form.resetFields(); form.setFieldsValue({ role: meta.my_role }); setSign(k); }}>Sign as {label}</Button>}</div>); })}</div></section>
      </div>
      <div>
        <section className="hp-card" data-testid="planner-lessons"><h3>Lessons learned ({lessons.length})</h3><p>What went well, what went wrong, and what the next team must do differently. Your company sees these when it starts a new project.</p>
          {lessons.map((x) => <div key={x.id} className="hp-rec"><div>{x.text}<small>{x.by}, {when(x.at)}</small></div>{!locked && <Button type="text" size="small" icon={<DeleteOutlined />} aria-label={`Remove lesson: ${x.text}`} onClick={() => act(() => plannerService.closeout(p.id, { remove_lesson: x.id }))} />}</div>)}
          {!locked && <><Input.TextArea value={lesson} maxLength={600} autoSize={{ minRows: 2, maxRows: 6 }} onChange={(e) => setLesson(e.target.value)} placeholder="For example: order the scaffold tags two weeks before the scaffold." aria-label="New lesson" />
            <Button style={{ marginTop: 8 }} disabled={lesson.trim().length < 5} onClick={async () => { if (await act(() => plannerService.closeout(p.id, { lesson }), 'Lesson saved')) setLesson(''); }}>Add the lesson</Button></>}</section>
        {capa?.open?.length > 0 && <section className="hp-card"><h3>Open corrective actions</h3><p>Close them in Corrective actions, or hand them over to someone who stays responsible after the project.</p>
          {capa.open.map((c) => <div key={c.id} className="hp-rec"><div>{c.title}</div>{!locked && <Button size="small" onClick={() => setAsk({ title: 'Hand over this action', ok: 'Hand over', text: c.title, fields: [{ name: 'to', label: 'Who takes it over?', max: 300, hint: 'Name and team, for example: Ama Mensah, maintenance department' }], run: (v) => act(() => plannerService.closeout(p.id, { transfer: c.id, to: v.to }), 'Handed over') })}>Hand over</Button>}</div>)}</section>}
      </div>
      <Modal open={!!sign} title={`Sign the close-out report as ${WHO[sign] || ''}`} okText="Sign" onCancel={() => setSign(null)} onOk={doSign} forceRender>
        <p>Your name, role, the time and a fingerprint of the text are stored. When the text changes, the signature no longer counts.</p>
        <Form form={form} layout="vertical"><Form.Item name="role" label="Your role" rules={[{ required: true, min: 2, message: 'Give your role' }]}><Input maxLength={120} /></Form.Item>
          <Form.Item name="read" valuePropName="checked" rules={[{ validator: (_, v) => (v ? Promise.resolve() : Promise.reject(new Error('Confirm that you have read the report'))) }]}><Checkbox>I have read this version of the report and its figures are right</Checkbox></Form.Item></Form>
      </Modal>
    </div>
  );
}
