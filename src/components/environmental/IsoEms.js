// ISO 14001 environmental management system (Environmental > ISO 14001): readiness by clause, context and scope,
// aspects and impacts with significance, objectives, internal audits and management review. Backend: /api/ems/*.
import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert, Button, Card, Checkbox, DatePicker, Descriptions, Drawer, Input, InputNumber, List, Progress, Select, Space, Switch, Table, Tag, Typography, message,
} from 'antd';
import { CheckCircleFilled, ExclamationCircleFilled, CloseCircleFilled, QuestionCircleFilled, PlusOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { useHistory } from 'react-router-dom';
import api from '../../services/api';

const { Text, Paragraph, Title } = Typography;
const errOf = (e, d) => (e && e.response && e.response.data && e.response.data.error) || d;
const ST = {
  ok: [<CheckCircleFilled key="i" style={{ color: '#0aac23' }} />, 'In place'],
  attention: [<ExclamationCircleFilled key="i" style={{ color: '#d97706' }} />, 'Needs attention'],
  missing: [<CloseCircleFilled key="i" style={{ color: '#dc3c3d' }} />, 'Missing'],
  manual: [<QuestionCircleFilled key="i" style={{ color: '#6b7280' }} />, 'Check yourself'],
};
const OBJ = { achieved: ['green', 'Achieved'], on_track: ['blue', 'On track'], at_risk: ['orange', 'At risk'], missed: ['red', 'Missed'], open: ['default', 'Open'] };
const RES_COLOR = { conform: 'green', ofi: 'blue', minor: 'orange', major: 'red', na: 'default' };

function Readiness({ go }) {
  const [d, setD] = useState(null);
  useEffect(() => { api.get('/ems/overview').then((r) => setD(r.data)).catch(() => message.error('Could not load the readiness view.')); }, []);
  if (!d) return <Card loading />;
  return (
    <Card title={`ISO 14001 readiness: ${d.ok} of ${d.total} clauses in place`}>
      <Progress percent={Math.round((100 * d.ok) / d.total)} strokeColor="#0aac23" style={{ maxWidth: 420 }} />
      <Paragraph type="secondary" style={{ marginTop: 8 }}>{d.note}</Paragraph>
      <Table size="small" rowKey="clause" pagination={false} dataSource={d.clauses}
        columns={[
          { title: 'Clause', dataIndex: 'clause', width: 80 },
          { title: 'Requirement', dataIndex: 'title' },
          { title: 'State', key: 's', width: 170, render: (_, r) => <span>{ST[r.state][0]} {ST[r.state][1]}</span> },
          { title: 'Evidence', dataIndex: 'evidence' },
          { title: '', key: 'l', width: 90, render: (_, r) => <Button size="small" onClick={() => go(r.link)}>Open</Button> }]} />
    </Card>
  );
}

function ContextScope() {
  const [rows, setRows] = useState([]);
  const [kinds, setKinds] = useState({});
  const [s, setS] = useState(null);
  const [draft, setDraft] = useState(null);
  const load = useCallback(async () => {
    try { const [a, b] = await Promise.all([api.get('/ems/context'), api.get('/ems/settings')]); setRows(a.data.data); setKinds(a.data.kinds); setS(b.data); }
    catch (e) { message.error('Could not load.'); }
  }, []);
  useEffect(() => { load(); }, [load]);
  const saveScope = async () => {
    try { await api.put('/ems/settings', { scope_text: s.data.scope_text, exclusions: s.data.exclusions, policy_title: s.data.policy_title, policy_approved_on: s.data.policy_approved_on, threshold: s.data.threshold }); message.success('Saved'); load(); }
    catch (e) { message.error(errOf(e, 'Could not save.')); }
  };
  const save = async () => {
    try { if (draft.id) await api.put(`/ems/context/${draft.id}`, draft); else await api.post('/ems/context', draft); setDraft(null); load(); }
    catch (e) { message.error(errOf(e, 'Could not save.')); }
  };
  if (!s) return <Card loading />;
  const edit = s.can_edit;
  const setSD = (k, v) => setS({ ...s, data: { ...s.data, [k]: v } });
  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <Card title="Scope and environmental policy (4.3, 5.2)">
        <Space direction="vertical" style={{ width: '100%' }}>
          <Text strong>Scope: sites, activities, products and services the system covers</Text>
          <Input.TextArea rows={3} disabled={!edit} value={s.data.scope_text || ''} onChange={(e) => setSD('scope_text', e.target.value)} aria-label="Scope" />
          <Text strong>Exclusions and why</Text>
          <Input.TextArea rows={2} disabled={!edit} value={s.data.exclusions || ''} onChange={(e) => setSD('exclusions', e.target.value)} />
          <Space wrap>
            <Input addonBefore="Policy document" disabled={!edit} value={s.data.policy_title || ''} onChange={(e) => setSD('policy_title', e.target.value)} style={{ width: 360 }} placeholder="e.g. Environmental policy rev 3" />
            <DatePicker disabled={!edit} placeholder="Policy approved on" value={s.data.policy_approved_on ? dayjs(s.data.policy_approved_on) : null} onChange={(v) => setSD('policy_approved_on', v ? v.format('YYYY-MM-DD') : null)} />
            <InputNumber addonBefore="Significant from score" min={2} max={25} disabled={!edit} value={s.data.threshold} onChange={(v) => setSD('threshold', v)} />
          </Space>
          <Text type="secondary" style={{ fontSize: 12 }}>Keep the policy itself in Document control; record here which version is approved. Aspects scoring at or above the threshold (severity x likelihood, 1-25), or tied to a legal requirement, are significant.</Text>
          {edit && <Button type="primary" onClick={saveScope}>Save scope and policy</Button>}
        </Space>
      </Card>
      <Card title="Context and interested parties (4.1, 4.2)" extra={edit && <Button icon={<PlusOutlined />} onClick={() => setDraft({ kind: 'external_issue', title: '' })}>Add</Button>}>
        <Table size="small" rowKey="id" pagination={false} dataSource={rows} locale={{ emptyText: 'Nothing yet: add internal and external issues and your interested parties' }}
          columns={[
            { title: 'Type', dataIndex: 'kind', width: 150, render: (k) => <Tag>{kinds[k] || k}</Tag> },
            { title: 'Issue or party', key: 't', render: (_, c) => <span><b>{c.title}</b>{c.detail ? <div><Text type="secondary">{c.detail}</Text></div> : null}</span> },
            { title: 'Needs and expectations', key: 'n', render: (_, c) => <span>{c.needs}{c.is_obligation ? <Tag color="purple" style={{ marginLeft: 6 }}>obligation</Tag> : null}</span> },
            { title: 'Risk or opportunity', dataIndex: 'risk_or_opportunity' },
            { title: 'Reviewed', dataIndex: 'reviewed_on', width: 110 },
            ...(edit ? [{ title: '', key: 'x', width: 70, render: (_, c) => <Button size="small" onClick={() => setDraft(c)}>Edit</Button> }] : [])]} />
      </Card>
      <Drawer open={!!draft} onClose={() => setDraft(null)} width={520} title={draft && draft.id ? 'Edit' : 'Add issue or interested party'} extra={<Button type="primary" onClick={save}>Save</Button>}>
        {draft && (
          <Space direction="vertical" style={{ width: '100%' }}>
            <Select value={draft.kind} onChange={(v) => setDraft({ ...draft, kind: v })} options={Object.entries(kinds).map(([k, l]) => ({ value: k, label: l }))} aria-label="Type" />
            <Input placeholder="Title" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} aria-label="Title" />
            <Input.TextArea rows={2} placeholder="Details" value={draft.detail || ''} onChange={(e) => setDraft({ ...draft, detail: e.target.value })} />
            {draft.kind === 'interested_party' && <Input.TextArea rows={2} placeholder="Their needs and expectations" value={draft.needs || ''} onChange={(e) => setDraft({ ...draft, needs: e.target.value })} />}
            {draft.kind === 'interested_party' && <Checkbox checked={!!draft.is_obligation} onChange={(e) => setDraft({ ...draft, is_obligation: e.target.checked })}>We adopted these needs as a compliance obligation</Checkbox>}
            <Input.TextArea rows={2} placeholder="Risk or opportunity it creates" value={draft.risk_or_opportunity || ''} onChange={(e) => setDraft({ ...draft, risk_or_opportunity: e.target.value })} />
          </Space>
        )}
      </Drawer>
    </Space>
  );
}

function Aspects() {
  const [d, setD] = useState(null);
  const [draft, setDraft] = useState(null);
  const load = useCallback(() => api.get('/ems/aspects').then((r) => setD(r.data)).catch(() => message.error('Could not load aspects.')), []);
  useEffect(() => { load(); }, [load]);
  const save = async () => {
    try { if (draft.id) await api.put(`/ems/aspects/${draft.id}`, draft); else await api.post('/ems/aspects', draft); setDraft(null); load(); }
    catch (e) { message.error(errOf(e, 'Could not save.')); }
  };
  if (!d) return <Card loading />;
  const sig = d.data.filter((a) => a.significant);
  return (
    <Card title={`Environmental aspects and impacts (6.1.2): ${d.data.length} listed, ${sig.length} significant`}
      extra={d.can_edit && <Button type="primary" icon={<PlusOutlined />} onClick={() => setDraft({ condition: 'normal', stage: 'production', severity: 3, likelihood: 3, legal_ids: [] })}>Add aspect</Button>}>
      <Paragraph type="secondary">For each activity, product or service: what it does to the environment (aspect), the change it causes (impact), in normal, abnormal and emergency conditions. Score severity and likelihood 1-5. An aspect is significant at a score of {d.threshold} or more, or when it is tied to a legal requirement.</Paragraph>
      <Table size="small" rowKey="id" pagination={{ pageSize: 25 }} dataSource={d.data} scroll={{ x: true }} locale={{ emptyText: 'No aspects yet' }}
        columns={[
          { title: 'Activity', key: 'a', render: (_, a) => <span><b>{a.activity}</b>{a.site ? <div><Text type="secondary">{a.site}</Text></div> : null}</span> },
          { title: 'Aspect', dataIndex: 'aspect' }, { title: 'Impact', dataIndex: 'impact' },
          { title: 'Condition', dataIndex: 'condition', render: (c) => (d.conditions[c] || c).split(' (')[0] },
          { title: 'S x L', key: 's', width: 80, render: (_, a) => `${a.severity} x ${a.likelihood} = ${a.score}` },
          { title: 'Significant', key: 'g', width: 120, render: (_, a) => (a.significant ? <Tag color="red">significant{a.legal ? ' · legal' : ''}</Tag> : <Tag>no</Tag>) },
          { title: 'Controls', dataIndex: 'controls', render: (c, a) => (c || (a.significant ? <Text type="danger">none recorded</Text> : '')) },
          ...(d.can_edit ? [{ title: '', key: 'x', width: 70, render: (_, a) => <Button size="small" onClick={() => setDraft(a)}>Edit</Button> }] : [])]} />
      <Drawer open={!!draft} onClose={() => setDraft(null)} width={600} title={draft && draft.id ? 'Edit aspect' : 'Add aspect'} extra={<Button type="primary" onClick={save}>Save</Button>}>
        {draft && (
          <Space direction="vertical" style={{ width: '100%' }}>
            <Input addonBefore="Site" value={draft.site || ''} onChange={(e) => setDraft({ ...draft, site: e.target.value })} />
            <Input addonBefore="Activity" placeholder="e.g. Fuel transfer at the jetty" value={draft.activity || ''} onChange={(e) => setDraft({ ...draft, activity: e.target.value })} aria-label="Activity" />
            <Input addonBefore="Aspect" placeholder="e.g. Diesel spill" value={draft.aspect || ''} onChange={(e) => setDraft({ ...draft, aspect: e.target.value })} aria-label="Aspect" />
            <Input addonBefore="Impact" placeholder="e.g. Soil and water pollution" value={draft.impact || ''} onChange={(e) => setDraft({ ...draft, impact: e.target.value })} aria-label="Impact" />
            <Space wrap>
              <Select style={{ width: 260 }} value={draft.condition} onChange={(v) => setDraft({ ...draft, condition: v })} options={Object.entries(d.conditions).map(([k, l]) => ({ value: k, label: l }))} />
              <Select style={{ width: 260 }} value={draft.stage} onChange={(v) => setDraft({ ...draft, stage: v })} options={Object.entries(d.stages).map(([k, l]) => ({ value: k, label: `Life cycle: ${l}` }))} />
            </Space>
            <Space wrap>
              <InputNumber addonBefore="Severity" min={1} max={5} value={draft.severity} onChange={(v) => setDraft({ ...draft, severity: v })} />
              <InputNumber addonBefore="Likelihood" min={1} max={5} value={draft.likelihood} onChange={(v) => setDraft({ ...draft, likelihood: v })} />
              <Text>Score {(draft.severity || 0) * (draft.likelihood || 0)}</Text>
            </Space>
            <Select mode="multiple" placeholder="Legal requirements it relates to (legal register)" value={draft.legal_ids || []} onChange={(v) => setDraft({ ...draft, legal_ids: v })}
              options={d.legal.map((o) => ({ value: o.id, label: `${o.title}${o.reference ? ` (${o.reference})` : ''}` }))} aria-label="Legal requirements" />
            <Space><Switch checked={!!draft.concern} onChange={(v) => setDraft({ ...draft, concern: v })} /><Text>Interested parties are concerned about it</Text></Space>
            <Input.TextArea rows={3} placeholder="Operational controls (procedures, equipment, checks)" value={draft.controls || ''} onChange={(e) => setDraft({ ...draft, controls: e.target.value })} />
            <Select allowClear placeholder="Owner" value={draft.owner_id || undefined} onChange={(v) => setDraft({ ...draft, owner_id: v || null })} options={d.people.map((p) => ({ value: p.id, label: p.name }))} />
          </Space>
        )}
      </Drawer>
    </Card>
  );
}

function Objectives() {
  const [d, setD] = useState(null);
  const [draft, setDraft] = useState(null);
  const [act, setAct] = useState({});
  const load = useCallback(() => api.get('/ems/objectives').then((r) => setD(r.data)).catch(() => message.error('Could not load objectives.')), []);
  useEffect(() => { load(); }, [load]);
  const save = async () => {
    try { if (draft.id) await api.put(`/ems/objectives/${draft.id}`, draft); else await api.post('/ems/objectives', draft); setDraft(null); load(); }
    catch (e) { message.error(errOf(e, 'Could not save.')); }
  };
  const addAction = async (o) => {
    try { await api.post(`/ems/objectives/${o.id}/actions`, { text: act[o.id] }); setAct({ ...act, [o.id]: '' }); load(); } catch (e) { message.error(errOf(e, 'Could not add.')); }
  };
  const tick = async (o, a) => { try { await api.post(`/ems/objectives/${o.id}/actions`, { action_id: a.id, done: !a.done }); load(); } catch (e) { message.error('Could not change.'); } };
  if (!d) return <Card loading />;
  return (
    <Card title="Environmental objectives (6.2)" extra={d.can_edit && <Button type="primary" icon={<PlusOutlined />} onClick={() => setDraft({})}>Add objective</Button>}>
      <List dataSource={d.data} locale={{ emptyText: 'No objectives yet' }} renderItem={(o) => (
        <List.Item key={o.id} actions={d.can_edit ? [<Button key="e" size="small" onClick={() => setDraft(o)}>Update</Button>] : []}>
          <div style={{ width: '100%' }}>
            <Space wrap><b>{o.title}</b><Tag color={OBJ[o.status][0]}>{OBJ[o.status][1]}</Tag><Text type="secondary">by {o.target_date}{o.owner ? ` · ${o.owner}` : ''}</Text></Space>
            <div><Text>{o.metric}: {o.baseline ?? '-'} → target {o.target}{o.unit ? ` ${o.unit}` : ''}, now {o.current ?? 'not measured yet'}</Text></div>
            {o.progress_pct != null && <Progress percent={o.progress_pct} size="small" style={{ maxWidth: 380 }} />}
            {o.actions.map((a) => <div key={a.id}><Checkbox checked={a.done} disabled={!d.can_edit} onChange={() => tick(o, a)}>{a.text}{a.due_date ? <Text type="secondary"> · due {a.due_date}</Text> : null}</Checkbox></div>)}
            {d.can_edit && <Space style={{ marginTop: 6 }}><Input size="small" placeholder="Add an action" value={act[o.id] || ''} onChange={(e) => setAct({ ...act, [o.id]: e.target.value })} style={{ width: 300 }} /><Button size="small" disabled={!act[o.id]} onClick={() => addAction(o)}>Add</Button></Space>}
          </div>
        </List.Item>
      )} />
      <Drawer open={!!draft} onClose={() => setDraft(null)} width={520} title={draft && draft.id ? 'Update objective' : 'Add objective'} extra={<Button type="primary" onClick={save}>Save</Button>}>
        {draft && (
          <Space direction="vertical" style={{ width: '100%' }}>
            <Input addonBefore="Objective" placeholder="e.g. Cut diesel use" value={draft.title || ''} onChange={(e) => setDraft({ ...draft, title: e.target.value })} aria-label="Objective" />
            <Input addonBefore="Measured as" placeholder="e.g. litres of diesel per month" value={draft.metric || ''} onChange={(e) => setDraft({ ...draft, metric: e.target.value })} aria-label="Metric" />
            <Input addonBefore="Unit" value={draft.unit || ''} onChange={(e) => setDraft({ ...draft, unit: e.target.value })} />
            <Space wrap>
              <InputNumber addonBefore="Baseline" value={draft.baseline} onChange={(v) => setDraft({ ...draft, baseline: v })} />
              <InputNumber addonBefore="Target" value={draft.target} onChange={(v) => setDraft({ ...draft, target: v })} aria-label="Target" />
              <InputNumber addonBefore="Now" value={draft.current} onChange={(v) => setDraft({ ...draft, current: v })} />
            </Space>
            <DatePicker placeholder="Target date" value={draft.target_date ? dayjs(draft.target_date) : null} onChange={(v) => setDraft({ ...draft, target_date: v ? v.format('YYYY-MM-DD') : null })} />
            <Select allowClear placeholder="Owner" value={draft.owner_id || undefined} onChange={(v) => setDraft({ ...draft, owner_id: v || null })} options={d.people.map((p) => ({ value: p.id, label: p.name }))} />
          </Space>
        )}
      </Drawer>
    </Card>
  );
}

function Audits() {
  const [d, setD] = useState(null);
  const [open, setOpen] = useState(null);
  const [title, setTitle] = useState('');
  const load = useCallback(() => api.get('/ems/audits').then((r) => setD(r.data)).catch(() => message.error('Could not load audits.')), []);
  useEffect(() => { load(); }, [load]);
  const add = async () => { try { const r = await api.post('/ems/audits', { title }); setTitle(''); load(); setOpen(r.data.data); } catch (e) { message.error(errOf(e, 'Could not add.')); } };
  const save = async (finish) => {
    try { const r = await api.put(`/ems/audits/${open.id}`, { checklist: open.checklist, summary: open.summary, auditor: open.auditor, finish, owner_id: open.owner_id }); setOpen(r.data.data); load(); if (finish) message.success('Audit finished; findings sent to CAPA'); }
    catch (e) { message.error(errOf(e, 'Could not save.')); }
  };
  if (!d) return <Card loading />;
  const setItem = (i, k, v) => setOpen({ ...open, checklist: open.checklist.map((it, j) => (j === i ? { ...it, [k]: v } : it)) });
  return (
    <Card title="Internal audits (9.2)">
      {d.can_edit && <Space style={{ marginBottom: 12 }}><Input placeholder="e.g. EMS internal audit 2027 Q1" value={title} onChange={(e) => setTitle(e.target.value)} style={{ width: 320 }} aria-label="Audit title" /><Button type="primary" disabled={!title} onClick={add}>Plan an audit</Button></Space>}
      <Table size="small" rowKey="id" pagination={false} dataSource={d.data} locale={{ emptyText: 'No internal audits yet' }}
        columns={[{ title: 'Audit', dataIndex: 'title' }, { title: 'Auditor', dataIndex: 'auditor' }, { title: 'State', key: 's', render: (_, a) => (a.status === 'done' ? <Tag color="green">done {a.done_on}</Tag> : <Tag>planned</Tag>) },
          { title: 'Findings', key: 'f', render: (_, a) => ['major', 'minor', 'ofi'].filter((k) => a.counts[k]).map((k) => <Tag key={k} color={RES_COLOR[k]}>{d.results[k]}: {a.counts[k]}</Tag>) },
          { title: '', key: 'x', render: (_, a) => <Button size="small" onClick={() => setOpen(a)}>{a.status === 'done' ? 'View' : 'Carry out'}</Button> }]} />
      <Drawer open={!!open} onClose={() => setOpen(null)} width={820} title={open ? open.title : ''}
        extra={open && open.status !== 'done' && d.can_edit && <Space><Button onClick={() => save(false)}>Save</Button><Button type="primary" onClick={() => save(true)}>Finish audit</Button></Space>}>
        {open && (
          <Space direction="vertical" style={{ width: '100%' }}>
            <Input addonBefore="Auditor (independent of the area)" disabled={open.status === 'done'} value={open.auditor || ''} onChange={(e) => setOpen({ ...open, auditor: e.target.value })} />
            {open.status !== 'done' && <Select allowClear placeholder="Who owns the corrective actions" style={{ width: 320 }} value={open.owner_id || undefined} onChange={(v) => setOpen({ ...open, owner_id: v })} options={d.people.map((p) => ({ value: p.id, label: p.name }))} />}
            <Table size="small" rowKey="clause" pagination={false} dataSource={open.checklist}
              columns={[{ title: 'Clause', dataIndex: 'clause', width: 70 }, { title: 'Question', dataIndex: 'question' },
                { title: 'Result', key: 'r', width: 190, render: (_, it, i) => (open.status === 'done' ? <Tag color={RES_COLOR[it.result]}>{d.results[it.result]}</Tag>
                  : <Select size="small" style={{ width: 180 }} value={it.result || undefined} placeholder="Choose" onChange={(v) => setItem(i, 'result', v)} options={Object.entries(d.results).map(([k, l]) => ({ value: k, label: l }))} aria-label={`Result ${it.clause}`} />) },
                { title: 'What was seen', key: 'n', render: (_, it, i) => (open.status === 'done' ? <span>{it.note}{it.capa_id ? <Tag style={{ marginLeft: 6 }}>CAPA #{it.capa_id}</Tag> : null}</span>
                  : <Input.TextArea size="small" rows={1} value={it.note} onChange={(e) => setItem(i, 'note', e.target.value)} />) }]} />
            <Input.TextArea rows={3} placeholder="Audit summary" disabled={open.status === 'done'} value={open.summary || ''} onChange={(e) => setOpen({ ...open, summary: e.target.value })} />
          </Space>
        )}
      </Drawer>
    </Card>
  );
}

function Reviews() {
  const [d, setD] = useState(null);
  const [inp, setInp] = useState(null);
  const [draft, setDraft] = useState(null);
  const load = useCallback(async () => {
    try { const [a, b] = await Promise.all([api.get('/ems/reviews'), api.get('/ems/reviews/inputs')]); setD(a.data); setInp(b.data.data); } catch (e) { message.error('Could not load reviews.'); }
  }, []);
  useEffect(() => { load(); }, [load]);
  const save = async () => {
    try { await api.post('/ems/reviews', { ...draft, decisions: (draft.decisions || []).filter((x) => x.text) }); setDraft(null); message.success('Management review recorded'); load(); }
    catch (e) { message.error(errOf(e, 'Could not save.')); }
  };
  if (!d || !inp) return <Card loading />;
  const c = inp.compliance;
  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <Card title={`Inputs for the next management review (since ${inp.since})`} extra={d.can_edit && <Button type="primary" onClick={() => setDraft({ attendees: '', notes: '', decisions: [{ text: '', raise_action: false }] })}>Record a review</Button>}>
        <Descriptions size="small" column={2} bordered>
          <Descriptions.Item label="Actions from the last review">{inp.previous_actions.length ? inp.previous_actions.map((a, i) => <div key={i}>{a.text}{a.status ? <Tag style={{ marginLeft: 6 }}>{a.status}</Tag> : null}</div>) : 'None'}</Descriptions.Item>
          <Descriptions.Item label="Changes in context and parties">{inp.context_changes}</Descriptions.Item>
          <Descriptions.Item label="Significant aspects">{inp.significant_aspects} of {inp.aspects}</Descriptions.Item>
          <Descriptions.Item label="Compliance obligations">{c.compliant} compliant, {c.partial} partly, {c.non_compliant} not, {c.not_assessed} not assessed, {c.overdue} overdue</Descriptions.Item>
          <Descriptions.Item label="Objectives">{inp.objectives.length ? inp.objectives.map((o, i) => <div key={i}>{o.title}: <Tag color={OBJ[o.status][0]}>{OBJ[o.status][1]}</Tag></div>) : 'None'}</Descriptions.Item>
          <Descriptions.Item label="Internal audits">{inp.audits.done} done; findings: {Object.entries(inp.audits.findings).map(([k, v]) => `${k} ${v}`).join(', ') || 'none'}</Descriptions.Item>
          <Descriptions.Item label="Corrective actions">{inp.open_capa ?? '-'} open, {inp.overdue_capa ?? '-'} overdue</Descriptions.Item>
          <Descriptions.Item label="Monitoring exceedances">{inp.exceedances ?? '-'}</Descriptions.Item>
          <Descriptions.Item label="Complaints">{inp.complaints ?? '-'}</Descriptions.Item>
          <Descriptions.Item label="Environmental incidents">{inp.env_incidents ?? '-'}</Descriptions.Item>
        </Descriptions>
      </Card>
      <Card title="Past management reviews (9.3)">
        <List dataSource={d.data} locale={{ emptyText: 'No management review yet' }} renderItem={(r) => (
          <List.Item key={r.id}><div><b>{r.held_on}</b> · {r.attendees}{r.notes ? <div><Text type="secondary">{r.notes}</Text></div> : null}
            {r.decisions.map((x, i) => <div key={i}>• {x.text}{x.capa_id ? <Tag style={{ marginLeft: 6 }}>CAPA #{x.capa_id}</Tag> : null}</div>)}</div></List.Item>
        )} />
      </Card>
      <Drawer open={!!draft} onClose={() => setDraft(null)} width={600} title="Record a management review" extra={<Button type="primary" onClick={save}>Save</Button>}>
        {draft && (
          <Space direction="vertical" style={{ width: '100%' }}>
            <DatePicker placeholder="Meeting date" value={draft.held_on ? dayjs(draft.held_on) : null} onChange={(v) => setDraft({ ...draft, held_on: v ? v.format('YYYY-MM-DD') : null })} />
            <Input addonBefore="Attended" placeholder="Top management and others" value={draft.attendees} onChange={(e) => setDraft({ ...draft, attendees: e.target.value })} aria-label="Attendees" />
            <Input.TextArea rows={3} placeholder="Conclusions: is the system suitable, adequate and effective?" value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} />
            <Title level={5}>Decisions and actions</Title>
            {draft.decisions.map((x, i) => (
              <Space key={i} wrap>
                <Input style={{ width: 340 }} placeholder="Decision" value={x.text} onChange={(e) => setDraft({ ...draft, decisions: draft.decisions.map((y, j) => (j === i ? { ...y, text: e.target.value } : y)) })} />
                <Checkbox checked={x.raise_action} onChange={(e) => setDraft({ ...draft, decisions: draft.decisions.map((y, j) => (j === i ? { ...y, raise_action: e.target.checked } : y)) })}>Track as CAPA</Checkbox>
                {x.raise_action && <Select style={{ width: 180 }} placeholder="Owner" value={x.owner_id} onChange={(v) => setDraft({ ...draft, decisions: draft.decisions.map((y, j) => (j === i ? { ...y, owner_id: v } : y)) })} options={d.people.map((p) => ({ value: p.id, label: p.name }))} />}
              </Space>
            ))}
            <Button size="small" onClick={() => setDraft({ ...draft, decisions: [...draft.decisions, { text: '', raise_action: false }] })}>Add a decision</Button>
            <Alert type="info" showIcon message="The inputs shown on the page are saved with the review as they are today." />
          </Space>
        )}
      </Drawer>
    </Space>
  );
}

export default function IsoEms({ section = 'ems-readiness', onSection }) {
  const history = useHistory();
  const go = (link) => {
    const map = { context: 'ems-context', scope: 'ems-context', aspects: 'ems-aspects', objectives: 'ems-objectives', audits: 'ems-audits', reviews: 'ems-reviews' };
    if (map[link]) { if (onSection) onSection(map[link]); } else history.push(link);
  };
  if (section === 'ems-context') return <ContextScope />;
  if (section === 'ems-aspects') return <Aspects />;
  if (section === 'ems-objectives') return <Objectives />;
  if (section === 'ems-audits') return <Audits />;
  if (section === 'ems-reviews') return <Reviews />;
  return <Readiness go={go} />;
}
