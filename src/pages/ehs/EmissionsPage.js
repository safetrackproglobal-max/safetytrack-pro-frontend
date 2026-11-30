// Greenhouse gas emissions: monthly activity data -> t CO2e by scope, reduction target with an on/off-track check,
// spikes and missing months flagged. Data: /api/ghg*.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Button, Card, Col, DatePicker, Form, Input, InputNumber, Modal, Popconfirm, Progress, Row, Select, Skeleton, Space, Statistic, Table, Tag, Typography, message } from 'antd';
import { CloudOutlined, PlusOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { apiDelete, apiGet, apiPost, apiPut } from '../../services/api';
import { errText, FlagAlerts, Flags, PageHead, page } from './common';

const { Text, Paragraph } = Typography;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const SCOPE_COLOR = { 1: '#1d4ed8', 2: '#f59e0b', 3: '#64748b' };

const EntryModal = ({ open, factors, onClose, onSaved }) => {
  const [form] = Form.useForm();
  const [busy, setBusy] = useState(false);
  const key = Form.useWatch('source_key', form);
  const f = factors.find((x) => x.key === key);
  useEffect(() => { if (open) { form.resetFields(); form.setFieldsValue({ period: dayjs().subtract(1, 'month'), source_key: 'diesel' }); } }, [open, form]);
  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    setBusy(true);
    try {
      await apiPost('/ghg', { ...v, period: v.period.startOf('month').format('YYYY-MM-DD') });
      message.success('Saved'); onSaved();
    } catch (e) { message.error(errText(e)); } finally { setBusy(false); }
  };
  return (
    <Modal open={open} onCancel={onClose} onOk={save} confirmLoading={busy} title="Add activity data" okText="Save" destroyOnClose>
      <Form form={form} layout="vertical">
        <Space wrap>
          <Form.Item name="period" label="Month" rules={[{ required: true }]}><DatePicker picker="month" disabledDate={(d) => d && d.isAfter(dayjs(), 'month')} /></Form.Item>
          <Form.Item name="site" label="Site"><Input placeholder="e.g. Main yard" /></Form.Item>
        </Space>
        <Form.Item name="source_key" label="Source" rules={[{ required: true }]}>
          <Select options={[...factors.map((x) => ({ value: x.key, label: `Scope ${x.scope} · ${x.label} (${x.factor} kg CO2e / ${x.unit})` })),
            { value: 'custom', label: 'Other source with my own factor (e.g. grid electricity outside the UK)' }]} />
        </Form.Item>
        {key === 'custom' && (
          <>
            <Space wrap>
              <Form.Item name="scope" label="Scope" rules={[{ required: true }]}><Select style={{ width: 120 }} options={[1, 2, 3].map((s) => ({ value: s, label: `Scope ${s}` }))} /></Form.Item>
              <Form.Item name="description" label="Source" rules={[{ required: true }]}><Input placeholder="Grid electricity (Qatar)" /></Form.Item>
              <Form.Item name="unit" label="Unit" rules={[{ required: true }]}><Input style={{ width: 90 }} placeholder="kWh" /></Form.Item>
            </Space>
            <Space wrap>
              <Form.Item name="factor" label="kg CO2e per unit" rules={[{ required: true }]}><InputNumber min={0} step={0.001} /></Form.Item>
              <Form.Item name="factor_source" label="Where the factor comes from" rules={[{ required: true, min: 4 }]} style={{ minWidth: 280 }}>
                <Input placeholder="Utility bill 2025 / national grid factor" /></Form.Item>
            </Space>
          </>
        )}
        <Form.Item name="quantity" label={`Quantity${f ? ` (${f.unit})` : ''}`} rules={[{ required: true }]}><InputNumber min={0} style={{ width: 200 }} /></Form.Item>
        <Form.Item name="notes" label="Notes"><Input placeholder="Meter reading, invoice number" /></Form.Item>
        {f && <Paragraph type="secondary" style={{ fontSize: 12 }}>Factor source: {f.source}</Paragraph>}
      </Form>
    </Modal>
  );
};

const TargetModal = ({ open, target, onClose, onSaved }) => {
  const [form] = Form.useForm();
  useEffect(() => { if (open) form.setFieldsValue(target || { base_year: dayjs().year() - 1, target_year: 2030, target_pct: 30, scopes: '12' }); }, [open, target, form]);
  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    try { await apiPut('/ghg/target', v); message.success('Target saved'); onSaved(); } catch (e) { message.error(errText(e)); }
  };
  return (
    <Modal open={open} onCancel={onClose} onOk={save} title="Reduction target" okText="Save">
      <Form form={form} layout="vertical">
        <Space wrap>
          <Form.Item name="base_year" label="Base year" rules={[{ required: true }]}><InputNumber min={2000} max={2100} /></Form.Item>
          <Form.Item name="target_year" label="Target year" rules={[{ required: true }]}><InputNumber min={2000} max={2100} /></Form.Item>
          <Form.Item name="target_pct" label="Cut by %" rules={[{ required: true }]}><InputNumber min={1} max={100} /></Form.Item>
        </Space>
        <Form.Item name="scopes" label="Covers"><Select options={[{ value: '12', label: 'Scope 1 and 2' }, { value: '123', label: 'Scopes 1, 2 and 3' }, { value: '1', label: 'Scope 1 only' }]} /></Form.Item>
      </Form>
    </Modal>
  );
};

export default function EmissionsPage() {
  const [d, setD] = useState(null);
  const [year, setYear] = useState(dayjs().year());
  const [modal, setModal] = useState('');
  const load = useCallback(async () => {
    try { setD(await apiGet(`/ghg?year=${year}`)); } catch (e) { message.error(errText(e)); setD({ data: [], summary: null, factors: [] }); }
  }, [year]);
  useEffect(() => { load(); }, [load]);
  const s = d?.summary;
  const maxMonth = useMemo(() => Math.max(0.001, ...(s?.months || []).map((m) => m.s1 + m.s2 + m.s3)), [s]);
  if (!d) return <div style={page}><Skeleton active /></div>;
  const t = s?.target;
  return (
    <div style={page}>
      <PageHead icon={<CloudOutlined />} title="Greenhouse gas emissions" text="Monthly fuel, power and refrigerant data turned into tonnes of CO2e, checked against your reduction target."
        extra={<Space wrap>
          <Select value={year} onChange={setYear} style={{ width: 100 }} options={[0, 1, 2, 3, 4].map((k) => ({ value: dayjs().year() - k, label: dayjs().year() - k }))} />
          {d.can_manage && <Button onClick={() => setModal('target')}>Target</Button>}
          {d.can_manage && <Button type="primary" icon={<PlusOutlined />} onClick={() => setModal('entry')}>Add data</Button>}
        </Space>} />
      <FlagAlerts flags={s?.flags} />
      <Row gutter={[12, 12]}>
        <Col xs={12} md={6}><Card size="small"><Statistic title={`Total ${year} (t CO2e)`} value={s?.total_t || 0} precision={1} /></Card></Col>
        {[1, 2, 3].map((k) => <Col xs={12} md={6} key={k}><Card size="small"><Statistic title={`Scope ${k}`} value={s?.by_scope?.[k] || 0} precision={1} valueStyle={{ color: SCOPE_COLOR[k] }} /></Card></Col>)}
      </Row>
      <Row gutter={[12, 12]} style={{ marginTop: 12 }}>
        <Col xs={24} lg={14}>
          <Card size="small" title="By month (t CO2e)">
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 180 }} role="img" aria-label="Monthly emissions by scope">
              {(s?.months || []).map((m) => {
                const tot = m.s1 + m.s2 + m.s3;
                return (
                  <div key={m.month} style={{ flex: 1, textAlign: 'center' }} title={`${MONTHS[m.month - 1]}: ${tot.toFixed(2)} t`}>
                    <div style={{ height: 150, display: 'flex', flexDirection: 'column-reverse' }}>
                      {[1, 2, 3].map((k) => <div key={k} style={{ height: `${(100 * m[`s${k}`]) / maxMonth}%`, background: SCOPE_COLOR[k] }} />)}
                    </div>
                    <Text style={{ fontSize: 11 }}>{MONTHS[m.month - 1]}</Text>
                  </div>
                );
              })}
            </div>
            <Space style={{ marginTop: 6 }}>{[1, 2, 3].map((k) => <Tag key={k} color={SCOPE_COLOR[k]}>Scope {k}</Tag>)}</Space>
          </Card>
        </Col>
        <Col xs={24} lg={10}>
          <Card size="small" title="Target">
            {!t ? <Text type="secondary">No reduction target set yet.</Text> : (
              <>
                <Paragraph>Cut scopes {t.scopes.split('').join(' + ')} by <b>{t.target_pct}%</b> from {t.base_year} ({t.base_t} t) by {t.target_year}.</Paragraph>
                {t.allowed_t != null && <>
                  <Progress percent={Math.min(100, Math.round((100 * t.projected_t) / Math.max(0.001, t.allowed_t)))} status={t.status === 'off_track' ? 'exception' : 'success'} />
                  <Text>{year} on course for <b>{t.projected_t} t</b>; the path allows <b>{t.allowed_t} t</b>. </Text>
                  <Tag color={t.status === 'off_track' ? 'red' : 'green'}>{t.status === 'off_track' ? 'Off track' : 'On track'}</Tag>
                </>}
                {t.note && <Paragraph type="warning">{t.note}</Paragraph>}
              </>
            )}
            {s?.intensity_per_1000h != null && <Paragraph style={{ marginTop: 8 }}>Intensity: <b>{s.intensity_per_1000h}</b> kg CO2e per 1,000 hours worked.</Paragraph>}
          </Card>
          <Card size="small" title="Biggest sources" style={{ marginTop: 12 }}>
            {(s?.top_sources || []).slice(0, 6).map((x) => (
              <div key={x.label} style={{ marginBottom: 6 }}><Text>{x.label}</Text><Progress percent={x.pct} size="small" format={() => `${x.t} t`} strokeColor={SCOPE_COLOR[x.scope]} /></div>
            ))}
            {!(s?.top_sources || []).length && <Text type="secondary">No data for {year}.</Text>}
          </Card>
        </Col>
      </Row>
      {(s?.flags || []).some((f) => f.level === 'info') && <Card size="small" style={{ marginTop: 12 }} title="Missing data"><Flags flags={s.flags.filter((f) => f.level === 'info')} /></Card>}
      <Card size="small" title={`Entries ${year}`} style={{ marginTop: 12 }}>
        <Table rowKey="id" size="small" dataSource={d.data} scroll={{ x: 800 }} columns={[
          { title: 'Month', dataIndex: 'period' }, { title: 'Site', dataIndex: 'site' }, { title: 'Scope', dataIndex: 'scope' },
          { title: 'Source', dataIndex: 'description' }, { title: 'Quantity', render: (_, r) => `${r.quantity} ${r.unit}` },
          { title: 't CO2e', dataIndex: 'co2e_t' }, { title: 'Factor', render: (_, r) => <Text type="secondary" title={r.factor_source}>{r.factor} kg/{r.unit}</Text> },
          ...(d.can_manage ? [{ title: '', render: (_, r) => <Popconfirm title="Delete this entry?" onConfirm={async () => { try { await apiDelete(`/ghg/${r.id}`); load(); } catch (e) { message.error(errText(e)); } }}><Button type="link" danger>Delete</Button></Popconfirm> }] : []),
        ]} />
        <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 8 }}>Built-in factors are the UK Government (DESNZ) 2024 conversion factors and IPCC AR5 GWPs, rounded. For grid electricity outside the UK, use your supplier's or national grid's factor. Check factors each year before you publish a report.</Paragraph>
      </Card>
      <EntryModal open={modal === 'entry'} factors={d.factors || []} onClose={() => setModal('')} onSaved={() => { setModal(''); load(); }} />
      <TargetModal open={modal === 'target'} target={t} onClose={() => setModal('')} onSaved={() => { setModal(''); load(); }} />
    </div>
  );
}
