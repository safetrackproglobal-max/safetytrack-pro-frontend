// First aid: get help now (alerts first aiders, shows who is on site with phone numbers and the hospital), cover per
// site (HSE L74 / OSHA 1910.151), first aiders from the competence matrix, kits and AEDs from the equipment register,
// the private treatment log, posters, and quick first aid guides. Data: /api/first-aid* (app.py FIRST AID).
import React, { useCallback, useEffect, useState } from 'react';
import { useHistory, useLocation } from 'react-router-dom';
import {
  Alert, Button, Card, Checkbox, Col, Collapse, Empty, Form, Input, InputNumber, List, Modal, Row, Select, Skeleton, Space, Statistic, Table, Tabs, Tag, Typography, message,
} from 'antd';
import { AlertOutlined, FilePdfOutlined, HeartOutlined, MedicineBoxOutlined, PhoneOutlined, PlusOutlined, ToolOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { apiDownload, apiGet, apiPost, apiPut } from '../services/api';
import { needParts } from '../services/replyShape';

const { Title, Text, Paragraph } = Typography;
const err = (e) => e?.data?.error || e?.response?.data?.error || e?.message || 'Something went wrong';
const card = { borderRadius: 12, marginBottom: 12 };
const tel = (n) => (n ? `tel:${String(n).replace(/[^0-9+]/g, '')}` : undefined);

// Quick guides. Summarised from the IFRC International First Aid, Resuscitation and Education Guidelines (2020) and the
// European Resuscitation Council Guidelines (2021). They support, and do not replace, first aid training.
const GUIDES = [
  { key: 'drsabcd', title: 'First: is it safe? (Danger, Response, Send for help)', urgent: true, steps: [
    'Danger: make the area safe for you, bystanders and the casualty (stop machines, isolate power, keep away from traffic).',
    'Response: talk to them and tap their shoulders. No response = call the emergency number now and send someone for the AED.',
    'Airway: tilt the head back and lift the chin. Breathing: look, listen and feel for up to 10 seconds.',
    'Not breathing normally (or only gasping): start CPR. Breathing: recovery position and keep checking.'] },
  { key: 'cpr', title: 'Not breathing normally: CPR and AED', urgent: true, steps: [
    'Call the emergency number (speaker on) and get the AED.',
    'Push hard and fast in the centre of the chest: 5-6 cm deep, 100-120 a minute, let the chest come back up fully.',
    'If trained and willing: 30 compressions then 2 rescue breaths. If not: keep doing compressions only.',
    'Switch the AED on as soon as it arrives and follow its voice. Keep compressions going except when it tells you to stand clear.',
    'Do not stop until professional help takes over, the person starts breathing normally, or you are exhausted. Swap every 2 minutes if you can.'] },
  { key: 'bleeding', title: 'Severe bleeding', urgent: true, steps: [
    'Wear gloves if you can. Press firmly and directly on the wound with a dressing or clean cloth; keep pressing.',
    'Do not pull out an object stuck in the wound: press around it.',
    'Life-threatening bleeding from an arm or leg that pressure does not stop: apply a tourniquet if you are trained, 5-7 cm above the wound, tight until the bleeding stops; note the time.',
    'Call the emergency number. Lay the person down and keep them warm (shock).'] },
  { key: 'choking', title: 'Choking (adult)', urgent: true, steps: [
    'If they can cough, tell them to keep coughing.',
    'If the cough is not working: up to 5 firm back blows between the shoulder blades, leaning them forward.',
    'Then up to 5 abdominal thrusts (stand behind, fist above the navel, pull sharply in and up). Repeat back blows and thrusts.',
    'If they become unresponsive: call the emergency number and start CPR.'] },
  { key: 'electric', title: 'Electric shock', urgent: true, steps: [
    'Do not touch the person until the power is off. Isolate at the switch or isolator.',
    'High voltage (overhead lines, substations): stay well away, keep others back and call the network owner and the emergency number.',
    'Once safe: check breathing and start CPR / AED if needed. Cool any burns with running water.',
    'Everyone who had an electric shock should be checked by a doctor, even if they feel fine.'] },
  { key: 'burns', title: 'Burns and scalds', steps: [
    'Cool the burn under cool running water for at least 20 minutes.',
    'Remove rings, watches and clothing near the burn unless stuck to it.',
    'Cover loosely with cling film or a clean non-fluffy dressing. No creams, butter or ice.',
    'Get medical help for burns larger than the casualty\'s hand, on the face, hands, feet or groin, deep burns, chemical and electrical burns.'] },
  { key: 'chemical', title: 'Chemical on skin or in the eyes', steps: [
    'Protect yourself first (gloves, eye protection). Brush off dry powder, then rinse.',
    'Skin: remove contaminated clothing and rinse with plenty of running water for at least 15-20 minutes.',
    'Eyes: rinse at the eyewash or with clean water for at least 15 minutes, holding the eyelids open; remove contact lenses if easy.',
    'Bring the safety data sheet (SDS) and call the emergency number or poison centre.'] },
  { key: 'eye', title: 'Eye injury (dust, object, blow)', steps: [
    'Do not rub. Rinse with clean water or eyewash to wash out loose dust.',
    'Do not try to remove anything stuck in the eye. Cover the eye with a pad and keep the person still.',
    'Get medical help for anything stuck, cuts, chemicals, or changes in vision.'] },
  { key: 'heat', title: 'Heat stroke and heat exhaustion', urgent: true, steps: [
    'Heat stroke (hot skin, confusion, collapse, may stop sweating) is an emergency: call the emergency number.',
    'Move them to shade, remove extra clothing and cool fast: soak with cool water and fan, cold packs on neck, armpits and groin, or cold-water immersion if available.',
    'Heat exhaustion (sweaty, tired, headache, dizzy): rest in the cool, give water or an oral rehydration drink, and watch them; get help if not better in 30 minutes.'] },
  { key: 'fracture', title: 'Broken bones and suspected spine injury', steps: [
    'Support the injured part in the position you find it. Do not try to straighten it.',
    'Suspected neck or back injury (fall, crush, head injury): keep the head and neck still and do not move them unless they are in danger.',
    'Call the emergency number for open fractures, large bones, or suspected spine injury. Treat bleeding and keep them warm.'] },
  { key: 'head', title: 'Head injury', steps: [
    'Rest and watch them. Apply a cold compress to the bump.',
    'Call the emergency number if they were knocked out even briefly, are confused, drowsy, vomiting, have a seizure, clear fluid from the nose or ears, or unequal pupils.',
    'Assume a neck injury after a serious blow to the head.'] },
  { key: 'harness', title: 'Person hanging in a harness', urgent: true, steps: [
    'Start the rescue plan at once: a person hanging still in a harness can lose consciousness within minutes.',
    'Encourage them to move their legs or stand in foot loops while they wait.',
    'Once down, treat them like any casualty: lay them flat, check breathing and start CPR if needed. (Older advice to keep them sitting up is no longer recommended.)',
    'Everyone rescued after hanging in a harness should be checked by a doctor.'] },
  { key: 'crush', title: 'Crush injury', steps: [
    'Make the scene safe, call the emergency number, and free the person as quickly as it can be done safely.',
    'Control bleeding, support fractures, keep them warm and still, and watch their breathing.',
    'Tell the ambulance crew how long they were trapped.'] },
  { key: 'seizure', title: 'Seizure', steps: [
    'Protect them from injury: move hazards away, cushion the head. Do not restrain them or put anything in the mouth.',
    'Time the seizure. Call the emergency number if it lasts more than 5 minutes, repeats, it is their first, or they are injured.',
    'Afterwards: recovery position and stay with them.'] },
  { key: 'snake', title: 'Snake bite', steps: [
    'Keep the person calm and still; keep the bitten limb still and at about heart level.',
    'Remove rings, watches and tight clothing near the bite.',
    'Do not cut, suck, apply a tourniquet, or put ice on the bite. Get to hospital urgently; note the time and a description of the snake (do not try to catch it).'] },
  { key: 'shock', title: 'Shock (pale, cold, clammy, fast weak pulse)', steps: [
    'Call the emergency number and treat the cause (for example bleeding).',
    'Lay them down; raise the legs if this does not hurt them. Keep them warm.',
    'Nothing to eat or drink. Reassure them and keep checking breathing.'] },
];

const HelpNow = ({ d, onDone }) => {
  const [open, setOpen] = useState(false);
  const [res, setRes] = useState(null);
  const [f] = Form.useForm();
  const send = async () => {
    const v = await f.validateFields();
    try { const r = await apiPost('/first-aid/request', v); setRes(r.data); setOpen(false); onDone(); } catch (x) { message.error(err(x)); }
  };
  const siteNums = d.sites.filter((s) => s.emergency_number);
  return (
    <Card style={{ ...card, borderColor: '#ffccc7' }} data-testid="help-now">
      <Row gutter={16} align="middle">
        <Col xs={24} md={10}>
          <Button danger type="primary" size="large" icon={<AlertOutlined />} style={{ height: 64, fontSize: 20, width: '100%' }} onClick={() => { f.resetFields(); setOpen(true); }}>I need a first aider</Button>
          <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 6 }}>Alerts every first aider and supervisor. For anything life-threatening, call the emergency number first.</Paragraph>
        </Col>
        <Col xs={24} md={14}>
          <Space wrap>{siteNums.map((s) => <Button key={s.id} size="large" danger icon={<PhoneOutlined />} href={tel(s.emergency_number)}>{s.name}: emergency {s.emergency_number}</Button>)}</Space>
          <div style={{ marginTop: 8 }}><Text strong>First aiders on site now: </Text>
            {d.on_site_now.length ? d.on_site_now.map((a) => <Tag key={a.name} color="green" style={{ marginBottom: 4 }}>{a.name}{a.phone && <a href={tel(a.phone)} style={{ marginLeft: 6 }}><PhoneOutlined /> {a.phone}</a>}</Tag>)
              : <Text type="danger">none signed in</Text>}</div>
        </Col>
      </Row>
      {res && <Alert style={{ marginTop: 12 }} type="success" showIcon closable onClose={() => setRes(null)} message={`Help is on the way: ${res.notified} people alerted`}
        description={<div>{res.site?.hospital_name && <div>Nearest hospital: <b>{res.site.hospital_name}</b> {res.site.hospital_phone && <a href={tel(res.site.hospital_phone)}>{res.site.hospital_phone}</a>}{res.site.travel_minutes != null && ` · about ${res.site.travel_minutes} min`}</div>}
          {res.on_site_now.length > 0 && <div>Call a first aider: {res.on_site_now.map((a) => <a key={a.name} href={tel(a.phone)} style={{ marginRight: 10 }}>{a.name} {a.phone}</a>)}</div>}</div>} />}
      {d.open_requests.length > 0 && <Alert style={{ marginTop: 12 }} type="error" showIcon message="Open first aid requests"
        description={<List size="small" dataSource={d.open_requests} renderItem={(r) => (
          <List.Item actions={[<Button key="r" size="small" onClick={async () => { await apiPost(`/first-aid/request/${r.id}/resolve`, {}); onDone(); }}>Dealt with</Button>]}>
            {dayjs(r.at).format('HH:mm')} · {r.where}{r.site ? ` (${r.site})` : ''}{r.what ? `: ${r.what}` : ''} · asked by {r.by}</List.Item>)} />} />}
      <Modal open={open} title="Ask for a first aider" onCancel={() => setOpen(false)} onOk={send} okText="Send alert" okButtonProps={{ danger: true }} destroyOnClose>
        <Form form={f} layout="vertical">
          <Form.Item name="where" label="Where is the casualty?" rules={[{ required: true, min: 2 }]}><Input autoFocus placeholder="e.g. Level 3 stair core, workshop bay 2" /></Form.Item>
          {d.sites.length > 0 && <Form.Item name="site" label="Site"><Select allowClear options={d.sites.map((s) => ({ value: s.name, label: s.name }))} /></Form.Item>}
          <Form.Item name="what" label="What happened (short)"><Input placeholder="e.g. cut hand, bleeding" maxLength={300} /></Form.Item>
        </Form>
      </Modal>
    </Card>
  );
};

const Cover = ({ d, reload }) => {
  const [edit, setEdit] = useState(null);
  const [f] = Form.useForm();
  const history = useHistory();
  const save = async () => {
    const v = await f.validateFields();
    try { if (edit.id) await apiPut(`/first-aid/sites/${edit.id}`, v); else await apiPost('/first-aid/sites', v); setEdit(null); reload(); } catch (x) { message.error(err(x)); }
  };
  return (
    <>
      <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
        <Col xs={12} md={6}><Card size="small" style={{ borderRadius: 10 }}><Statistic title="Trained first aiders" value={d.stats.valid} /></Card></Col>
        <Col xs={12} md={6}><Card size="small" style={{ borderRadius: 10 }}><Statistic title="Needed (all sites, all shifts)" value={d.stats.needed_total} valueStyle={{ color: d.stats.valid < d.stats.needed_total ? '#cf1322' : undefined }} /></Card></Col>
        <Col xs={12} md={6}><Card size="small" style={{ borderRadius: 10 }}><Statistic title="On site now" value={d.stats.on_site_now} /></Card></Col>
        <Col xs={12} md={6}><Card size="small" style={{ borderRadius: 10 }}><Statistic title="Certificates expiring / expired" value={`${d.stats.expiring} / ${d.stats.expired}`} /></Card></Col>
      </Row>
      <Card style={card} title="Sites: first aid needs and emergency information" extra={d.can_manage && <Button type="primary" icon={<PlusOutlined />} onClick={() => { f.resetFields(); f.setFieldsValue({ hazard: 'higher', shifts: 1 }); setEdit({}); }}>Add site</Button>}>
        <List dataSource={d.sites} locale={{ emptyText: 'Add your sites to see how many first aiders each needs' }} renderItem={(s) => (
          <List.Item actions={[d.can_manage && <Button key="e" size="small" onClick={() => { f.setFieldsValue(s); setEdit(s); }}>Edit</Button>,
            <Button key="p" size="small" icon={<FilePdfOutlined />} onClick={() => apiDownload(`/first-aid/sites/${s.id}/poster.pdf`, `first-aid-poster-${s.name}.pdf`).catch((x) => message.error(err(x)))}>Poster</Button>].filter(Boolean)}>
            <List.Item.Meta title={<Space wrap>{s.name}<Tag>{s.hazard === 'low' ? 'lower hazard' : 'higher hazard'}</Tag><Text type="secondary">{s.headcount} people per shift, {s.shifts} shift(s)</Text></Space>}
              description={<div style={{ fontSize: 13 }}>
                <div><b>Need: {s.need.first_aiders_per_shift ? `${s.need.first_aiders_per_shift} first aider(s) (${s.need.level}) per shift, ${s.need.total_first_aiders} in total` : `${s.need.appointed_persons_per_shift} appointed person per shift`}</b>.
                  {' '}<Text type="secondary">{s.need.rule}</Text></div>
                {s.need.osha_text && <div><Text type="warning">{s.need.osha_text}</Text></div>}
                <div>Hospital: {s.hospital_name || <Text type="secondary">not set</Text>}{s.travel_minutes != null && ` · ${s.travel_minutes} min`}{s.hospital_phone && <> · <a href={tel(s.hospital_phone)}>{s.hospital_phone}</a></>}
                  {' '}· Emergency: {s.emergency_number || <Text type="secondary">not set</Text>}</div>
                <div>Kits: {s.kit_locations || '-'} · AED: {s.aed_locations || <Text type="warning">none recorded</Text>}</div></div>} />
          </List.Item>)} />
        <Paragraph type="secondary" style={{ fontSize: 12 }}>{d.sources}</Paragraph>
      </Card>
      <Card style={card} title="First aiders" extra={<Button onClick={() => history.push('/competence')}>Add certificates in Competence</Button>}>
        <Table size="small" rowKey={(a) => a.key || a.name} dataSource={d.first_aiders} pagination={{ pageSize: 15, hideOnSinglePage: true }} locale={{ emptyText: 'Record first aid certificates in the competence matrix (First aid at work)' }}
          columns={[{ title: 'Name', dataIndex: 'name' }, { title: '', dataIndex: 'kind', render: (k) => <Tag>{k}</Tag> },
            { title: 'Phone', dataIndex: 'phone', render: (p) => (p ? <a href={tel(p)}>{p}</a> : '-') },
            { title: 'Certificate', render: (_, a) => <Tag color={a.state === 'valid' ? 'green' : a.state === 'expiring' ? 'gold' : 'red'}>{a.state}{a.expires_on ? ` · ${a.expires_on}` : ''}</Tag> }]} />
      </Card>
      <Modal open={!!edit} width={680} title={edit?.id ? `Edit ${edit.name}` : 'Add site'} onCancel={() => setEdit(null)} onOk={save} okText="Save" destroyOnClose>
        <Form form={f} layout="vertical">
          <Row gutter={12}>
            <Col span={12}><Form.Item name="name" label="Site" rules={[{ required: true, min: 2 }]}><Input /></Form.Item></Col>
            <Col span={12}><Form.Item name="hazard" label="Hazard level"><Select options={Object.entries(d.hazards).map(([k, v]) => ({ value: k, label: v }))} /></Form.Item></Col>
            <Col span={12}><Form.Item name="headcount" label="Most people on site in one shift" rules={[{ required: true }]}><InputNumber min={0} style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={12}><Form.Item name="shifts" label="Shifts a day"><InputNumber min={1} max={4} style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={12}><Form.Item name="hospital_name" label="Nearest hospital / clinic"><Input /></Form.Item></Col>
            <Col span={12}><Form.Item name="travel_minutes" label="Travel time by road (minutes)"><InputNumber min={0} max={600} style={{ width: '100%' }} /></Form.Item></Col>
            <Col span={24}><Form.Item name="hospital_address" label="Hospital address"><Input /></Form.Item></Col>
            <Col span={12}><Form.Item name="hospital_phone" label="Hospital phone"><Input /></Form.Item></Col>
            <Col span={12}><Form.Item name="emergency_number" label="Emergency number (ambulance)"><Input placeholder="e.g. 112, 193, 911" /></Form.Item></Col>
            <Col span={12}><Form.Item name="kit_locations" label="First aid kit locations"><Input.TextArea rows={2} /></Form.Item></Col>
            <Col span={12}><Form.Item name="aed_locations" label="AED locations"><Input.TextArea rows={2} /></Form.Item></Col>
          </Row>
        </Form>
      </Modal>
    </>
  );
};

const Kits = ({ d }) => {
  const history = useHistory();
  const LV = { green: 'green', amber: 'gold', red: 'red' };
  return (
    <Card style={card} title="First aid kits, AEDs and eyewash" extra={<Button icon={<ToolOutlined />} onClick={() => history.push('/inspections?tab=equipment')}>Add or check in the equipment register</Button>}>
      <Table size="small" rowKey="id" dataSource={d.kits} pagination={false} locale={{ emptyText: <Empty description='Add kits ("First aid kit"), AEDs ("AED (defibrillator)") and eyewash stations in the equipment register: each gets a monthly check and a QR tag.' /> }}
        columns={[{ title: 'Tag', dataIndex: 'tag_no' }, { title: 'Item', dataIndex: 'name' }, { title: 'Type', dataIndex: 'category_name' }, { title: 'Where', dataIndex: 'location' },
          { title: 'Status', render: (_, k) => <Tag color={LV[k.state_level] || 'default'}>{k.state_label}</Tag> }, { title: 'Next check', dataIndex: 'next_due' }]} />
      <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 8 }}>Kit check: contents complete and in date, gloves, face shield, foil blanket. AED check: ready indicator, pads and battery in date, spare pads, rescue kit.</Paragraph>
    </Card>
  );
};

const Treatments = ({ d }) => {
  const [t, setT] = useState(null);
  const [open, setOpen] = useState(false);
  const [f] = Form.useForm();
  const load = useCallback(() => apiGet('/first-aid/treatments').then((r) => setT(r.data)).catch((x) => setT({ error: err(x) })), []);
  useEffect(() => { load(); }, [load]);
  const save = async () => {
    const v = await f.validateFields();
    try { const r = await apiPost('/first-aid/treatments', v); setOpen(false); load(); if (r.data.check_recordable) message.warning('This may be more than first aid: a supervisor should check if it is a recordable injury.'); } catch (x) { message.error(err(x)); }
  };
  const raise = async (row) => { try { const r = await apiPost(`/first-aid/treatments/${row.id}/incident`, {}); message.success(`Incident ${r.data.number} raised`); load(); } catch (x) { message.error(err(x)); } };
  if (!t) return <Skeleton active />;
  if (t.error) return <Alert type="info" showIcon message={t.error} />;
  return (
    <Card style={card} title="First aid treatment log" extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => { f.resetFields(); f.setFieldsValue({ outcome: 'back_to_work', treatments: [] }); setOpen(true); }}>Log treatment</Button>}>
      <Space wrap style={{ marginBottom: 8 }}><Tag>{t.stats.this_year} treatments this year</Tag>{t.stats.check_recordable > 0 && <Tag color="red">{t.stats.check_recordable} to check: may be recordable</Tag>}
        {Object.entries(t.stats.by_injury).map(([k, n]) => <Tag key={k}>{d.injuries[k]}: {n}</Tag>)}</Space>
      <Table size="small" rowKey="id" dataSource={t.treatments} pagination={{ pageSize: 15, hideOnSinglePage: true }} scroll={{ x: 820 }}
        columns={[
          { title: 'When', dataIndex: 'at', width: 120, render: (v) => dayjs(v).format('D MMM HH:mm') },
          { title: 'Person', dataIndex: 'patient' },
          { title: 'Injury', render: (_, r) => `${r.injury_text}${r.body_part ? ` (${r.body_part})` : ''}` },
          { title: 'Treatment', render: (_, r) => <Text style={{ fontSize: 12 }}>{r.treatments_text.join('; ')}</Text> },
          { title: 'Outcome', dataIndex: 'outcome_text' },
          { title: '', render: (_, r) => (r.incident_id ? <Tag color="blue">incident raised</Tag> : r.check_recordable ? <Space><Tag color="red">check if recordable</Tag>{d.can_manage && <Button size="small" onClick={() => raise(r)}>Raise incident</Button>}</Space> : <Tag color="green">first aid only</Tag>) },
        ]} />
      <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 8 }}>Private: only first aiders and supervisors see this log. Treatments on the OSHA first-aid list (29 CFR 1904.7(b)(5)(ii)) are first aid; anything else, or a referral to a doctor or hospital, may make it a recordable injury.</Paragraph>
      <Modal open={open} width={720} title="Log a first aid treatment" onCancel={() => setOpen(false)} onOk={save} okText="Save" destroyOnClose>
        <Form form={f} layout="vertical">
          <Row gutter={12}>
            <Col span={12}><Form.Item name="patient" label="Person treated" rules={[{ required: true, min: 2 }]}><Input /></Form.Item></Col>
            <Col span={12}><Form.Item name="site" label="Site"><Select allowClear options={d.sites.map((s) => ({ value: s.name, label: s.name }))} /></Form.Item></Col>
            <Col span={12}><Form.Item name="injury" label="Injury" rules={[{ required: true }]}><Select options={Object.entries(d.injuries).map(([k, v]) => ({ value: k, label: v }))} /></Form.Item></Col>
            <Col span={12}><Form.Item name="body_part" label="Part of the body"><Input /></Form.Item></Col>
          </Row>
          <Form.Item name="what_happened" label="What happened" rules={[{ required: true, min: 5 }]}><Input.TextArea rows={2} /></Form.Item>
          <Form.Item name="treatments" label="Treatment given (first aid list)" rules={[{ required: true }]}>
            <Checkbox.Group style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4 }} options={[...Object.entries(d.first_aid_list).map(([k, v]) => ({ value: k, label: v })),
              ...Object.entries(d.other_treatments).map(([k, v]) => ({ value: k, label: <Text type="warning">{v}</Text> }))]} />
          </Form.Item>
          <Form.Item noStyle shouldUpdate>{({ getFieldValue }) => (getFieldValue('treatments') || []).includes('other') && <Form.Item name="other_text" label="Other treatment" rules={[{ required: true }]}><Input /></Form.Item>}</Form.Item>
          <Form.Item name="outcome" label="What happened next"><Select options={Object.entries(d.outcomes).map(([k, v]) => ({ value: k, label: v }))} /></Form.Item>
        </Form>
      </Modal>
    </Card>
  );
};

const Guides = () => (
  <Card style={card} title="Quick first aid guides" data-testid="guides">
    <Alert style={{ marginBottom: 10 }} type="warning" showIcon message="In an emergency, call the emergency number first. These guides support first aid training; they do not replace it." />
    <Collapse accordion items={GUIDES.map((g) => ({ key: g.key, label: <Space>{g.urgent && <Tag color="red">urgent</Tag>}<Text strong>{g.title}</Text></Space>,
      children: <ol style={{ paddingLeft: 18, margin: 0 }}>{g.steps.map((s) => <li key={s} style={{ marginBottom: 6 }}>{s}</li>)}</ol> }))} />
    <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 8 }}>Summarised from the IFRC International First Aid, Resuscitation and Education Guidelines (2020) and the European Resuscitation Council Guidelines (2021).</Paragraph>
  </Card>
);

export default function FirstAidPage() {
  const history = useHistory();
  const loc = useLocation();
  const tab = new URLSearchParams(loc.search).get('tab') || 'help';
  const [d, setD] = useState(null);
  const [offline, setOffline] = useState(false);
  const load = useCallback(() => apiGet('/first-aid').then((r) => {
    needParts(r.data, 'sites', 'first_aiders', 'stats', 'kits', 'open_requests');
    setD(r.data); setOffline(false);
    // keep the emergency information on this phone for use without signal (no treatment data is stored)
    try { localStorage.setItem('fa:last', JSON.stringify({ at: new Date().toISOString(), sites: r.data.sites, first_aiders: r.data.first_aiders.filter((a) => a.state !== 'expired').map((a) => ({ name: a.name, phone: a.phone, kind: a.kind, state: a.state })), on_site_now: [] })); } catch (x) { /* storage full */ }
  }).catch((x) => {
    let cached = null;
    try { cached = JSON.parse(localStorage.getItem('fa:last') || 'null'); } catch (y) { cached = null; }
    if (cached) { setOffline(cached.at); setD({ ...cached, stats: { valid: 0, expiring: 0, expired: 0, on_site_now: 0, needed_total: 0 }, kits: [], open_requests: [], can_manage: false, can_log: false, hazards: {}, cachedOnly: true }); } else setD({ error: err(x) });
  }), []);
  useEffect(() => { load(); }, [load]);
  if (!d) return <div style={{ padding: 16 }}><Skeleton active /></div>;
  if (d.error) return <div style={{ padding: 16 }}><Alert type="warning" showIcon message={`${d.error} The first aid guides below still work without signal.`} /><Guides /></div>;
  if (d.cachedOnly) {
    return (
      <div style={{ padding: 16, maxWidth: 1300, margin: '0 auto' }} data-testid="fa-offline">
        <Alert style={{ marginBottom: 12 }} type="warning" showIcon message={`No connection: showing the information saved on this phone on ${dayjs(offline).format('D MMM HH:mm')}.`} description="Call the emergency number directly if needed." />
        <Card style={card} title="Emergency numbers and hospitals">
          {d.sites.map((s) => <div key={s.id} style={{ marginBottom: 8 }}><Text strong>{s.name}</Text>: {s.emergency_number && <Button danger icon={<PhoneOutlined />} href={tel(s.emergency_number)}>Emergency {s.emergency_number}</Button>}
            {s.hospital_name && <span> · {s.hospital_name} {s.hospital_phone && <a href={tel(s.hospital_phone)}>{s.hospital_phone}</a>}</span>}</div>)}
          <div><Text strong>First aiders: </Text>{d.first_aiders.map((a) => <Tag key={a.name}>{a.name}{a.phone && <a href={tel(a.phone)} style={{ marginLeft: 6 }}>{a.phone}</a>}</Tag>)}</div>
        </Card>
        <Guides />
      </div>
    );
  }
  const items = [
    { key: 'help', label: <span><AlertOutlined /> Get help</span>, children: <><HelpNow d={d} onDone={load} /><Guides /></> },
    { key: 'cover', label: <span><HeartOutlined /> Cover and sites</span>, children: <Cover d={d} reload={load} /> },
    { key: 'kits', label: <span><MedicineBoxOutlined /> Kits and AEDs</span>, children: <Kits d={d} /> },
    ...(d.can_log ? [{ key: 'log', label: <span><MedicineBoxOutlined /> Treatment log</span>, children: <Treatments d={d} /> }] : []),
  ];
  return (
    <div style={{ padding: 16, maxWidth: 1300, margin: '0 auto' }}>
      <div style={{ borderLeft: '6px solid #0a7a32', paddingLeft: 12, marginBottom: 12 }}>
        <Title level={2} style={{ margin: 0 }}><HeartOutlined /> First aid</Title>
        <Text type="secondary">Get a first aider fast, keep enough trained people and kit on every site, and record what was done.</Text>
      </div>
      <Tabs activeKey={items.some((i) => i.key === tab) ? tab : 'help'} onChange={(k) => history.replace({ search: k === 'help' ? '' : `?tab=${k}` })} items={items} />
    </div>
  );
}
