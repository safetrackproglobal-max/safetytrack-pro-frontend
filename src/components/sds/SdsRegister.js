// Safety data sheet register (2026-12-16). One register per company, used in Document Management (Safety > SDS) and the
// Chemical workspace. Cycle: requested from the supplier -> received (review) -> approved (current) -> superseded by a
// newer revision -> archived. The server reads suggestions from the PDF; a supervisor checks them before approving.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert, Button, Card, Col, DatePicker, Descriptions, Drawer, Empty, Form, Input, Modal, QRCode, Row, Segmented, Select, Space,
  Statistic, Table, Tag, Timeline, Tooltip, Typography, Upload, message, Dropdown,
} from 'antd';
import {
  CheckCircleOutlined, ClockCircleOutlined, CloudUploadOutlined, DownloadOutlined, EnvironmentOutlined, ExclamationCircleOutlined, FilePdfOutlined, LinkOutlined,
  MailOutlined, PlusOutlined, QrcodeOutlined, ReloadOutlined, SafetyCertificateOutlined, SendOutlined, StopOutlined, SyncOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import sdsService, { sdsErr } from '../../services/sdsService';

const { Text, Paragraph, Title } = Typography;
const STATUS = {
  requested: { color: 'gold', label: 'Requested from supplier' },
  review: { color: 'blue', label: 'Waiting for review' },
  current: { color: 'green', label: 'Current' },
  superseded: { color: 'default', label: 'Superseded' },
  archived: { color: 'default', label: 'Archived' },
};
const LEVEL = { high: 'red', medium: 'orange', info: 'default' };
const GHS = {
  GHS01: 'Explosive', GHS02: 'Flammable', GHS03: 'Oxidising', GHS04: 'Gas under pressure', GHS05: 'Corrosive',
  GHS06: 'Acute toxicity (severe)', GHS07: 'Harmful / irritant', GHS08: 'Serious health hazard', GHS09: 'Hazardous to the environment',
};
export const Pictogram = ({ code, size = 28 }) => (GHS[code]
  ? <Tooltip title={`${code} ${GHS[code]}`}><img src={`/ghs/${code}.svg`} alt={`${code} ${GHS[code]}`} width={size} height={size} style={{ verticalAlign: 'middle' }} /></Tooltip>
  : null);
const day = (iso) => (iso ? dayjs(iso).format('D MMM YYYY') : '');
const csv = (v) => (Array.isArray(v) ? v : String(v || '').split(/[,;\n]+/)).map((x) => x.trim()).filter(Boolean);
const PUBLIC = () => `${window.location.origin}/sds/`;

// fields shared by the add form and the edit form
function IdentityFields({ disabled }) {
  return (
    <>
      <Row gutter={12}>
        <Col xs={24} md={12}><Form.Item name="product_name" label="Product name (as on the sheet)" rules={[{ required: true, whitespace: true, message: 'Enter the product name' }]}><Input maxLength={200} disabled={disabled} /></Form.Item></Col>
        <Col xs={24} md={12}><Form.Item name="product_code" label="Product code"><Input maxLength={80} disabled={disabled} /></Form.Item></Col>
        <Col xs={24} md={12}><Form.Item name="supplier" label="Supplier"><Input maxLength={160} disabled={disabled} /></Form.Item></Col>
        <Col xs={24} md={12}><Form.Item name="emergency_phone" label="Emergency phone (section 1)"><Input maxLength={60} disabled={disabled} /></Form.Item></Col>
        <Col xs={24} md={12}><Form.Item name="cas_numbers" label="CAS numbers" tooltip="Checked against the CAS check digit"><Select mode="tags" tokenSeparators={[',', ' ']} disabled={disabled} placeholder="67-64-1" /></Form.Item></Col>
        <Col xs={12} md={6}><Form.Item name="un_number" label="UN number"><Input maxLength={10} placeholder="UN1090" disabled={disabled} /></Form.Item></Col>
        <Col xs={12} md={6}><Form.Item name="signal_word" label="Signal word"><Select allowClear disabled={disabled} options={[{ value: 'Danger', label: 'Danger' }, { value: 'Warning', label: 'Warning' }]} /></Form.Item></Col>
        <Col xs={24}><Form.Item name="pictograms" label="GHS pictograms (section 2)"><Select mode="multiple" disabled={disabled} options={Object.entries(GHS).map(([k, v]) => ({ value: k, label: `${k} ${v}` }))} /></Form.Item></Col>
        <Col xs={24} md={12}><Form.Item name="hazard_statements" label="Hazard statements (H codes)"><Select mode="tags" tokenSeparators={[',', ' ']} disabled={disabled} placeholder="H225" /></Form.Item></Col>
        <Col xs={24} md={12}><Form.Item name="precautionary" label="Precautionary statements (P codes)"><Select mode="tags" tokenSeparators={[',', ' ']} disabled={disabled} placeholder="P210" /></Form.Item></Col>
        <Col xs={12} md={6}><Form.Item name="revision_date" label="Revision date on the sheet"><DatePicker style={{ width: '100%' }} disabled={disabled} disabledDate={(d) => d && d.isAfter(dayjs())} /></Form.Item></Col>
        <Col xs={12} md={6}><Form.Item name="version_label" label="Version"><Input maxLength={40} disabled={disabled} /></Form.Item></Col>
        <Col xs={12} md={6}><Form.Item name="language" label="Language"><Input maxLength={20} disabled={disabled} placeholder="English" /></Form.Item></Col>
        <Col xs={12} md={6}><Form.Item name="country" label="Country / region"><Input maxLength={60} disabled={disabled} placeholder="Ghana" /></Form.Item></Col>
        <Col xs={24} md={8}><Form.Item name="ppe" label="PPE (section 8)"><Input.TextArea autoSize maxLength={2000} disabled={disabled} /></Form.Item></Col>
        <Col xs={24} md={8}><Form.Item name="first_aid" label="First aid (section 4)"><Input.TextArea autoSize maxLength={2000} disabled={disabled} /></Form.Item></Col>
        <Col xs={24} md={8}><Form.Item name="storage" label="Storage (section 7)"><Input.TextArea autoSize maxLength={2000} disabled={disabled} /></Form.Item></Col>
      </Row>
    </>
  );
}

const toBody = (v) => ({
  ...v,
  cas_numbers: csv(v.cas_numbers), hazard_statements: csv(v.hazard_statements).map((x) => x.toUpperCase()),
  precautionary: csv(v.precautionary).map((x) => x.toUpperCase()), pictograms: v.pictograms || [],
  revision_date: v.revision_date ? dayjs(v.revision_date).format('YYYY-MM-DD') : '',
  signal_word: v.signal_word || '',
});
const toForm = (d) => ({ ...d, revision_date: d.revision_date ? dayjs(d.revision_date) : null });

function SdsRegister({ embedded = true, compact = false }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [view, setView] = useState('live');
  const [chemicals, setChemicals] = useState([]);
  const [addOpen, setAddOpen] = useState(null);       // {mode: 'upload'|'request'|'revision', replaces?, itemIds?}
  const [file, setFile] = useState(null);
  const [reading, setReading] = useState(false);
  const [readNote, setReadNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [detail, setDetail] = useState(null);
  const [busy, setBusy] = useState('');
  const [locs, setLocs] = useState([]);
  const [qrLoc, setQrLoc] = useState(null);
  const [labelOpen, setLabelOpen] = useState(false);
  const [labelSize, setLabelSize] = useState('a6');
  const [labelCopies, setLabelCopies] = useState(4);
  const [wording, setWording] = useState({});
  const [addForm] = Form.useForm();
  const [editForm] = Form.useForm();
  const canManage = !!data?.can_manage;

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      setData(await sdsService.list());
    } catch (e) { setError(sdsErr(e, 'Could not load the safety data sheets.')); } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);
  const loadLocs = useCallback(() => { sdsService.locations().then((r) => setLocs(r?.data || [])).catch(() => setLocs([])); }, []);
  useEffect(() => { loadLocs(); }, [loadLocs]);
  const download = (path, name) => {
    const hide = message.loading('Preparing the file...', 0);
    sdsService.download(path, name).catch((e) => message.error(sdsErr(e, 'Could not prepare the file.'))).finally(hide);
  };
  const toggleLocQr = async (loc, off) => {
    try { const r = await sdsService.locationQr(loc.location, off); loadLocs(); if (!off) setQrLoc({ ...loc, token: r.data.token }); } catch (e) { message.error(sdsErr(e)); }
  };
  const emailSupplier = () => {
    let email = detail.requested_from && /@/.test(detail.requested_from) ? detail.requested_from : '';
    Modal.confirm({
      title: 'E-mail the supplier for the current SDS', okText: 'Send',
      content: <div><Paragraph type="secondary">We send a short request from SafeTrack Pro on behalf of your company, with your e-mail as the reply address.</Paragraph>
        <Input defaultValue={email} placeholder="supplier@example.com" onChange={(e) => { email = e.target.value; }} /></div>,
      onOk: () => sdsService.emailRequest(detail.id, email).then((r) => { message.success(`Request sent to ${r.sent_to}`); refreshDetail(detail.id); })
        .catch((e) => { message.error(sdsErr(e, 'Could not send the e-mail.')); return Promise.reject(); }),
    });
  };
  useEffect(() => {
    if (!canManage) return;
    sdsService.chemicals().then((r) => setChemicals(r?.data || [])).catch(() => setChemicals([]));
  }, [canManage]);

  const openDetail = async (id) => {
    try {
      const r = await sdsService.get(id);
      setDetail(r.data);
      editForm.setFieldsValue(toForm(r.data));
      const codes = [...(r.data.hazard_statements || []), ...(r.data.precautionary || [])];
      if (codes.length) sdsService.statements(codes).then((w) => setWording(w.data || {})).catch(() => setWording({}));
      else setWording({});
    } catch (e) { message.error(sdsErr(e, 'Could not open this sheet.')); }
  };
  const refreshDetail = async (id) => { await load(); if (id) await openDetail(id); };

  const rows = useMemo(() => {
    const all = data?.data || [];
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return all.filter((d) => (view === 'live' ? !['superseded', 'archived'].includes(d.status) : view === 'attention' ? d.flags.some((f) => f.level !== 'info') : true)
      && words.every((w) => `${d.product_name} ${d.product_code} ${d.supplier} ${d.cas_numbers.join(' ')} ${d.un_number}`.toLowerCase().includes(w)));
  }, [data, q, view]);

  const startAdd = (mode, extra = {}) => {
    setFile(null); setReadNote('');
    addForm.resetFields();
    if (extra.prefill) addForm.setFieldsValue(extra.prefill);
    if (extra.itemIds) addForm.setFieldsValue({ item_ids: extra.itemIds });
    setAddOpen({ mode, ...extra });
  };

  const readPdf = async (f) => {
    setFile(f); setReadNote('');
    setReading(true);
    try {
      const r = await sdsService.identify(f);
      const s = r.data || {};
      const cur = addForm.getFieldsValue();
      addForm.setFieldsValue({
        product_name: cur.product_name || s.name || undefined, supplier: cur.supplier || s.supplier || undefined,
        cas_numbers: (cur.cas_numbers && cur.cas_numbers.length ? cur.cas_numbers : s.cas_numbers) || undefined,
        un_number: cur.un_number || s.un_number || undefined, signal_word: cur.signal_word || s.signal || undefined,
        hazard_statements: (cur.hazard_statements && cur.hazard_statements.length ? cur.hazard_statements : s.hazard_codes) || undefined,
        precautionary: (cur.precautionary && cur.precautionary.length ? cur.precautionary : s.precautionary) || undefined,
        pictograms: (cur.pictograms && cur.pictograms.length ? cur.pictograms : s.pictograms) || undefined,
        emergency_phone: cur.emergency_phone || s.emergency_phone || undefined, version_label: cur.version_label || s.version_label || undefined,
        revision_date: cur.revision_date || (s.revision_date_iso ? dayjs(s.revision_date_iso) : undefined),
      });
      setReadNote(r.note || `Read ${r.pages || ''} page(s). Check every field against the sheet.`);
    } catch (e) { setReadNote(sdsErr(e, 'The PDF could not be read. Fill in the fields from the sheet.')); } finally { setReading(false); }
    return false;
  };

  const saveAdd = async () => {
    const v = await addForm.validateFields();
    if (addOpen.mode !== 'request' && !file) { message.warning('Choose the supplier PDF.'); return; }
    setSaving(true);
    try {
      const body = toBody(v);
      if (addOpen.mode === 'revision') body.replaces_id = addOpen.replaces.id;
      if (addOpen.mode === 'request') {
        body.request_due = v.request_due ? dayjs(v.request_due).format('YYYY-MM-DD') : undefined;
        delete body.revision_date;
      }
      const r = await sdsService.add(body, addOpen.mode === 'request' ? null : file);
      message.success(addOpen.mode === 'request' ? 'Request recorded. We remind supervisors if the supplier is late.' : 'Saved. A supervisor checks it and approves it.');
      setAddOpen(null);
      await load();
      openDetail(r.data.id);
    } catch (e) { message.error(sdsErr(e, 'Could not save.')); } finally { setSaving(false); }
  };

  const doAction = async (action, note) => {
    setBusy(action);
    try {
      await sdsService.action(detail.id, action, note);
      message.success({ approve: 'Approved. It is now the current sheet.', reviewed: 'Review date moved on.', archive: 'Archived.', reopen: 'Brought back.', qr: 'Point-of-use QR code created.', qr_off: 'QR code switched off.' }[action] || 'Done');
      await refreshDetail(detail.id);
    } catch (e) { message.error(sdsErr(e, 'Could not do that.')); } finally { setBusy(''); }
  };
  const askNote = (title, action, required) => {
    let note = '';
    Modal.confirm({
      title, content: <Input.TextArea autoFocus rows={3} maxLength={400} onChange={(e) => { note = e.target.value; }} placeholder={required ? 'Reason (required)' : 'Note (optional)'} />,
      okText: 'Confirm', onOk: () => { if (required && !note.trim()) { message.warning('Enter a reason.'); return Promise.reject(); } return doAction(action, note); },
    });
  };
  const saveEdit = async () => {
    const v = await editForm.validateFields();
    setBusy('save');
    try { await sdsService.update(detail.id, toBody(v)); message.success('Saved.'); await refreshDetail(detail.id); } catch (e) { message.error(sdsErr(e, 'Could not save.')); } finally { setBusy(''); }
  };

  const s = data?.summary || {};
  const columns = [
    { title: 'Product', dataIndex: 'product_name', render: (v, r) => <Space direction="vertical" size={0}><a onClick={() => openDetail(r.id)}>{v}</a><Text type="secondary" style={{ fontSize: 12 }}>{[r.supplier, r.cas_numbers.join(', ')].filter(Boolean).join(' · ')}</Text></Space> },
    { title: 'Hazard', key: 'hz', render: (_, r) => <Space size={2} wrap>{r.signal_word && <Tag color={r.signal_word === 'Danger' ? 'red' : 'orange'}>{r.signal_word}</Tag>}{r.pictograms.map((p) => <Pictogram key={p} code={p} size={26} />)}{r.un_number && <Tag>{r.un_number}</Tag>}</Space> },
    { title: 'Revision', dataIndex: 'revision_date', render: (v, r) => <span>{day(v)}{r.version_label ? ` (v${r.version_label})` : ''}</span> },
    { title: 'Review due', dataIndex: 'review_due', render: day },
    { title: 'Status', dataIndex: 'status', render: (v) => <Tag color={STATUS[v]?.color}>{STATUS[v]?.label || v}</Tag> },
    { title: 'Chemicals', key: 'links', render: (_, r) => r.linked_items.length || <Text type="secondary">none</Text> },
    { title: 'Needs', key: 'flags', render: (_, r) => <Space size={2} wrap>{r.flags.filter((f) => f.level !== 'info').map((f) => <Tooltip key={f.kind} title={f.text}><Tag color={LEVEL[f.level]}>{f.kind.replace(/_/g, ' ')}</Tag></Tooltip>)}</Space> },
  ];

  const editable = canManage && detail && !['superseded', 'archived'].includes(detail.status);
  const linkedIds = new Set((detail?.linked_items || []).map((x) => x.id));

  return (
    <div style={{ padding: embedded ? 0 : 24 }} data-testid="sds-register">
      <Space align="center" style={{ justifyContent: 'space-between', width: '100%', marginBottom: 12 }} wrap>
        <div>
          <Title level={4} style={{ margin: 0 }}><SafetyCertificateOutlined /> Safety data sheets</Title>
          <Text type="secondary">Supplier SDS for every chemical you hold: received, checked, approved, kept up to date. Shared with the Chemical register.</Text>
        </div>
        <Space wrap>
          <Button icon={<ReloadOutlined />} onClick={() => { load(); loadLocs(); }}>Refresh</Button>
          <Button icon={<FilePdfOutlined />} onClick={() => download('/sds/binder.pdf', 'SDS_binder.pdf')}>SDS binder (PDF)</Button>
          <Dropdown menu={{ items: [{ key: 'r', label: 'SDS register (CSV)' }, { key: 'c', label: 'Chemicals and their SDS (CSV)' }],
            onClick: ({ key }) => download(key === 'r' ? '/sds/export.csv' : '/sds/export.csv?what=chemicals', key === 'r' ? 'sds_register.csv' : 'chemicals_sds_status.csv') }}>
            <Button icon={<DownloadOutlined />}>Export</Button>
          </Dropdown>
          {canManage && <Button icon={<MailOutlined />} onClick={() => startAdd('request')}>Request from supplier</Button>}
          {canManage && <Button type="primary" icon={<PlusOutlined />} onClick={() => startAdd('upload')}>Add SDS</Button>}
        </Space>
      </Space>
      {error && <Alert type="error" showIcon message={error} style={{ marginBottom: 12 }} />}

      <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
        {[['Current', s.current, 'green'], ['Waiting for review', s.review], ['Requested', s.requested], ['Review overdue', s.review_overdue, 'red'],
          ['Older than 5 years', s.old_revision, 'orange'], ['Chemicals without SDS', s.chemicals_without_sds, 'red']].map(([t, v, c]) => (
          <Col key={t} xs={12} md={8} lg={4}><Card size="small"><Statistic title={t} value={v ?? 0} valueStyle={c && v ? { color: c === 'green' ? '#389e0d' : c === 'red' ? '#cf1322' : '#d46b08' } : undefined} /></Card></Col>
        ))}
      </Row>

      {!!(data?.gaps || []).length && (
        <Alert type="warning" showIcon style={{ marginBottom: 12 }} message={`${data.gaps.length} chemical(s) in your register have no current SDS`}
          description={(
            <div>
              <Paragraph style={{ marginBottom: 6 }}>Workers must be able to read the supplier SDS for every chemical they use.</Paragraph>
              <Space size={[6, 6]} wrap>
                {data.gaps.slice(0, compact ? 6 : 20).map((g) => (
                  <Tag key={g.id}>{g.name}{g.location ? ` (${g.location})` : ''}
                    {canManage && <> <a onClick={() => startAdd('upload', { itemIds: [g.id], prefill: { product_name: g.name, supplier: g.supplier || undefined, cas_numbers: g.cas ? [g.cas] : undefined } })}>add</a> · <a onClick={() => startAdd('request', { itemIds: [g.id], prefill: { product_name: g.name, supplier: g.supplier || undefined } })}>request</a></>}
                  </Tag>
                ))}
              </Space>
            </div>
          )} />
      )}

      <Card size="small">
        <Space wrap style={{ marginBottom: 12 }}>
          <Input.Search allowClear placeholder="Search product, supplier, CAS or UN" value={q} onChange={(e) => setQ(e.target.value)} style={{ width: 300 }} />
          <Segmented value={view} onChange={setView} options={[{ value: 'live', label: 'In use' }, { value: 'attention', label: 'Needs attention' }, { value: 'all', label: 'All incl. old revisions' }]} />
        </Space>
        <Table rowKey="id" size="small" loading={loading} dataSource={rows} columns={columns} scroll={{ x: 900 }} pagination={{ pageSize: 25, hideOnSinglePage: true }}
          onRow={(r) => ({ onDoubleClick: () => openDetail(r.id) })}
          locale={{ emptyText: <Empty description={canManage ? 'No safety data sheets yet. Add the supplier PDF, or record a request to the supplier.' : 'No safety data sheets yet.'} /> }} />
      </Card>

      {!!locs.length && (
        <Card size="small" style={{ marginTop: 12 }} title={<span><EnvironmentOutlined /> SDS by location</span>}
          extra={<Text type="secondary" style={{ fontSize: 12 }}>One QR per store lists every current SDS kept there</Text>}>
          <Table rowKey="location" size="small" pagination={false} dataSource={locs} columns={[
            { title: 'Location', dataIndex: 'location' },
            { title: 'Chemicals', dataIndex: 'chemicals', width: 100 },
            { title: 'With current SDS', key: 'w', width: 150, render: (_, l) => <Tag color={l.with_sds === l.chemicals ? 'green' : 'red'}>{l.with_sds} of {l.chemicals}</Tag> },
            { title: '', key: 'a', render: (_, l) => (
              <Space wrap>
                <Button size="small" icon={<FilePdfOutlined />} onClick={() => download(`/sds/binder.pdf?location=${encodeURIComponent(l.location)}`, `SDS_binder_${l.location}.pdf`)}>Binder</Button>
                {l.token ? <Button size="small" icon={<QrcodeOutlined />} onClick={() => setQrLoc(l)}>Show QR</Button>
                  : canManage && <Button size="small" icon={<QrcodeOutlined />} onClick={() => toggleLocQr(l, false)}>Create QR</Button>}
                {l.token && canManage && <Button size="small" type="text" danger onClick={() => toggleLocQr(l, true)}>Switch off</Button>}
              </Space>
            ) },
          ]} />
        </Card>
      )}
      <Modal open={!!qrLoc} footer={null} onCancel={() => setQrLoc(null)} title={qrLoc && `SDS for ${qrLoc.location}`}>
        {qrLoc?.token && (
          <Space direction="vertical" align="center" style={{ width: '100%' }}>
            <QRCode value={`${window.location.origin}/sds-site/${qrLoc.token}`} size={200} />
            <Text copyable style={{ fontSize: 12 }}>{`${window.location.origin}/sds-site/${qrLoc.token}`}</Text>
            <Paragraph type="secondary" style={{ textAlign: 'center' }}>Print it and put it at the store entrance. Anyone who scans it sees the current SDS of every chemical kept there, without signing in.</Paragraph>
          </Space>
        )}
      </Modal>

      {/* ------------------------------------------------ add / request / new revision */}
      <Modal open={!!addOpen} width={860} onCancel={() => setAddOpen(null)} onOk={saveAdd} confirmLoading={saving} destroyOnClose
        title={addOpen?.mode === 'request' ? 'Request an SDS from the supplier' : addOpen?.mode === 'revision' ? `New revision of ${addOpen?.replaces?.product_name}` : 'Add a supplier SDS'}
        okText={addOpen?.mode === 'request' ? 'Record the request' : 'Save for review'}>
        {addOpen?.mode !== 'request' && (
          <>
            <Upload.Dragger accept="application/pdf" maxCount={1} beforeUpload={readPdf} showUploadList={false}>
              <p className="ant-upload-drag-icon"><CloudUploadOutlined /></p>
              <p>{file ? file.name : 'Drop the supplier PDF here, or click to choose it'}</p>
              <p style={{ fontSize: 12, color: '#888' }}>We read the text and suggest the fields below. Nothing is sent outside SafeTrack Pro.</p>
            </Upload.Dragger>
            {(reading || readNote) && <Alert style={{ margin: '10px 0' }} type="info" showIcon message={reading ? 'Reading the sheet...' : readNote} />}
            {addOpen?.mode === 'revision' && <Paragraph type="secondary" style={{ marginTop: 8 }}>The old revision stays current until you approve this one. Fields left empty are copied from it.</Paragraph>}
          </>
        )}
        <Form form={addForm} layout="vertical" style={{ marginTop: 12 }}>
          {addOpen?.mode === 'request' ? (
            <Row gutter={12}>
              <Col xs={24} md={12}><Form.Item name="product_name" label="Product name" rules={[{ required: true, whitespace: true }]}><Input maxLength={200} /></Form.Item></Col>
              <Col xs={24} md={12}><Form.Item name="supplier" label="Supplier"><Input maxLength={160} /></Form.Item></Col>
              <Col xs={24} md={12}><Form.Item name="requested_from" label="Asked whom (name, e-mail or phone)"><Input maxLength={200} /></Form.Item></Col>
              <Col xs={24} md={12}><Form.Item name="request_due" label="Expected by" tooltip="Default: 14 days"><DatePicker style={{ width: '100%' }} /></Form.Item></Col>
            </Row>
          ) : <IdentityFields />}
          <Form.Item name="item_ids" label="Chemicals in your register that use this sheet">
            <Select mode="multiple" allowClear optionFilterProp="label" placeholder="Pick chemicals"
              options={chemicals.map((c) => ({ value: c.id, label: `${c.name}${c.location ? ` - ${c.location}` : ''}` }))} />
          </Form.Item>
        </Form>
      </Modal>

      <Modal open={labelOpen} title="Print GHS labels for secondary containers" okText="Download labels (PDF)" onCancel={() => setLabelOpen(false)}
        onOk={() => { download(`/sds/register/${detail.id}/labels.pdf?size=${labelSize}&copies=${labelCopies}`, `GHS_labels_${detail.product_name}.pdf`); setLabelOpen(false); }}>
        <Paragraph type="secondary">For bottles, sprays and tanks the product is decanted into. The label shows the product name, signal word, GHS pictograms, hazard and precautionary statements in full, the supplier and emergency phone{detail?.has_qr ? ', and a QR code to this SDS' : ''}.</Paragraph>
        <Form layout="vertical">
          <Form.Item label="Label size">
            <Segmented block value={labelSize} onChange={(v) => { setLabelSize(v); setLabelCopies({ a4: 1, a5: 2, a6: 4, small: 8 }[v]); }}
              options={[{ value: 'a4', label: 'A4 (1 per page)' }, { value: 'a5', label: 'A5 (2)' }, { value: 'a6', label: 'A6 (4)' }, { value: 'small', label: 'Small (8)' }]} />
          </Form.Item>
          <Form.Item label="How many labels"><Input type="number" min={1} max={200} value={labelCopies} onChange={(e) => setLabelCopies(Math.max(1, Math.min(200, Number(e.target.value) || 1)))} style={{ width: 120 }} /></Form.Item>
        </Form>
        <Alert type="info" showIcon message='Some precautionary statements contain "..." where your company completes the detail (for example the extinguishing agent). Write it on the label from the SDS section 5 and 13.' />
      </Modal>

      {/* ------------------------------------------------ detail */}
      <Drawer open={!!detail} width={Math.min(900, window.innerWidth)} onClose={() => setDetail(null)} destroyOnClose
        title={detail && <Space wrap>{detail.product_name}<Tag color={STATUS[detail.status]?.color}>{STATUS[detail.status]?.label}</Tag></Space>}
        extra={detail?.has_file && <Button icon={<FilePdfOutlined />} onClick={() => sdsService.openFile(detail.id, detail.product_name).catch((e) => message.error(sdsErr(e)))}>Open the PDF</Button>}>
        {detail && (
          <>
            {detail.flags.map((f) => <Alert key={f.kind} type={f.level === 'high' ? 'error' : f.level === 'medium' ? 'warning' : 'info'} showIcon message={f.text} style={{ marginBottom: 8 }} />)}
            {canManage && (
              <Space wrap style={{ marginBottom: 12 }}>
                {detail.status === 'review' && <Button type="primary" icon={<CheckCircleOutlined />} loading={busy === 'approve'} onClick={() => askNote('Approve this SDS? It becomes the current sheet for the linked chemicals.', 'approve')}>Approve</Button>}
                {detail.status === 'requested' && <Button icon={<SendOutlined />} onClick={emailSupplier}>E-mail the supplier</Button>}
                {detail.status === 'requested' && (
                  <Upload accept="application/pdf" showUploadList={false} beforeUpload={(f) => { setBusy('file'); sdsService.attachFile(detail.id, f).then(() => { message.success('PDF attached. Check the fields and approve.'); refreshDetail(detail.id); }).catch((e) => message.error(sdsErr(e))).finally(() => setBusy('')); return false; }}>
                    <Button type="primary" icon={<CloudUploadOutlined />} loading={busy === 'file'}>Supplier sent it: attach the PDF</Button>
                  </Upload>
                )}
                {detail.status === 'current' && <Button type="primary" icon={<FilePdfOutlined />} onClick={() => setLabelOpen(true)}>Print GHS labels</Button>}
                {detail.status === 'current' && <Button icon={<SyncOutlined />} onClick={() => startAdd('revision', { replaces: detail, itemIds: detail.linked_items.map((x) => x.id) })}>New revision</Button>}
                {detail.status === 'current' && <Button icon={<ClockCircleOutlined />} loading={busy === 'reviewed'} onClick={() => askNote('Checked with the supplier and this is still the latest version?', 'reviewed')}>Still the latest version</Button>}
                {detail.status === 'current' && (detail.has_qr
                  ? <Button icon={<QrcodeOutlined />} loading={busy === 'qr_off'} onClick={() => doAction('qr_off')}>Switch the QR off</Button>
                  : <Button icon={<QrcodeOutlined />} loading={busy === 'qr'} onClick={() => doAction('qr')}>Point-of-use QR</Button>)}
                {!['archived', 'superseded'].includes(detail.status) && <Button danger icon={<StopOutlined />} onClick={() => askNote('Archive this SDS? Linked chemicals will show it as missing.', 'archive', true)}>Archive</Button>}
                {detail.status === 'archived' && !detail.superseded_by_id && <Button onClick={() => doAction('reopen')}>Bring back</Button>}
                {['review', 'requested'].includes(detail.status) && !detail.approved_at && (
                  <Button danger type="text" onClick={() => Modal.confirm({ title: 'Delete this entry?', okType: 'danger', onOk: () => sdsService.remove(detail.id).then(() => { setDetail(null); load(); }).catch((e) => message.error(sdsErr(e))) })}>Delete</Button>
                )}
              </Space>
            )}

            {detail.has_qr && detail.public_token && (
              <Card size="small" style={{ marginBottom: 12 }}>
                <Space align="start" wrap>
                  <QRCode value={`${PUBLIC()}${detail.public_token}`} size={128} />
                  <div style={{ maxWidth: 420 }}>
                    <Text strong>Point-of-use QR</Text>
                    <Paragraph type="secondary" style={{ margin: '4px 0' }}>Print it and put it where the chemical is stored or used. Anyone who scans it sees the hazards, first aid and the supplier PDF of the current revision, without signing in. A new revision or archiving switches this code off.</Paragraph>
                    <Text copyable style={{ fontSize: 12 }}>{`${PUBLIC()}${detail.public_token}`}</Text>
                  </div>
                </Space>
              </Card>
            )}

            {(detail.pictograms.length > 0 || Object.keys(wording).length > 0) && (
              <Card size="small" style={{ marginBottom: 12 }} title="Hazard identification (from this sheet)">
                <Space wrap style={{ marginBottom: 8 }}>{detail.pictograms.map((p) => <Pictogram key={p} code={p} size={56} />)}
                  {detail.signal_word && <Text strong style={{ fontSize: 20, marginLeft: 8 }}>{detail.signal_word.toUpperCase()}</Text>}</Space>
                {detail.hazard_statements.map((c) => <div key={c}><Text strong>{c}</Text> {wording[c] || <Text type="secondary">(not in the GHS list - check the code)</Text>}</div>)}
                {!!detail.precautionary.length && <div style={{ marginTop: 6 }}>{detail.precautionary.map((c) => <div key={c} style={{ fontSize: 12 }}><Text strong>{c}</Text> {wording[c] || ''}</div>)}</div>}
              </Card>
            )}

            <Form form={editForm} layout="vertical" disabled={!editable}>
              <IdentityFields />
              {editable && <Button type="primary" onClick={saveEdit} loading={busy === 'save'}>Save changes</Button>}
            </Form>

            <Title level={5} style={{ marginTop: 20 }}><LinkOutlined /> Chemicals using this sheet</Title>
            {detail.linked_items.length ? (
              <Space size={[6, 6]} wrap>{detail.linked_items.map((x) => <Tag key={x.id} closable={!!editable} onClose={(e) => { e.preventDefault(); sdsService.unlink(detail.id, x.id).then(() => refreshDetail(detail.id)).catch((er) => message.error(sdsErr(er))); }}>{x.name}{x.location ? ` (${x.location})` : ''}</Tag>)}</Space>
            ) : <Text type="secondary">Not linked to any chemical yet.</Text>}
            {editable && (
              <Select mode="multiple" style={{ width: '100%', marginTop: 8 }} placeholder="Link more chemicals" optionFilterProp="label" value={[]}
                onChange={(ids) => ids.length && sdsService.link(detail.id, ids).then(() => refreshDetail(detail.id)).catch((e) => message.error(sdsErr(e)))}
                options={chemicals.filter((c) => !linkedIds.has(c.id)).map((c) => ({ value: c.id, label: `${c.name}${c.location ? ` - ${c.location}` : ''}` }))} />
            )}

            <Descriptions size="small" column={2} style={{ marginTop: 20 }} items={[
              { key: 'a', label: 'Approved', children: detail.approved_at ? `${day(detail.approved_at)}${detail.approved_by ? ` by ${detail.approved_by}` : ''}` : 'Not yet' },
              { key: 'r', label: 'Review due', children: day(detail.review_due) || '-' },
              { key: 'q', label: 'Requested', children: detail.requested_on ? `${day(detail.requested_on)}${detail.requested_from ? ` from ${detail.requested_from}` : ''}, due ${day(detail.request_due)}` : '-' },
              { key: 'p', label: 'Pages', children: detail.file_pages || '-' },
            ]} />
            {!!detail.older_revisions?.length && (
              <Paragraph style={{ marginTop: 8 }}>Older revisions: {detail.older_revisions.map((o) => <Tag key={o.id} style={{ cursor: 'pointer' }} onClick={() => openDetail(o.id)}>{day(o.revision_date) || `#${o.id}`} ({o.status})</Tag>)}</Paragraph>
            )}

            <Title level={5} style={{ marginTop: 16 }}>History</Title>
            <Timeline items={(detail.history || []).map((h) => ({ color: h.action === 'approved' ? 'green' : h.action === 'archived' ? 'gray' : 'blue',
              dot: h.action === 'approved' ? <CheckCircleOutlined /> : h.action.includes('overdue') ? <ExclamationCircleOutlined /> : undefined,
              children: <span><b>{h.action.replace(/_/g, ' ')}</b> {h.by ? `by ${h.by}` : ''} · {day(h.at)}{h.note ? ` - ${h.note}` : ''}</span> }))} />
            <Paragraph type="secondary" style={{ fontSize: 12 }}>Review every {data?.review_months || 36} months is company practice: the legal duty is to hold the supplier's latest version and make it available to workers.</Paragraph>
          </>
        )}
      </Drawer>
    </div>
  );
}

export default SdsRegister;
