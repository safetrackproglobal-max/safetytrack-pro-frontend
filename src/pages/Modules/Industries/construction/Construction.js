// Construction: scaffold tag board (equipment register scaffolds, checked before each shift or every 7 days) and the
// excavation register with OSHA Subpart P entry rules and the daily competent-person check. Data: /api/cn/*.
import React, { useCallback, useEffect, useState } from 'react';
import { useHistory } from 'react-router-dom';
import {
  Alert, Button, Card, Checkbox, Col, Empty, Form, Input, InputNumber, Modal, Radio, Row, Select, Skeleton, Space, Statistic, Tag, Typography, message,
} from 'antd';
import { BuildOutlined, CheckCircleOutlined, CloudOutlined, PlusOutlined, WarningOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { apiGet, apiPost, apiPut } from '../../../../services/api';
import { TempWorks } from './TempWorks';
import { SiteDiary } from './SiteDiary';
import { DigPermits, Falls, Health, ProjectKpis, Subcontractors, Traffic } from './CnControls';
import { Demolition, Electrical, Heat, Lookahead, SitePlan } from './CnPart3';
import { DesignRisks, Fatigue, FireWatch, Induction, LegalPack, Plant, Swms, Welfare, Wellbeing } from './CnPart4';
import { Drops } from '../oilgas/OilGas2';
import { DrawingRegister, Rfis, Transmittals } from './CnDocControl';

const { Text, Paragraph } = Typography;
const err = (e) => e?.data?.error || e?.response?.data?.error || e?.message || 'Something went wrong';
const TAG = { green: ['#f6ffed', '#389e0d', 'SAFE TO USE'], amber: ['#fffbe6', '#d48806', 'DO NOT USE: CHECK FIRST'], red: ['#fff1f0', '#cf1322', 'DO NOT USE'] };

// ------------------------------------------------------------------ scaffolds
export const Scaffolds = () => {
  const history = useHistory();
  const [d, setD] = useState(null);
  const load = useCallback(() => apiGet('/cn/scaffolds').then(setD).catch((e) => { message.error(err(e)); setD({ data: [], counts: {} }); }), []);
  useEffect(() => { load(); }, [load]);
  const check = async (s) => {
    try { const r = await apiPost(`/equipment/${s.id}/inspect`, {}); history.push(`/inspections?tab=equipment&eq=${s.id}&open=${r.data.id}`); } catch (e) { message.error(err(e)); }
  };
  const setRule = async (scaffold_rule) => {
    try { setD(await apiPut('/cn/scaffolds', { scaffold_rule, shift_hours: d.settings.shift_hours })); message.success('Rule saved'); } catch (e) { message.error(err(e)); }
  };
  if (!d) return <Skeleton active />;
  const c = d.counts || {};
  return (
    <>
      <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
        <Col xs={8}><Card size="small" style={{ borderRadius: 12 }}><Statistic title="Green tag" value={c.green || 0} valueStyle={{ color: '#389e0d' }} /></Card></Col>
        <Col xs={8}><Card size="small" style={{ borderRadius: 12 }}><Statistic title="Check first" value={c.amber || 0} valueStyle={{ color: '#d48806' }} /></Card></Col>
        <Col xs={8}><Card size="small" style={{ borderRadius: 12 }}><Statistic title="Red tag" value={c.red || 0} valueStyle={{ color: '#cf1322' }} /></Card></Col>
      </Row>
      <Card size="small" style={{ borderRadius: 12, marginBottom: 12 }}>
        <Space wrap>
          <Text strong>Inspection rule:</Text>
          <Radio.Group value={d.settings?.scaffold_rule} disabled={!d.can_manage} onChange={(e) => setRule(e.target.value)} optionType="button"
            options={[{ value: 'shift', label: `Before each shift (${d.settings?.shift_hours} h)` }, { value: 'days', label: 'Every 7 days' }]} />
          <Button onClick={() => history.push('/inspections?tab=equipment')} icon={<PlusOutlined />}>Add a scaffold to the register</Button>
        </Space>
        <Paragraph type="secondary" style={{ margin: '8px 0 0' }}>{d.rules?.[d.settings?.scaffold_rule]}</Paragraph>
      </Card>
      {(d.data || []).length === 0 ? <Card style={{ borderRadius: 12 }}><Empty description='No scaffolds yet: add them in the equipment register with the category "Scaffold".' /></Card> : (
        <Row gutter={[12, 12]}>
          {d.data.map((s) => {
            const [bg, col, word] = TAG[s.tag];
            return (
              <Col xs={24} sm={12} xl={8} key={s.id}>
                <Card size="small" style={{ borderRadius: 12, background: bg, borderColor: col, borderWidth: 2 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <div><Text strong>{s.tag_no}</Text> <Text>{s.name}</Text><div><Text type="secondary">{s.location || 'No location'}</Text></div></div>
                    <Tag color={s.tag === 'amber' ? 'gold' : s.tag} style={{ fontWeight: 700, height: 'fit-content' }}>{word}</Tag>
                  </div>
                  <Paragraph style={{ margin: '8px 0' }}>{s.tag_reason}</Paragraph>
                  <Text type="secondary">{s.last_inspected_at ? `Last checked ${dayjs(s.last_inspected_at).format('D MMM HH:mm')} (${s.hours_since_check} h ago)` : 'Never checked'}</Text>
                  <div style={{ marginTop: 8 }}><Button type={s.tag === 'green' ? 'default' : 'primary'} icon={<CheckCircleOutlined />} onClick={() => check(s)}>Inspect now</Button></div>
                </Card>
              </Col>
            );
          })}
        </Row>
      )}
    </>
  );
};

// ------------------------------------------------------------------ excavations
const ExcavationForm = ({ form, d }) => {
  const depth = Form.useWatch('depth_m', form) || 0;
  const protection = Form.useWatch('protection', form);
  return (
    <Form form={form} layout="vertical">
      <Row gutter={12}>
        <Col xs={24} md={14}><Form.Item name="location" label="Location" rules={[{ required: true, min: 2 }]}><Input maxLength={200} /></Form.Item></Col>
        <Col xs={12} md={5}><Form.Item name="depth_m" label="Depth (m)" rules={[{ required: true }]}><InputNumber min={0.1} max={60} step={0.1} style={{ width: '100%' }} /></Form.Item></Col>
        <Col xs={12} md={5}><Form.Item name="width_m" label="Width (m)"><InputNumber min={0.1} max={100} step={0.1} style={{ width: '100%' }} /></Form.Item></Col>
      </Row>
      <Form.Item name="purpose" label="Purpose"><Input maxLength={200} placeholder="e.g. drainage, foundation, cable trench" /></Form.Item>
      <Row gutter={12}>
        <Col xs={24} md={12}><Form.Item name="soil" label="Soil type (competent person, OSHA App. A)"><Select options={Object.entries(d.soils || {}).map(([value, label]) => ({ value, label }))} /></Form.Item></Col>
        <Col xs={24} md={12}><Form.Item name="protection" label="Protective system"><Select options={Object.entries(d.protections || {}).map(([value, label]) => ({ value, label }))} /></Form.Item></Col>
      </Row>
      {depth > 6.1 && protection !== 'none' && (
        <>
          <Form.Item name="pe_design" valuePropName="checked"><Checkbox>Designed by a registered professional engineer, or used within the maker's tabulated data</Checkbox></Form.Item>
          <Form.Item name="pe_ref" label="Design / tabulated data reference"><Input maxLength={160} /></Form.Item>
        </>
      )}
      <Row gutter={12}>
        <Col xs={24} md={12}><Form.Item name="egress" label="Way out"><Select options={Object.entries(d.egress || {}).map(([value, label]) => ({ value, label }))} /></Form.Item></Col>
        <Col xs={24} md={12}><Form.Item name="egress_within_25ft" valuePropName="checked" label=" "><Checkbox>No one is more than 7.6 m (25 ft) from a way out</Checkbox></Form.Item></Col>
      </Row>
      <Form.Item name="utilities_located" valuePropName="checked"><Checkbox>Underground utilities located and marked</Checkbox></Form.Item>
      <Form.Item name="utilities_ref" label="Locate reference"><Input maxLength={160} placeholder="e.g. utility locate ticket number" /></Form.Item>
      <Form.Item name="atmosphere_risk" valuePropName="checked"><Checkbox>A hazardous atmosphere could exist (landfill, fuel lines, engines nearby)</Checkbox></Form.Item>
    </Form>
  );
};

const CheckModal = ({ x, items, onClose, onDone }) => {
  const [ans, setAns] = useState({});
  const [g, setG] = useState({ o2: null, lel: null, note: '' });
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    setBusy(true);
    try { const r = await apiPost(`/cn/excavations/${x.id}/checks`, { answers: ans, ...g }); onDone(r.data); } catch (e) { message.error(err(e)); } finally { setBusy(false); }
  };
  return (
    <Modal open onCancel={onClose} onOk={submit} confirmLoading={busy} okText="Record check" title={`Daily check: ${x.ref} ${x.location}`} width={640}>
      {items.map((it) => (
        <div key={it.key} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, padding: '6px 0', borderBottom: '1px solid #f0f0f0' }}>
          <Text>{it.text}</Text>
          <Radio.Group size="small" optionType="button" value={ans[it.key]} onChange={(e) => setAns((a) => ({ ...a, [it.key]: e.target.value }))}
            options={[{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No' }]} />
        </div>
      ))}
      {x.atmosphere_risk && (
        <Space style={{ marginTop: 10 }} wrap>
          <Text strong>Air test:</Text>
          <InputNumber placeholder="O2 %" min={0} max={30} step={0.1} value={g.o2} onChange={(v) => setG((s) => ({ ...s, o2: v }))} />
          <InputNumber placeholder="LEL %" min={0} max={100} value={g.lel} onChange={(v) => setG((s) => ({ ...s, lel: v }))} />
        </Space>
      )}
      <Input.TextArea style={{ marginTop: 10 }} rows={2} value={g.note} onChange={(e) => setG((s) => ({ ...s, note: e.target.value }))} placeholder="Findings and what was done (needed if anything failed)" maxLength={1000} />
    </Modal>
  );
};

export const Excavations = () => {
  const [d, setD] = useState(null);
  const [edit, setEdit] = useState(null);
  const [checking, setChecking] = useState(null);
  const [form] = Form.useForm();
  const load = useCallback(() => apiGet('/cn/excavations').then(setD).catch((e) => { message.error(err(e)); setD({ data: [] }); }), []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (edit) { form.resetFields(); form.setFieldsValue(edit.id ? edit : { soil: 'unknown', protection: 'none', egress: 'none' }); }
  }, [edit, form]);
  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    try { if (edit.id) await apiPut(`/cn/excavations/${edit.id}`, { action: 'edit', ...v }); else await apiPost('/cn/excavations', v); setEdit(null); load(); } catch (e) { message.error(err(e)); }
  };
  const event = (x) => {
    const note = window.prompt('What happened? (rain, vibration, crack, water...)', 'Rain');
    if (note) apiPut(`/cn/excavations/${x.id}`, { action: 'event', note }).then(() => { message.warning('Entry stopped until it is checked again'); load(); }).catch((e) => message.error(err(e)));
  };
  const close = (x) => Modal.confirm({ title: `Close ${x.ref}?`, content: 'Only when it is backfilled or made safe.', onOk: () => apiPut(`/cn/excavations/${x.id}`, { action: 'close' }).then(load).catch((e) => message.error(err(e))) });
  if (!d) return <Skeleton active />;
  return (
    <>
      <Space wrap style={{ marginBottom: 12 }}>{d.can_manage && <Button type="primary" icon={<PlusOutlined />} onClick={() => setEdit({})}>Open an excavation</Button>}</Space>
      <Alert type="info" showIcon style={{ marginBottom: 12 }} message={d.note} />
      {(d.data || []).length === 0 ? <Card style={{ borderRadius: 12 }}><Empty description="No open excavations" /></Card> : (
        <Row gutter={[12, 12]}>
          {d.data.map((x) => {
            const ok = x.state === 'entry_ok';
            return (
              <Col xs={24} lg={12} key={x.id}>
                <Card size="small" style={{ borderRadius: 12, borderColor: ok ? '#389e0d' : '#cf1322', borderWidth: 2 }}
                  title={<span><BuildOutlined /> {x.ref}: {x.location}</span>}
                  extra={<Tag color={ok ? 'green' : 'red'} style={{ fontWeight: 700 }}>{ok ? 'ENTRY ALLOWED' : 'NO ENTRY'}</Tag>}>
                  <Text type="secondary">{x.depth_m} m deep · {d.soils[x.soil]} · {d.protections[x.protection]} · way out: {d.egress[x.egress]}</Text>
                  {x.reasons.map((r) => <div key={r} style={{ marginTop: 4 }}><WarningOutlined style={{ color: '#cf1322' }} /> {r}</div>)}
                  {x.last_check && <div style={{ marginTop: 6 }}><Text type="secondary">Last check {dayjs(x.last_check.at).format('D MMM HH:mm')} by {x.last_check.by}: </Text>
                    <Tag color={x.last_check.result === 'pass' ? 'green' : 'red'}>{x.last_check.result}</Tag>{x.last_check.o2 != null && <Text type="secondary">O2 {x.last_check.o2}%</Text>}</div>}
                  <Space wrap style={{ marginTop: 8 }}>
                    {d.can_manage && <Button type="primary" icon={<CheckCircleOutlined />} onClick={() => setChecking(x)}>Daily check</Button>}
                    <Button icon={<CloudOutlined />} onClick={() => event(x)}>Rain / hazard seen</Button>
                    {d.can_manage && <Button onClick={() => setEdit(x)}>Edit</Button>}
                    {d.can_manage && <Button danger onClick={() => close(x)}>Close</Button>}
                  </Space>
                </Card>
              </Col>
            );
          })}
        </Row>
      )}
      <Modal open={!!edit} onCancel={() => setEdit(null)} onOk={save} width={680} title={edit?.id ? `Edit ${edit.ref}` : 'Open an excavation'} destroyOnClose>
        <ExcavationForm form={form} d={d} />
      </Modal>
      {checking && <CheckModal x={checking} items={d.check_items || []} onClose={() => setChecking(null)} onDone={() => { setChecking(null); load(); }} />}
    </>
  );
};

export const useConstructionTabs = (enabled) => (enabled ? [
  { key: 'diary', label: <span><BuildOutlined /> Site diary</span>, children: <SiteDiary /> },
  { key: 'falls', label: <span><WarningOutlined /> Falls</span>, children: <Falls /> },
  { key: 'dig', label: <span><WarningOutlined /> Permit to dig</span>, children: <DigPermits /> },
  { key: 'traffic', label: <span><WarningOutlined /> Traffic</span>, children: <Traffic /> },
  { key: 'health', label: <span><CloudOutlined /> Silica & vibration</span>, children: <Health /> },
  { key: 'subcontractors', label: <span><CheckCircleOutlined /> Subcontractors</span>, children: <Subcontractors /> },
  { key: 'projects', label: <span><CheckCircleOutlined /> Projects</span>, children: <ProjectKpis /> },
  { key: 'scaffolds', label: <span><BuildOutlined /> Scaffold tags</span>, children: <Scaffolds /> },
  { key: 'excavations', label: <span><WarningOutlined /> Excavations</span>, children: <Excavations /> },
  { key: 'tempworks', label: <span><BuildOutlined /> Temporary works</span>, children: <TempWorks /> },
  { key: 'heat', label: <span><CloudOutlined /> Heat stress</span>, children: <Heat /> },
  { key: 'electrical', label: <span><WarningOutlined /> Temporary electrical</span>, children: <Electrical /> },
  { key: 'siteplan', label: <span><BuildOutlined /> Site plan</span>, children: <SitePlan /> },
  { key: 'clash', label: <span><WarningOutlined /> Trade clash</span>, children: <Lookahead /> },
  { key: 'demolition', label: <span><WarningOutlined /> Demolition</span>, children: <Demolition /> },
  { key: 'cndrops', label: <span><WarningOutlined /> Dropped objects</span>, children: <Drops /> },
  { key: 'induction', label: <span><CheckCircleOutlined /> Site induction</span>, children: <Induction /> },
  { key: 'swms', label: <span><CheckCircleOutlined /> SWMS and pre-task</span>, children: <Swms /> },
  { key: 'legal', label: <span><CheckCircleOutlined /> Legal pack</span>, children: <LegalPack /> },
  { key: 'design', label: <span><BuildOutlined /> Design risks</span>, children: <DesignRisks /> },
  { key: 'wellbeing', label: <span><CheckCircleOutlined /> Mental health</span>, children: <Wellbeing /> },
  { key: 'fatigue', label: <span><WarningOutlined /> Fatigue</span>, children: <Fatigue /> },
  { key: 'welfare', label: <span><CheckCircleOutlined /> Welfare and housing</span>, children: <Welfare /> },
  { key: 'plant', label: <span><WarningOutlined /> Plant and people</span>, children: <Plant /> },
  { key: 'firewatch', label: <span><WarningOutlined /> Fire watch</span>, children: <FireWatch /> },
  { key: 'dcreg', label: <span><BuildOutlined /> Drawing register</span>, children: <DrawingRegister /> },
  { key: 'dctr', label: <span><BuildOutlined /> Transmittals</span>, children: <Transmittals /> },
  { key: 'dcrfi', label: <span><BuildOutlined /> RFIs</span>, children: <Rfis /> },
] : []);
