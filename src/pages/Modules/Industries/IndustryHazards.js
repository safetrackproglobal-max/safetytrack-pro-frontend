// Hazards and controls for one industry: the industry's own hazard register (from /api/hse/hazards/<industry>) with
// controls by the hierarchy of controls, the critical checks before work, the Ready Check and tool that manage it,
// and how often the hazard shows up in the company's own incidents and Ready Check stops.
import React, { useEffect, useMemo, useState } from 'react';
import { useHistory } from 'react-router-dom';
import { Alert, Button, Card, Col, Collapse, Empty, Input, Row, Segmented, Skeleton, Space, Tag, Typography } from 'antd';
import { CheckCircleOutlined, SafetyCertificateOutlined, ToolOutlined } from '@ant-design/icons';
import { apiGet } from '../../../services/api';

const { Text, Paragraph } = Typography;
const SEV = { fatal: ['red', 'Can kill'], serious: ['orange', 'Serious injury'], health: ['purple', 'Ill health over time'] };
const LEVEL_COLOR = { eliminate: '#237804', engineer: '#0958d9', admin: '#d48806', ppe: '#8c8c8c' };

const Controls = ({ controls, levels }) => (
  <Row gutter={[10, 10]}>
    {Object.keys(levels).map((k) => (
      <Col xs={24} md={12} xl={6} key={k}>
        <div style={{ borderLeft: `4px solid ${LEVEL_COLOR[k]}`, paddingLeft: 10, height: '100%' }}>
          <Text strong style={{ fontSize: 13 }}>{levels[k]}</Text>
          {controls[k]?.length ? (
            <ul style={{ margin: '4px 0 0', paddingLeft: 16 }}>{controls[k].map((c) => <li key={c} style={{ fontSize: 13 }}>{c}</li>)}</ul>
          ) : <div><Text type="secondary" style={{ fontSize: 12 }}>None listed at this level</Text></div>}
        </div>
      </Col>
    ))}
  </Row>
);

const Records = ({ h }) => {
  if (!h.your_incidents && !h.your_stops) return <Tag>No matching records</Tag>;
  return (
    <Space wrap size={4}>
      {h.your_incidents > 0 && <Tag color="red">{h.your_incidents} of your incident{h.your_incidents === 1 ? '' : 's'} (12 months)</Tag>}
      {h.your_stops > 0 && <Tag color="volcano">{h.your_stops} Ready Check stop{h.your_stops === 1 ? '' : 's'} (90 days)</Tag>}
    </Space>
  );
};

export default function IndustryHazards({ industry, cfg, regulations, onTab }) {
  const history = useHistory();
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  const [q, setQ] = useState('');
  const [sev, setSev] = useState('all');
  useEffect(() => {
    setD(null); setErr('');
    apiGet(`/hse/hazards/${industry}`).then((r) => setD(r.data)).catch((e) => setErr(e?.data?.error || e?.message || 'Could not load the hazards'));
  }, [industry]);
  const rows = useMemo(() => (d?.hazards || []).filter((h) => (sev === 'all' || h.severity === sev)
    && `${h.name} ${h.where} ${h.harm}`.toLowerCase().includes(q.trim().toLowerCase())), [d, q, sev]);
  const open = (tool) => {
    if (!tool) return;
    if (tool.startsWith('/')) history.push(tool); else onTab(tool);
  };
  if (err) return <Alert type="error" showIcon message={err} />;
  if (!d) return <Skeleton active />;
  const withRecords = d.hazards.filter((h) => h.your_incidents || h.your_stops).length;
  return (
    <div>
      <Card size="small" style={{ borderRadius: 12, marginBottom: 12 }}>
        <Paragraph style={{ marginBottom: 8 }}>
          The hazards that kill and injure people in <b>{cfg.name}</b>, with controls from most to least effective, the checks to make before work,
          and the tool in this app that manages each one. {d.has_company ? (withRecords ? `${withRecords} of them already show up in your own records and are listed first.` : 'None of them matches your incidents or Ready Check stops yet.') : ''}
        </Paragraph>
        <Space wrap>
          <Input.Search allowClear placeholder="Search hazards" value={q} onChange={(e) => setQ(e.target.value)} style={{ width: 240 }} />
          <Segmented value={sev} onChange={setSev} options={[{ value: 'all', label: 'All' }, { value: 'fatal', label: 'Can kill' }, { value: 'serious', label: 'Serious injury' }, { value: 'health', label: 'Ill health' }]} />
        </Space>
      </Card>
      {!rows.length && <Empty description="No hazard matches" />}
      <Collapse accordion={false} defaultActiveKey={rows.slice(0, 1).map((h) => h.key)} style={{ borderRadius: 12 }}
        items={rows.map((h) => ({
          key: h.key,
          label: (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
              <Text strong>{h.name}</Text>
              <Tag color={SEV[h.severity][0]}>{SEV[h.severity][1]}</Tag>
              {d.has_company && <Records h={h} />}
            </div>
          ),
          children: (
            <div>
              <Row gutter={[16, 8]} style={{ marginBottom: 12 }}>
                <Col xs={24} md={12}><Text type="secondary">Where</Text><div>{h.where}</div></Col>
                <Col xs={24} md={12}><Text type="secondary">What can happen</Text><div>{h.harm}</div></Col>
              </Row>
              <Text strong>Controls</Text>
              <div style={{ margin: '6px 0 12px' }}><Controls controls={h.controls} levels={d.levels} /></div>
              <Card size="small" style={{ borderRadius: 10, marginBottom: 12, background: '#f6ffed', borderColor: '#b7eb8f' }} title={<span><CheckCircleOutlined /> Check before work starts</span>}>
                <ul style={{ margin: 0, paddingLeft: 18 }}>{h.checks.map((c) => <li key={c}>{c}</li>)}</ul>
              </Card>
              {(h.your_examples?.length > 0 || h.your_missing?.length > 0) && (
                <Card size="small" style={{ borderRadius: 10, marginBottom: 12, background: '#fff7e6', borderColor: '#ffd591' }} title="In your records">
                  {h.your_examples.map((x) => (
                    <div key={x.id}><Button type="link" size="small" style={{ padding: 0 }} onClick={() => history.push(`/investigation-workspace/${x.id}`)}>{x.title}</Button> <Text type="secondary">{x.date}</Text></div>
                  ))}
                  {h.your_missing.map((m) => <div key={m.control}>Missing at Ready Check: {m.control} ({m.times} time{m.times === 1 ? '' : 's'})</div>)}
                </Card>
              )}
              <Space wrap style={{ marginBottom: 8 }}>
                {h.task && <Button type="primary" icon={<SafetyCertificateOutlined />} onClick={() => history.push(`/ready-check?task=${h.task}`)}>Ready Check: {h.task_name}</Button>}
                {h.tool && <Button icon={<ToolOutlined />} onClick={() => open(h.tool)}>Open the tool</Button>}
                <Button onClick={() => history.push('/risk-assessment')}>Add to a risk assessment</Button>
              </Space>
              <div><Text type="secondary" style={{ fontSize: 12 }}>Based on: {h.refs.join('; ')}</Text></div>
            </div>
          ),
        }))} />
      {d.has_company && <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 8 }}>{d.method}</Paragraph>}
      <Card size="small" title="Standards to know" style={{ marginTop: 16, borderRadius: 12 }}>
        <ul style={{ margin: 0, paddingLeft: 18 }}>{cfg.standards.map((s) => <li key={s}>{s}</li>)}</ul>
        {regulations?.length > 0 && <div style={{ marginTop: 8 }}>{regulations.map((r) => <div key={r.reference}><Text strong>{r.reference}</Text> {r.title} <Text type="secondary">({r.jurisdiction})</Text></div>)}</div>}
        <Paragraph type="secondary" style={{ marginTop: 8, marginBottom: 0 }}>Reference list only. Check which laws apply in your country.</Paragraph>
      </Card>
    </div>
  );
}

