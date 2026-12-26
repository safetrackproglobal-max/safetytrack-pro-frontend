// Manufacturing part 2: noise exposure (EU LEX,8h and OSHA dose / TWA, protector check), hearing tests (audiograms with
// standard threshold shift and the OSHA recordable test) and combustible dust (register + housekeeping checks).
// Data: /api/mfg/noise, /api/mfg/hearing, /api/mfg/dust.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Button, Card, Checkbox, Col, DatePicker, Empty, Form, Input, InputNumber, Modal, Row, Select, Space, Table, Tag, Typography, message } from 'antd';
import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { apiDelete, apiGet, apiPost, apiPut } from '../../../../services/api';

const { Text, Paragraph } = Typography;
const err = (e) => e?.response?.data?.error || e?.data?.error || e?.message || 'Something went wrong';
const d = (x) => (x ? dayjs(x).format('D MMM YYYY') : '-');
const day = (v) => (v ? v.format('YYYY-MM-DD') : null);
const FREQS = [500, 1000, 2000, 3000, 4000, 6000];

const EU = { below: ['green', 'Below 80 dB(A)'], lower: ['gold', 'Lower action value (80)'], upper: ['orange', 'Upper action value (85)'], limit: ['red', 'Over the limit (87 at the ear)'] };
const OSHA = { below: ['green', 'Below action level'], action: ['orange', 'Over the action level (85)'], over_pel: ['red', 'Over the PEL (90)'] };
const DUST = { red: ['red', 'Clean now'], amber: ['orange', 'Clean soon'], green: ['green', 'Acceptable'] };

// ------------------------------------------------------------------ noise
const ResultView = ({ r }) => (
  <div>
    <Space wrap style={{ marginBottom: 6 }}>
      <Tag color={EU[r.eu_band][0]}>EU: LEX,8h {r.lex_8h} dB(A) · {EU[r.eu_band][1]}</Tag>
      <Tag color={OSHA[r.osha_band][0]}>OSHA: TWA {r.osha_twa_action ?? '-'} · dose {r.osha_dose_action}% · {OSHA[r.osha_band][1]}</Tag>
      {r.peak_band && r.peak_band !== 'below' && <Tag color="red">Peak {r.peak_band}</Tag>}
      {r.protected_dba !== null && r.protected_dba !== undefined && <Tag color={r.protector_ok ? 'green' : 'orange'}>At the ear with protector ≈ {r.protected_dba} dB(A)</Tag>}
      {r.hearing_programme && <Tag color="blue">Hearing programme needed</Tag>}
    </Space>
    {r.actions.length > 0 && <ul style={{ margin: 0, paddingLeft: 18 }}>{r.actions.map((a) => <li key={a}>{a}</li>)}</ul>}
  </div>
);

export const NoiseExposure = () => {
  const [data, setData] = useState(null);
  const [open, setOpen] = useState(false);
  const [calc, setCalc] = useState(null);
  const [busy, setBusy] = useState(false);
  const [form] = Form.useForm();
  const timer = useRef(null);
  const load = useCallback(() => { apiGet('/mfg/noise').then(setData).catch((e) => { setData({ data: [] }); message.error(err(e)); }); }, []);
  useEffect(() => { load(); }, [load]);
  const recalc = async () => {
    const v = form.getFieldsValue();
    const segs = (v.segments || []).filter((s) => s && s.laeq && s.hours);
    if (!segs.length) { setCalc(null); return; }
    try { setCalc((await apiPost('/mfg/noise/calc', { segments: segs, peak_dbc: v.peak_dbc, hpd_nrr: v.hpd_nrr })).data); } catch (e) { setCalc(null); }
  };
  const save = async () => {
    const v = await form.validateFields();
    setBusy(true);
    try { await apiPost('/mfg/noise', { ...v, measured_on: day(v.measured_on) }); message.success('Saved'); setOpen(false); load(); } catch (e) { message.error(err(e)); } finally { setBusy(false); }
  };
  const start = () => { form.resetFields(); form.setFieldsValue({ segments: [{ task: '', laeq: null, hours: null }], measured_on: dayjs(), people: [] }); setCalc(null); setOpen(true); };
  const canEdit = !!data?.can_edit;
  return (
    <Card style={{ borderRadius: 12 }} extra={<Button type="primary" icon={<PlusOutlined />} onClick={start}>{canEdit ? 'New noise assessment' : 'Noise calculator'}</Button>}
      title="Noise exposure">
      <Paragraph type="secondary">Enter the measured level and hours for each task. You get the daily exposure on the EU method (LEX,8h: action values 80 and 85, limit 87 dB(A) at the ear) and the OSHA dose and TWA (action level 85, PEL 90), with a check of the hearing protector.</Paragraph>
      {!data ? <Card loading bordered={false} /> : !data.data.length ? <Empty description="No noise assessments yet" /> : (
        <Table rowKey="id" size="small" dataSource={data.data} pagination={{ pageSize: 10, hideOnSinglePage: true }} scroll={{ x: 760 }} columns={[
          { title: 'Job or area', width: 220, render: (_, a) => <div><Text strong>{a.name}</Text><div><Text type="secondary" style={{ fontSize: 12 }}>{a.location || ''} {d(a.measured_on)}</Text></div>{a.people.length > 0 && <div><Text type="secondary" style={{ fontSize: 12 }}>{a.people.length} people exposed</Text></div>}</div> },
          { title: 'Tasks', width: 200, render: (_, a) => a.segments.map((s) => <div key={`${s.task}-${s.laeq}`} style={{ fontSize: 12 }}>{s.task}: {s.laeq} dB(A), {s.hours} h</div>) },
          { title: 'Result and actions', render: (_, a) => <ResultView r={a.result} /> },
        ]} />
      )}
      <Modal open={open} width={760} title={canEdit ? 'Noise assessment' : 'Noise calculator'} onCancel={() => setOpen(false)} destroyOnClose
        footer={[<Button key="c" onClick={() => setOpen(false)}>Close</Button>, canEdit && <Button key="s" type="primary" loading={busy} onClick={save}>Save</Button>]}>
        <Form form={form} layout="vertical" onValuesChange={() => { clearTimeout(timer.current); timer.current = setTimeout(recalc, 350); }}>
          {canEdit && <Row gutter={12}>
            <Col xs={24} md={12}><Form.Item name="name" label="Job or area" rules={[{ required: true, message: 'Name the job or area' }]}><Input maxLength={160} placeholder="Press line operator" /></Form.Item></Col>
            <Col xs={24} md={12}><Form.Item name="location" label="Location"><Input maxLength={160} /></Form.Item></Col>
          </Row>}
          <Form.List name="segments">
            {(fields, { add, remove }) => (
              <>
                {fields.map((f) => (
                  <Row gutter={8} key={f.key} align="bottom">
                    <Col xs={24} md={10}><Form.Item name={[f.name, 'task']} label={f.name === 0 ? 'Task' : ''}><Input placeholder="Task" maxLength={120} /></Form.Item></Col>
                    <Col xs={10} md={6}><Form.Item name={[f.name, 'laeq']} label={f.name === 0 ? 'LAeq dB(A)' : ''} rules={[{ required: true, message: 'Level' }]}><InputNumber min={40} max={140} style={{ width: '100%' }} /></Form.Item></Col>
                    <Col xs={10} md={6}><Form.Item name={[f.name, 'hours']} label={f.name === 0 ? 'Hours' : ''} rules={[{ required: true, message: 'Hours' }]}><InputNumber min={0.1} max={24} step={0.5} style={{ width: '100%' }} /></Form.Item></Col>
                    <Col xs={4} md={2}><Form.Item><Button type="text" danger icon={<DeleteOutlined />} aria-label="Remove task" onClick={() => remove(f.name)} disabled={fields.length < 2} /></Form.Item></Col>
                  </Row>
                ))}
                <Button size="small" icon={<PlusOutlined />} onClick={() => add({ task: '', laeq: null, hours: null })} style={{ marginBottom: 12 }}>Add task</Button>
              </>
            )}
          </Form.List>
          <Row gutter={12}>
            <Col xs={12} md={6}><Form.Item name="peak_dbc" label="Peak dB(C)"><InputNumber min={80} max={170} style={{ width: '100%' }} /></Form.Item></Col>
            <Col xs={12} md={6}><Form.Item name="hpd_nrr" label="Protector NRR"><InputNumber min={0} max={40} style={{ width: '100%' }} /></Form.Item></Col>
            {canEdit && <Col xs={24} md={12}><Form.Item name="hpd_name" label="Hearing protector"><Input maxLength={120} placeholder="Foam ear plugs" /></Form.Item></Col>}
          </Row>
          {canEdit && <Row gutter={12}>
            <Col xs={24} md={12}><Form.Item name="people" label="People exposed"><Select mode="multiple" optionFilterProp="label" options={(data?.people || []).map((p) => ({ value: p.id, label: p.name }))} /></Form.Item></Col>
            <Col xs={12} md={6}><Form.Item name="measured_on" label="Measured on"><DatePicker format="D MMM YYYY" disabledDate={(x) => x && x > dayjs().endOf('day')} /></Form.Item></Col>
            <Col xs={12} md={6}><Form.Item name="instrument" label="Instrument"><Input maxLength={160} placeholder="Dosimeter / meter" /></Form.Item></Col>
          </Row>}
        </Form>
        {calc ? <Alert type={calc.eu_band === 'limit' || calc.osha_band === 'over_pel' ? 'error' : calc.hearing_programme ? 'warning' : 'success'} showIcon message="Result" description={<ResultView r={calc} />} />
          : <Text type="secondary">Enter a level and hours to see the result.</Text>}
        <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 8 }}>Protector check uses the OSHA derating: NRR minus 7, halved. Aim for 70 to 85 dB(A) at the ear; less can stop people hearing warnings.</Paragraph>
      </Modal>
    </Card>
  );
};

// ------------------------------------------------------------------ hearing tests
const STATUS = { sts: ['red', 'Hearing shift'], no_baseline: ['orange', 'No baseline'], overdue: ['orange', 'Test overdue'], ok: ['green', 'Up to date'] };
const avg = (ear) => (ear && ear['2000'] !== undefined ? Math.round(((ear['2000'] + ear['3000'] + ear['4000']) / 3) * 10) / 10 : '-');

const TestsTable = ({ tests, staff, onAction }) => (
  <Table rowKey="id" size="small" pagination={false} dataSource={[...tests].reverse()} scroll={{ x: 700 }} columns={[
    { title: 'Date', width: 110, render: (_, t) => <div>{d(t.tested_on)}<div><Tag>{t.kind}</Tag></div></div> },
    { title: 'Left 2/3/4 kHz', render: (_, t) => <span>{[2000, 3000, 4000].map((f) => t.left[String(f)]).join(' / ')} (avg {avg(t.left)})</span> },
    { title: 'Right 2/3/4 kHz', render: (_, t) => <span>{[2000, 3000, 4000].map((f) => t.right[String(f)]).join(' / ')} (avg {avg(t.right)})</span> },
    { title: 'Against baseline', render: (_, t) => (!t.sts ? (t.kind === 'baseline' ? 'Baseline' : '-') : (
      <div>
        <Space wrap size={4}>
          {['left', 'right'].map((s) => <Tag key={s} color={t.sts[s].sts ? 'red' : 'green'}>{s} {t.sts[s].shift > 0 ? '+' : ''}{t.sts[s].shift} dB</Tag>)}
          {t.sts.sts && <Tag color="red">STS</Tag>}{t.sts.recordable && <Tag color="volcano">Recordable</Tag>}
        </Space>
        {t.sts.sts && <div style={{ fontSize: 12 }}>{t.notified_on ? `Worker told ${d(t.notified_on)}` : <Text type={t.notify_late ? 'danger' : 'warning'}>Tell the worker in writing by {d(t.notify_by)}</Text>}</div>}
      </div>)) },
    ...(staff ? [{ title: '', width: 150, render: (_, t) => (t.sts?.sts ? <Space direction="vertical" size={2}>
      {!t.notified_on && <Button size="small" onClick={() => onAction(t.id, 'notified')}>Worker told</Button>}
      <Button size="small" type="link" onClick={() => onAction(t.id, 'make_baseline')}>Make new baseline</Button>
    </Space> : null) }] : []),
  ]} />
);

export const HearingTests = () => {
  const [data, setData] = useState(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form] = Form.useForm();
  const load = useCallback(() => { apiGet('/mfg/hearing').then(setData).catch((e) => { setData({ data: [] }); message.error(err(e)); }); }, []);
  useEffect(() => { load(); }, [load]);
  const action = async (id, a) => {
    if (a === 'make_baseline' && !window.confirm('Use this test as the new baseline? Later tests will be compared with it.')) return;
    try { await apiPost(`/mfg/hearing/audiograms/${Number(id)}`, { action: a }); message.success('Saved'); load(); } catch (e) { message.error(err(e)); }
  };
  const save = async () => {
    const v = await form.validateFields();
    const ear = (side) => Object.fromEntries(FREQS.filter((f) => v[`${side}_${f}`] !== null && v[`${side}_${f}`] !== undefined).map((f) => [String(f), v[`${side}_${f}`]]));
    setBusy(true);
    try {
      const r = await apiPost('/mfg/hearing/audiograms', { user_id: v.user_id, kind: v.kind, tested_on: day(v.tested_on), tester: v.tester, left: ear('left'), right: ear('right') });
      message[r.data?.sts?.sts ? 'warning' : 'success'](r.data?.sts?.sts ? 'Saved: this test shows a hearing shift' : 'Saved');
      setOpen(false); load();
    } catch (e) { message.error(err(e)); } finally { setBusy(false); }
  };
  if (!data) return <Card loading style={{ borderRadius: 12 }} />;
  const staff = !!data.staff;
  return (
    <Card style={{ borderRadius: 12 }} title={staff ? 'Hearing conservation programme' : 'My hearing tests'}
      extra={staff && <Button type="primary" icon={<PlusOutlined />} onClick={() => { form.resetFields(); form.setFieldsValue({ kind: 'annual', tested_on: dayjs() }); setOpen(true); }}>Record audiogram</Button>}>
      <Paragraph type="secondary">Each test is compared with the baseline. A standard threshold shift is an average change of 10 dB or more at 2000, 3000 and 4000 Hz in either ear. It is recordable on the OSHA log when that ear also averages 25 dB or more. No age correction is applied. Only safety staff and the worker can see these results.</Paragraph>
      {!data.data.length ? <Empty description={staff ? 'Nobody in the programme yet. People in noise assessments at 85 dB(A) or more appear here.' : 'No hearing tests recorded for you.'} /> : (
        <Table rowKey="user_id" size="small" dataSource={data.data} pagination={{ pageSize: 15, hideOnSinglePage: true }} scroll={{ x: 640 }}
          expandable={{ expandedRowRender: (p) => (p.tests.length ? <TestsTable tests={p.tests} staff={staff} onAction={action} /> : <Text type="secondary">No tests yet: book a baseline audiogram.</Text>), rowExpandable: () => true }}
          columns={[
            { title: 'Person', render: (_, p) => <div><Text strong>{p.name || 'Unknown'}</Text>{p.exposed && <div><Text type="secondary" style={{ fontSize: 12 }}>In a noise group at 85 dB(A) or more</Text></div>}</div> },
            { title: 'Status', width: 190, render: (_, p) => <Space wrap size={4}><Tag color={STATUS[p.status][0]}>{STATUS[p.status][1]}</Tag>{p.recordable && <Tag color="volcano">Recordable</Tag>}{p.notify_late && <Tag color="red">Notice late</Tag>}</Space> },
            { title: 'Tests', width: 70, render: (_, p) => p.tests.length },
            { title: 'Next test due', width: 130, render: (_, p) => d(p.next_due) },
          ]} />
      )}
      <Modal open={open} width={720} title="Record an audiogram" onCancel={() => setOpen(false)} onOk={save} okText="Save" confirmLoading={busy} destroyOnClose>
        <Form form={form} layout="vertical">
          <Row gutter={12}>
            <Col xs={24} md={10}><Form.Item name="user_id" label="Person tested" rules={[{ required: true, message: 'Choose the person' }]}><Select showSearch optionFilterProp="label" options={(data.people || []).map((p) => ({ value: p.id, label: p.name }))} /></Form.Item></Col>
            <Col xs={12} md={7}><Form.Item name="kind" label="Type"><Select options={[{ value: 'baseline', label: 'Baseline' }, { value: 'annual', label: 'Annual' }, { value: 'retest', label: 'Retest' }]} /></Form.Item></Col>
            <Col xs={12} md={7}><Form.Item name="tested_on" label="Date"><DatePicker format="D MMM YYYY" disabledDate={(x) => x && x > dayjs().endOf('day')} /></Form.Item></Col>
          </Row>
          <Text strong>Hearing threshold, dB HL (2000, 3000 and 4000 Hz are needed)</Text>
          {['left', 'right'].map((side) => (
            <Row gutter={6} key={side} style={{ marginTop: 6 }} align="middle">
              <Col xs={24} md={3}><Text>{side === 'left' ? 'Left' : 'Right'}</Text></Col>
              {FREQS.map((f) => (
                <Col xs={8} md={3} key={f}>
                  <Form.Item name={`${side}_${f}`} label={`${f >= 1000 ? `${f / 1000}k` : f} Hz`} style={{ marginBottom: 6 }}
                    rules={[2000, 3000, 4000].includes(f) ? [{ required: true, message: 'Needed' }] : []}>
                    <InputNumber min={-10} max={120} style={{ width: '100%' }} aria-label={`${side} ${f} Hz`} />
                  </Form.Item>
                </Col>
              ))}
            </Row>
          ))}
          <Form.Item name="tester" label="Tested by" style={{ marginTop: 8 }}><Input maxLength={160} placeholder="Audiologist or clinic" /></Form.Item>
        </Form>
      </Modal>
    </Card>
  );
};

// ------------------------------------------------------------------ combustible dust
export const CombustibleDust = () => {
  const [data, setData] = useState(null);
  const [areaOpen, setAreaOpen] = useState(false);
  const [check, setCheck] = useState(null);      // area
  const [busy, setBusy] = useState(false);
  const [af] = Form.useForm(); const [cf] = Form.useForm();
  const layer = Form.useWatch('layer_mm', cf); const pct = Form.useWatch('area_pct', cf); const m2 = Form.useWatch('area_m2', cf); const overhead = Form.useWatch('overhead', cf);
  const load = useCallback(() => { apiGet('/mfg/dust').then(setData).catch((e) => { setData({ data: [] }); message.error(err(e)); }); }, []);
  useEffect(() => { load(); }, [load]);
  const rule = data?.rule || { layer_mm: 0.8, area_pct: 5, area_m2: 93 };
  const preview = layer === null || layer === undefined ? null
    : layer >= rule.layer_mm && ((pct || 0) > rule.area_pct || (m2 || 0) > rule.area_m2) ? 'red' : layer >= rule.layer_mm || overhead ? 'amber' : 'green';
  const saveArea = async () => {
    const v = await af.validateFields();
    setBusy(true);
    try { await apiPost('/mfg/dust', { ...v, dha_on: day(v.dha_on) }); message.success('Saved'); setAreaOpen(false); load(); } catch (e) { message.error(err(e)); } finally { setBusy(false); }
  };
  const saveCheck = async () => {
    const v = await cf.validateFields();
    setBusy(true);
    try { await apiPost(`/mfg/dust/${Number(check.id)}/checks`, { ...v, checked_on: day(v.checked_on), due_date: day(v.due_date) }); message.success('Check saved'); setCheck(null); load(); } catch (e) { message.error(err(e)); } finally { setBusy(false); }
  };
  const setDha = async (a) => {
    try { await apiPut(`/mfg/dust/${Number(a.id)}`, { dha_on: dayjs().format('YYYY-MM-DD') }); message.success('Dust hazard analysis date set to today'); load(); } catch (e) { message.error(err(e)); }
  };
  const remove = async (a) => {
    if (!window.confirm(`Remove ${a.area} from the dust register?`)) return;
    try { await apiDelete(`/mfg/dust/${Number(a.id)}`); load(); } catch (e) { message.error(err(e)); }
  };
  const canEdit = !!data?.can_edit;
  return (
    <Card style={{ borderRadius: 12 }} title="Combustible dust"
      extra={canEdit && <Button type="primary" icon={<PlusOutlined />} onClick={() => { af.resetFields(); af.setFieldsValue({ check_every_days: 7 }); setAreaOpen(true); }}>Add dust area</Button>}>
      <Paragraph type="secondary">List the areas where combustible dust collects, with its explosion class and the date of the dust hazard analysis (review at least every 5 years). Housekeeping checks follow the 0.8 mm (1/32 inch) rule: a layer that deep over more than 5 % of the floor, or over more than 93 m², must be cleaned now.</Paragraph>
      {!data ? <Card loading bordered={false} /> : !data.data.length ? <Empty description="No dust areas yet" /> : (
        <Table rowKey="id" size="small" dataSource={data.data} pagination={false} scroll={{ x: 820 }} columns={[
          { title: 'Area and dust', render: (_, a) => <div><Text strong>{a.area}</Text><div><Text type="secondary" style={{ fontSize: 12 }}>{a.material}{a.st_class ? ` · ${a.st_class}` : ''}{a.kst !== null && a.kst !== undefined ? ` (Kst ${a.kst})` : ''}{a.mie_mj ? ` · MIE ${a.mie_mj} mJ` : ''}</Text></div>{a.sensitive && <Tag color="volcano" style={{ marginTop: 2 }}>Easily ignited (MIE under 10 mJ)</Tag>}</div> },
          { title: 'Last check', width: 230, render: (_, a) => (a.last ? <div><Tag color={DUST[a.level][0]}>{DUST[a.level][1]}</Tag> {d(a.last.checked_on)}<div style={{ fontSize: 12 }}>{a.last.layer_mm} mm{a.last.area_pct !== null && a.last.area_pct !== undefined ? ` over ${a.last.area_pct} %` : ''}{a.last.overhead ? ', overhead dust' : ''}</div>{a.level !== 'green' && <div style={{ fontSize: 12 }}>{a.last.action}</div>}</div> : <Text type="secondary">No check yet</Text>) },
          { title: 'Needs attention', width: 220, render: (_, a) => (a.issues.length ? a.issues.map((x) => <div key={x}><Text type="warning" style={{ fontSize: 12 }}>{x}</Text></div>) : <Text type="secondary" style={{ fontSize: 12 }}>Next check {d(a.next_check)}</Text>) },
          { title: '', width: 190, render: (_, a) => <Space wrap size={4}>
            <Button size="small" type="primary" onClick={() => { cf.resetFields(); cf.setFieldsValue({ checked_on: dayjs(), overhead: false }); setCheck(a); }}>Record check</Button>
            {canEdit && <Button size="small" onClick={() => setDha(a)}>DHA done today</Button>}
            {canEdit && <Button size="small" type="text" danger icon={<DeleteOutlined />} aria-label={`Remove ${a.area}`} onClick={() => remove(a)} />}
          </Space> },
        ]} />
      )}
      <Modal open={areaOpen} title="Add a dust area" onCancel={() => setAreaOpen(false)} onOk={saveArea} okText="Save" confirmLoading={busy} destroyOnClose>
        <Form form={af} layout="vertical">
          <Form.Item name="area" label="Area" rules={[{ required: true, message: 'Name the area' }]}><Input maxLength={160} placeholder="Sanding booth" /></Form.Item>
          <Form.Item name="material" label="Dust" rules={[{ required: true, message: 'Name the dust' }]}><Input maxLength={160} placeholder="Wood dust, sugar, aluminium..." /></Form.Item>
          <Space wrap>
            <Form.Item name="kst" label="Kst (bar·m/s)" extra="From a dust test report"><InputNumber min={0} max={1000} /></Form.Item>
            <Form.Item name="mie_mj" label="MIE (mJ)"><InputNumber min={0.1} max={10000} /></Form.Item>
            <Form.Item name="check_every_days" label="Check every (days)"><InputNumber min={1} max={365} /></Form.Item>
          </Space>
          <Form.Item name="dha_on" label="Dust hazard analysis done on"><DatePicker format="D MMM YYYY" /></Form.Item>
          <Form.Item name="controls" label="Controls in place"><Input.TextArea maxLength={2000} autoSize={{ minRows: 2, maxRows: 4 }} placeholder="Extraction, explosion vents, bonding and earthing..." /></Form.Item>
        </Form>
      </Modal>
      <Modal open={!!check} title={`Housekeeping check: ${check?.area || ''}`} onCancel={() => setCheck(null)} onOk={saveCheck} okText="Save" confirmLoading={busy} destroyOnClose>
        <Form form={cf} layout="vertical">
          <Space wrap>
            <Form.Item name="layer_mm" label="Deepest layer (mm)" rules={[{ required: true, message: 'Give the depth (0 if clean)' }]} extra="0.8 mm is about the thickness of a paper clip wire"><InputNumber min={0} max={500} step={0.1} /></Form.Item>
            <Form.Item name="area_pct" label="Floor covered (%)"><InputNumber min={0} max={100} /></Form.Item>
            <Form.Item name="area_m2" label="or area (m²)"><InputNumber min={0} /></Form.Item>
          </Space>
          <Form.Item name="overhead" valuePropName="checked"><Checkbox>Dust on beams, ducts, light fittings or other high surfaces</Checkbox></Form.Item>
          {preview && <Alert style={{ marginBottom: 12 }} type={preview === 'red' ? 'error' : preview === 'amber' ? 'warning' : 'success'} showIcon message={DUST[preview][1]} />}
          <Form.Item name="note" label="Where is the dust and where does it come from?" rules={preview && preview !== 'green' ? [{ required: true, message: 'Needed when the area is not clean' }] : []}><Input.TextArea maxLength={2000} autoSize={{ minRows: 2, maxRows: 4 }} /></Form.Item>
          <Form.Item name="checked_on" label="Date"><DatePicker format="D MMM YYYY" disabledDate={(x) => x && x > dayjs().endOf('day')} /></Form.Item>
          {preview === 'red' && canEdit && (
            <Space wrap>
              <Form.Item name="owner_id" label="Raise a CAPA: owner"><Select allowClear style={{ width: 220 }} showSearch optionFilterProp="label" options={(data?.people || []).map((p) => ({ value: p.id, label: p.name }))} /></Form.Item>
              <Form.Item name="due_date" label="Due"><DatePicker format="D MMM YYYY" /></Form.Item>
            </Space>
          )}
        </Form>
      </Modal>
    </Card>
  );
};
