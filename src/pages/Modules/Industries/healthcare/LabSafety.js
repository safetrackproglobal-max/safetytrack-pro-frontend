// Hospital laboratory safety: readiness board (from the equipment register + agent register), sharps / blood exposure log
// with the post-exposure clock and follow-up, biological agent register and spill guide. Data: /api/lab/*.
import React, { useCallback, useEffect, useState } from 'react';
import { useHistory, useLocation } from 'react-router-dom';
import {
  Alert, Button, Card, Checkbox, Col, DatePicker, Descriptions, Drawer, Empty, Form, Input, InputNumber, List, Modal, Radio, Row, Select, Skeleton,
  Space, Statistic, Table, Tabs, Tag, Typography, message,
} from 'antd';
import { AlertOutlined, DownloadOutlined, ExperimentOutlined, MedicineBoxOutlined, PlusOutlined, SafetyOutlined } from '@ant-design/icons';
import OpRegister, { InfectionsPage } from '../../../../components/registers/OpRegister';
import dayjs from 'dayjs';
import api, { apiGet, apiPost, apiPut, apiDelete } from '../../../../services/api';

const { Text, Paragraph } = Typography;
const err = (e) => e?.data?.error || e?.response?.data?.error || e?.message || 'Something went wrong';
const LEVEL = { red: ['#fff1f0', '#cf1322'], amber: ['#fff7e6', '#d46b08'], green: ['#f6ffed', '#389e0d'] };
const PEP = { pending: ['red', 'Decision needed'], started: ['blue', 'Started'], declined: ['default', 'Declined'], not_indicated: ['green', 'Not indicated'] };
const fmt = (d) => (d ? dayjs(d).format('D MMM YYYY HH:mm') : '');

// ------------------------------------------------------------------ board
export const LabBoard = () => {
  const history = useHistory();
  const [d, setD] = useState(null);
  useEffect(() => { apiGet('/lab/board').then(setD).catch((e) => { message.error(err(e)); setD({ data: [] }); }); }, []);
  if (!d) return <Skeleton active />;
  const x = d.exposures;
  return (
    <>
      {x && (
        <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
          <Col xs={12} md={6}><Card size="small" style={{ borderRadius: 12 }}><Statistic title="Open exposures" value={x.open} /></Card></Col>
          <Col xs={12} md={6}><Card size="small" style={{ borderRadius: 12 }}><Statistic title="PEP decision needed" value={x.pep_pending} valueStyle={{ color: x.pep_pending ? '#cf1322' : undefined }} /></Card></Col>
          <Col xs={12} md={6}><Card size="small" style={{ borderRadius: 12 }}><Statistic title="PEP window closing (>48 h)" value={x.pep_window_closing} valueStyle={{ color: x.pep_window_closing ? '#cf1322' : undefined }} /></Card></Col>
          <Col xs={12} md={6}><Card size="small" style={{ borderRadius: 12 }}><Statistic title="Follow-ups overdue" value={x.followups_overdue} valueStyle={{ color: x.followups_overdue ? '#d46b08' : undefined }} /></Card></Col>
        </Row>
      )}
      <Alert type="info" showIcon style={{ marginBottom: 12 }} message={d.note}
        action={<Button size="small" onClick={() => history.push('/inspections?tab=equipment')}>Equipment register</Button>} />
      {(d.data || []).length === 0 ? <Card style={{ borderRadius: 12 }}><Empty description="No lab equipment or agents registered yet" /></Card> : (
        <Row gutter={[12, 12]}>
          {d.data.map((L) => (
            <Col xs={24} md={12} xl={8} key={L.lab}>
              <Card size="small" style={{ borderRadius: 12, background: LEVEL[L.level][0], borderColor: LEVEL[L.level][1] }}
                title={<span><ExperimentOutlined /> {L.lab}</span>} extra={<Tag color={L.level === 'amber' ? 'orange' : L.level}>{L.level === 'green' ? 'ready' : L.level === 'red' ? 'not safe' : 'attention'}</Tag>}>
                {L.agents > 0 && <Text type="secondary">{L.agents} biological agent(s), highest risk group {L.max_rg}</Text>}
                {[...L.red.map((t) => ['red', t]), ...L.amber.map((t) => ['orange', t])].map(([c, t]) => <div key={t}><Tag color={c}>{c === 'red' ? 'fix' : 'check'}</Tag>{t}</div>)}
                <div style={{ marginTop: 6 }}>
                  {L.items.map((i) => (
                    <Tag key={i.id} color={i.level === 'green' ? 'green' : i.level === 'red' ? 'red' : 'orange'} style={{ cursor: 'pointer', marginBottom: 4 }}
                      onClick={() => history.push(`/inspections?tab=equipment&eq=${i.id}`)}>{i.tag_no} {i.name}</Tag>
                  ))}
                </div>
              </Card>
            </Col>
          ))}
        </Row>
      )}
    </>
  );
};

// ------------------------------------------------------------------ exposures
const ReportModal = ({ open, meta, people, onClose, onDone }) => {
  const [form] = Form.useForm();
  const [busy, setBusy] = useState(false);
  const kind = Form.useWatch('kind', form);
  const who = Form.useWatch('who', form);
  useEffect(() => { if (open) { form.resetFields(); form.setFieldsValue({ who: 'self', occurred_at: dayjs(), first_aid: true }); } }, [open, form]);
  const submit = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    setBusy(true);
    try {
      const r = await apiPost('/lab/exposures', { ...v, self: v.who === 'self', user_id: v.who === 'colleague' ? v.user_id : undefined,
        person: v.who === 'other' ? v.person : undefined, occurred_at: v.occurred_at.toISOString() });
      onDone(r);
    } catch (e) { message.error(err(e)); } finally { setBusy(false); }
  };
  const sharps = ['needlestick', 'cut'].includes(kind);
  return (
    <Modal open={open} onCancel={onClose} onOk={submit} confirmLoading={busy} okText="Report now" title="Report a sharps injury or blood / body fluid exposure" width={680} destroyOnClose>
      <Alert type="error" showIcon style={{ marginBottom: 12 }} message="First: wash with soap and water, or flush eyes / mouth with water. Then report." />
      <Form form={form} layout="vertical">
        <Form.Item name="who" label="Who was exposed">
          <Radio.Group options={[{ value: 'self', label: 'Me' }, { value: 'colleague', label: 'A colleague' }, { value: 'other', label: 'Someone else (student, contractor)' }]} />
        </Form.Item>
        {who === 'colleague' && <Form.Item name="user_id" label="Colleague" rules={[{ required: true }]}><Select showSearch optionFilterProp="label" options={people.map((p) => ({ value: p.id, label: p.name }))} /></Form.Item>}
        {who === 'other' && <Form.Item name="person" label="Name" rules={[{ required: true, min: 2 }]}><Input maxLength={120} /></Form.Item>}
        <Row gutter={12}>
          <Col xs={24} md={12}><Form.Item name="kind" label="What happened" rules={[{ required: true }]}><Select options={Object.entries(meta.kinds || {}).map(([value, label]) => ({ value, label }))} /></Form.Item></Col>
          <Col xs={24} md={12}><Form.Item name="occurred_at" label="When" rules={[{ required: true }]}><DatePicker showTime style={{ width: '100%' }} disabledDate={(d) => d.isAfter(dayjs())} /></Form.Item></Col>
          <Col xs={24} md={12}><Form.Item name="department" label="Department" rules={[{ required: true, min: 2 }]}><Input maxLength={120} /></Form.Item></Col>
          <Col xs={24} md={12}><Form.Item name="work_area" label="Work area / room"><Input maxLength={160} /></Form.Item></Col>
        </Row>
        {sharps && (
          <Row gutter={12}>
            <Col xs={24} md={12}><Form.Item name="device_type" label="Device type" rules={[{ required: true, min: 2 }]}><Input maxLength={120} placeholder='e.g. hypodermic needle 21G, scalpel, or "not known"' /></Form.Item></Col>
            <Col xs={24} md={12}><Form.Item name="device_brand" label="Brand: maker and product" rules={[{ required: true, min: 2 }]}><Input maxLength={160} placeholder='or "not known"' /></Form.Item></Col>
            <Col xs={24} md={12}><Form.Item name="safety_feature" label="Did it have a safety feature?"><Radio.Group options={[{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No' }, { value: 'unknown', label: 'Not sure' }]} /></Form.Item></Col>
            <Col xs={24} md={12}><Form.Item name="feature_activated" label="Was it activated?"><Radio.Group options={[{ value: 'yes', label: 'Yes' }, { value: 'partly', label: 'Partly' }, { value: 'no', label: 'No' }, { value: 'na', label: 'N/A' }]} /></Form.Item></Col>
            <Col xs={24}><Form.Item name="during" label="When during the work"><Select options={Object.entries(meta.during || {}).map(([value, label]) => ({ value, label }))} /></Form.Item></Col>
          </Row>
        )}
        <Form.Item name="how" label="How it happened" rules={[{ required: true, min: 10, message: 'Describe it (10+ characters)' }]}><Input.TextArea rows={3} maxLength={3000} /></Form.Item>
        <Row gutter={12}>
          <Col xs={24} md={12}><Form.Item name="body_part" label="Body part"><Input maxLength={60} /></Form.Item></Col>
          <Col xs={24} md={12}><Form.Item name="hbv_immune" label="Hepatitis B vaccinated?"><Radio.Group options={[{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No' }, { value: 'unknown', label: 'Not sure' }]} /></Form.Item></Col>
        </Row>
        <Form.Item name="first_aid" valuePropName="checked"><Checkbox>Wound / skin washed or eyes / mouth flushed</Checkbox></Form.Item>
      </Form>
    </Modal>
  );
};

const ExposureDrawer = ({ x, onClose, onChanged }) => {
  const [fu, setFu] = useState({ label: '', due: null });
  const [note, setNote] = useState('');
  const act = async (payload, ok) => {
    try { const r = await apiPut(`/lab/exposures/${x.id}`, payload); message.success(ok); onChanged(r.data); } catch (e) { message.error(err(e)); }
  };
  const closed = x.status === 'closed';
  return (
    <Drawer open onClose={onClose} width={620} title={<span>{x.kind_name}: {x.person} <Tag color={closed ? 'default' : 'red'}>{x.status}</Tag></span>}>
      {x.pep === 'pending' && !closed && (
        <Alert type="error" showIcon style={{ marginBottom: 12 }} message={`PEP decision needed: about ${Math.round(x.pep_window_left_h)} h left of the 72-hour window`}
          description="CDC advises starting HIV PEP as soon as possible, preferably within hours, and no later than 72 hours after the exposure." />
      )}
      <Descriptions bordered size="small" column={1} style={{ marginBottom: 12 }}>
        <Descriptions.Item label="When">{fmt(x.occurred_at)} (reported {x.report_delay_h} h later)</Descriptions.Item>
        <Descriptions.Item label="Where">{x.department}{x.work_area ? ` / ${x.work_area}` : ''}</Descriptions.Item>
        {x.device_type && <Descriptions.Item label="Device">{x.device_type}, {x.device_brand} (safety feature: {x.safety_feature || '-'}, activated: {x.feature_activated || '-'})</Descriptions.Item>}
        <Descriptions.Item label="How">{x.how}</Descriptions.Item>
        <Descriptions.Item label="First aid">{x.first_aid ? 'Done' : 'Not recorded'}</Descriptions.Item>
      </Descriptions>
      <Card size="small" title="Post-exposure management" style={{ marginBottom: 12, borderRadius: 12 }}>
        <Space direction="vertical" style={{ width: '100%' }}>
          <div><Text type="secondary">PEP: </Text>
            <Radio.Group disabled={closed} value={x.pep} onChange={(e) => act({ action: 'pep', pep: e.target.value }, 'Saved')} optionType="button" size="small"
              options={[{ value: 'started', label: 'Started' }, { value: 'declined', label: 'Declined' }, { value: 'not_indicated', label: 'Not indicated' }]} /></div>
          <div><Text type="secondary">Source testing: </Text>
            <Radio.Group disabled={closed} value={x.source_tested} onChange={(e) => act({ action: 'source', source_tested: e.target.value }, 'Saved')} optionType="button" size="small"
              options={[{ value: 'requested', label: 'Requested' }, { value: 'done', label: 'Done' }, { value: 'not_possible', label: 'Not possible' }]} /></div>
          <div><Text type="secondary">Hepatitis B immune: </Text>
            <Radio.Group disabled={closed} value={x.hbv_immune} onChange={(e) => act({ action: 'hbv', hbv_immune: e.target.value }, 'Saved')} optionType="button" size="small"
              options={[{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No' }, { value: 'unknown', label: 'Unknown' }]} /></div>
          <Text type="secondary" style={{ fontSize: 12 }}>Test results stay in the medical record, not here.</Text>
        </Space>
      </Card>
      <Card size="small" title="Follow-up tests" style={{ marginBottom: 12, borderRadius: 12 }}>
        <Paragraph type="secondary" style={{ fontSize: 12 }}>The clinician sets the tests and dates from current guidance; you get a reminder when one is overdue.</Paragraph>
        <List size="small" dataSource={x.followups || []} locale={{ emptyText: 'None set yet' }} renderItem={(f, i) => (
          <List.Item actions={!f.done_at && !closed ? [<Button key="d" size="small" onClick={() => act({ action: 'followup_done', index: i }, 'Marked done')}>Done</Button>] : []}>
            <Text delete={!!f.done_at}>{f.label}</Text> <Tag color={f.done_at ? 'green' : f.due < dayjs().format('YYYY-MM-DD') ? 'red' : 'blue'}>{f.done_at ? `done ${f.done_at}` : `due ${f.due}`}</Tag>
          </List.Item>)} />
        {!closed && (
          <Space.Compact style={{ width: '100%', marginTop: 8 }}>
            <Input placeholder="e.g. HIV test" value={fu.label} onChange={(e) => setFu((f) => ({ ...f, label: e.target.value }))} maxLength={120} />
            <DatePicker value={fu.due} onChange={(v) => setFu((f) => ({ ...f, due: v }))} />
            <Button icon={<PlusOutlined />} disabled={!fu.label || !fu.due}
              onClick={() => { act({ action: 'followup_add', label: fu.label, due: fu.due.format('YYYY-MM-DD') }, 'Added'); setFu({ label: '', due: null }); }}>Add</Button>
          </Space.Compact>
        )}
      </Card>
      {closed ? <Alert type="success" showIcon message={`Closed ${fmt(x.closed_at)} by ${x.closed_by || ''}`} description={x.close_note} /> : (
        <Card size="small" title="Close" style={{ borderRadius: 12 }}>
          <Input.TextArea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Outcome, and what will stop it happening again (e.g. switch to a safety device)" maxLength={2000} />
          <Button style={{ marginTop: 8 }} onClick={() => act({ action: 'close', note }, 'Closed')}>Close the case</Button>
        </Card>
      )}
    </Drawer>
  );
};

export const Exposures = () => {
  const [d, setD] = useState(null);
  const [people, setPeople] = useState([]);
  const [report, setReport] = useState(false);
  const [steps, setSteps] = useState(null);
  const [open, setOpen] = useState(null);
  const load = useCallback(() => apiGet('/lab/exposures').then(setD).catch((e) => { message.error(err(e)); setD({ data: [] }); }), []);
  useEffect(() => { load(); apiGet('/inspections/people').then((r) => setPeople(r.data || [])).catch(() => {}); }, [load]);
  const downloadLog = async () => {
    try {
      const r = await api.get('/lab/sharps-log.csv', { responseType: 'blob' });
      const url = URL.createObjectURL(r.data); const a = document.createElement('a'); a.href = url; a.download = 'sharps_injury_log.csv';
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (e) { message.error('The log could not be downloaded'); }
  };
  if (!d) return <Skeleton active />;
  const a = d.analysis;
  return (
    <>
      <Space wrap style={{ marginBottom: 12 }}>
        <Button type="primary" danger icon={<AlertOutlined />} onClick={() => setReport(true)}>Report an exposure</Button>
        {d.can_manage && <Button icon={<DownloadOutlined />} onClick={downloadLog}>Sharps injury log (CSV, no names)</Button>}
      </Space>
      {a && (
        <Card size="small" title="What the last 12 months show" style={{ marginBottom: 12, borderRadius: 12 }}>
          <Row gutter={[12, 12]}>
            <Col xs={12} md={6}><Statistic title="Exposures" value={a.last_12_months} /></Col>
            <Col xs={12} md={6}><Statistic title="Sharps injuries" value={a.sharps} /></Col>
            <Col xs={12} md={6}><Statistic title="Device had no safety feature" value={a.without_feature_pct ?? '-'} suffix={a.without_feature_pct != null ? '%' : ''} /></Col>
            <Col xs={12} md={6}><Statistic title="Reported over 2 h late" value={a.late_reports} valueStyle={{ color: a.late_reports ? '#d46b08' : undefined }} /></Col>
          </Row>
          {a.devices?.length > 0 && (
            <Table size="small" style={{ marginTop: 12 }} rowKey={(r) => r.device + r.brand} pagination={false} dataSource={a.devices} scroll={{ x: 560 }}
              columns={[{ title: 'Device', dataIndex: 'device' }, { title: 'Brand', dataIndex: 'brand' }, { title: 'Injuries', dataIndex: 'count', width: 80 },
                { title: 'No safety feature', dataIndex: 'no_feature', width: 130 }, { title: 'Feature not activated', dataIndex: 'not_activated', width: 150 }]} />
          )}
          {a.after_use_pct > 0 && <Paragraph type="secondary" style={{ marginTop: 8, marginBottom: 0 }}>{a.after_use_pct}% happened after use or at disposal: check sharps container placement and recapping.</Paragraph>}
        </Card>
      )}
      <Table size="small" rowKey="id" dataSource={d.data || []} pagination={{ pageSize: 20 }} scroll={{ x: 760 }} locale={{ emptyText: <Empty description="No exposures recorded" /> }}
        onRow={(x) => ({ onClick: () => d.can_manage && setOpen(x), style: { cursor: d.can_manage ? 'pointer' : 'default' } })}
        columns={[
          { title: 'When', dataIndex: 'occurred_at', width: 150, render: fmt },
          { title: 'What', dataIndex: 'kind_name', width: 150 },
          { title: 'Who', dataIndex: 'person', width: 140 },
          { title: 'Where', dataIndex: 'department' },
          { title: 'PEP', dataIndex: 'pep', width: 150, render: (p, x) => <span><Tag color={PEP[p][0]}>{PEP[p][1]}</Tag>{p === 'pending' && x.status === 'open' && <Text type="danger">{Math.round(x.pep_window_left_h)} h left</Text>}</span> },
          { title: 'Follow-up', width: 110, render: (_, x) => (x.followups_overdue ? <Tag color="red">{x.followups_overdue} overdue</Tag> : `${(x.followups || []).filter((f) => f.done_at).length}/${(x.followups || []).length}`) },
          { title: 'Status', dataIndex: 'status', width: 90, render: (s) => <Tag color={s === 'open' ? 'blue' : 'default'}>{s}</Tag> },
        ]} />
      <ReportModal open={report} meta={d} people={people} onClose={() => setReport(false)} onDone={(r) => { setReport(false); setSteps(r.first_steps); load(); }} />
      <Modal open={!!steps} onCancel={() => setSteps(null)} onOk={() => setSteps(null)} title="Reported. Do this now:" cancelButtonProps={{ style: { display: 'none' } }}>
        <ol>{(steps || []).map((s) => <li key={s} style={{ marginBottom: 6 }}>{s}</li>)}</ol>
      </Modal>
      {open && <ExposureDrawer x={open} onClose={() => setOpen(null)} onChanged={(x) => { setOpen(x); load(); }} />}
    </>
  );
};

// ------------------------------------------------------------------ agents
export const Agents = () => {
  const [d, setD] = useState(null);
  const [edit, setEdit] = useState(null);
  const [spill, setSpill] = useState(null);
  const [form] = Form.useForm();
  const load = useCallback(() => apiGet('/lab/agents').then(setD).catch((e) => { message.error(err(e)); setD({ data: [] }); }), []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { if (edit) { form.resetFields(); form.setFieldsValue(edit.id ? edit : { risk_group: 2, lab_bsl: 2, vaccine: 'na' }); } }, [edit, form]);
  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    try { if (edit.id) await apiPut(`/lab/agents/${edit.id}`, v); else await apiPost('/lab/agents', v); setEdit(null); load(); } catch (e) { message.error(err(e)); }
  };
  const showSpill = async (a) => { try { setSpill((await apiGet(`/lab/spill-guide?agent_id=${a.id}`)).data); } catch (e) { message.error(err(e)); } };
  if (!d) return <Skeleton active />;
  return (
    <>
      <Space wrap style={{ marginBottom: 12 }}>
        {d.can_manage && <Button type="primary" icon={<PlusOutlined />} onClick={() => setEdit({})}>Add agent</Button>}
        <Button icon={<SafetyOutlined />} onClick={() => apiGet('/lab/spill-guide').then((r) => setSpill(r.data)).catch((e) => message.error(err(e)))}>Biological spill guide</Button>
      </Space>
      <Alert type="info" showIcon style={{ marginBottom: 12 }} message={d.note} />
      <Table size="small" rowKey="id" dataSource={d.data || []} pagination={false} scroll={{ x: 760 }} locale={{ emptyText: <Empty description="No agents registered" /> }}
        columns={[
          { title: 'Agent', dataIndex: 'name' },
          { title: 'Risk group', dataIndex: 'risk_group', width: 100, render: (g) => <Tag color={g >= 3 ? 'red' : g === 2 ? 'orange' : 'green'}>RG{g}</Tag> },
          { title: 'Lab', dataIndex: 'lab' },
          { title: 'Lab BSL', dataIndex: 'lab_bsl', width: 80, render: (b) => `BSL-${b}` },
          { title: 'Checks', dataIndex: 'issues', render: (iss) => (iss.length ? iss.map((i) => <div key={i.text}><Tag color={i.level === 'high' ? 'red' : 'blue'}>{i.level === 'high' ? 'fix' : 'note'}</Tag>{i.text}</div>) : <Tag color="green">ok</Tag>) },
          { title: '', width: 170, render: (_, a) => (
            <Space>
              <Button size="small" onClick={() => showSpill(a)}>Spill</Button>
              {d.can_manage && <Button size="small" onClick={() => setEdit(a)}>Edit</Button>}
              {d.can_manage && <Button size="small" danger onClick={() => apiDelete(`/lab/agents/${a.id}`).then(load).catch((e) => message.error(err(e)))}>Remove</Button>}
            </Space>) },
        ]} />
      <Modal open={!!edit} onCancel={() => setEdit(null)} onOk={save} title={edit?.id ? 'Edit agent' : 'Add biological agent'} destroyOnClose>
        <Form form={form} layout="vertical">
          <Form.Item name="name" label="Agent" rules={[{ required: true, min: 2 }]}><Input maxLength={160} /></Form.Item>
          <Row gutter={12}>
            <Col span={12}><Form.Item name="risk_group" label="Risk group (national list)" rules={[{ required: true }]}><InputNumber min={1} max={4} style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={12}><Form.Item name="lab_bsl" label="Lab biosafety level" rules={[{ required: true }]}><InputNumber min={1} max={4} style={{ width: '100%' }} /></Form.Item></Col>
          </Row>
          <Form.Item name="lab" label="Lab (same name as the equipment location)" rules={[{ required: true, min: 2 }]}><Input maxLength={160} /></Form.Item>
          <Form.Item name="aerosol" valuePropName="checked"><Checkbox>Work can make aerosols (vortexing, centrifuging, pipetting)</Checkbox></Form.Item>
          <Form.Item name="sharps" valuePropName="checked"><Checkbox>Work uses sharps</Checkbox></Form.Item>
          <Form.Item name="vaccine" label="Vaccine for staff"><Radio.Group options={[{ value: 'yes', label: 'Exists' }, { value: 'no', label: 'None' }, { value: 'na', label: 'Not relevant' }]} /></Form.Item>
          <Form.Item name="notes" label="Notes (disinfectant, special handling)"><Input.TextArea rows={2} maxLength={2000} /></Form.Item>
        </Form>
      </Modal>
      <Modal open={!!spill} onCancel={() => setSpill(null)} footer={null} title={`Biological spill${spill?.agent ? `: ${spill.agent}` : ''}`}>
        {spill && (
          <>
            {['now', 'clean', 'after'].map((p) => (
              <div key={p}><Text strong>{{ now: 'Right now', clean: 'Clean up', after: 'Afterwards' }[p]}</Text>
                <ol>{spill.steps.filter((s) => s.phase === p).map((s) => <li key={s.text}>{s.text}</li>)}</ol></div>
            ))}
            <Text type="secondary">{spill.note}</Text>
          </>
        )}
      </Modal>
    </>
  );
};

const LabSafety = () => {
  const location = useLocation();
  const history = useHistory();
  const sub = new URLSearchParams(location.search).get('lab') || 'board';
  const setSub = (k) => { const p = new URLSearchParams(location.search); p.set('lab', k); history.replace({ search: p.toString() }); };
  return (
    <Tabs activeKey={sub} onChange={setSub} items={[
      { key: 'board', label: <span><ExperimentOutlined /> Lab readiness</span>, children: <LabBoard /> },
      { key: 'exposures', label: <span><MedicineBoxOutlined /> Sharps & exposures</span>, children: <Exposures /> },
      { key: 'agents', label: <span><SafetyOutlined /> Biological agents</span>, children: <Agents /> },
    ]} />
  );
};

export const useHealthcareTabs = (enabled) => (enabled ? [
  { key: 'infections', label: 'Infections', children: <InfectionsPage /> },
  { key: 'hand-hygiene', label: 'Hand hygiene', children: <OpRegister reg="hygiene" /> },
  { key: 'lab', label: <span><ExperimentOutlined /> Lab safety</span>, children: <LabSafety /> },
] : []);

export default LabSafety;
