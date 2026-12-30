// Site sign-in register (/site-sign-in): who is on site now (visitors, contractors, drivers, employees), the gates with
// their QR posters, today's log, people who never signed out, desk sign-in and Excel export. Data: /api/site-signin*.
import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert, Button, Checkbox, DatePicker, Empty, Form, Input, Modal, Popconfirm, Segmented, Select, Skeleton, Space, Switch, Table, Tag, Tooltip, Typography, message,
} from 'antd';
import { CopyOutlined, DownloadOutlined, FilePdfOutlined, LoginOutlined, LogoutOutlined, PlusOutlined, QrcodeOutlined, ReloadOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import api from '../services/api';
import { errorText } from '../services/siteSafetyService';
import { needParts } from '../services/replyShape';
import './siteSignIn.css';

const { Title, Text } = Typography;
const tz = () => -new Date().getTimezoneOffset();
const hhmm = (d) => (d ? new Date(d).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '');
const when = (d) => (d ? new Date(d).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '');
const IND = { ok: 'green', expired: 'red', missing: 'red', unknown: 'orange' };

async function download(url, name) {
  try {
    const r = await api.get(url, { responseType: 'blob' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(r.data); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  } catch (e) { message.error(errorText(e)); }
}

function GateModal({ gate, onClose, onSaved }) {
  const [form] = Form.useForm();
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (gate) form.setFieldsValue(gate.id ? gate : { name: '', site: '', rules: 'Wear a hard hat, safety boots and a high-visibility vest\nStay on the marked walkways\nReport to the site office before starting work\nIn an alarm, go to the assembly point', ask_host: true, ask_phone: false });
  }, [gate, form]);
  const save = async () => {
    const v = await form.validateFields();
    setBusy(true);
    try { await api.post(gate.id ? `/site-signin/points/${gate.id}` : '/site-signin/points', v); message.success('Gate saved'); onSaved(); } catch (e) { message.error(errorText(e)); } finally { setBusy(false); }
  };
  return (
    <Modal open={!!gate} title={gate && gate.id ? 'Edit gate' : 'New gate'} onCancel={onClose} onOk={save} okText="Save" confirmLoading={busy} destroyOnClose>
      <Form form={form} layout="vertical">
        <Form.Item name="name" label="Gate name" rules={[{ required: true, min: 2, message: 'Name the gate' }]}><Input maxLength={160} placeholder="Main gate" /></Form.Item>
        <Form.Item name="site" label="Site"><Input maxLength={200} placeholder="Berth 3, Tema port" /></Form.Item>
        <Form.Item name="rules" label="Site rules (one per line, shown before signing in)"><Input.TextArea rows={5} maxLength={2000} /></Form.Item>
        <Space size="large">
          <Form.Item name="ask_host" valuePropName="checked" noStyle><Checkbox>Ask who they visit</Checkbox></Form.Item>
          <Form.Item name="ask_phone" valuePropName="checked" noStyle><Checkbox>Ask for a phone number</Checkbox></Form.Item>
        </Space>
      </Form>
    </Modal>
  );
}

function DeskModal({ open, points, kinds, onClose, onSaved }) {
  const [form] = Form.useForm();
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) form.setFieldsValue({ point_id: points[0] && points[0].id, kind: 'visitor' }); }, [open, points, form]);
  const save = async () => {
    const v = await form.validateFields();
    setBusy(true);
    try { await api.post('/site-signin/visits', v); message.success('Signed in'); onSaved(); } catch (e) { message.error(errorText(e)); } finally { setBusy(false); }
  };
  return (
    <Modal open={open} title="Sign someone in at the desk" onCancel={onClose} onOk={save} okText="Sign in" confirmLoading={busy} destroyOnClose>
      <Form form={form} layout="vertical">
        <Form.Item name="point_id" label="Gate" rules={[{ required: true }]}><Select options={points.filter((p) => p.active).map((p) => ({ value: p.id, label: p.name }))} /></Form.Item>
        <Form.Item name="kind" label="Type"><Segmented options={Object.entries(kinds).filter(([k]) => k !== 'employee').map(([k, t]) => ({ value: k, label: t }))} /></Form.Item>
        <Form.Item name="name" label="Full name" rules={[{ required: true, min: 2, message: 'Type the name' }]}><Input maxLength={160} /></Form.Item>
        <Form.Item name="org" label="Company / organisation"><Input maxLength={160} /></Form.Item>
        <Form.Item name="host" label="Visiting"><Input maxLength={160} /></Form.Item>
      </Form>
    </Modal>
  );
}

export default function SiteSignInPage() {
  const [d, setD] = useState(null);
  const [err, setErr] = useState(null);
  const [tab, setTab] = useState('on');
  const [gate, setGate] = useState(null);
  const [desk, setDesk] = useState(false);
  const [range, setRange] = useState([dayjs().subtract(30, 'day'), dayjs()]);
  const load = useCallback(() => {
    setErr(null);
    api.get('/site-signin', { params: { tz: tz() } }).then((r) => setD(needParts(r.data.data, 'stats', 'on_site', 'points'))).catch((e) => setErr(errorText(e)));
  }, []);
  useEffect(() => { load(); const t = setInterval(load, 60000); return () => clearInterval(t); }, [load]);
  const out = async (id) => { try { await api.post(`/site-signin/visits/${id}/out`); message.success('Signed out'); load(); } catch (e) { message.error(errorText(e)); } };
  const gateSet = async (p, body, msg) => { try { await api.post(`/site-signin/points/${p.id}`, body); message.success(msg); load(); } catch (e) { message.error(errorText(e)); } };

  if (err) return <div className="sv-page"><Alert type="error" showIcon message={err} /></div>;
  if (!d) return <div className="sv-page"><Skeleton active paragraph={{ rows: 8 }} /></div>;
  const s = d.stats;
  const person = (_, r) => (
    <>
      <b>{r.name}</b> <Tag>{r.kind_name}</Tag>
      <br /><Text type="secondary">{[r.org, r.host && `visiting ${r.host}`, r.purpose].filter(Boolean).join(' · ') || '-'}</Text>
      {r.induction && <><br /><Tag color={IND[r.induction.state]}>{r.induction.text}</Tag></>}
    </>
  );
  const cols = [
    { title: 'Person', render: person },
    { title: 'Gate', dataIndex: 'point', render: (p, r) => <>{p}<br /><Text type="secondary">{r.site}</Text></> },
    { title: 'In', dataIndex: 'in', render: hhmm, width: 80 },
  ];
  return (
    <div className="sv-page">
      <div className="sv-head">
        <div>
          <Title level={3} style={{ margin: 0 }}><LoginOutlined /> Site sign-in</Title>
          <Text type="secondary">Who is on site now. Visitors and contractors sign in with the QR code at the gate; the roll call uses this list.</Text>
        </div>
        <Space wrap>
          <Button icon={<ReloadOutlined />} onClick={load}>Refresh</Button>
          <Button icon={<PlusOutlined />} onClick={() => setDesk(true)} disabled={!d.points.some((p) => p.active)}>Sign in at desk</Button>
        </Space>
      </div>
      {d.points.length === 0 && (
        <Alert type="info" showIcon style={{ marginBottom: 16 }} message="Start by adding a gate"
          description="Each gate gets a QR poster. Print it and put it where people enter the site."
          action={<Button type="primary" onClick={() => setGate({})} data-testid="sv-first-gate">Add a gate</Button>} />
      )}
      <div className="sv-kpis">
        <div className="sv-kpi"><b data-testid="sv-k-on">{s.on_site}</b><span>on site now</span></div>
        {Object.entries(d.kinds).map(([k, t]) => <div key={k} className="sv-kpi"><b>{s.by_kind[k] || 0}</b><span>{t.toLowerCase()}s</span></div>)}
        <div className={`sv-kpi ${s.induction_problems ? 'sv-k-red' : ''}`}><b>{s.induction_problems}</b><span>contractors without a valid induction</span></div>
        <div className="sv-kpi"><b>{s.today}</b><span>sign-ins today</span></div>
      </div>
      <Segmented value={tab} onChange={setTab} style={{ marginBottom: 12 }}
        options={[{ value: 'on', label: `On site (${s.on_site})` }, { value: 'log', label: 'Today' }, { value: 'stale', label: `No sign-out (${d.no_signout.length})` }, { value: 'gates', label: `Gates (${d.points.length})` }]} />

      {tab === 'on' && (
        <section className="sv-card">
          {d.on_site.length === 0 ? <Empty description="Nobody is signed in" image={Empty.PRESENTED_IMAGE_SIMPLE} /> : (
            <Table size="small" rowKey="id" dataSource={d.on_site} pagination={{ pageSize: 25, hideOnSinglePage: true }} scroll={{ x: 640 }}
              columns={[...cols, { title: '', width: 110, render: (_, r) => (
                <Popconfirm title={`Sign ${r.name} out?`} onConfirm={() => out(r.id)}><Button size="small" icon={<LogoutOutlined />}>Sign out</Button></Popconfirm>) }]} />
          )}
        </section>
      )}
      {tab === 'log' && (
        <section className="sv-card">
          {d.log.length === 0 ? <Empty description="No sign-ins today" image={Empty.PRESENTED_IMAGE_SIMPLE} /> : (
            <Table size="small" rowKey="id" dataSource={d.log} pagination={{ pageSize: 25, hideOnSinglePage: true }} scroll={{ x: 640 }}
              columns={[...cols, { title: 'Out', render: (_, r) => (r.out ? `${hhmm(r.out)}${r.out_by === 'staff' ? ' (by staff)' : ''}` : <Tag color="blue">on site</Tag>), width: 120 }]} />
          )}
          <Space wrap style={{ marginTop: 12 }}>
            <DatePicker.RangePicker value={range} onChange={(v) => v && setRange(v)} allowClear={false} />
            <Button icon={<DownloadOutlined />} onClick={() => download(`/site-signin/export.xlsx?from=${range[0].format('YYYY-MM-DD')}&to=${range[1].format('YYYY-MM-DD')}`, 'site-sign-in.xlsx')}>Export Excel</Button>
          </Space>
        </section>
      )}
      {tab === 'stale' && (
        <section className="sv-card">
          <Text type="secondary">People who signed in more than {d.stale_hours} hours ago and never signed out (last 7 days). They are no longer counted on site.</Text>
          {d.no_signout.length === 0 ? <Empty description="Everyone signed out" image={Empty.PRESENTED_IMAGE_SIMPLE} /> : (
            <Table size="small" rowKey="id" dataSource={d.no_signout} pagination={false} scroll={{ x: 640 }}
              columns={[{ title: 'Person', render: person }, { title: 'Signed in', dataIndex: 'in', render: when }, { title: '', width: 120, render: (_, r) => <Button size="small" onClick={() => out(r.id)}>Close it</Button> }]} />
          )}
        </section>
      )}
      {tab === 'gates' && (
        <section className="sv-card">
          <Button type="primary" icon={<PlusOutlined />} onClick={() => setGate({})} style={{ marginBottom: 12 }}>Add gate</Button>
          {d.points.map((p) => (
            <div key={p.id} className="sv-gate" data-testid="sv-gate">
              <div className="sv-gate-tx">
                <b>{p.name}</b> {!p.active && <Tag>Off</Tag>}<br />
                <Text type="secondary">{p.site || 'No site given'} · {p.rules ? `${p.rules.split('\n').length} site rules` : 'no site rules'}</Text><br />
                <Text copyable={{ text: p.url, icon: <CopyOutlined /> }} className="sv-url">{p.url}</Text>
              </div>
              <Space wrap>
                <Button icon={<FilePdfOutlined />} onClick={() => download(`/site-signin/points/${p.id}/poster.pdf`, `sign-in-${p.name}.pdf`)}>QR poster</Button>
                <Button onClick={() => setGate(p)}>Edit</Button>
                <Tooltip title="Turn the gate on or off"><Switch checked={p.active} onChange={(v) => gateSet(p, { active: v }, v ? 'Gate on' : 'Gate off')} /></Tooltip>
                <Popconfirm title="Make a new code? The printed poster stops working." onConfirm={() => gateSet(p, { new_code: true }, 'New code made: print the new poster')}>
                  <Button icon={<QrcodeOutlined />}>New code</Button>
                </Popconfirm>
              </Space>
            </div>
          ))}
        </section>
      )}
      <GateModal gate={gate} onClose={() => setGate(null)} onSaved={() => { setGate(null); load(); }} />
      <DeskModal open={desk} points={d.points} kinds={d.kinds} onClose={() => setDesk(false)} onSaved={() => { setDesk(false); load(); }} />
    </div>
  );
}
