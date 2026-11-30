// Safety culture surveys: anonymous QR / link survey, results by dimension (hidden below the minimum group size),
// weakest dimensions first with a suggested action that can be raised as a CAPA. Data: /api/culture-surveys*.
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Card, Col, Empty, Form, Input, InputNumber, List, Modal, Popconfirm, Progress, QRCode, Row, Select, Skeleton, Space, Statistic, Tag, Typography, message } from 'antd';
import { CopyOutlined, PlusOutlined, TeamOutlined } from '@ant-design/icons';
import { apiDelete, apiGet, apiPost, apiPut } from '../../services/api';
import { errText, fmt, OwnerDue, ownerDuePayload, PageHead, page } from './common';

const { Text, Paragraph, Title } = Typography;
const LEVEL = { strong: ['green', 'Strong'], watch: ['gold', 'Watch'], weak: ['red', 'Weak'] };

const NewSurvey = ({ open, template, onClose, onSaved }) => {
  const [form] = Form.useForm();
  useEffect(() => { if (open) form.setFieldsValue({ title: 'Safety culture survey', groups: '', min_group: 5 }); }, [open, form]);
  const save = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    try {
      await apiPost('/culture-surveys', { title: v.title, intro: v.intro, min_group: v.min_group,
        groups: (v.groups || '').split(',').map((s) => s.trim()).filter(Boolean), questions: template });
      message.success('Survey created'); onSaved();
    } catch (e) { message.error(errText(e)); }
  };
  return (
    <Modal open={open} onCancel={onClose} onOk={save} okText="Create" title="New safety culture survey" width={640}>
      <Form form={form} layout="vertical">
        <Form.Item name="title" label="Title" rules={[{ required: true }]}><Input /></Form.Item>
        <Form.Item name="intro" label="Message to workers"><Input.TextArea rows={2} placeholder="Your answers are anonymous. We will share the results and what we change." /></Form.Item>
        <Form.Item name="groups" label="Crews or departments people choose from (comma separated, optional)"><Input placeholder="Drilling, Workshop, Office" /></Form.Item>
        <Form.Item name="min_group" label="Show results only from this many answers" extra="Protects anonymity in small crews."><InputNumber min={3} max={50} /></Form.Item>
      </Form>
      <Paragraph type="secondary">Uses the standard {template.length}-question survey covering leadership, reporting, stop-work authority, communication, training, equipment, workload and involvement.</Paragraph>
    </Modal>
  );
};

const Results = ({ survey, people, onBack }) => {
  const [res, setRes] = useState(null);
  const [group, setGroup] = useState('');
  const [act, setAct] = useState(null);
  const [form] = Form.useForm();
  const load = useCallback(async () => {
    try { const r = await apiGet(`/culture-surveys/${survey.id}${group ? `?group=${encodeURIComponent(group)}` : ''}`); setRes(r.results); } catch (e) { message.error(errText(e)); }
  }, [survey.id, group]);
  useEffect(() => { load(); }, [load]);
  const link = `${window.location.origin}/survey/${survey.token}`;
  const raise = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    try { await apiPut(`/culture-surveys/${survey.id}`, { action: { dimension: act.key, ...ownerDuePayload(v) } }); message.success('Action raised in CAPA'); setAct(null); } catch (e) { message.error(errText(e)); }
  };
  return (
    <div>
      <Button onClick={onBack} style={{ marginBottom: 12 }}>← All surveys</Button>
      <Row gutter={[16, 16]}>
        <Col xs={24} md={8}>
          <Card size="small" title="Share with workers">
            <div style={{ display: 'flex', justifyContent: 'center' }}><QRCode value={link} size={180} /></div>
            <Input readOnly value={link} style={{ marginTop: 8 }} addonAfter={<CopyOutlined onClick={() => { navigator.clipboard?.writeText(link); message.success('Link copied'); }} />} />
            <Paragraph type="secondary" style={{ marginTop: 8, fontSize: 12 }}>No login, no names, no IP address stored with answers. Print the QR for the canteen or toolbox talk.</Paragraph>
            <Space>
              <Button onClick={async () => { await apiPut(`/culture-surveys/${survey.id}`, { status: survey.status === 'open' ? 'closed' : 'open' }); message.success('Updated'); onBack(true); }}>
                {survey.status === 'open' ? 'Close survey' : 'Reopen'}</Button>
            </Space>
          </Card>
        </Col>
        <Col xs={24} md={16}>
          {!res ? <Skeleton active /> : (
            <>
              <Space wrap style={{ marginBottom: 12 }}>
                <Statistic title="Answers" value={res.responses} />
                {res.overall_favourable_pct != null && <Statistic title="Overall favourable" value={res.overall_favourable_pct} suffix="%" style={{ marginLeft: 24 }} />}
                {res.groups.length > 0 && <Select value={group} onChange={setGroup} style={{ width: 220, marginLeft: 24 }}
                  options={[{ value: '', label: 'Everyone' }, ...res.groups.map((g) => ({ value: g.name, label: `${g.name} (${g.responses})`, disabled: !g.shown }))]} />}
              </Space>
              {res.hidden ? <Alert type="info" showIcon message={res.note} /> : (
                <>
                  <Title level={5}>Dimensions, weakest first</Title>
                  <List dataSource={res.dimensions} renderItem={(x) => (
                    <List.Item actions={[<Button key="a" size="small" onClick={() => { form.resetFields(); setAct(x); }}>Raise action</Button>]}>
                      <List.Item.Meta title={<Space>{x.label}<Tag color={LEVEL[x.level][0]}>{LEVEL[x.level][1]}</Tag></Space>}
                        description={<><Progress percent={x.favourable_pct} size="small" status={x.level === 'weak' ? 'exception' : 'normal'} /><Text type="secondary">{x.suggested_action}</Text></>} />
                    </List.Item>)} />
                  <Title level={5} style={{ marginTop: 16 }}>Questions</Title>
                  {res.questions.map((q) => <div key={q.id} style={{ marginBottom: 6 }}><Text>{q.text}</Text>
                    <Progress percent={q.favourable_pct || 0} success={{ percent: 0 }} size="small" format={() => `${q.favourable_pct}% agree · ${q.unfavourable_pct}% disagree`} /></div>)}
                  {res.comments.length > 0 && <><Title level={5} style={{ marginTop: 16 }}>Comments</Title>{res.comments.map((c, i) => <Paragraph key={i} style={{ background: '#f6f8fb', padding: 8, borderRadius: 6 }}>{c}</Paragraph>)}</>}
                </>
              )}
            </>
          )}
        </Col>
      </Row>
      <Modal open={!!act} onCancel={() => setAct(null)} onOk={raise} okText="Raise action" title={act ? `Improve: ${act.label}` : ''}>
        {act && <Paragraph>{act.suggested_action}</Paragraph>}
        <Form form={form} layout="vertical"><OwnerDue people={people} /></Form>
      </Modal>
    </div>
  );
};

export default function CultureSurveysPage() {
  const [d, setD] = useState(null);
  const [open, setOpen] = useState(null);
  const [creating, setCreating] = useState(false);
  const load = useCallback(async () => { try { setD(await apiGet('/culture-surveys')); } catch (e) { message.error(errText(e)); setD({ data: [], denied: errText(e) }); } }, []);
  useEffect(() => { load(); }, [load]);
  if (!d) return <div style={page}><Skeleton active /></div>;
  if (d.denied) return <div style={page}><Alert type="info" showIcon message={d.denied} /></div>;
  return (
    <div style={page}>
      <PageHead icon={<TeamOutlined />} title="Safety culture surveys" text="Ask workers anonymously how safe it feels to work here, find the weakest areas and act on them."
        extra={!open && <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreating(true)}>New survey</Button>} />
      {open ? <Results survey={open} people={d.people} onBack={(reload) => { setOpen(null); if (reload) load(); }} /> : (
        d.data.length === 0 ? <Empty description="No surveys yet" /> : (
          <List grid={{ gutter: 12, xs: 1, md: 2, lg: 3 }} dataSource={d.data} renderItem={(s) => (
            <List.Item>
              <Card title={s.title} extra={<Tag color={s.status === 'open' ? 'green' : 'default'}>{s.status}</Tag>}
                actions={[<Button type="link" key="o" onClick={() => setOpen(s)}>Results and QR</Button>,
                  <Popconfirm key="d" title="Delete the survey and all answers?" onConfirm={async () => { await apiDelete(`/culture-surveys/${s.id}`).catch((e) => message.error(errText(e))); load(); }}><Button type="link" danger>Delete</Button></Popconfirm>]}>
                <Statistic title="Answers" value={s.responses} /><Text type="secondary">Started {fmt(s.created_at)}</Text>
              </Card>
            </List.Item>)} />
        ))}
      <NewSurvey open={creating} template={d.template || []} onClose={() => setCreating(false)} onSaved={() => { setCreating(false); load(); }} />
    </div>
  );
}
