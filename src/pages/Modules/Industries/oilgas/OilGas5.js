// Oil & gas part 5: major accident hazards as live bow-ties, safety-critical elements (performance standards and tests),
// HAZOP / PHA tracking, methane (LDAR leaks, flaring / venting to the GHG inventory). Data: /api/og/{mah,sce,hazop,methane}.
// Barrier states use the status colours with a text label (never colour alone).
import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert, Button, Card, Col, DatePicker, Empty, Form, Input, InputNumber, List, Modal, Popconfirm, Radio, Row, Select, Skeleton, Space, Statistic, Table, Tag, Typography, message,
} from 'antd';
import { MinusCircleOutlined, PlusOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { apiGet, apiPost, apiPut } from '../../../../services/api';

const { Text, Paragraph } = Typography;
const err = (e) => e?.data?.error || e?.response?.data?.error || e?.message || 'Something went wrong';
const card = { borderRadius: 12, marginBottom: 12 };
const STATE = { ok: ['#389e0d', '#f6ffed', 'OK'], degraded: ['#d48806', '#fffbe6', 'Degraded'], impaired: ['#cf1322', '#fff1f0', 'Impaired'], retired: ['#8c8c8c', '#fafafa', 'Retired'] };
const StateTag = ({ s }) => <Tag color={s === 'ok' ? 'green' : s === 'degraded' ? 'gold' : s === 'impaired' ? 'red' : 'default'}>{(STATE[s] || STATE.retired)[2]}</Tag>;
const useLoad = (path) => {
  const [d, setD] = useState(null);
  const load = useCallback(() => apiGet(path).then((r) => setD(r.data)).catch((x) => setD({ error: err(x) })), [path]);
  useEffect(() => { load(); }, [load]);
  return [d, load];
};

// ------------------------------------------------------------------ bow-tie
const Box = ({ it }) => {
  const s = it.state ? STATE[it.state] : null;
  return (
    <div style={{ border: `2px solid ${s ? s[0] : '#d9d9d9'}`, background: s ? s[1] : '#fff', borderRadius: 8, padding: '6px 8px', marginBottom: 6, fontSize: 12 }}>
      <div style={{ fontWeight: 600 }}>{it.text}</div>
      {it.state && <div><StateTag s={it.state} /><Text type="secondary" style={{ fontSize: 11 }}>{it.kind_text}</Text></div>}
      {it.state_text && <div style={{ fontSize: 11, color: '#55697f' }}>{it.state_text}</div>}
      {it.sces?.length > 0 && <div style={{ marginTop: 2 }}>{it.sces.map((e) => <Tag key={e.id} style={{ fontSize: 10, marginBottom: 2 }} color={e.state === 'ok' ? 'green' : e.state === 'degraded' ? 'gold' : 'red'}>{e.tag}</Tag>)}</div>}
    </div>
  );
};

const BowTie = ({ m }) => {
  const col = (side) => m.items.filter((i) => i.side === side);
  const head = (t) => <div style={{ fontSize: 11, fontWeight: 700, color: '#55697f', textTransform: 'uppercase', marginBottom: 6 }}>{t}</div>;
  return (
    <div style={{ overflowX: 'auto' }} data-testid="bowtie">
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(140px,1fr) minmax(160px,1.2fr) minmax(150px,0.9fr) minmax(160px,1.2fr) minmax(140px,1fr)', gap: 10, minWidth: 820, alignItems: 'start' }}>
        <div>{head('Threats')}{col('threat').map((i) => <Box key={i.id} it={i} />)}</div>
        <div>{head('Prevention barriers')}{col('prevent').map((i) => <Box key={i.id} it={i} />)}</div>
        <div style={{ textAlign: 'center', alignSelf: 'center' }}>
          <div style={{ background: '#17324d', color: '#fff', borderRadius: 60, padding: '18px 10px' }}><div style={{ fontSize: 11, opacity: 0.8 }}>{m.hazard}</div><div style={{ fontWeight: 700 }}>{m.top_event}</div></div>
          <div style={{ marginTop: 6 }}><StateTag s={m.state} /></div>
        </div>
        <div>{head('Mitigation barriers')}{col('mitigate').map((i) => <Box key={i.id} it={i} />)}</div>
        <div>{head('Consequences')}{col('consequence').map((i) => <Box key={i.id} it={i} />)}</div>
      </div>
    </div>
  );
};

export const MajorHazards = () => {
  const [d, load] = useLoad('/og/mah');
  const [open, setOpen] = useState(null);
  const [edit, setEdit] = useState(null);
  const [f] = Form.useForm();
  if (!d) return <Skeleton active />;
  if (d.error) return <Alert type="warning" showIcon message={d.error} />;
  const save = async () => {
    const v = await f.validateFields();
    const items = (v.items || []).map((x) => ({ ...x, reviewed_on: x.reviewed_on ? x.reviewed_on.format('YYYY-MM-DD') : null }));
    try { const r = await apiPost('/og/mah', { ...v, id: edit.id, items }); setEdit(null); load(); setOpen(r.data.id); } catch (x) { message.error(err(x)); }
  };
  const startEdit = (m) => {
    f.resetFields();
    f.setFieldsValue(m ? { ...m, items: m.items.map((i) => ({ ...i, sce_ids: (i.sces || []).map((e) => e.id), reviewed_on: i.reviewed_on ? dayjs(i.reviewed_on) : null, manual_status: i.kind !== 'hardware' ? (i.state === 'ok' ? 'effective' : i.state) : undefined })) }
      : { severity: 5, items: [{ side: 'threat' }, { side: 'prevent', kind: 'hardware' }, { side: 'mitigate', kind: 'hardware' }, { side: 'consequence' }] });
    setEdit(m || {});
  };
  const cur = d.mahs.find((m) => m.id === open) || d.mahs[0];
  return (
    <>
      <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
        <Col xs={8}><Card size="small" style={{ borderRadius: 10 }}><Statistic title="Major accident hazards" value={d.stats.total} /></Card></Col>
        <Col xs={8}><Card size="small" style={{ borderRadius: 10 }}><Statistic title="With an impaired barrier" value={d.stats.red} valueStyle={{ color: d.stats.red ? '#cf1322' : undefined }} /></Card></Col>
        <Col xs={8}><Card size="small" style={{ borderRadius: 10 }}><Statistic title="With a degraded barrier" value={d.stats.amber} valueStyle={{ color: d.stats.amber ? '#d48806' : undefined }} /></Card></Col>
      </Row>
      <Card style={card} title="Major accident hazards" extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => startEdit(null)}>Add hazard</Button>}>
        <List dataSource={d.mahs} locale={{ emptyText: 'Add your major accident hazards (blowout, loss of containment, fire and explosion, ship collision...)' }} renderItem={(m) => (
          <List.Item style={{ cursor: 'pointer', background: cur && cur.id === m.id ? '#f5f9ff' : undefined, paddingLeft: 8 }} onClick={() => setOpen(m.id)}
            actions={[<Button key="e" size="small" onClick={(e) => { e.stopPropagation(); startEdit(m); }}>Edit</Button>]}>
            <List.Item.Meta title={<Space wrap>{m.name}<StateTag s={m.state} /><Text type="secondary" style={{ fontSize: 12 }}>severity {m.severity}</Text></Space>}
              description={<span style={{ fontSize: 12 }}>{m.area || ''} · {m.prevent} prevention, {m.mitigate} mitigation barriers{m.impaired ? ` · ${m.impaired} impaired` : ''}{m.degraded ? ` · ${m.degraded} degraded` : ''}</span>} />
          </List.Item>)} />
        <Paragraph type="secondary" style={{ fontSize: 12 }}>{d.rule}</Paragraph>
      </Card>
      {cur && <Card style={card} title={`Bow-tie: ${cur.name}`}><BowTie m={cur} /></Card>}
      <Modal open={!!edit} width={900} title={edit?.id ? 'Edit major accident hazard' : 'Major accident hazard'} onCancel={() => setEdit(null)} onOk={save} okText="Save" destroyOnClose>
        <Form form={f} layout="vertical">
          <Row gutter={12}>
            <Col span={12}><Form.Item name="name" label="Major accident" rules={[{ required: true, min: 3 }]}><Input placeholder="e.g. Loss of containment, HP separator" /></Form.Item></Col>
            <Col span={8}><Form.Item name="area" label="Area"><Input /></Form.Item></Col>
            <Col span={4}><Form.Item name="severity" label="Severity (1-5)"><InputNumber min={1} max={5} style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={12}><Form.Item name="hazard" label="Hazard" rules={[{ required: true, min: 3 }]}><Input placeholder="e.g. Hydrocarbons under pressure" /></Form.Item></Col>
            <Col span={12}><Form.Item name="top_event" label="Top event" rules={[{ required: true, min: 3 }]}><Input placeholder="e.g. Gas release" /></Form.Item></Col>
          </Row>
          <Text strong>Bow-tie items</Text>
          <Form.List name="items">{(fields, { add, remove }) => (<>
            {fields.map((fl) => (
              <Row gutter={6} key={fl.key} align="top">
                <Col span={4}><Form.Item name={[fl.name, 'side']}><Select options={[{ value: 'threat', label: 'Threat' }, { value: 'prevent', label: 'Prevention barrier' }, { value: 'mitigate', label: 'Mitigation barrier' }, { value: 'consequence', label: 'Consequence' }]} /></Form.Item></Col>
                <Col span={7}><Form.Item name={[fl.name, 'text']} rules={[{ required: true }]}><Input /></Form.Item></Col>
                <Form.Item noStyle shouldUpdate>{({ getFieldValue }) => {
                  const side = getFieldValue(['items', fl.name, 'side']);
                  const kind = getFieldValue(['items', fl.name, 'kind']);
                  if (!['prevent', 'mitigate'].includes(side)) return <Col span={12} />;
                  return (<>
                    <Col span={4}><Form.Item name={[fl.name, 'kind']} initialValue="hardware"><Select options={Object.entries(d.kinds).map(([k, v]) => ({ value: k, label: v }))} /></Form.Item></Col>
                    {kind === 'hardware' || !kind
                      ? <Col span={8}><Form.Item name={[fl.name, 'sce_ids']}><Select mode="multiple" placeholder="Safety-critical elements" optionFilterProp="label" options={d.sces.map((s) => ({ value: s.id, label: `${s.tag} ${s.name}` }))} /></Form.Item></Col>
                      : <><Col span={4}><Form.Item name={[fl.name, 'manual_status']}><Select placeholder="Status" options={[{ value: 'effective', label: 'Effective' }, { value: 'degraded', label: 'Degraded' }, { value: 'impaired', label: 'Impaired' }]} /></Form.Item></Col>
                        <Col span={4}><Form.Item name={[fl.name, 'reviewed_on']}><DatePicker placeholder="Reviewed on" style={{ width: '100%' }} /></Form.Item></Col></>}
                  </>);
                }}</Form.Item>
                <Col span={1}><MinusCircleOutlined style={{ marginTop: 8 }} onClick={() => remove(fl.name)} /></Col>
              </Row>))}
            <Button size="small" icon={<PlusOutlined />} onClick={() => add({ side: 'prevent', kind: 'hardware' })}>Add item</Button></>)}</Form.List>
        </Form>
      </Modal>
    </>
  );
};

// ------------------------------------------------------------------ SCE
export const SafetyCritical = () => {
  const [d, load] = useLoad('/og/sce');
  const [edit, setEdit] = useState(null);
  const [test, setTest] = useState(null);
  const [hist, setHist] = useState(null);
  const [f] = Form.useForm();
  const [tf] = Form.useForm();
  if (!d) return <Skeleton active />;
  if (d.error) return <Alert type="warning" showIcon message={d.error} />;
  const save = async () => { const v = await f.validateFields(); try { await apiPost('/og/sce', { ...v, id: edit.id }); setEdit(null); load(); } catch (x) { message.error(err(x)); } };
  const saveTest = async () => {
    const v = await tf.validateFields();
    try { const r = await apiPost(`/og/sce/${test.id}/test`, { ...v, tested_at: v.tested_at ? v.tested_at.format('YYYY-MM-DDTHH:mm') : undefined }); setTest(null); load(); if (r.data.state === 'impaired') message.warning('Element impaired: barriers that use it are now impaired.'); } catch (x) { message.error(err(x)); }
  };
  const showHist = async (s) => { try { const r = await apiGet(`/og/sce/${s.id}/tests`); setHist({ s, rows: r.data }); } catch (x) { message.error(err(x)); } };
  return (
    <Card style={card} title="Safety-critical elements" extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => { f.resetFields(); f.setFieldsValue({ group: 'esd', test_interval_days: 180 }); setEdit({}); }}>Add element</Button>}>
      <Space wrap style={{ marginBottom: 8 }}>
        <Tag>{d.stats.total} elements</Tag>{d.stats.impaired > 0 && <Tag color="red">{d.stats.impaired} impaired</Tag>}{d.stats.degraded > 0 && <Tag color="gold">{d.stats.degraded} degraded</Tag>}
        {d.stats.ok_pct != null && <Tag color="green">{d.stats.ok_pct}% tested and in service</Tag>}
      </Space>
      <Table size="small" rowKey="id" dataSource={d.sces} pagination={{ pageSize: 15, hideOnSinglePage: true }} scroll={{ x: 900 }} locale={{ emptyText: <Empty description="Add ESD valves, PSVs, fire and gas detectors, deluge..." /> }}
        columns={[
          { title: 'Tag', dataIndex: 'tag', width: 110 },
          { title: 'Element', render: (_, s) => <div><Text strong>{s.name}</Text><div><Text type="secondary" style={{ fontSize: 12 }}>{s.group_text}{s.location ? ` · ${s.location}` : ''}</Text></div></div> },
          { title: 'Performance standard', dataIndex: 'performance_standard', render: (t) => <Text style={{ fontSize: 12 }}>{t}</Text> },
          { title: 'State', width: 200, render: (_, s) => <div><StateTag s={s.state} /><div style={{ fontSize: 11 }}>{s.state_text}</div></div> },
          { title: '', width: 170, render: (_, s) => !s.retired && <Space><Button size="small" type="primary" onClick={() => { tf.resetFields(); tf.setFieldsValue({ result: 'pass' }); setTest(s); }}>Record test</Button><Button size="small" onClick={() => showHist(s)}>History</Button></Space> },
        ]} />
      <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 8 }}>{d.rule}</Paragraph>
      <Modal open={!!edit} title="Safety-critical element" onCancel={() => setEdit(null)} onOk={save} okText="Save" destroyOnClose>
        <Form form={f} layout="vertical">
          <Row gutter={12}>
            <Col span={8}><Form.Item name="tag" label="Tag" rules={[{ required: true, min: 2 }]}><Input /></Form.Item></Col>
            <Col span={16}><Form.Item name="name" label="Name" rules={[{ required: true, min: 2 }]}><Input /></Form.Item></Col>
            <Col span={12}><Form.Item name="group" label="Type"><Select options={Object.entries(d.groups).map(([k, v]) => ({ value: k, label: v }))} /></Form.Item></Col>
            <Col span={12}><Form.Item name="location" label="Location"><Input /></Form.Item></Col>
          </Row>
          <Form.Item name="performance_standard" label="Performance standard (what it must do, how reliably, and survive)" rules={[{ required: true, min: 5 }]}><Input.TextArea rows={2} placeholder="e.g. Closes in 10 s or less on demand; leak rate within the allowable" /></Form.Item>
          <Form.Item name="test_interval_days" label="Test interval (days)" rules={[{ required: true }]}><InputNumber min={1} max={3650} style={{ width: 160 }} /></Form.Item>
        </Form>
      </Modal>
      <Modal open={!!test} title={test ? `Test ${test.tag}: ${test.name}` : ''} onCancel={() => setTest(null)} onOk={saveTest} okText="Save test" destroyOnClose>
        {test && <Paragraph type="secondary">Standard: {test.performance_standard}</Paragraph>}
        <Form form={tf} layout="vertical">
          <Form.Item name="result"><Radio.Group optionType="button" buttonStyle="solid" options={[{ value: 'pass', label: 'Pass' }, { value: 'fail', label: 'Fail' }]} /></Form.Item>
          <Form.Item name="measured" label="Measured"><Input placeholder="e.g. closed in 8 s" /></Form.Item>
          <Form.Item name="tested_at" label="Tested at (leave empty for now)"><DatePicker showTime style={{ width: '100%' }} /></Form.Item>
          <Form.Item name="note" label="Note (required if it failed: what failed and the measures in place)"><Input.TextArea rows={2} /></Form.Item>
        </Form>
      </Modal>
      <Modal open={!!hist} footer={null} title={hist ? `Tests of ${hist.s.tag}` : ''} onCancel={() => setHist(null)}>
        {hist && <List size="small" dataSource={hist.rows} locale={{ emptyText: 'No tests yet' }} renderItem={(t) => <List.Item><Space wrap><Tag color={t.result === 'pass' ? 'green' : 'red'}>{t.result}</Tag>{dayjs(t.tested_at).format('D MMM YYYY HH:mm')}<Text type="secondary">{t.measured}</Text>{t.note && <Text>{t.note}</Text>}<Text type="secondary">{t.by}</Text></Space></List.Item>} />}
      </Modal>
    </Card>
  );
};

// ------------------------------------------------------------------ HAZOP / PHA
export const Hazop = () => {
  const [d, load] = useLoad('/og/hazop');
  const [people, setPeople] = useState([]);
  const [open, setOpen] = useState(null);
  const [edit, setEdit] = useState(null);
  const [row, setRow] = useState(null);
  const [act, setAct] = useState(null);
  const [f] = Form.useForm();
  const [rf] = Form.useForm();
  const [af] = Form.useForm();
  useEffect(() => { apiGet('/inspections/people').then((r) => setPeople(r.data || [])).catch(() => setPeople([])); }, []);
  if (!d) return <Skeleton active />;
  if (d.error) return <Alert type="warning" showIcon message={d.error} />;
  const save = async () => {
    const v = await f.validateFields();
    try { const r = await apiPost('/og/hazop', { ...v, id: edit.id, study_date: v.study_date?.format('YYYY-MM-DD'), revalidate_by: v.revalidate_by ? v.revalidate_by.format('YYYY-MM-DD') : null }); setEdit(null); load(); setOpen(r.data.id); } catch (x) { message.error(err(x)); }
  };
  const saveRow = async () => {
    const v = await rf.validateFields();
    try { if (row.id) await apiPut(`/og/hazop/${row.hazop_id}/rows/${row.id}`, v); else await apiPost(`/og/hazop/${row.hazop_id}/rows`, v); setRow(null); load(); } catch (x) { message.error(err(x)); }
  };
  const raise = async () => {
    const v = await af.validateFields();
    try { const r = await apiPost(`/og/hazop/rows/${act.id}/action`, { ...v, due_date: v.due_date.format('YYYY-MM-DD') }); message.success(`Action ${r.data.number} raised`); setAct(null); load(); } catch (x) { message.error(err(x)); }
  };
  const cur = d.studies.find((h) => h.id === open) || d.studies[0];
  const RB = { high: 'red', medium: 'gold', low: 'green' };
  return (
    <>
      <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
        <Col xs={12} md={6}><Card size="small" style={{ borderRadius: 10 }}><Statistic title="Studies" value={d.stats.studies} /></Card></Col>
        <Col xs={12} md={6}><Card size="small" style={{ borderRadius: 10 }}><Statistic title="Revalidation overdue" value={d.stats.revalidation_overdue} valueStyle={{ color: d.stats.revalidation_overdue ? '#cf1322' : undefined }} /></Card></Col>
        <Col xs={12} md={6}><Card size="small" style={{ borderRadius: 10 }}><Statistic title="Open recommendations" value={d.stats.open_recs} /></Card></Col>
        <Col xs={12} md={6}><Card size="small" style={{ borderRadius: 10 }}><Statistic title="High risk, no recommendation" value={d.stats.high_without_rec} valueStyle={{ color: d.stats.high_without_rec ? '#d48806' : undefined }} /></Card></Col>
      </Row>
      <Card style={card} title="Process hazard analyses (HAZOP, HAZID, LOPA...)" extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => { f.resetFields(); f.setFieldsValue({ method: 'hazop', study_date: dayjs() }); setEdit({}); }}>Add study</Button>}>
        <List dataSource={d.studies} locale={{ emptyText: 'No studies yet' }} renderItem={(h) => (
          <List.Item style={{ cursor: 'pointer', background: cur && cur.id === h.id ? '#f5f9ff' : undefined, paddingLeft: 8 }} onClick={() => setOpen(h.id)}>
            <List.Item.Meta title={<Space wrap>{h.title}<Tag>{h.method_text}</Tag>{h.revalidation === 'overdue' ? <Tag color="red">revalidation overdue</Tag> : h.revalidation === 'due_soon' ? <Tag color="gold">revalidate soon</Tag> : null}</Space>}
              description={<span style={{ fontSize: 12 }}>{h.unit || ''} · studied {h.study_date} · revalidate by {h.revalidate_by} · {h.open_recs} open recommendation(s)</span>} />
          </List.Item>)} />
        <Paragraph type="secondary" style={{ fontSize: 12 }}>{d.rule}</Paragraph>
      </Card>
      {cur && (
        <Card style={card} title={`${cur.method_text}: ${cur.title}`} extra={<Button icon={<PlusOutlined />} onClick={() => { rf.resetFields(); rf.setFieldsValue({ severity: 3, likelihood: 3 }); setRow({ hazop_id: cur.id }); }}>Add deviation</Button>}>
          <Table size="small" rowKey="id" dataSource={cur.rows} pagination={{ pageSize: 15, hideOnSinglePage: true }} scroll={{ x: 1100 }} locale={{ emptyText: 'No deviations recorded' }}
            columns={[
              { title: 'Node', dataIndex: 'node', width: 140 }, { title: 'Deviation', dataIndex: 'deviation', width: 120 },
              { title: 'Causes / consequences', render: (_, r) => <div style={{ fontSize: 12 }}><div>{r.causes}</div><Text type="secondary">{r.consequences}</Text></div> },
              { title: 'Safeguards', dataIndex: 'safeguards', render: (t) => <Text style={{ fontSize: 12 }}>{t}</Text> },
              { title: 'Risk', width: 90, render: (_, r) => <Tag color={RB[r.risk_band]}>{r.risk} {r.risk_band}</Tag> },
              { title: 'Recommendation', render: (_, r) => (r.recommendation ? <div style={{ fontSize: 12 }}>{r.recommendation}<div>{r.capa_id ? <Tag color="blue">action {r.capa_status || 'open'}</Tag>
                : r.rec_status === 'rejected' ? <Tag>rejected</Tag> : <Button size="small" onClick={() => { af.resetFields(); af.setFieldsValue({ due_date: dayjs().add(60, 'day') }); setAct(r); }}>Raise action</Button>}</div></div> : r.risk_band === 'high' ? <Text type="warning" style={{ fontSize: 12 }}>High risk: add a recommendation</Text> : null) },
              { title: '', width: 60, render: (_, r) => <Button size="small" onClick={() => { rf.setFieldsValue(r); setRow({ ...r, hazop_id: cur.id }); }}>Edit</Button> },
            ]} />
        </Card>)}
      <Modal open={!!edit} title="Process hazard analysis" onCancel={() => setEdit(null)} onOk={save} okText="Save" destroyOnClose>
        <Form form={f} layout="vertical">
          <Form.Item name="title" label="Study" rules={[{ required: true, min: 3 }]}><Input /></Form.Item>
          <Row gutter={12}>
            <Col span={12}><Form.Item name="method" label="Method"><Select options={Object.entries(d.methods).map(([k, v]) => ({ value: k, label: v }))} /></Form.Item></Col>
            <Col span={12}><Form.Item name="unit" label="Unit / facility"><Input /></Form.Item></Col>
            <Col span={12}><Form.Item name="study_date" label="Study date" rules={[{ required: true }]}><DatePicker style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={12}><Form.Item name="revalidate_by" label="Revalidate by (max 5 years)"><DatePicker style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={12}><Form.Item name="leader" label="Leader / facilitator"><Input /></Form.Item></Col>
            <Col span={12}><Form.Item name="team" label="Team"><Input /></Form.Item></Col>
          </Row>
        </Form>
      </Modal>
      <Modal open={!!row} width={760} title="Deviation" onCancel={() => setRow(null)} onOk={saveRow} okText="Save" destroyOnClose>
        <Form form={rf} layout="vertical">
          <Row gutter={12}>
            <Col span={12}><Form.Item name="node" label="Node" rules={[{ required: true, min: 2 }]}><Input /></Form.Item></Col>
            <Col span={12}><Form.Item name="deviation" label="Deviation (guideword + parameter)" rules={[{ required: true, min: 2 }]}><Input placeholder="e.g. More pressure" /></Form.Item></Col>
            <Col span={12}><Form.Item name="causes" label="Causes"><Input.TextArea rows={2} /></Form.Item></Col>
            <Col span={12}><Form.Item name="consequences" label="Consequences"><Input.TextArea rows={2} /></Form.Item></Col>
            <Col span={12}><Form.Item name="safeguards" label="Safeguards"><Input.TextArea rows={2} /></Form.Item></Col>
            <Col span={12}><Form.Item name="mah_item_id" label="Safeguard is this bow-tie barrier"><Select allowClear showSearch optionFilterProp="label" options={d.barriers.map((b) => ({ value: b.id, label: b.label }))} /></Form.Item></Col>
            <Col span={6}><Form.Item name="severity" label="Severity (1-5)"><InputNumber min={1} max={5} style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={6}><Form.Item name="likelihood" label="Likelihood (1-5)"><InputNumber min={1} max={5} style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={12}><Form.Item name="recommendation" label="Recommendation"><Input.TextArea rows={2} /></Form.Item></Col>
          </Row>
        </Form>
      </Modal>
      <Modal open={!!act} title="Raise the recommendation as an action" onCancel={() => setAct(null)} onOk={raise} okText="Raise action" destroyOnClose>
        {act && <Paragraph>{act.recommendation}</Paragraph>}
        <Form form={af} layout="vertical">
          <Form.Item name="owner_id" label="Owner" rules={[{ required: true }]}><Select showSearch optionFilterProp="label" options={people.map((p) => ({ value: p.id, label: p.name }))} /></Form.Item>
          <Form.Item name="due_date" label="Due" rules={[{ required: true }]}><DatePicker /></Form.Item>
        </Form>
      </Modal>
    </>
  );
};

// ------------------------------------------------------------------ methane
export const Methane = () => {
  const [d, load] = useLoad('/og/methane');
  const [survey, setSurvey] = useState(false);
  const [flare, setFlare] = useState(false);
  const [settings, setSettings] = useState(false);
  const [leakEdit, setLeakEdit] = useState(null);
  const [sf] = Form.useForm();
  const [ff] = Form.useForm();
  const [stf] = Form.useForm();
  const [lf] = Form.useForm();
  if (!d) return <Skeleton active />;
  if (d.error) return <Alert type="warning" showIcon message={d.error} />;
  const saveSurvey = async () => { const v = await sf.validateFields(); try { await apiPost('/og/ldar', { ...v, surveyed_on: v.surveyed_on?.format('YYYY-MM-DD') }); setSurvey(false); load(); } catch (x) { message.error(err(x)); } };
  const saveFlare = async () => { const v = await ff.validateFields(); try { await apiPost('/og/flare', { ...v, period: v.period.format('YYYY-MM-01') }); setFlare(false); load(); } catch (x) { message.error(err(x)); } };
  const saveSettings = async () => { const v = await stf.validateFields(); try { await apiPut('/og/methane/settings', v); setSettings(false); load(); } catch (x) { message.error(err(x)); } };
  const saveLeak = async () => {
    const v = await lf.validateFields();
    const fmt = (x) => (x ? x.format('YYYY-MM-DD') : null);
    try { await apiPut(`/og/leaks/${leakEdit.id}`, { first_attempt_on: fmt(v.first_attempt_on), repaired_on: fmt(v.repaired_on), verified_on: fmt(v.verified_on), rate_kg_h: v.rate_kg_h, ...(v.delay_reason ? { delay_reason: v.delay_reason, delay_until: fmt(v.delay_until) } : {}) }); setLeakEdit(null); load(); } catch (x) { message.error(err(x)); }
  };
  const toGhg = async (f) => { try { await apiPost(`/og/flare/${f.id}/to-ghg`, {}); message.success('Added to the GHG inventory'); load(); } catch (x) { message.error(err(x)); } };
  const LS = { open: 'blue', delayed: 'gold', late: 'red', repaired: 'cyan', closed: 'green' };
  const st = d.settings;
  return (
    <>
      <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
        <Col xs={12} md={6}><Card size="small" style={{ borderRadius: 10 }}><Statistic title="Open leaks" value={d.stats.open_leaks} /></Card></Col>
        <Col xs={12} md={6}><Card size="small" style={{ borderRadius: 10 }}><Statistic title="Late repairs" value={d.stats.late} valueStyle={{ color: d.stats.late ? '#cf1322' : undefined }} /></Card></Col>
        <Col xs={12} md={6}><Card size="small" style={{ borderRadius: 10 }}><Statistic title="Flaring + venting this year" value={d.stats.year_co2e_t} suffix="t CO2e" /></Card></Col>
        <Col xs={12} md={6}><Card size="small" style={{ borderRadius: 10 }}><Statistic title="Leak methane this year (est.)" value={d.stats.leak_ch4_t_est} suffix="t CH4" /></Card></Col>
      </Row>
      {st.repair_days == null && <Alert style={{ marginBottom: 12 }} type="info" showIcon message="Set the leak repair deadlines from your regulation or permit to time repairs." action={<Button size="small" onClick={() => { stf.setFieldsValue(st); setSettings(true); }}>Settings</Button>} />}
      <Card style={card} title="Leak detection and repair (LDAR)" extra={<Space><Button size="small" onClick={() => { stf.setFieldsValue(st); setSettings(true); }}>Settings</Button><Button type="primary" icon={<PlusOutlined />} onClick={() => { sf.resetFields(); sf.setFieldsValue({ method: 'ogi', surveyed_on: dayjs(), leaks: [] }); setSurvey(true); }}>Record survey</Button></Space>}>
        <Table size="small" rowKey="id" dataSource={d.leaks} pagination={{ pageSize: 15, hideOnSinglePage: true }} scroll={{ x: 820 }} locale={{ emptyText: 'No leaks recorded' }}
          columns={[
            { title: 'Tag', dataIndex: 'tag', width: 90 }, { title: 'Component', dataIndex: 'component_text' }, { title: 'Found', dataIndex: 'detected_on', width: 100 },
            { title: 'Reading', render: (_, l) => [l.reading_ppm != null && `${l.reading_ppm} ppm`, l.rate_kg_h != null && `${l.rate_kg_h} kg/h`].filter(Boolean).join(' · ') || '-' },
            { title: 'State', render: (_, l) => <div><Tag color={LS[l.state]}>{l.state}</Tag><div style={{ fontSize: 11 }}>{l.state_text}</div></div> },
            { title: 'Est. CH4', dataIndex: 'est_kg_ch4', render: (v) => (v == null ? '-' : `${v} kg`) },
            { title: '', render: (_, l) => l.state !== 'closed' && <Button size="small" onClick={() => { lf.resetFields(); lf.setFieldsValue({ ...l, first_attempt_on: l.first_attempt_on ? dayjs(l.first_attempt_on) : null, repaired_on: l.repaired_on ? dayjs(l.repaired_on) : null, verified_on: l.verified_on ? dayjs(l.verified_on) : null, delay_until: l.delay_until ? dayjs(l.delay_until) : null }); setLeakEdit(l); }}>Update</Button> },
          ]} />
        <Text type="secondary" style={{ fontSize: 12 }}>Surveys: {d.surveys.map((s) => `${s.surveyed_on} ${s.area} (${s.method_text}, ${s.components} components, ${s.leaks} leaks)`).join(' · ') || 'none yet'}</Text>
      </Card>
      <Card style={card} title="Flaring and venting" extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => { ff.resetFields(); ff.setFieldsValue({ kind: 'flare', period: dayjs().startOf('month'), quant_level: 3 }); setFlare(true); }}>Add month</Button>}>
        <Table size="small" rowKey="id" dataSource={d.flares} pagination={{ pageSize: 12, hideOnSinglePage: true }} scroll={{ x: 820 }} locale={{ emptyText: 'No flaring or venting recorded' }}
          columns={[
            { title: 'Month', dataIndex: 'period', width: 90 }, { title: 'Site', dataIndex: 'site' }, { title: '', dataIndex: 'kind', render: (k) => <Tag>{k}</Tag> },
            { title: 'Volume', render: (_, f) => `${f.volume_sm3.toLocaleString()} Sm3 · ${f.ch4_pct}% CH4${f.efficiency_pct ? ` · ${f.efficiency_pct}% eff.` : ''}` },
            { title: 'CH4 / CO2', render: (_, f) => `${f.ch4_kg.toLocaleString()} kg / ${f.co2_kg.toLocaleString()} kg` },
            { title: 't CO2e', dataIndex: 'co2e_t' },
            { title: 'OGMP', dataIndex: 'quant_level', render: (v, f) => (v ? <Tag title={f.quant_text}>L{v}</Tag> : '-') },
            { title: '', render: (_, f) => (f.in_ghg ? <Tag color="green">in GHG inventory</Tag> : <Popconfirm title="Add to the GHG inventory (scope 1)?" onConfirm={() => toGhg(f)}><Button size="small">To GHG</Button></Popconfirm>) },
          ]} />
        <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 8 }}>{d.rule}</Paragraph>
      </Card>
      <Modal open={survey} width={720} title="LDAR survey" onCancel={() => setSurvey(false)} onOk={saveSurvey} okText="Save" destroyOnClose>
        <Form form={sf} layout="vertical">
          <Row gutter={12}>
            <Col span={8}><Form.Item name="surveyed_on" label="Date"><DatePicker style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={8}><Form.Item name="area" label="Area" rules={[{ required: true, min: 2 }]}><Input /></Form.Item></Col>
            <Col span={8}><Form.Item name="method" label="Method"><Select options={Object.entries(d.methods).map(([k, v]) => ({ value: k, label: v }))} /></Form.Item></Col>
            <Col span={8}><Form.Item name="components" label="Components surveyed" rules={[{ required: true }]}><InputNumber min={1} style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={16}><Form.Item name="surveyor" label="Surveyor"><Input /></Form.Item></Col>
          </Row>
          <Text strong>Leaks found</Text>
          <Form.List name="leaks">{(fields, { add, remove }) => (<>
            {fields.map((fl) => (<Row gutter={6} key={fl.key}>
              <Col span={5}><Form.Item name={[fl.name, 'tag']} rules={[{ required: true }]}><Input placeholder="Tag" /></Form.Item></Col>
              <Col span={7}><Form.Item name={[fl.name, 'component']}><Select options={Object.entries(d.components).map(([k, v]) => ({ value: k, label: v }))} /></Form.Item></Col>
              <Col span={5}><Form.Item name={[fl.name, 'reading_ppm']}><InputNumber placeholder="ppm" style={{ width: '100%' }} /></Form.Item></Col>
              <Col span={5}><Form.Item name={[fl.name, 'rate_kg_h']}><InputNumber placeholder="kg/h" style={{ width: '100%' }} /></Form.Item></Col>
              <Col span={2}><MinusCircleOutlined style={{ marginTop: 8 }} onClick={() => remove(fl.name)} /></Col></Row>))}
            <Button size="small" icon={<PlusOutlined />} onClick={() => add({ component: 'valve' })}>Add leak</Button></>)}</Form.List>
        </Form>
      </Modal>
      <Modal open={flare} title="Flaring / venting month" onCancel={() => setFlare(false)} onOk={saveFlare} okText="Save" destroyOnClose>
        <Form form={ff} layout="vertical">
          <Row gutter={12}>
            <Col span={8}><Form.Item name="period" label="Month" rules={[{ required: true }]}><DatePicker picker="month" style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={8}><Form.Item name="site" label="Site" rules={[{ required: true, min: 2 }]}><Input /></Form.Item></Col>
            <Col span={8}><Form.Item name="kind" label="Type"><Select options={[{ value: 'flare', label: 'Flared' }, { value: 'vent', label: 'Vented (cold)' }]} /></Form.Item></Col>
            <Col span={8}><Form.Item name="volume_sm3" label="Gas volume (Sm3)" rules={[{ required: true }]}><InputNumber min={0} style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={8}><Form.Item name="ch4_pct" label="Methane (mol %)" rules={[{ required: true }]}><InputNumber min={0} max={100} style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={8}><Form.Item noStyle shouldUpdate>{({ getFieldValue }) => getFieldValue('kind') === 'flare' && <Form.Item name="efficiency_pct" label={`Efficiency % (default ${st.flare_efficiency_pct})`}><InputNumber min={50} max={100} style={{ width: '100%' }} /></Form.Item>}</Form.Item></Col>
            <Col span={24}><Form.Item name="quant_level" label="OGMP 2.0 quantification level"><Select options={Object.entries(d.ogmp_levels).map(([k, v]) => ({ value: Number(k), label: v }))} /></Form.Item></Col>
            <Col span={24}><Form.Item name="basis" label="Where the numbers come from" rules={[{ required: true, min: 4 }]}><Input placeholder="e.g. Flare meter FT-01; lab gas analysis Oct 2026" /></Form.Item></Col>
          </Row>
        </Form>
      </Modal>
      <Modal open={settings} title="Methane settings" onCancel={() => setSettings(false)} onOk={saveSettings} okText="Save" destroyOnClose>
        <Form form={stf} layout="vertical">
          <Paragraph type="secondary" style={{ fontSize: 12 }}>Use the deadlines in your regulation or permit. Nothing is assumed.</Paragraph>
          <Row gutter={12}>
            <Col span={12}><Form.Item name="first_attempt_days" label="First repair attempt within (days)"><InputNumber min={1} max={365} style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={12}><Form.Item name="repair_days" label="Final repair within (days)"><InputNumber min={1} max={730} style={{ width: '100%' }} /></Form.Item></Col>
          </Row>
          <Form.Item name="deadline_source" label="Regulation / permit"><Input /></Form.Item>
          <Row gutter={12}>
            <Col span={12}><Form.Item name="flare_efficiency_pct" label="Default flare efficiency %"><InputNumber min={50} max={100} style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={12}><Form.Item name="flare_efficiency_source" label="Source of that efficiency"><Input /></Form.Item></Col>
          </Row>
        </Form>
      </Modal>
      <Modal open={!!leakEdit} title={leakEdit ? `Leak ${leakEdit.tag}` : ''} onCancel={() => setLeakEdit(null)} onOk={saveLeak} okText="Save" destroyOnClose>
        <Form form={lf} layout="vertical">
          <Row gutter={12}>
            <Col span={8}><Form.Item name="first_attempt_on" label="First attempt"><DatePicker style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={8}><Form.Item name="repaired_on" label="Repaired"><DatePicker style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={8}><Form.Item name="verified_on" label="Re-surveyed OK"><DatePicker style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={8}><Form.Item name="rate_kg_h" label="Rate (kg/h)"><InputNumber min={0} style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={16}><Form.Item name="delay_reason" label="Delay of repair (supervisors): reason"><Input placeholder="e.g. needs unit shutdown" /></Form.Item></Col>
            <Col span={8}><Form.Item name="delay_until" label="Planned repair date"><DatePicker style={{ width: '100%' }} /></Form.Item></Col>
          </Row>
        </Form>
      </Modal>
    </>
  );
};
