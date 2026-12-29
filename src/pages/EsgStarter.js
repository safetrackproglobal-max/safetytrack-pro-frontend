// First ESG report for small companies (2026-12-29): energy and fuel, water and waste, people, policies, then a one-page summary.
// Figures already in the records are shown (not asked again); typed answers are labelled "entered"; policies "declared".
// API: GET/PUT /esg/starter, GET /esg/starter/report.pdf
import React, { useEffect, useState } from 'react';
import { Alert, Button, Card, Col, InputNumber, Input, Radio, Row, Skeleton, Space, Steps, Table, Tag, Typography, message } from 'antd';
import { FilePdfOutlined } from '@ant-design/icons';
import { apiDownload, apiGet, apiPut } from '../services/api';

const { Text, Paragraph, Title } = Typography;
const err = (e) => e?.data?.error || e?.response?.data?.error || e?.message || 'Something went wrong';
const SRC = { records: ['from your records', 'green'], entered: ['entered', 'blue'], calculated: ['calculated', 'purple'], declared: ['declared', 'gold'], not_calculated: ['not calculated', 'default'] };
const fmt = (v) => (v === null || v === undefined ? '–' : typeof v === 'number' ? v.toLocaleString(undefined, { maximumFractionDigits: 3 }) : v);

function Num({ label, unit, value, onChange, record, recordNote, max }) {
  return (
    <div style={{ marginBottom: 12 }}>
      <Text strong>{label}</Text>
      {record !== undefined && record !== null ? (
        <div style={{ fontSize: 13 }}><Tag color="green">from your records</Tag>{fmt(record)} {unit}{recordNote ? <Text type="secondary"> · {recordNote}</Text> : null}</div>
      ) : (
        <div><InputNumber min={0} max={max} value={value} onChange={onChange} style={{ width: 220 }} addonAfter={unit} placeholder="Leave empty if unknown" aria-label={label} /></div>
      )}
    </div>
  );
}

export default function EsgStarter({ year }) {
  const [d, setD] = useState(null);
  const [a, setA] = useState({});
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [e, setE] = useState('');
  useEffect(() => {
    setD(null); setE('');
    apiGet(`/esg/starter?year=${year}`).then((r) => { setD(r.data); setA(r.data.answers || {}); }).catch((x) => setE(err(x)));
  }, [year]);
  if (e) return <Alert type="warning" showIcon message={e} />;
  if (!d) return <Skeleton active />;
  const R = d.records || { fuels: {}, data: {} };
  const set = (k) => (v) => setA((x) => ({ ...x, [k]: v === null ? undefined : v }));
  const setPol = (k, v) => setA((x) => ({ ...x, policies: { ...(x.policies || {}), [k]: v } }));
  const save = async (next) => {
    setBusy(true);
    try {
      const r = await apiPut('/esg/starter', { year, answers: a });
      setD(r.data); setA(r.data.answers || {});
      if (next !== undefined) setStep(next); else message.success('Saved');
    } catch (x) { message.error(err(x)); }
    setBusy(false);
  };
  const pdf = async () => { try { await apiDownload(`/esg/starter/report.pdf?year=${year}`, `esg-summary-${year}.pdf`); } catch (x) { message.error(err(x)); } };
  const rp = d.report;
  const steps = ['Energy and fuel', 'Water and waste', 'People', 'Policies', 'Summary'];
  const elec = R.electricity;
  const body = [
    <div key="e">
      <Paragraph type="secondary">Use your fuel card statements, fuel receipts and electricity bills for {year}. Leave a box empty if you do not know: the summary will say it is not reported.</Paragraph>
      <Row gutter={24}>
        <Col xs={24} md={12}>
          {d.fuels.map((f) => (
            <Num key={f.key} label={f.label} unit={f.unit === 'litre' ? 'litres' : f.unit} value={a[`${f.key}_qty`]} onChange={set(`${f.key}_qty`)} max={1e9}
              record={R.fuels[f.key]?.quantity} recordNote={R.fuels[f.key] ? `${R.fuels[f.key].entries} GHG entries` : null} />
          ))}
        </Col>
        <Col xs={24} md={12}>
          <Num label="Electricity used" unit="kWh" value={a.electricity_kwh} onChange={set('electricity_kwh')} max={1e11} record={elec ? elec.kwh : undefined} recordNote={elec ? `${elec.entries} GHG entries` : null} />
          {!elec && (d.is_uk ? (
            <Alert type="info" showIcon message={`UK grid factor used: ${d.uk_grid.factor} kg CO2e per kWh`} description={d.uk_grid.source} />
          ) : (
            <Card size="small" title="Grid emission factor (to work out electricity emissions)">
              <Paragraph style={{ fontSize: 12 }}>We do not guess this number. Get it from one of these sources, then enter it with where it came from:</Paragraph>
              <ul style={{ fontSize: 12, paddingLeft: 18 }}>{(d.grid_sources || []).map((s) => <li key={s.name}>{s.url ? <a href={s.url} target="_blank" rel="noopener noreferrer">{s.name}</a> : s.name}</li>)}</ul>
              <Space direction="vertical" style={{ width: '100%' }}>
                <InputNumber min={0} max={2} step={0.001} value={a.grid_factor} onChange={set('grid_factor')} addonAfter="kg CO2e per kWh" style={{ width: 260 }} aria-label="Grid factor" />
                <Input value={a.grid_factor_source} onChange={(ev) => set('grid_factor_source')(ev.target.value)} placeholder="Where the factor comes from (e.g. energy commission, year)" maxLength={200} aria-label="Grid factor source" />
              </Space>
            </Card>
          ))}
        </Col>
      </Row>
    </div>,
    <div key="w">
      <Paragraph type="secondary">From water bills or meter readings, and waste collection notes or invoices.</Paragraph>
      <Num label="Water used (withdrawn)" unit="m3" value={a.water_m3} onChange={set('water_m3')} record={R.data.water_m3} max={1e9} />
      <Num label="General waste" unit="tonnes" value={a.general_waste_t} onChange={set('general_waste_t')} record={R.data.general_waste_t} max={1e7} />
      <Num label="Hazardous waste" unit="tonnes" value={a.hazardous_waste_t} onChange={set('hazardous_waste_t')} record={R.data.hazardous_waste_t} max={1e7} />
      <Num label="Waste reused or recycled" unit="tonnes" value={a.waste_diverted_t} onChange={set('waste_diverted_t')} record={R.data.waste_diverted_t} max={1e7} />
    </div>,
    <div key="p">
      <Paragraph type="secondary">Injuries, near misses and hours worked come from your incident and man-hour records automatically.</Paragraph>
      <Num label="Employees at the end of the year" unit="people" value={a.employees} onChange={set('employees')} record={R.data.employees} max={1e6} />
      <Num label="Women employees" unit="people" value={a.women} onChange={set('women')} record={R.data.women} max={1e6} />
      <Num label="Training hours in the year" unit="hours" value={a.training_hours} onChange={set('training_hours')} record={R.data.training_hours} max={1e8} />
    </div>,
    <div key="g">
      <Paragraph type="secondary">Does your company have these in writing? Answers are shown as declared by you; nobody checks them.</Paragraph>
      {Object.entries(d.policies).map(([k, lab]) => (
        <div key={k} style={{ marginBottom: 10 }}>
          <div><Text strong>{lab}</Text></div>
          <Radio.Group value={a.policies?.[k]} onChange={(ev) => setPol(k, ev.target.value)} optionType="button" size="small" aria-label={lab}
            options={[{ value: 'yes', label: 'Yes' }, { value: 'in_progress', label: 'Being written' }, { value: 'no', label: 'No' }]} />
        </div>
      ))}
      <div style={{ marginTop: 8 }}>
        <Text strong>Where these figures come from</Text>
        <Input value={a.evidence} onChange={(ev) => set('evidence')(ev.target.value)} maxLength={300} placeholder="e.g. fuel card statements, 2025 electricity bills, HR list" aria-label="Evidence" />
      </div>
    </div>,
    <div key="s" data-testid="esg-starter-summary">
      <Space wrap style={{ marginBottom: 12 }}>
        <Button type="primary" icon={<FilePdfOutlined />} onClick={pdf}>Download one-page PDF</Button>
        <Text type="secondary">{rp.answered} figures reported, {rp.missing.length} not reported yet</Text>
      </Space>
      {[['Environment', rp.environment, '#0f766e'], ['People and safety', rp.social, '#1d4ed8'], ['Governance', rp.governance, '#7c3aed']].map(([t, rows, c]) => (
        <Card key={t} size="small" title={<span style={{ color: c }}>{t}</span>} style={{ marginBottom: 10 }}>
          {rows.length ? (
            <Table size="small" pagination={false} rowKey="label" dataSource={rows} showHeader={false} columns={[
              { dataIndex: 'label', render: (v, x) => <div>{v}{x.note ? <div style={{ fontSize: 11, color: '#888' }}>{x.note}</div> : null}</div> },
              { dataIndex: 'value', align: 'right', width: 160, render: (v, x) => <b>{fmt(v)} {x.unit}</b> },
              { dataIndex: 'source', width: 140, render: (v) => <Tag color={(SRC[v] || [])[1]}>{(SRC[v] || [v])[0]}</Tag> },
            ]} />
          ) : <Text type="secondary">Nothing reported yet.</Text>}
        </Card>
      ))}
      {rp.missing.length > 0 && <Alert type="warning" showIcon style={{ marginBottom: 8 }} message="Not reported yet" description={rp.missing.join(' · ')} />}
      {rp.next_steps.length > 0 && <Alert type="info" showIcon style={{ marginBottom: 8 }} message="Next steps" description={<ul style={{ margin: 0, paddingLeft: 18 }}>{rp.next_steps.map((s) => <li key={s}>{s}</li>)}</ul>} />}
      <Text type="secondary" style={{ fontSize: 12 }}>{rp.note}</Text>
    </div>,
  ];
  return (
    <Card data-testid="esg-starter">
      <Title level={4} style={{ marginTop: 0 }}>Simple ESG report for {year}</Title>
      <Paragraph type="secondary">For small companies: answer a few questions and get a one-page ESG summary you can share with clients and lenders. When you are ready for full reporting (GRI, ESRS), use the other tabs.</Paragraph>
      <Steps current={step} onChange={(s) => save(s)} size="small" style={{ marginBottom: 16 }} items={steps.map((t) => ({ title: t }))} />
      {body[step]}
      <Space style={{ marginTop: 12 }}>
        {step > 0 && <Button onClick={() => save(step - 1)} disabled={busy}>Back</Button>}
        {step < 4 && <Button type="primary" loading={busy} onClick={() => save(step + 1)}>{step === 3 ? 'Save and see the summary' : 'Save and next'}</Button>}
      </Space>
    </Card>
  );
}
