// Ground movement from satellite radar (InSAR) for the mining slope and tailings screens (2026-12-27).
// Uses the same data as Environmental > Satellite: GET /satellite (sites) and GET /satellite/sites/:id/pro (insar).
// Chart: cumulative movement (mm) along the radar line of sight per radar pass, with the site's alert rate stated.
import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Button, Card, Col, DatePicker, Empty, Form, Input, Modal, Row, Select, Space, Statistic, Tag, Typography, message } from 'antd';
import dayjs from 'dayjs';
import { Link, useHistory } from 'react-router-dom';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { apiGet, apiPost } from '../../services/api';

const { Text, Paragraph } = Typography;
const fmt = (v) => (v == null ? '-' : (Math.round(v * 10) / 10).toFixed(1));

function RaiseGroundAction({ site, rateText, onClose }) {
  const [form] = Form.useForm();
  const [people, setPeople] = useState([]);
  const history = useHistory();
  useEffect(() => {
    apiGet('/inspections/people').then((r) => setPeople(r.data || [])).catch(() => {});
    form.setFieldsValue({ title: `Ground movement at ${site.name}: check and act`, due_date: dayjs().add(3, 'day') });
  }, [site, form]);
  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    try {
      const r = await apiPost(`/satellite/sites/${site.id}/ground-action`, { ...v, due_date: v.due_date.format('YYYY-MM-DD'), rate_text: rateText });
      message.success(`${r.data?.number || 'Action'} raised${r.data?.linked_alert ? ' and linked to the alert' : ''}`); onClose(); history.push(`/capa?open=${r.data?.capa_id}`);
    } catch (e) { message.error(e?.data?.error || e?.response?.data?.error || e?.message || 'Could not raise the action'); }
  };
  return (
    <Modal open onCancel={onClose} onOk={save} okText="Raise action" title={`Raise an action: ${site.name}`} destroyOnClose>
      <Paragraph type="secondary" style={{ fontSize: 12 }}>The radar result ({rateText}) becomes the problem statement. Check on the ground with prisms, piezometers or slope radar and apply your TARP.</Paragraph>
      <Form form={form} layout="vertical">
        <Form.Item name="title" label="What needs doing" rules={[{ required: true, min: 5 }]}><Input maxLength={255} /></Form.Item>
        <Row gutter={10}>
          <Col span={14}><Form.Item name="owner_id" label="Owner (for example the geotechnical engineer)" rules={[{ required: true, message: 'Choose the owner' }]}>
            <Select showSearch optionFilterProp="label" options={people.map((p) => ({ value: p.id, label: p.name }))} /></Form.Item></Col>
          <Col span={10}><Form.Item name="due_date" label="Due" rules={[{ required: true }]}><DatePicker style={{ width: '100%' }} /></Form.Item></Col>
        </Row>
      </Form>
    </Modal>
  );
}

export default function GroundMovementCard({ kinds = ['mine', 'tailings'], title = 'Ground movement from satellite radar (InSAR)' }) {
  const [sites, setSites] = useState(null);
  const [sid, setSid] = useState(null);
  const [pro, setPro] = useState(null);
  const [err, setErr] = useState('');
  const [raise, setRaise] = useState(false);
  const [who, setWho] = useState(null);
  useEffect(() => { apiGet('/satellite/alert-recipients').then((r) => setWho(r)).catch(() => setWho(null)); }, []);
  const kindKey = kinds.join(',');
  useEffect(() => {
    const want = kindKey.split(',');
    apiGet('/satellite').then((r) => {
      const list = (r.data?.sites || []).filter((s) => want.includes(s.kind));
      setSites(list);
      const first = list.find((s) => s.insar) || list[0];
      if (first) setSid(first.id);
    }).catch(() => setSites([]));
  }, [kindKey]);
  useEffect(() => {
    if (!sid) return;
    setPro(null); setErr('');
    apiGet(`/satellite/sites/${sid}/pro`).then((r) => setPro(r.data || null)).catch((x) => setErr(x?.data?.error || x?.message || 'Could not load the radar results.'));
  }, [sid]);
  const ins = pro?.insar;
  const rows = useMemo(() => (ins?.chain || []).map((c) => ({ d: c.date, mm: c.cum_mm })), [ins]);
  const r = ins?.rate;
  const over = r && ins?.threshold_mm_yr != null && Math.abs(r.rate_mm_yr) >= ins.threshold_mm_yr && Math.abs(r.rate_mm_yr) >= 2 * (r.se_mm_yr || 0);
  if (sites === null) return null;
  return (
    <Card size="small" title={title} style={{ marginBottom: 16 }} data-testid="ground-card"
      extra={sites.length > 1 && <Select size="small" value={sid} onChange={setSid} style={{ minWidth: 220 }} aria-label="Satellite site"
        options={sites.map((s) => ({ value: s.id, label: `${s.name}${s.insar ? '' : ' (radar off)'}` }))} />}>
      {!sites.length ? (
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={<span>No {kinds.includes('tailings') ? 'mine or tailings' : 'mine'} site is watched from space yet. <Link to="/environmental-management?tab=satellite">Add one under Environmental &gt; Satellite</Link>.</span>} />
      ) : err ? <Alert type="warning" showIcon message={err} /> : !pro ? <Text type="secondary">Loading…</Text> : !pro.configured?.insar ? (
        <Alert type="info" showIcon message="Ground movement by radar is not switched on for this account yet." />
      ) : !pro.site?.insar ? (
        <Alert type="info" showIcon message="Ground movement by radar is off for this site." description={<Link to={`/environmental-management?tab=satellite&site=${sid}`}>Switch it on in Environmental &gt; Satellite</Link>} />
      ) : (
        <>
          <Space wrap size={24} align="start">
            <Statistic title="Site rate (line of sight)" value={r ? fmt(r.rate_mm_yr) : '-'} suffix={r ? `± ${fmt(r.se_mm_yr)} mm/year` : ''} />
            {r?.recent_rate_mm_yr != null && <Statistic title="Last 120 days" value={fmt(r.recent_rate_mm_yr)} suffix={`± ${fmt(r.recent_se_mm_yr)} mm/year`} />}
            <div style={{ paddingTop: 22 }}>
              <Space wrap size={6}>
                {over ? <Tag color="red">Over the alert rate ({ins.threshold_mm_yr} mm/year)</Tag> : <Tag color="green">Below the alert rate ({ins.threshold_mm_yr} mm/year)</Tag>}
                {r && <Button size="small" type={over ? 'primary' : 'default'} danger={over} onClick={() => setRaise(true)}>Raise action</Button>}
              </Space>
            </div>
          </Space>
          {who && (
            <div style={{ fontSize: 12, marginTop: 6 }} data-testid="ground-who">
              <Text type="secondary">When a site goes over its alert rate, these people are told (in-app and e-mail): </Text>
              {(who.data || []).length ? (who.data || []).slice(0, 6).map((p) => <Tag key={p.id} style={{ marginBottom: 2 }}>{p.name}{p.role ? ` · ${p.role}` : ''}</Tag>)
                : <Text type="warning">nobody yet. Give someone a supervisor or manager role.</Text>}
              {who.total > 6 && <Text type="secondary">and {who.total - 6} more</Text>}
              <div><Text type="secondary">{who.how}</Text></div>
            </div>
          )}
          {rows.length > 1 ? (<>
            <Text type="secondary" style={{ fontSize: 12, display: 'block', marginTop: 8 }}>Movement since the first radar pass (mm, line of sight)</Text>
            <div style={{ width: '100%', height: 200 }} role="img" aria-label="Cumulative ground movement in millimetres for each radar pass">
              <ResponsiveContainer>
                <LineChart data={rows} margin={{ top: 6, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid stroke="#eef0f3" vertical={false} />
                  <XAxis dataKey="d" tick={{ fontSize: 11 }} minTickGap={24} />
                  <YAxis tick={{ fontSize: 11 }} width={40} />
                  <Tooltip formatter={(v) => [`${fmt(v)} mm`, 'Movement since the first pass']} />
                  <Line type="monotone" dataKey="mm" name="Movement since the first pass" stroke="#2a78d6" strokeWidth={2} dot={{ r: 3 }} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            </div></>
          ) : <Paragraph type="secondary" style={{ marginTop: 8 }}>The chart appears after two radar passes have been processed.</Paragraph>}
          <Paragraph type="secondary" style={{ fontSize: 12, marginBottom: 0 }}>
            Negative values move away from the satellite (settling or sliding). Radar shows trends over weeks; it does not replace prisms, piezometers or slope radar for day-to-day decisions.
            {' '}<Link to={`/environmental-management?tab=satellite&site=${sid}`}>Open the full site view</Link>
          </Paragraph>
        </>
      )}
      {raise && <RaiseGroundAction site={sites.find((x) => x.id === sid) || { id: sid, name: 'this site' }} onClose={() => setRaise(false)}
        rateText={r ? `${fmt(r.rate_mm_yr)} ± ${fmt(r.se_mm_yr)} mm/year, alert rate ${ins?.threshold_mm_yr} mm/year` : ''} />}
    </Card>
  );
}
