// Injury & illness cases: one case per injured or ill person, followed until they are back at full duty.
// Days away / restricted count by themselves, regulator clocks (OSHA 8 h / 24 h, RIDDOR), and the OSHA 300 log + 300A
// summary built from the cases. Health data: the server only lets safety staff and admins in. Data: /api/injury-cases*.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert, Button, Card, Checkbox, Col, DatePicker, Drawer, Empty, Form, Input, Popconfirm, Radio, Row, Select, Skeleton, Space,
  Statistic, Table, Tabs, Tag, Typography, message,
} from 'antd';
import { DownloadOutlined, MedicineBoxOutlined, PlusOutlined, PrinterOutlined, ReloadOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import api, { apiDelete, apiGet, apiPost, apiPut } from '../services/api';

const { Title, Text, Paragraph } = Typography;
const errText = (e, f = 'Something went wrong') => e?.response?.data?.error || e?.data?.error || e?.details?.error || e?.message || f;
const fmt = (d) => (d ? dayjs(d).format('D MMM YYYY') : '');
const OUT_COLOR = { first_aid: 'default', medical: 'blue', restricted: 'gold', lost_time: 'orange', fatality: 'red' };
const FLAG_COLOR = { critical: 'red', warning: 'orange', info: 'blue' };
const DATE_FIELDS = ['date_of_injury', 'away_from', 'away_to', 'restricted_from', 'restricted_to', 'next_review'];

// ------------------------------------------------------------------ the case form (outside the page so inputs keep focus)
const CaseDrawer = ({ open, record, meta, onClose, onSaved }) => {
  const [form] = Form.useForm();
  const [busy, setBusy] = useState(false);
  const outcome = Form.useWatch('outcome', form);

  useEffect(() => {
    if (!open) return;
    form.resetFields();
    if (record) {
      const v = { ...record };
      DATE_FIELDS.forEach((k) => { v[k] = record[k] ? dayjs(record[k]) : null; });
      v.reported = !!record.reported_at;
      form.setFieldsValue(v);
    } else {
      form.setFieldsValue({ outcome: 'first_aid', case_type: 'injury', date_of_injury: dayjs(), country_rules: 'osha' });
    }
  }, [open, record, form]);

  const pickIncident = (id) => {
    const inc = (meta.incidents || []).find((i) => i.id === id);
    if (!inc) return;
    const cur = form.getFieldsValue();
    form.setFieldsValue({
      date_of_injury: cur.date_of_injury && record ? cur.date_of_injury : (inc.date ? dayjs(inc.date) : cur.date_of_injury),
      location: cur.location || inc.location || undefined,
      description: cur.description || inc.title || undefined,
    });
  };

  const submit = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    const body = { ...v };
    DATE_FIELDS.forEach((k) => { body[k] = v[k] ? v[k].format('YYYY-MM-DD') : null; });
    body.incident_id = v.incident_id || null;
    setBusy(true);
    try {
      const r = record ? await apiPut(`/injury-cases/${record.id}`, body) : await apiPost('/injury-cases', body);
      message.success(record ? 'Case updated' : `Case ${r?.data?.case_number || ''} opened`);
      onSaved(r?.data);
    } catch (e) {
      message.error(errText(e, 'Could not save the case'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Drawer open={open} onClose={onClose} width={Math.min(720, window.innerWidth)} destroyOnClose
      title={record ? `Case ${record.case_number}` : 'New injury or illness case'}
      extra={<Button type="primary" loading={busy} onClick={submit}>Save</Button>}>
      <Form form={form} layout="vertical" requiredMark="optional">
        <Form.Item name="incident_id" label="Linked incident" extra="The incident's injury classification (used for TRIR and LTIFR) follows this case.">
          <Select allowClear showSearch optionFilterProp="label" placeholder="Choose the incident" onChange={pickIncident}
            options={(meta.incidents || []).map((i) => ({ value: i.id, label: `${i.number} · ${i.title}${i.date ? ` · ${fmt(i.date)}` : ''}` }))} />
        </Form.Item>

        <Title level={5}>The person</Title>
        <Row gutter={12}>
          <Col xs={24} sm={12}><Form.Item name="employee_name" label="Name" rules={[{ required: true, whitespace: true, message: 'Enter the name' }]}><Input /></Form.Item></Col>
          <Col xs={24} sm={12}><Form.Item name="job_title" label="Job title"><Input /></Form.Item></Col>
          <Col xs={24} sm={12}><Form.Item name="department" label="Department or crew"><Input /></Form.Item></Col>
          <Col xs={24} sm={12}><Form.Item name="is_contractor" valuePropName="checked" label=" "><Checkbox>Contractor (not on our payroll)</Checkbox></Form.Item></Col>
        </Row>
        <Form.Item name="privacy_case" valuePropName="checked"
          extra="Use for intimate body parts, sexual assault, mental illness, HIV/hepatitis/TB, needlesticks with contaminated sharps, or if the person asks. The log then shows 'Privacy case' instead of the name.">
          <Checkbox>Privacy case</Checkbox>
        </Form.Item>

        <Title level={5}>What happened</Title>
        <Row gutter={12}>
          <Col xs={24} sm={8}><Form.Item name="date_of_injury" label="Date" rules={[{ required: true, message: 'Enter the date' }]}>
            <DatePicker style={{ width: '100%' }} disabledDate={(d) => d && d.isAfter(dayjs(), 'day')} /></Form.Item></Col>
          <Col xs={24} sm={8}><Form.Item name="time_of_event" label="Time"><Input placeholder="14:30" maxLength={8} /></Form.Item></Col>
          <Col xs={24} sm={8}><Form.Item name="location" label="Where"><Input /></Form.Item></Col>
        </Row>
        <Form.Item name="description" label="What the person was doing and what happened" rules={[{ required: true, whitespace: true, message: 'Describe what happened' }]}>
          <Input.TextArea rows={3} maxLength={5000} />
        </Form.Item>
        <Row gutter={12}>
          <Col xs={24} sm={8}><Form.Item name="nature" label="Injury or illness"><Input placeholder="e.g. fracture, burn" /></Form.Item></Col>
          <Col xs={24} sm={8}><Form.Item name="body_part" label="Part of body"><Input placeholder="e.g. left hand" /></Form.Item></Col>
          <Col xs={24} sm={8}><Form.Item name="object_substance" label="Object or substance"><Input placeholder="e.g. steel beam" /></Form.Item></Col>
        </Row>
        <Form.Item name="case_type" label="Type">
          <Select options={Object.entries(meta.types || {}).map(([k, l]) => ({ value: k, label: l }))} />
        </Form.Item>

        <Title level={5}>Outcome and treatment</Title>
        <Form.Item name="outcome" label="Most serious outcome" rules={[{ required: true }]}
          extra="Medical treatment, restricted work, days away and death are recordable. First aid only is not.">
          <Radio.Group optionType="button" buttonStyle="solid"
            options={Object.entries(meta.outcomes || {}).map(([k, l]) => ({ value: k, label: l }))} />
        </Form.Item>
        <Space wrap style={{ marginBottom: 8 }}>
          <Form.Item name="hospitalized" valuePropName="checked" noStyle><Checkbox>Admitted to hospital as in-patient</Checkbox></Form.Item>
          <Form.Item name="amputation" valuePropName="checked" noStyle><Checkbox>Amputation</Checkbox></Form.Item>
          <Form.Item name="eye_loss" valuePropName="checked" noStyle><Checkbox>Loss of an eye</Checkbox></Form.Item>
        </Space>
        <Row gutter={12}>
          <Col xs={24} sm={12}><Form.Item name="treatment" label="Treatment given"><Input.TextArea rows={2} /></Form.Item></Col>
          <Col xs={24} sm={12}><Form.Item name="provider" label="Clinic or doctor"><Input /></Form.Item></Col>
        </Row>

        {outcome !== 'fatality' && (
          <>
            <Title level={5}>Back to work</Title>
            <Paragraph type="secondary" style={{ marginTop: -4 }}>Leave the end date empty while the person is still away or restricted. The days count up by themselves (calendar days, up to 180).</Paragraph>
            <Row gutter={12}>
              <Col xs={12} sm={6}><Form.Item name="away_from" label="First day away" rules={[{ required: outcome === 'lost_time', message: 'Needed for days away' }]}><DatePicker style={{ width: '100%' }} /></Form.Item></Col>
              <Col xs={12} sm={6}><Form.Item name="away_to" label="Back at work"><DatePicker style={{ width: '100%' }} /></Form.Item></Col>
              <Col xs={12} sm={6}><Form.Item name="restricted_from" label="Restricted from" rules={[{ required: outcome === 'restricted', message: 'Needed for restricted work' }]}><DatePicker style={{ width: '100%' }} /></Form.Item></Col>
              <Col xs={12} sm={6}><Form.Item name="restricted_to" label="Full duty from"><DatePicker style={{ width: '100%' }} /></Form.Item></Col>
            </Row>
            <Row gutter={12}>
              <Col xs={24} sm={16}><Form.Item name="restrictions" label="Work restrictions"><Input.TextArea rows={2} placeholder="e.g. no lifting over 5 kg, no work at height" /></Form.Item></Col>
              <Col xs={24} sm={8}><Form.Item name="next_review" label="Next review"><DatePicker style={{ width: '100%' }} /></Form.Item></Col>
            </Row>
          </>
        )}

        <Title level={5}>Reporting to the regulator</Title>
        <Row gutter={12}>
          <Col xs={24} sm={12}><Form.Item name="country_rules" label="Rules"><Select options={Object.entries(meta.rules || {}).map(([k, l]) => ({ value: k, label: l }))} /></Form.Item></Col>
          <Col xs={24} sm={12}><Form.Item name="reported_ref" label="Regulator reference"><Input /></Form.Item></Col>
        </Row>
        <Form.Item name="reported" valuePropName="checked"><Checkbox>Reported to the regulator</Checkbox></Form.Item>
        {record?.report_rule && <Alert type={record.reported_at ? 'success' : 'warning'} showIcon message={record.report_rule}
          description={record.reported_at ? `Reported ${fmt(record.reported_at)}` : `Due ${dayjs(record.report_due).format('D MMM YYYY HH:mm')} UTC`} />}
      </Form>
    </Drawer>
  );
};

// ------------------------------------------------------------------ OSHA 300 / 300A
const LogView = ({ year, onYear }) => {
  const [d, setD] = useState(null);
  const [loading, setLoading] = useState(false);
  const load = useCallback(async () => {
    setLoading(true);
    try { setD(await apiGet(`/injury-cases/log?year=${year}`)); } catch (e) { message.error(errText(e)); } finally { setLoading(false); }
  }, [year]);
  useEffect(() => { load(); }, [load]);

  const csv = async () => {
    try {
      const r = await api.get(`/injury-cases/log.csv?year=${year}`, { responseType: 'blob' });
      const url = URL.createObjectURL(r.data);
      const a = document.createElement('a'); a.href = url; a.download = `injury_log_${year}.csv`; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (e) { message.error('Could not download the log'); }
  };
  if (!d) return <Skeleton active />;
  const s = d.summary; const r = d.rates;
  const X = (v) => (v ? 'X' : '');
  return (
    <div className="ic-log">
      <Space wrap style={{ marginBottom: 12 }} className="ic-noprint">
        <Select value={year} onChange={onYear} style={{ width: 110 }} options={(d.years || [year]).map((y) => ({ value: y, label: y }))} />
        <Button icon={<ReloadOutlined />} onClick={load} loading={loading}>Refresh</Button>
        <Button icon={<DownloadOutlined />} onClick={csv}>Download CSV</Button>
        <Button icon={<PrinterOutlined />} onClick={() => window.print()}>Print</Button>
      </Space>
      <Title level={4} style={{ marginBottom: 0 }}>Log of work-related injuries and illnesses · {year}</Title>
      <Text type="secondary">{d.company} · in the layout of OSHA Form 300. Only recordable cases are listed; first-aid-only cases are kept but not logged ({d.counts.first_aid_only} this year).</Text>
      <Table size="small" rowKey="id" pagination={false} scroll={{ x: 1100 }} style={{ marginTop: 12 }} dataSource={d.log}
        locale={{ emptyText: 'No recordable cases this year' }}
        columns={[
          { title: '(A) Case', dataIndex: 'case_number', width: 90 },
          { title: '(B) Name', dataIndex: 'employee_name' },
          { title: '(C) Job title', dataIndex: 'job_title' },
          { title: '(D) Date', dataIndex: 'date', render: fmt, width: 100 },
          { title: '(E) Where', dataIndex: 'where' },
          { title: '(F) Injury, body part, object', dataIndex: 'description' },
          { title: '(G) Death', dataIndex: 'death', render: X, align: 'center', width: 60 },
          { title: '(H) Days away', dataIndex: 'days_away_case', render: X, align: 'center', width: 70 },
          { title: '(I) Restricted', dataIndex: 'restricted_case', render: X, align: 'center', width: 80 },
          { title: '(J) Other', dataIndex: 'other_recordable', render: X, align: 'center', width: 60 },
          { title: '(K) Days away', dataIndex: 'days_away', align: 'center', width: 70, render: (v, x) => <>{v}{x.open && x.days_away_case ? <Tag style={{ marginLeft: 4 }}>open</Tag> : null}</> },
          { title: '(L) Days restr.', dataIndex: 'days_restricted', align: 'center', width: 70 },
        ]}
      />
      <Title level={4} style={{ marginTop: 24 }}>Summary (Form 300A layout)</Title>
      <Row gutter={[12, 12]}>
        <Col xs={12} md={6}><Card size="small"><Statistic title="(G) Deaths" value={s.deaths} /></Card></Col>
        <Col xs={12} md={6}><Card size="small"><Statistic title="(H) Days-away cases" value={s.days_away_cases} /></Card></Col>
        <Col xs={12} md={6}><Card size="small"><Statistic title="(I) Restricted cases" value={s.restricted_cases} /></Card></Col>
        <Col xs={12} md={6}><Card size="small"><Statistic title="(J) Other recordable" value={s.other_recordable} /></Card></Col>
        <Col xs={12} md={6}><Card size="small"><Statistic title="(K) Total days away" value={s.total_days_away} /></Card></Col>
        <Col xs={12} md={6}><Card size="small"><Statistic title="(L) Total days restricted" value={s.total_days_restricted} /></Card></Col>
        <Col xs={12} md={6}><Card size="small"><Statistic title="Hours worked" value={s.hours_worked || 0} /></Card></Col>
        <Col xs={12} md={6}><Card size="small"><Statistic title="Average employees" value={s.average_employees ?? '–'} /></Card></Col>
        <Col xs={12} md={8}><Card size="small"><Statistic title="TRIR (per 200,000 h)" value={r.trir ?? '–'} /></Card></Col>
        <Col xs={12} md={8}><Card size="small"><Statistic title="DART (per 200,000 h)" value={r.dart ?? '–'} /></Card></Col>
        <Col xs={24} md={8}><Card size="small"><Statistic title="LTIFR (per 1,000,000 h)" value={r.ltifr_per_million ?? '–'} /></Card></Col>
      </Row>
      <Card size="small" style={{ marginTop: 12 }} title="(M) Injury and illness types">
        <Space wrap>{Object.entries(s.by_type).map(([k, n]) => <Tag key={k}>{k.replace('_', ' ')}: {n}</Tag>)}</Space>
      </Card>
      {!s.hours_worked && <Alert style={{ marginTop: 12 }} type="warning" showIcon className="ic-noprint"
        message="No hours worked recorded for this year, so the rates cannot be worked out."
        description="Add man-hours and manpower in Analytics > Records. They feed the 300A summary and the rates here." />}
      <Paragraph type="secondary" style={{ marginTop: 12 }}>{d.note} A company executive must certify the 300A. This page does not file anything with OSHA.</Paragraph>
    </div>
  );
};

// ------------------------------------------------------------------ page
export default function InjuryCasesPage() {
  const [rows, setRows] = useState(null);
  const [meta, setMeta] = useState({});
  const [denied, setDenied] = useState('');
  const [drawer, setDrawer] = useState({ open: false, record: null });
  const [tab, setTab] = useState('open');
  const [year, setYear] = useState(dayjs().year());

  const load = useCallback(async () => {
    try {
      const r = await apiGet('/injury-cases');
      setRows(r.data || []); setMeta({ incidents: r.incidents, outcomes: r.outcomes, types: r.types, rules: r.rules });
    } catch (e) {
      if (e?.status === 403 || e?.response?.status === 403) setDenied(errText(e)); else message.error(errText(e, 'Could not load cases'));
      setRows([]);
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const open = useMemo(() => (rows || []).filter((c) => c.status === 'open'), [rows]);
  const critical = useMemo(() => (rows || []).filter((c) => c.flags.some((f) => f.level === 'critical')), [rows]);
  const away = open.filter((c) => c.away_from && !c.away_to).length;
  const restricted = open.filter((c) => c.restricted_from && !c.restricted_to).length;

  const closeCase = async (c) => {
    try { await apiPut(`/injury-cases/${c.id}`, { status: c.status === 'open' ? 'closed' : 'open' }); load(); } catch (e) { message.error(errText(e)); }
  };
  const remove = async (c) => {
    try { await apiDelete(`/injury-cases/${c.id}`); message.success('Case deleted'); load(); } catch (e) { message.error(errText(e)); }
  };

  if (denied) return <div style={{ padding: 24 }}><Alert type="info" showIcon message="Injury cases" description={denied} /></div>;

  const columns = [
    { title: 'Case', dataIndex: 'case_number', width: 95 },
    { title: 'Person', render: (_, c) => <><Text strong>{c.employee_name}</Text>{c.privacy_case && <Tag style={{ marginLeft: 6 }}>privacy</Tag>}<br /><Text type="secondary">{c.job_title}</Text></> },
    { title: 'Date', dataIndex: 'date_of_injury', render: fmt, width: 110 },
    { title: 'Injury', render: (_, c) => [c.nature, c.body_part].filter(Boolean).join(', ') || c.description?.slice(0, 60) },
    { title: 'Outcome', dataIndex: 'outcome', render: (o, c) => <><Tag color={OUT_COLOR[o]}>{meta.outcomes?.[o] || o}</Tag>{c.recordable && <Tag color="purple">recordable</Tag>}</> },
    { title: 'Days', render: (_, c) => <Text>{c.days_away ? `${c.days_away} away` : ''}{c.days_away && c.days_restricted ? ' · ' : ''}{c.days_restricted ? `${c.days_restricted} restricted` : ''}</Text>, width: 150 },
    { title: 'Needs attention', render: (_, c) => c.flags.map((f, i) => <div key={i}><Tag color={FLAG_COLOR[f.level]} style={{ whiteSpace: 'normal' }}>{f.text}</Tag></div>) },
    { title: '', width: 170, render: (_, c) => (
      <Space size={0} wrap>
        <Button type="link" onClick={() => setDrawer({ open: true, record: c })}>Open</Button>
        <Button type="link" onClick={() => closeCase(c)}>{c.status === 'open' ? 'Close' : 'Reopen'}</Button>
        <Popconfirm title="Delete this case? The incident classification is updated too." onConfirm={() => remove(c)}><Button type="link" danger>Delete</Button></Popconfirm>
      </Space>) },
  ];

  return (
    <div style={{ padding: 16, maxWidth: 1400, margin: '0 auto' }}>
      <style>{`@media print { .ic-noprint, .ant-tabs-nav, .app-topbar, .ant-layout-sider { display: none !important; } }`}</style>
      <Space align="center" style={{ justifyContent: 'space-between', width: '100%', marginBottom: 8 }} wrap className="ic-noprint">
        <div>
          <Title level={3} style={{ margin: 0 }}><MedicineBoxOutlined /> Injury &amp; illness cases</Title>
          <Text type="secondary">Follow each injured person back to full duty. The log and rates build themselves from the cases.</Text>
        </div>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setDrawer({ open: true, record: null })}>New case</Button>
      </Space>

      {critical.length > 0 && (
        <Alert type="error" showIcon className="ic-noprint" style={{ marginBottom: 12 }}
          message={`${critical.length} case${critical.length > 1 ? 's' : ''} must be reported to the regulator`}
          description={critical.map((c) => <div key={c.id}>{c.case_number} · {c.employee_name}: {c.flags.find((f) => f.level === 'critical').text}</div>)} />
      )}

      <Row gutter={[12, 12]} style={{ marginBottom: 12 }} className="ic-noprint">
        <Col xs={12} md={6}><Card size="small"><Statistic title="Open cases" value={open.length} /></Card></Col>
        <Col xs={12} md={6}><Card size="small"><Statistic title="Away from work now" value={away} valueStyle={{ color: away ? '#d46b08' : undefined }} /></Card></Col>
        <Col xs={12} md={6}><Card size="small"><Statistic title="On restricted work now" value={restricted} /></Card></Col>
        <Col xs={12} md={6}><Card size="small"><Statistic title="Reports due" value={critical.length} valueStyle={{ color: critical.length ? '#cf1322' : undefined }} /></Card></Col>
      </Row>

      <Tabs activeKey={tab} onChange={setTab} items={[
        { key: 'open', label: `Open (${open.length})`, children: rows === null ? <Skeleton active /> : open.length
          ? <Table rowKey="id" size="middle" dataSource={open} columns={columns} pagination={false} scroll={{ x: 1000 }} />
          : <Empty description="No open cases" /> },
        { key: 'all', label: 'All cases', children: <Table rowKey="id" size="middle" dataSource={rows || []} columns={columns} scroll={{ x: 1000 }} loading={rows === null} /> },
        { key: 'log', label: 'OSHA log & summary', children: <LogView year={year} onYear={setYear} /> },
      ]} />

      <CaseDrawer open={drawer.open} record={drawer.record} meta={meta} onClose={() => setDrawer({ open: false, record: null })}
        onSaved={() => { setDrawer({ open: false, record: null }); load(); }} />
    </div>
  );
}
