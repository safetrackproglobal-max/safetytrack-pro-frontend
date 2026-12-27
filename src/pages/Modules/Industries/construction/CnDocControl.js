// Construction document control: drawing and document register with revisions and review codes, "is this the current
// revision?" check, transmittals with a receipt link per recipient, RFIs with a reply link for the designer.
// Data: /api/cn/dc/* (app.py "CONSTRUCTION DOCUMENT CONTROL").
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert, Button, Card, Checkbox, Col, DatePicker, Descriptions, Drawer, Empty, Form, Input, List, Modal, Radio, Row, Select, Skeleton, Space, Statistic,
  Table, Tag, Typography, Upload, message,
} from 'antd';
import { CheckCircleOutlined, DownloadOutlined, FileSearchOutlined, MinusCircleOutlined, PlusOutlined, SendOutlined, StopOutlined, UploadOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import api, { apiGet, apiPost } from '../../../../services/api';

const { Text, Paragraph } = Typography;
const err = (e) => e?.data?.error || e?.response?.data?.error || e?.message || 'Something went wrong';
const card = { borderRadius: 12, marginBottom: 12 };
const vals = (form) => form.validateFields().catch(() => null);
const day = (v) => (v ? dayjs(v).format('D MMM YYYY') : '');
const STATUS_COLOR = { wip: 'default', review: 'gold', info: 'blue', tender: 'purple', construction: 'green', as_built: 'cyan', void: 'red' };
const REVIEW_COLOR = { A: 'green', B: 'lime', C: 'red', D: 'default' };
const stat = (title, value, danger, hint) => (
  <Card size="small" style={{ borderRadius: 10, height: '100%' }}>
    <Statistic title={title} value={value ?? '-'} valueStyle={{ color: danger && value ? '#cf1322' : undefined }} />
    {hint && <Text type="secondary" style={{ fontSize: 12 }}>{hint}</Text>}
  </Card>
);
const useMeta = () => {
  const [m, setM] = useState(null);
  useEffect(() => { apiGet('/cn/dc/meta').then((r) => setM(r.data)).catch((e) => setM({ error: err(e) })); }, []);
  return m;
};
const download = async (path, fallback) => {
  try {
    const r = await api.get(path, { responseType: 'blob' });
    const cd = r.headers?.['content-disposition'] || '';
    const name = (cd.match(/filename\*?=(?:UTF-8'')?"?([^";]+)"?/i) || [])[1] || fallback || 'file';
    const url = URL.createObjectURL(r.data);
    const a = document.createElement('a'); a.href = url; a.download = decodeURIComponent(name); document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  } catch (e) { message.error('Could not download the file.'); }
};
const opts = (o) => Object.entries(o || {}).map(([k, v]) => ({ value: k, label: v }));
const RevTag = ({ r }) => (r ? (
  <Space size={4} wrap>
    <Tag color={r.current ? 'blue' : 'default'} style={{ marginInlineEnd: 0 }}>Rev {r.rev}</Tag>
    <Tag color={STATUS_COLOR[r.status]} style={{ marginInlineEnd: 0 }}>{r.status_label}</Tag>
    {r.review_code && <Tag color={REVIEW_COLOR[r.review_code]} style={{ marginInlineEnd: 0 }}>Code {r.review_code}</Tag>}
    {!r.current && <Tag color="red" style={{ marginInlineEnd: 0 }}>Superseded</Tag>}
  </Space>
) : <Text type="secondary">No revision yet</Text>);

// ------------------------------------------------------------------ summary strip (shared by the three tabs)
const Summary = ({ s }) => (s ? (
  <Row gutter={[10, 10]} style={{ marginBottom: 12 }}>
    <Col xs={12} md={6}>{stat('Documents in the register', s.documents)}</Col>
    <Col xs={12} md={6}>{stat('Awaiting review', s.awaiting_review, true, s.rejected_current ? `${s.rejected_current} current revision(s) rejected (code C)` : null)}</Col>
    <Col xs={12} md={6}>{stat('People holding an old revision', s.old_revision_holders, true, s.docs_with_old_holders ? `on ${s.docs_with_old_holders} document(s): send the current one` : 'Everyone has the current revision')}</Col>
    <Col xs={12} md={6}>{stat('RFIs open / overdue', `${s.rfis_open} / ${s.rfis_overdue}`, false, s.rfi_median_days != null ? `Median answer time ${s.rfi_median_days} days` : null)}</Col>
  </Row>
) : null);
const useSummary = () => {
  const [s, setS] = useState(null);
  const load = useCallback(() => apiGet('/cn/dc/summary').then((r) => setS(r.data)).catch(() => setS(null)), []);
  useEffect(() => { load(); }, [load]);
  return [s, load];
};

// ------------------------------------------------------------------ revision check (site use)
const RevisionCheck = () => {
  const [number, setNumber] = useState('');
  const [rev, setRev] = useState('');
  const [res, setRes] = useState(null);
  const run = async () => {
    if (!number.trim()) { message.info('Type the drawing number from the title block.'); return; }
    try { const r = await apiGet(`/cn/dc/check?number=${encodeURIComponent(number.trim())}&rev=${encodeURIComponent(rev.trim())}`); setRes(r.data); } catch (e) { message.error(err(e)); }
  };
  const type = !res ? null : res.result === 'superseded' ? 'error' : res.result === 'current' && res.ok_to_build ? 'success' : 'warning';
  return (
    <Card size="small" style={card} title={<span><FileSearchOutlined /> Is this drawing current?</span>}>
      <Paragraph type="secondary" style={{ marginBottom: 8 }}>Type the number and revision from the title block of the printed drawing before you build from it.</Paragraph>
      <Space wrap>
        <Input placeholder="Drawing number" value={number} onChange={(e) => setNumber(e.target.value)} style={{ width: 230 }} onPressEnter={run} aria-label="Drawing number" />
        <Input placeholder="Rev" value={rev} onChange={(e) => setRev(e.target.value)} style={{ width: 90 }} onPressEnter={run} aria-label="Revision" />
        <Button type="primary" onClick={run}>Check</Button>
      </Space>
      {res && <Alert style={{ marginTop: 10 }} type={type} showIcon message={res.message} />}
    </Card>
  );
};

// ------------------------------------------------------------------ register
const RevisionForm = ({ doc, meta, onDone }) => {
  const [form] = Form.useForm();
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    const v = await vals(form); if (!v) return;
    const fd = new FormData();
    Object.entries(v).forEach(([k, x]) => { if (x != null && x !== '') fd.append(k, x); });
    if (file) fd.append('file', file);
    setBusy(true);
    try {
      const r = await api.post(`/cn/dc/docs/${doc.id}/revisions`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      (r.data.old_holders?.length ? message.warning : message.success)(r.data.message, 6);
      form.resetFields(); setFile(null); onDone();
    } catch (e) { message.error(err(e)); } finally { setBusy(false); }
  };
  return (
    <Form form={form} layout="vertical" initialValues={{ status: 'review' }}>
      <Row gutter={10}>
        <Col span={8}><Form.Item name="rev" label="Revision" rules={[{ required: true, message: 'e.g. P02' }]}><Input placeholder="P02 / C01 / A" /></Form.Item></Col>
        <Col span={16}><Form.Item name="status" label="Issued for" rules={[{ required: true }]}><Select options={opts(meta.statuses)} /></Form.Item></Col>
      </Row>
      <Row gutter={10}>
        <Col span={8}><Form.Item name="suitability" label="Suitability code" extra="Optional, e.g. S2, A1"><Input maxLength={8} /></Form.Item></Col>
        <Col span={16}><Form.Item name="description" label="What changed"><Input maxLength={500} placeholder="e.g. Grid B lap lengths added" /></Form.Item></Col>
      </Row>
      <Upload beforeUpload={(f) => { setFile(f); return false; }} maxCount={1} onRemove={() => setFile(null)} fileList={file ? [file] : []}>
        <Button icon={<UploadOutlined />}>Choose file (PDF, DWG, IFC… up to {meta.max_mb} MB)</Button>
      </Upload>
      <Button type="primary" style={{ marginTop: 12 }} loading={busy} onClick={submit}>Issue revision</Button>
    </Form>
  );
};

const ReviewModal = ({ rev, onClose, meta }) => {
  const [form] = Form.useForm();
  const save = async () => {
    const v = await vals(form); if (!v) return;
    try { await apiPost(`/cn/dc/revisions/${rev.id}/review`, v); message.success('Review recorded'); onClose(true); } catch (e) { message.error(err(e)); }
  };
  return (
    <Modal open={!!rev} title={rev ? `Review rev ${rev.rev}` : ''} onCancel={() => onClose(false)} onOk={save} okText="Save review" destroyOnClose>
      <Form form={form} layout="vertical" preserve={false}>
        <Form.Item name="code" label="Review code" rules={[{ required: true, message: 'Choose a code' }]}>
          <Radio.Group>
            <Space direction="vertical">{Object.entries(meta.review_codes || {}).map(([k, v]) => <Radio key={k} value={k}><b>{k}</b>: {v}</Radio>)}</Space>
          </Radio.Group>
        </Form.Item>
        <Form.Item name="comment" label="Comments" extra="Needed for codes B and C."><Input.TextArea rows={4} maxLength={4000} /></Form.Item>
      </Form>
    </Modal>
  );
};

const DocDrawer = ({ id, meta, onClose, onChanged }) => {
  const [d, setD] = useState(null);
  const [review, setReview] = useState(null);
  const load = useCallback(() => { if (id) apiGet(`/cn/dc/docs/${id}`).then((r) => setD(r.data)).catch((e) => setD({ error: err(e) })); }, [id]);
  useEffect(() => { setD(null); load(); }, [load]);
  const changed = () => { load(); onChanged(); };
  return (
    <Drawer open={!!id} onClose={onClose} width={Math.min(720, window.innerWidth)} title={d && !d.error ? `${d.number}: ${d.title}` : 'Document'} destroyOnClose>
      {!d ? <Skeleton active /> : d.error ? <Alert type="warning" message={d.error} /> : (
        <>
          <Descriptions size="small" column={2} bordered style={{ marginBottom: 12 }}>
            <Descriptions.Item label="Discipline">{d.discipline_label}</Descriptions.Item>
            <Descriptions.Item label="Type">{d.type_label}</Descriptions.Item>
            <Descriptions.Item label="Originator">{d.originator || '-'}</Descriptions.Item>
            <Descriptions.Item label="Area">{d.area || '-'}</Descriptions.Item>
            <Descriptions.Item label="Current" span={2}><RevTag r={d.current} /></Descriptions.Item>
          </Descriptions>
          {d.old_holders.length > 0 && (
            <Alert type="warning" showIcon style={{ marginBottom: 12 }} message={`${d.old_holders.length} recipient(s) still have an older revision`}
              description={<ul style={{ margin: 0, paddingLeft: 18 }}>{d.old_holders.map((h, k) => <li key={k}>{h.name}{h.firm ? ` (${h.firm})` : ''}: rev {h.had.rev} on {h.had.transmittal}</li>)}</ul>} />
          )}
          {d.can_manage && <Card size="small" title="Issue a new revision" style={card}><RevisionForm doc={d} meta={meta} onDone={changed} /></Card>}
          <Card size="small" title="Revision history" style={card}>
            <List dataSource={d.history} locale={{ emptyText: 'No revisions yet' }} renderItem={(r) => (
              <List.Item actions={[
                r.has_file && <Button key="dl" size="small" icon={<DownloadOutlined />} onClick={() => download(`/cn/dc/revisions/${r.id}/file`)}>File</Button>,
                d.can_manage && !r.review_code && r.current && <Button key="rv" size="small" onClick={() => setReview(r)}>Review</Button>,
              ].filter(Boolean)}>
                <List.Item.Meta title={<RevTag r={r} />} description={(
                  <>
                    <div>{r.description || ''}</div>
                    <Text type="secondary" style={{ fontSize: 12 }}>Issued {day(r.uploaded_at)}{r.uploaded_by ? ` by ${r.uploaded_by}` : ''}{r.superseded_at ? ` · superseded ${day(r.superseded_at)}` : ''}</Text>
                    {r.review_code && <div style={{ fontSize: 12 }}>Reviewed {day(r.reviewed_at)} by {r.reviewed_by}: {r.review_label}{r.review_comment ? ` - ${r.review_comment}` : ''}</div>}
                  </>
                )} />
              </List.Item>
            )} />
          </Card>
          <Row gutter={10}>
            <Col xs={24} md={12}><Card size="small" title="Sent on transmittals" style={card}>
              {d.transmittals.length ? d.transmittals.map((t) => <div key={`${t.id}-${t.rev}`}>{t.number} · rev {t.rev} · {t.purpose} · {day(t.sent_at)}</div>) : <Text type="secondary">Not sent yet</Text>}
            </Card></Col>
            <Col xs={24} md={12}><Card size="small" title="RFIs about it" style={card}>
              {d.rfis.length ? d.rfis.map((r) => <div key={r.id}>{r.number} · {r.subject} <Tag>{r.status}</Tag></div>) : <Text type="secondary">None</Text>}
            </Card></Col>
          </Row>
          <ReviewModal rev={review} meta={meta} onClose={(ok) => { setReview(null); if (ok) changed(); }} />
        </>
      )}
    </Drawer>
  );
};

export const DrawingRegister = () => {
  const meta = useMeta();
  const [s, loadS] = useSummary();
  const [rows, setRows] = useState(null);
  const [q, setQ] = useState('');
  const [disc, setDisc] = useState();
  const [status, setStatus] = useState();
  const [open, setOpen] = useState(null);
  const [adding, setAdding] = useState(false);
  const [form] = Form.useForm();
  const load = useCallback(() => {
    const p = new URLSearchParams();
    if (disc) p.set('discipline', disc);
    if (status) p.set('status', status);
    return apiGet(`/cn/dc/docs?${p}`).then((r) => setRows(r.data.items)).catch((e) => setRows({ error: err(e) }));
  }, [disc, status]);
  useEffect(() => { load(); }, [load]);
  const shown = useMemo(() => (Array.isArray(rows) ? rows.filter((r) => !q || `${r.number} ${r.title} ${r.area || ''} ${r.originator || ''}`.toLowerCase().includes(q.toLowerCase())) : []), [rows, q]);
  if (!meta) return <Skeleton active />;
  if (meta.error) return <Alert type="warning" showIcon message={meta.error} />;
  const add = async () => {
    const v = await vals(form); if (!v) return;
    try { const r = await apiPost('/cn/dc/docs', v); setAdding(false); form.resetFields(); await load(); loadS(); setOpen(r.data.id); } catch (e) { message.error(err(e)); }
  };
  return (
    <>
      <Summary s={s} />
      <RevisionCheck />
      <Card size="small" style={card} title="Drawing and document register" extra={meta.can_manage && <Button type="primary" icon={<PlusOutlined />} onClick={() => setAdding(true)}>Add document</Button>}>
        <Space wrap style={{ marginBottom: 10 }}>
          <Input.Search placeholder="Search number, title, area" allowClear value={q} onChange={(e) => setQ(e.target.value)} style={{ width: 260 }} aria-label="Search register" />
          <Select allowClear placeholder="Discipline" value={disc} onChange={setDisc} options={opts(meta.disciplines)} style={{ width: 200 }} aria-label="Discipline" />
          <Select allowClear placeholder="Current status" value={status} onChange={setStatus} options={opts(meta.statuses)} style={{ width: 200 }} aria-label="Status" />
        </Space>
        {!rows ? <Skeleton active /> : rows.error ? <Alert type="warning" message={rows.error} /> : (
          <Table size="small" rowKey="id" dataSource={shown} pagination={{ pageSize: 25, hideOnSinglePage: true }} scroll={{ x: 760 }}
            onRow={(r) => ({ onClick: () => setOpen(r.id), style: { cursor: 'pointer' } })}
            locale={{ emptyText: <Empty description={meta.can_manage ? 'Add your first drawing: number, title, then issue revision P01 with its file.' : 'No documents yet'} /> }}
            columns={[
              { title: 'Number', dataIndex: 'number', render: (v) => <b>{v}</b>, sorter: (a, b) => a.number.localeCompare(b.number) },
              { title: 'Title', dataIndex: 'title' },
              { title: 'Discipline', dataIndex: 'discipline_label', responsive: ['md'] },
              { title: 'Current revision', dataIndex: 'current', render: (r) => <RevTag r={r} /> },
              { title: 'Attention', key: 'a', render: (_, r) => (
                <Space size={4} wrap>
                  {r.awaiting_review && <Tag color="gold">Awaiting review</Tag>}
                  {r.old_holders.length > 0 && <Tag color="red">{r.old_holders.length} hold an old rev</Tag>}
                </Space>
              ) },
            ]} />
        )}
      </Card>
      <Modal open={adding} title="Add a document to the register" onCancel={() => setAdding(false)} onOk={add} okText="Add">
        <Form form={form} layout="vertical" initialValues={{ discipline: 'architectural', doc_type: 'drawing' }}>
          <Form.Item name="number" label="Document number" rules={[{ required: true, message: 'The number from the title block' }]} extra="e.g. PRJ-ARC-DR-0101"><Input /></Form.Item>
          <Form.Item name="title" label="Title" rules={[{ required: true }]}><Input maxLength={240} /></Form.Item>
          <Row gutter={10}>
            <Col span={12}><Form.Item name="discipline" label="Discipline"><Select options={opts(meta.disciplines)} /></Form.Item></Col>
            <Col span={12}><Form.Item name="doc_type" label="Type"><Select options={opts(meta.types)} /></Form.Item></Col>
          </Row>
          <Row gutter={10}>
            <Col span={12}><Form.Item name="originator" label="Originator (firm)"><Input maxLength={160} /></Form.Item></Col>
            <Col span={12}><Form.Item name="area" label="Area / level"><Input maxLength={160} /></Form.Item></Col>
          </Row>
          {meta.projects.length > 0 && <Form.Item name="project_id" label="Project"><Select allowClear options={meta.projects.map((p) => ({ value: p.id, label: p.name }))} /></Form.Item>}
        </Form>
      </Modal>
      <DocDrawer id={open} meta={meta} onClose={() => setOpen(null)} onChanged={() => { load(); loadS(); }} />
    </>
  );
};

// ------------------------------------------------------------------ transmittals
const NewTransmittal = ({ open, meta, onClose }) => {
  const [form] = Form.useForm();
  const [docs, setDocs] = useState([]);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) apiGet('/cn/dc/docs').then((r) => setDocs(r.data.items.filter((d) => d.current?.has_file))).catch(() => setDocs([])); }, [open]);
  const send = async () => {
    const v = await vals(form); if (!v) return;
    setBusy(true);
    try {
      const r = await apiPost('/cn/dc/transmittals', { ...v, respond_by: v.respond_by ? v.respond_by.format('YYYY-MM-DD') : null });
      const mailed = r.data.recipients.filter((p) => p.emailed).length;
      message.success(`${r.data.number} sent. ${mailed} e-mail(s) sent; copy the other links from the transmittal.`, 6);
      form.resetFields(); onClose(r.data.id);
    } catch (e) { message.error(err(e)); } finally { setBusy(false); }
  };
  return (
    <Modal open={open} title="New transmittal" width={680} onCancel={() => onClose(null)} onOk={send} okText="Send" confirmLoading={busy} destroyOnClose>
      <Form form={form} layout="vertical" preserve={false} initialValues={{ purpose: 'construction', recipients: [{}], send_email: true }}>
        <Form.Item name="subject" label="Subject" rules={[{ required: true }]}><Input maxLength={240} placeholder="e.g. Level 2 slab drawings for construction" /></Form.Item>
        <Row gutter={10}>
          <Col span={14}><Form.Item name="purpose" label="Purpose"><Select options={opts(meta.purposes)} /></Form.Item></Col>
          <Col span={10}><Form.Item name="respond_by" label="Respond by"><DatePicker style={{ width: '100%' }} format="D MMM YYYY" /></Form.Item></Col>
        </Row>
        <Form.Item name="rev_ids" label="Documents (current revision is sent)" rules={[{ required: true, message: 'Choose at least one document' }]}>
          <Select mode="multiple" showSearch optionFilterProp="label" placeholder="Choose documents"
            options={docs.map((d) => ({ value: d.current.id, label: `${d.number} rev ${d.current.rev} · ${d.title} (${d.current.status_label})` }))} />
        </Form.Item>
        <Form.List name="recipients">
          {(fields, { add, remove }) => (
            <>
              <Text strong>Send to</Text>
              {fields.map((f) => (
                <Row gutter={8} key={f.key} style={{ marginTop: 6 }}>
                  <Col span={7}><Form.Item name={[f.name, 'name']} noStyle rules={[{ required: true, message: 'Name' }]}><Input placeholder="Name" /></Form.Item></Col>
                  <Col span={7}><Form.Item name={[f.name, 'firm']} noStyle><Input placeholder="Firm" /></Form.Item></Col>
                  <Col span={8}><Form.Item name={[f.name, 'email']} noStyle><Input placeholder="E-mail" type="email" /></Form.Item></Col>
                  <Col span={2}>{fields.length > 1 && <MinusCircleOutlined onClick={() => remove(f.name)} aria-label="Remove recipient" />}</Col>
                </Row>
              ))}
              <Button type="dashed" size="small" icon={<PlusOutlined />} style={{ marginTop: 8 }} onClick={() => add({})}>Add recipient</Button>
            </>
          )}
        </Form.List>
        <Form.Item name="message" label="Message" style={{ marginTop: 12 }}><Input.TextArea rows={3} maxLength={3000} /></Form.Item>
        <Form.Item name="send_email" valuePropName="checked"><Checkbox>E-mail each recipient their link</Checkbox></Form.Item>
        <Text type="secondary" style={{ fontSize: 12 }}>Each recipient gets their own link (works {meta.link_days} days) to download the files and confirm receipt. If a revision is later replaced, their page says so.</Text>
      </Form>
    </Modal>
  );
};

const TransmittalDrawer = ({ id, onClose }) => {
  const [t, setT] = useState(null);
  const load = useCallback(() => { if (id) apiGet(`/cn/dc/transmittals/${id}`).then((r) => setT(r.data)).catch((e) => setT({ error: err(e) })); }, [id]);
  useEffect(() => { setT(null); load(); }, [load]);
  const remind = async () => { try { const r = await apiPost(`/cn/dc/transmittals/${id}/remind`, {}); message.success(r.message); } catch (e) { message.error(err(e)); } };
  return (
    <Drawer open={!!id} onClose={onClose} width={Math.min(680, window.innerWidth)} title={t && !t.error ? `${t.number}: ${t.subject}` : 'Transmittal'} destroyOnClose>
      {!t ? <Skeleton active /> : t.error ? <Alert type="warning" message={t.error} /> : (
        <>
          <Descriptions size="small" column={2} bordered style={{ marginBottom: 12 }}>
            <Descriptions.Item label="Purpose">{t.purpose_label}</Descriptions.Item>
            <Descriptions.Item label="Sent">{day(t.sent_at)}{t.sent_by ? ` by ${t.sent_by}` : ''}</Descriptions.Item>
            <Descriptions.Item label="Respond by">{day(t.respond_by) || '-'}</Descriptions.Item>
            <Descriptions.Item label="Links work until">{day(t.expires_at)}</Descriptions.Item>
            {t.message && <Descriptions.Item label="Message" span={2}>{t.message}</Descriptions.Item>}
          </Descriptions>
          {t.superseded_items > 0 && <Alert type="warning" showIcon style={{ marginBottom: 12 }} message={`${t.superseded_items} document(s) on this transmittal have since been superseded. Send the current revisions.`} />}
          <Card size="small" title="Documents" style={card}>
            {t.items.map((i) => <div key={i.id} style={{ marginBottom: 4 }}><b>{i.number}</b> {i.title} <RevTag r={i.rev} /></div>)}
          </Card>
          <Card size="small" title="Recipients" style={card} extra={<Button size="small" icon={<SendOutlined />} onClick={remind}>Remind unconfirmed</Button>}>
            <List dataSource={t.recipients} renderItem={(p) => (
              <List.Item>
                <List.Item.Meta title={<Space wrap>{p.name}{p.firm && <Text type="secondary">{p.firm}</Text>}{p.ack_at ? <Tag color="green" icon={<CheckCircleOutlined />}>Confirmed {day(p.ack_at)}</Tag> : p.opened_at ? <Tag color="blue">Opened {day(p.opened_at)}</Tag> : <Tag>Not opened</Tag>}</Space>}
                  description={(
                    <>
                      {p.ack_name && <div style={{ fontSize: 12 }}>Signed by {p.ack_name}{p.ack_note ? `: "${p.ack_note}"` : ''}</div>}
                      <div style={{ fontSize: 12 }}>{p.email || 'No e-mail'}{p.email ? (p.emailed ? ' · e-mailed' : ' · e-mail not sent') : ''}</div>
                      {p.link && <Input size="small" readOnly value={p.link} onFocus={(e) => e.target.select()} style={{ marginTop: 4 }} aria-label={`Link for ${p.name}`} />}
                    </>
                  )} />
              </List.Item>
            )} />
          </Card>
        </>
      )}
    </Drawer>
  );
};

export const Transmittals = () => {
  const meta = useMeta();
  const [s, loadS] = useSummary();
  const [rows, setRows] = useState(null);
  const [open, setOpen] = useState(null);
  const [adding, setAdding] = useState(false);
  const load = useCallback(() => apiGet('/cn/dc/transmittals').then((r) => setRows(r.data.items)).catch((e) => setRows({ error: err(e) })), []);
  useEffect(() => { load(); }, [load]);
  if (!meta) return <Skeleton active />;
  if (meta.error) return <Alert type="warning" showIcon message={meta.error} />;
  return (
    <>
      <Summary s={s} />
      {s?.recipients_not_confirmed > 0 && <Alert type="warning" showIcon style={{ marginBottom: 12 }} message={`${s.recipients_not_confirmed} recipient(s) have not confirmed receipt after 3 days.`} />}
      <Card size="small" style={card} title="Transmittals" extra={meta.can_manage && <Button type="primary" icon={<SendOutlined />} onClick={() => setAdding(true)}>New transmittal</Button>}>
        {!rows ? <Skeleton active /> : rows.error ? <Alert type="warning" message={rows.error} /> : (
          <Table size="small" rowKey="id" dataSource={rows} pagination={{ pageSize: 25, hideOnSinglePage: true }} scroll={{ x: 700 }}
            onRow={(r) => ({ onClick: () => setOpen(r.id), style: { cursor: 'pointer' } })}
            locale={{ emptyText: <Empty description="No transmittals yet. Issue revisions in the register, then send them here." /> }}
            columns={[
              { title: 'Number', dataIndex: 'number', render: (v) => <b>{v}</b> },
              { title: 'Subject', dataIndex: 'subject' },
              { title: 'Purpose', dataIndex: 'purpose_label', responsive: ['md'] },
              { title: 'Sent', dataIndex: 'sent_at', render: day },
              { title: 'Confirmed', key: 'c', render: (_, r) => (
                <Space size={4} wrap>
                  <Tag color={r.status === 'confirmed' ? 'green' : r.acknowledged ? 'blue' : 'default'}>{r.acknowledged} / {r.recipients_count}</Tag>
                  {r.not_confirmed_late > 0 && <Tag color="orange">{r.not_confirmed_late} late</Tag>}
                  {r.superseded_items > 0 && <Tag color="red">{r.superseded_items} superseded</Tag>}
                </Space>
              ) },
            ]} />
        )}
      </Card>
      <NewTransmittal open={adding} meta={meta} onClose={(id) => { setAdding(false); if (id) { load(); loadS(); setOpen(id); } }} />
      <TransmittalDrawer id={open} onClose={() => { setOpen(null); load(); }} />
    </>
  );
};

// ------------------------------------------------------------------ RFIs
const NewRfi = ({ open, meta, onClose }) => {
  const [form] = Form.useForm();
  const [docs, setDocs] = useState([]);
  const [files, setFiles] = useState([]);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) apiGet('/cn/dc/docs').then((r) => setDocs(r.data.items)).catch(() => setDocs([])); }, [open]);
  const send = async () => {
    const v = await vals(form); if (!v) return;
    const fd = new FormData();
    Object.entries(v).forEach(([k, x]) => {
      if (x == null || x === '') return;
      if (k === 'doc_ids') x.forEach((d) => fd.append('doc_ids', d));
      else if (k === 'required_by') fd.append(k, x.format('YYYY-MM-DD'));
      else if (k === 'send_email') fd.append(k, x ? 'true' : 'false');
      else fd.append(k, x);
    });
    files.forEach((f) => fd.append('files', f));
    setBusy(true);
    try {
      const r = await api.post('/cn/dc/rfis', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      message.success(`${r.data.data.number} raised${r.data.data.emailed ? ' and e-mailed' : ''}.`);
      form.resetFields(); setFiles([]); onClose(r.data.data.id);
    } catch (e) { message.error(err(e)); } finally { setBusy(false); }
  };
  return (
    <Modal open={open} title="Raise an RFI" width={680} onCancel={() => onClose(null)} onOk={send} okText="Raise RFI" confirmLoading={busy} destroyOnClose>
      <Form form={form} layout="vertical" preserve={false} initialValues={{ discipline: 'structural', priority: 'normal', send_email: true }}>
        <Form.Item name="subject" label="Subject" rules={[{ required: true }]}><Input maxLength={240} placeholder="e.g. Lap length grid B bottom bars" /></Form.Item>
        <Form.Item name="question" label="Question" rules={[{ required: true, min: 10, message: 'Write the question (at least 10 characters)' }]}><Input.TextArea rows={4} maxLength={6000} /></Form.Item>
        <Form.Item name="proposal" label="Your proposed answer (optional)"><Input.TextArea rows={2} maxLength={4000} /></Form.Item>
        <Row gutter={10}>
          <Col span={12}><Form.Item name="discipline" label="Discipline"><Select options={opts(meta.disciplines)} /></Form.Item></Col>
          <Col span={12}><Form.Item name="location" label="Location"><Input maxLength={160} placeholder="Level 2, grid B/3" /></Form.Item></Col>
        </Row>
        <Form.Item name="doc_ids" label="Drawings it is about"><Select mode="multiple" showSearch optionFilterProp="label" options={docs.map((d) => ({ value: d.id, label: `${d.number} · ${d.title}` }))} /></Form.Item>
        <Row gutter={10}>
          <Col span={8}><Form.Item name="to_name" label="Designer / engineer"><Input maxLength={160} /></Form.Item></Col>
          <Col span={8}><Form.Item name="to_firm" label="Firm"><Input maxLength={160} /></Form.Item></Col>
          <Col span={8}><Form.Item name="to_email" label="E-mail" rules={[{ type: 'email', message: 'Not an e-mail address' }]}><Input /></Form.Item></Col>
        </Row>
        <Row gutter={10}>
          <Col span={12}><Form.Item name="required_by" label="Answer needed by"><DatePicker style={{ width: '100%' }} format="D MMM YYYY" disabledDate={(x) => x && x < dayjs().startOf('day')} /></Form.Item></Col>
          <Col span={12}><Form.Item name="priority" label="Priority"><Radio.Group options={[{ value: 'normal', label: 'Normal' }, { value: 'urgent', label: 'Urgent: work is waiting' }]} /></Form.Item></Col>
        </Row>
        <Upload multiple beforeUpload={(f) => { setFiles((x) => [...x, f].slice(0, 10)); return false; }} onRemove={(f) => setFiles((x) => x.filter((y) => y.uid !== f.uid))} fileList={files}>
          <Button icon={<UploadOutlined />}>Photos or marked-up drawings</Button>
        </Upload>
        <Form.Item name="send_email" valuePropName="checked" style={{ marginTop: 10 }}><Checkbox>E-mail the designer a link to answer (no account needed)</Checkbox></Form.Item>
      </Form>
    </Modal>
  );
};

const RfiDrawer = ({ id, meta, onClose }) => {
  const [r, setR] = useState(null);
  const [act, setAct] = useState(null);
  const [form] = Form.useForm();
  const load = useCallback(() => { if (id) apiGet(`/cn/dc/rfis/${id}`).then((x) => setR(x.data)).catch((e) => setR({ error: err(e) })); }, [id]);
  useEffect(() => { setR(null); load(); }, [load]);
  const run = async (action, body = {}) => {
    try { await apiPost(`/cn/dc/rfis/${id}/action`, { action, ...body }); message.success('Saved'); setAct(null); load(); } catch (e) { message.error(err(e)); }
  };
  const submitAct = async () => { const v = await vals(form); if (v) run(act, { ...v, needs_revision: !!v.needs_revision }); };
  return (
    <Drawer open={!!id} onClose={onClose} width={Math.min(700, window.innerWidth)} title={r && !r.error ? `${r.number}: ${r.subject}` : 'RFI'} destroyOnClose>
      {!r ? <Skeleton active /> : r.error ? <Alert type="warning" message={r.error} /> : (
        <>
          <Space wrap style={{ marginBottom: 10 }}>
            <Tag color={{ open: r.overdue ? 'red' : 'gold', answered: 'blue', closed: 'green', void: 'default' }[r.status]}>{r.overdue ? 'Overdue' : r.status}</Tag>
            {r.priority === 'urgent' && <Tag color="red">Urgent</Tag>}
            {r.required_by && <Text type="secondary">Needed by {day(r.required_by)}</Text>}
            <Text type="secondary">Raised {day(r.created_at)}{r.raised_by ? ` by ${r.raised_by}` : ''}</Text>
          </Space>
          <Card size="small" title="Question" style={card}>
            <Paragraph style={{ whiteSpace: 'pre-wrap' }}>{r.question}</Paragraph>
            {r.proposal && <><Text strong>Proposed: </Text><span style={{ whiteSpace: 'pre-wrap' }}>{r.proposal}</span></>}
            {r.location && <div><Text type="secondary">Location: {r.location}</Text></div>}
            {r.docs.length > 0 && <div style={{ marginTop: 6 }}>{r.docs.map((d) => <Tag key={d.id}>{d.number}</Tag>)}</div>}
            {r.files.filter((f) => f.side === 'question').map((f) => <div key={f.id}><Button type="link" size="small" icon={<DownloadOutlined />} onClick={() => download(`/cn/dc/rfis/files/${f.id}`, f.filename)}>{f.filename}</Button></div>)}
          </Card>
          <Card size="small" title="Sent to" style={card}>
            {r.to_name || '-'}{r.to_firm ? ` (${r.to_firm})` : ''} {r.to_email && <Text type="secondary">{r.to_email}{r.emailed ? ' · e-mailed' : ''}</Text>}
            {r.link && r.status === 'open' && <Input size="small" readOnly value={r.link} onFocus={(e) => e.target.select()} style={{ marginTop: 6 }} aria-label="Designer answer link" />}
          </Card>
          {r.answer && (
            <Card size="small" title={`Answer from ${r.answered_by_name} · ${day(r.answered_at)}${r.answered_via === 'link' ? ' (through the link)' : ''}`} style={card}>
              <Paragraph style={{ whiteSpace: 'pre-wrap' }}>{r.answer}</Paragraph>
              <Space wrap>
                <Tag>Cost impact: {meta.impacts[r.cost_impact] || 'not said'}</Tag>
                <Tag>Time impact: {meta.impacts[r.time_impact] || 'not said'}</Tag>
                {r.needs_revision && <Tag color="orange">Drawing revision needed</Tag>}
              </Space>
              {r.files.filter((f) => f.side === 'answer').map((f) => <div key={f.id}><Button type="link" size="small" icon={<DownloadOutlined />} onClick={() => download(`/cn/dc/rfis/files/${f.id}`, f.filename)}>{f.filename}</Button></div>)}
            </Card>
          )}
          {r.close_note && <Alert type="info" style={{ marginBottom: 12 }} message={`${r.status === 'void' ? 'Voided' : 'Closed'} ${day(r.closed_at)}${r.closed_by ? ` by ${r.closed_by}` : ''}: ${r.close_note}`} />}
          {r.can_manage && (
            <Space wrap>
              {r.status === 'open' && <Button type="primary" onClick={() => { form.resetFields(); setAct('answer'); }}>Record answer</Button>}
              {r.status === 'open' && r.to_email && <Button icon={<SendOutlined />} onClick={() => run('resend')}>E-mail again</Button>}
              {r.status === 'answered' && <Button type="primary" icon={<CheckCircleOutlined />} onClick={() => { form.resetFields(); setAct('close'); }}>Close</Button>}
              {['answered', 'closed'].includes(r.status) && <Button onClick={() => { form.resetFields(); setAct('reopen'); }}>Not enough: ask again</Button>}
              {['open', 'answered'].includes(r.status) && <Button danger icon={<StopOutlined />} onClick={() => { form.resetFields(); setAct('void'); }}>Void</Button>}
            </Space>
          )}
          <Modal open={!!act} title={{ answer: 'Record the answer', close: 'Close the RFI', reopen: 'Ask again', void: 'Void the RFI' }[act]} onCancel={() => setAct(null)} onOk={submitAct} destroyOnClose>
            <Form form={form} layout="vertical" preserve={false}>
              {act === 'answer' ? (
                <>
                  <Form.Item name="answer" label="Answer" rules={[{ required: true }]}><Input.TextArea rows={4} /></Form.Item>
                  <Form.Item name="answered_by_name" label="Who answered" rules={[{ required: true }]}><Input /></Form.Item>
                  <Row gutter={10}>
                    <Col span={12}><Form.Item name="cost_impact" label="Cost impact"><Select allowClear options={opts(meta.impacts)} /></Form.Item></Col>
                    <Col span={12}><Form.Item name="time_impact" label="Time impact"><Select allowClear options={opts(meta.impacts)} /></Form.Item></Col>
                  </Row>
                  <Form.Item name="needs_revision" valuePropName="checked"><Checkbox>A drawing must be revised</Checkbox></Form.Item>
                </>
              ) : (
                <Form.Item name="note" label={act === 'close' ? 'Note (optional)' : 'Reason'} rules={act === 'close' ? [] : [{ required: true, min: 5, message: 'Give the reason' }]}><Input.TextArea rows={3} /></Form.Item>
              )}
            </Form>
          </Modal>
        </>
      )}
    </Drawer>
  );
};

export const Rfis = () => {
  const meta = useMeta();
  const [s, loadS] = useSummary();
  const [rows, setRows] = useState(null);
  const [filter, setFilter] = useState('open');
  const [open, setOpen] = useState(null);
  const [adding, setAdding] = useState(false);
  const load = useCallback(() => apiGet(`/cn/dc/rfis${filter === 'all' ? '' : `?status=${filter}`}`).then((r) => setRows(r.data.items)).catch((e) => setRows({ error: err(e) })), [filter]);
  useEffect(() => { load(); }, [load]);
  if (!meta) return <Skeleton active />;
  if (meta.error) return <Alert type="warning" showIcon message={meta.error} />;
  return (
    <>
      <Summary s={s} />
      {s && (s.rfis_cost_impact > 0 || s.rfis_time_impact > 0 || s.rfis_needing_revision > 0) && (
        <Alert type="info" showIcon style={{ marginBottom: 12 }} message={`Answers with cost impact: ${s.rfis_cost_impact} · time impact: ${s.rfis_time_impact} · needing a drawing revision: ${s.rfis_needing_revision}`} />
      )}
      <Card size="small" style={card} title="Requests for information" extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => setAdding(true)}>Raise RFI</Button>}>
        <Radio.Group value={filter} onChange={(e) => setFilter(e.target.value)} optionType="button" size="small" style={{ marginBottom: 10 }}
          options={[{ value: 'open', label: 'Open' }, { value: 'answered', label: 'Answered' }, { value: 'closed', label: 'Closed' }, { value: 'all', label: 'All' }]} />
        {!rows ? <Skeleton active /> : rows.error ? <Alert type="warning" message={rows.error} /> : (
          <Table size="small" rowKey="id" dataSource={rows} pagination={{ pageSize: 25, hideOnSinglePage: true }} scroll={{ x: 720 }}
            onRow={(r) => ({ onClick: () => setOpen(r.id), style: { cursor: 'pointer' } })}
            locale={{ emptyText: <Empty description="No RFIs here. Anyone on site can raise one when a drawing is unclear." /> }}
            columns={[
              { title: 'Number', dataIndex: 'number', render: (v) => <b>{v}</b> },
              { title: 'Subject', dataIndex: 'subject' },
              { title: 'To', key: 'to', render: (_, r) => r.to_name || '-', responsive: ['md'] },
              { title: 'Needed by', dataIndex: 'required_by', render: (v, r) => <Text type={r.overdue ? 'danger' : undefined}>{day(v) || '-'}</Text> },
              { title: 'Status', key: 's', render: (_, r) => (
                <Space size={4} wrap>
                  <Tag color={{ open: r.overdue ? 'red' : 'gold', answered: 'blue', closed: 'green', void: 'default' }[r.status]}>{r.overdue ? 'Overdue' : r.status}</Tag>
                  {r.priority === 'urgent' && <Tag color="red">Urgent</Tag>}
                  {r.needs_revision && <Tag color="orange">Revision needed</Tag>}
                </Space>
              ) },
              { title: 'Days', dataIndex: 'days_open', responsive: ['md'] },
            ]} />
        )}
      </Card>
      <NewRfi open={adding} meta={meta} onClose={(id) => { setAdding(false); if (id) { load(); loadS(); setOpen(id); } }} />
      <RfiDrawer id={open} meta={meta} onClose={() => { setOpen(null); load(); loadS(); }} />
    </>
  );
};
