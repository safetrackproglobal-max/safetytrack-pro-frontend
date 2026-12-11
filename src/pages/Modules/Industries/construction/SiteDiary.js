// Site diary: one signed record per site per day. Workforce and visitors come from site sign-in, facts of the day
// (incidents, toolbox talk, permits, excavation checks) and today's weather are offered to fill in. Signing freezes
// the diary with a SHA-256 hash; corrections after that are hashed addenda. Data: /api/cn/diary*.
import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert, Button, Card, Col, DatePicker, Drawer, Empty, Form, Input, InputNumber, List, Popconfirm, Row, Select, Skeleton, Space, Table, Tag, Typography, Upload, message,
} from 'antd';
import { CameraOutlined, CheckCircleOutlined, FilePdfOutlined, LockOutlined, MinusCircleOutlined, PlusOutlined, ThunderboltOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import api, { apiDownload, apiGet, apiPost, apiPut } from '../../../../services/api';

const { Text, Paragraph } = Typography;
const err = (e) => e?.data?.error || e?.response?.data?.error || e?.message || 'Something went wrong';

const Photo = ({ id }) => {
  const [url, setUrl] = useState(null);
  useEffect(() => {
    let made = null; let live = true;
    api.get(`/cn/diary/photos/${id}`, { responseType: 'blob' }).then((r) => { if (live) { made = URL.createObjectURL(r.data); setUrl(made); } }).catch(() => {});
    return () => { live = false; if (made) URL.revokeObjectURL(made); };
  }, [id]);
  return url ? <img src={url} alt="Site photo" style={{ width: 96, height: 72, objectFit: 'cover', borderRadius: 6 }} /> : <div style={{ width: 96, height: 72, background: '#f0f0f0', borderRadius: 6 }} />;
};

const DiaryEditor = ({ id, causes, canSign, onClose, onChanged }) => {
  const [d, setD] = useState(null);
  const [form] = Form.useForm();
  const [facts, setFacts] = useState(null);
  const [note, setNote] = useState('');
  const [verify, setVerify] = useState(null);
  const load = useCallback(() => apiGet(`/cn/diary/${id}`).then((r) => { setD(r.data); form.setFieldsValue(r.data); }).catch((x) => message.error(err(x))), [id, form]);
  useEffect(() => { load(); }, [load]);
  const prefill = async () => {
    try {
      const loc = (() => { try { return localStorage.getItem('esg:location') || ''; } catch (x) { return ''; } })();
      const r = await apiGet(`/cn/diary/prefill?day=${d.day}&site=${encodeURIComponent(d.site)}${loc ? `&location=${encodeURIComponent(loc)}` : ''}`);
      const v = form.getFieldsValue();
      form.setFieldsValue({ workforce: r.data.workforce.length ? r.data.workforce : v.workforce, visitors: r.data.visitors.length ? r.data.visitors : v.visitors,
        weather: r.data.weather || v.weather });
      setFacts(r.data.facts);
      message.success(`Filled from site sign-in: ${r.data.workforce.length} companies, ${r.data.visitors.length} visitors`);
    } catch (x) { message.error(err(x)); }
  };
  const save = async () => {
    try { const r = await apiPut(`/cn/diary/${id}`, form.getFieldsValue()); setD(r.data); message.success('Saved'); onChanged(); } catch (x) { message.error(err(x)); }
  };
  const sign = async () => {
    try { await apiPut(`/cn/diary/${id}`, form.getFieldsValue()); const r = await apiPost(`/cn/diary/${id}/sign`, {}); setD(r.data); message.success('Signed and locked'); onChanged(); } catch (x) { message.error(err(x)); }
  };
  const addendum = async () => {
    try { const r = await apiPost(`/cn/diary/${id}/addendum`, { text: note }); setD(r.data); setNote(''); message.success('Addendum added'); } catch (x) { message.error(err(x)); }
  };
  const upload = async (file) => {
    const fd = new FormData(); fd.append('file', file);
    try { await api.post(`/cn/diary/${id}/photos`, fd, { headers: { 'Content-Type': 'multipart/form-data' } }); load(); } catch (x) { message.error(err(x)); }
    return false;
  };
  if (!d) return <Drawer open width={Math.min(900, window.innerWidth)} onClose={onClose}><Skeleton active /></Drawer>;
  const signed = d.status === 'signed';
  return (
    <Drawer open width={Math.min(900, window.innerWidth)} onClose={onClose} destroyOnClose
      title={<Space wrap>Site diary · {d.site} · {dayjs(d.day).format('ddd D MMM YYYY')}{signed ? <Tag icon={<LockOutlined />} color="green">signed</Tag> : <Tag>draft</Tag>}</Space>}
      extra={<Space wrap>
        {!signed && <Button icon={<ThunderboltOutlined />} onClick={prefill}>Fill from records</Button>}
        {!signed && <Button onClick={save}>Save</Button>}
        {!signed && canSign && <Popconfirm title="Sign and lock this diary? Later changes become addenda." onConfirm={sign}><Button type="primary" icon={<CheckCircleOutlined />}>Sign</Button></Popconfirm>}
        <Button icon={<FilePdfOutlined />} onClick={() => apiDownload(`/cn/diary/${id}/pdf`, `site-diary-${d.day}.pdf`).catch((x) => message.error(err(x)))}>PDF</Button>
      </Space>}>
      {signed && <Alert style={{ marginBottom: 10 }} type="success" showIcon message={`Signed by ${d.signed_by} at ${dayjs(d.signed_at).format('D MMM YYYY HH:mm')} UTC`}
        description={<span>Hash {d.content_hash?.slice(0, 20)}… <Button size="small" type="link" onClick={async () => { const r = await apiGet(`/cn/diary/${id}/verify`); setVerify(r.data); }}>Check it has not been changed</Button>
          {verify && <Tag color={verify.ok ? 'green' : 'red'}>{verify.ok ? 'intact' : 'CHANGED after signing'}</Tag>}</span>} />}
      {facts && facts.length > 0 && <Alert style={{ marginBottom: 10 }} type="info" showIcon message="From today's records" description={<ul style={{ margin: 0, paddingLeft: 16 }}>{facts.map((f) => <li key={f.text}>{f.text}</li>)}</ul>} />}
      <Form form={form} layout="vertical" disabled={signed}>
        <Text strong>Weather</Text>
        <Row gutter={8}>
          <Col span={10}><Form.Item name={['weather', 'summary']}><Input placeholder="e.g. Sunny, heavy rain from 14:00" /></Form.Item></Col>
          <Col span={4}><Form.Item name={['weather', 'temp_c']}><InputNumber placeholder="°C" style={{ width: '100%' }} /></Form.Item></Col>
          <Col span={5}><Form.Item name={['weather', 'wind_ms']}><InputNumber placeholder="wind m/s" style={{ width: '100%' }} /></Form.Item></Col>
          <Col span={5}><Form.Item name={['weather', 'rain_mm']}><InputNumber placeholder="rain mm" style={{ width: '100%' }} /></Form.Item></Col>
        </Row>
        <Text strong>Workforce on site</Text>
        <Form.List name="workforce">{(fields, { add, remove }) => (<>
          {fields.map((f) => (<Row gutter={8} key={f.key}>
            <Col span={8}><Form.Item name={[f.name, 'who']}><Input placeholder="Company" /></Form.Item></Col>
            <Col span={6}><Form.Item name={[f.name, 'trade']}><Input placeholder="Trade" /></Form.Item></Col>
            <Col span={4}><Form.Item name={[f.name, 'count']}><InputNumber min={0} placeholder="People" style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={4}><Form.Item name={[f.name, 'hours']}><InputNumber min={0} placeholder="Hours" style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={2}>{!signed && <MinusCircleOutlined style={{ marginTop: 8 }} onClick={() => remove(f.name)} />}</Col></Row>))}
          {!signed && <Button size="small" icon={<PlusOutlined />} onClick={() => add({ count: 1 })} style={{ marginBottom: 12 }}>Add company</Button>}</>)}</Form.List>
        <Form.Item name="work_done" label="Work done today"><Input.TextArea rows={4} maxLength={8000} /></Form.Item>
        <Text strong>Delays</Text>
        <Form.List name="delays">{(fields, { add, remove }) => (<>
          {fields.map((f) => (<Row gutter={8} key={f.key}>
            <Col span={8}><Form.Item name={[f.name, 'cause']}><Select options={Object.entries(causes).map(([k, v]) => ({ value: k, label: v }))} /></Form.Item></Col>
            <Col span={4}><Form.Item name={[f.name, 'hours']}><InputNumber min={0} max={24} placeholder="Hours" style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={10}><Form.Item name={[f.name, 'note']}><Input placeholder="What happened" /></Form.Item></Col>
            <Col span={2}>{!signed && <MinusCircleOutlined style={{ marginTop: 8 }} onClick={() => remove(f.name)} />}</Col></Row>))}
          {!signed && <Button size="small" icon={<PlusOutlined />} onClick={() => add({ cause: 'weather' })} style={{ marginBottom: 12 }}>Add delay</Button>}</>)}</Form.List>
        <Text strong>Plant on site</Text>
        <Form.List name="plant">{(fields, { add, remove }) => (<>
          {fields.map((f) => (<Row gutter={8} key={f.key}>
            <Col span={12}><Form.Item name={[f.name, 'item']}><Input placeholder="Plant / equipment" /></Form.Item></Col>
            <Col span={4}><Form.Item name={[f.name, 'hours']}><InputNumber min={0} max={24} placeholder="Hours" style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={6}><Form.Item name={[f.name, 'note']}><Input placeholder="Note" /></Form.Item></Col>
            <Col span={2}>{!signed && <MinusCircleOutlined style={{ marginTop: 8 }} onClick={() => remove(f.name)} />}</Col></Row>))}
          {!signed && <Button size="small" icon={<PlusOutlined />} onClick={() => add({})} style={{ marginBottom: 12 }}>Add plant</Button>}</>)}</Form.List>
        <Row gutter={12}>
          <Col span={12}><Form.Item name="deliveries" label="Deliveries"><Input.TextArea rows={2} /></Form.Item></Col>
          <Col span={12}><Form.Item name="instructions" label="Instructions / variations received"><Input.TextArea rows={2} /></Form.Item></Col>
        </Row>
        <Form.Item name="safety" label="Safety (inspections, near misses, toolbox talk, stop-works)"><Input.TextArea rows={2} /></Form.Item>
        <Text strong>Visitors</Text>
        <Form.List name="visitors">{(fields, { add, remove }) => (<>
          {fields.map((f) => (<Row gutter={8} key={f.key}>
            <Col span={8}><Form.Item name={[f.name, 'name']}><Input placeholder="Name" /></Form.Item></Col>
            <Col span={7}><Form.Item name={[f.name, 'org']}><Input placeholder="Organisation" /></Form.Item></Col>
            <Col span={7}><Form.Item name={[f.name, 'purpose']}><Input placeholder="Purpose" /></Form.Item></Col>
            <Col span={2}>{!signed && <MinusCircleOutlined style={{ marginTop: 8 }} onClick={() => remove(f.name)} />}</Col></Row>))}
          {!signed && <Button size="small" icon={<PlusOutlined />} onClick={() => add({})}>Add visitor</Button>}</>)}</Form.List>
      </Form>
      <Card size="small" style={{ marginTop: 12, borderRadius: 10 }} title={<span><CameraOutlined /> Photos ({d.photos.length})</span>}
        extra={<Upload accept="image/jpeg,image/png" showUploadList={false} beforeUpload={upload}><Button size="small">Add photo</Button></Upload>}>
        <Space wrap>{d.photos.map((p) => <div key={p.id}><Photo id={p.id} />{p.after_sign && <div><Tag color="orange" style={{ fontSize: 10 }}>after signing</Tag></div>}</div>)}</Space>
      </Card>
      {signed && (
        <Card size="small" style={{ marginTop: 12, borderRadius: 10 }} title="Addenda (corrections after signing)">
          <List size="small" dataSource={d.addenda} locale={{ emptyText: 'None' }} renderItem={(a) => <List.Item><div><Text strong>{dayjs(a.at).format('D MMM HH:mm')} {a.by}:</Text> {a.text}</div></List.Item>} />
          <Input.TextArea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Correction or addition" style={{ marginTop: 8 }} />
          <Button style={{ marginTop: 6 }} onClick={addendum} disabled={note.trim().length < 5}>Add addendum</Button>
        </Card>)}
    </Drawer>
  );
};

export const SiteDiary = () => {
  const [d, setD] = useState(null);
  const [open, setOpen] = useState(null);
  const [site, setSite] = useState('');
  const [day, setDay] = useState(dayjs());
  const load = useCallback(() => apiGet('/cn/diary').then((r) => { setD(r.data); if (!site && r.data.sites.length) setSite(r.data.sites[0]); }).catch((x) => setD({ error: err(x) })), []); // eslint-disable-line
  useEffect(() => { load(); }, [load]);
  const create = async () => {
    try { const r = await apiPost('/cn/diary', { site, day: day.format('YYYY-MM-DD') }); load(); setOpen(r.data.id); } catch (x) {
      const ex = (d?.diaries || []).find((x2) => x2.site === site && x2.day === day.format('YYYY-MM-DD'));
      if (ex) setOpen(ex.id); else message.error(err(x));
    }
  };
  if (!d) return <Skeleton active />;
  if (d.error) return <Alert type="warning" showIcon message={d.error} />;
  return (
    <Card style={{ borderRadius: 12 }} title="Site diary" data-testid="site-diary"
      extra={<Space wrap>
        <Select showSearch allowClear style={{ width: 200 }} value={site || undefined} placeholder="Site" onChange={(v) => setSite(v || '')}
          options={d.sites.map((s) => ({ value: s, label: s }))} onSearch={(v) => v && setSite(v)} />
        <DatePicker value={day} onChange={(v) => v && setDay(v)} disabledDate={(x) => x && x > dayjs().endOf('day')} />
        <Button type="primary" icon={<PlusOutlined />} disabled={site.trim().length < 2} onClick={create}>Open the diary</Button>
      </Space>}>
      <Paragraph type="secondary" style={{ fontSize: 12 }}>One diary per site per day. "Fill from records" brings in who signed in at the gate, visitors, today's weather and the day's incidents, permits and checks. Signing locks it; corrections are added as addenda.</Paragraph>
      <Table size="small" rowKey="id" dataSource={d.diaries} pagination={{ pageSize: 15, hideOnSinglePage: true }} locale={{ emptyText: <Empty description="No diaries yet" /> }}
        onRow={(r) => ({ onClick: () => setOpen(r.id), style: { cursor: 'pointer' } })}
        columns={[
          { title: 'Day', dataIndex: 'day', render: (v) => dayjs(v).format('ddd D MMM YYYY') },
          { title: 'Site', dataIndex: 'site' },
          { title: 'People', dataIndex: 'people' },
          { title: 'Status', dataIndex: 'status', render: (v, r) => (v === 'signed' ? <Tag color="green" icon={<LockOutlined />}>signed by {r.signed_by}</Tag> : <Tag>draft</Tag>) },
          { title: 'Addenda', dataIndex: 'addenda', render: (a) => (a?.length ? a.length : '') },
        ]} />
      {open && <DiaryEditor id={open} causes={d.delay_causes} canSign={d.can_sign} onClose={() => setOpen(null)} onChanged={load} />}
    </Card>
  );
};
