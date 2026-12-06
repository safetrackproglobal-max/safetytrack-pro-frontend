// Mining: fatal risk control room. Which fatal risks are not under control right now and why, from the mine's own
// records (critical control checks, TARPs, slope / tailings monitoring, blasts, fleet, fit for shift, refuges, dust).
// One-page PDF for the executive team and an opt-in Monday brief. Data: /api/mining/control-room.
import React, { useCallback, useEffect, useState } from 'react';
import { useHistory } from 'react-router-dom';
import { Alert, Button, Card, Col, Empty, Row, Skeleton, Space, Switch, Tag, Typography, message } from 'antd';
import { FilePdfOutlined, ReloadOutlined } from '@ant-design/icons';
import { apiDownload, apiGet, apiPut } from '../../../../services/api';

const { Text, Paragraph, Title } = Typography;
const err = (e) => e?.data?.error || e?.response?.data?.error || e?.message || 'Something went wrong';
const COL = { red: '#cf1322', amber: '#d48806', green: '#389e0d', grey: '#8c8c8c' };
const LAB = { red: 'Not under control', amber: 'Watch', green: 'No problem found', grey: '-' };

export const ControlRoom = () => {
  const history = useHistory();
  const [d, setD] = useState(null);
  const [e, setE] = useState('');
  const load = useCallback(() => { setE(''); apiGet('/mining/control-room').then((r) => setD(r.data)).catch((x) => setE(err(x))); }, []);
  useEffect(() => { load(); }, [load]);
  const go = (tab) => history.push(`/hse-management/industry/mining?tab=${tab}`);
  const pdf = async () => { try { await apiDownload('/mining/control-room.pdf', `fatal-risk-control-room-${new Date().toISOString().slice(0, 10)}.pdf`); } catch (x) { message.error(err(x)); } };
  const brief = async (v) => { try { await apiPut('/mining/control-room/brief', { weekly: v }); message.success(v ? 'Monday brief on: company admins get it every Monday morning' : 'Monday brief off'); load(); } catch (x) { message.error(err(x)); } };
  if (e) return <Card style={{ borderRadius: 16 }}><Alert type="warning" showIcon message={e} /></Card>;
  if (!d) return <Card style={{ borderRadius: 16 }}><Skeleton active /></Card>;
  const c = d.counts;
  return (
    <Card style={{ borderRadius: 16 }}>
      <div style={{ background: c.red ? '#fff1f0' : c.amber ? '#fffbe6' : '#f6ffed', border: `1px solid ${c.red ? '#ffa39e' : c.amber ? '#ffe58f' : '#b7eb8f'}`, borderRadius: 12, padding: '14px 18px', marginBottom: 16 }}>
        <Title level={3} style={{ margin: 0, color: c.red ? COL.red : c.amber ? COL.amber : COL.green }}>
          {c.red} fatal risk{c.red === 1 ? '' : 's'} not under control · {c.amber} to watch · {c.green} with no problem found
        </Title>
        <Text type="secondary">Updated {new Date(d.generated_at).toLocaleString()} from your own records.</Text>
      </div>
      <Space wrap style={{ marginBottom: 16 }}>
        <Button type="primary" icon={<FilePdfOutlined />} onClick={pdf}>One-page PDF for the executive team</Button>
        <Button icon={<FilePdfOutlined />} onClick={async () => { try { await apiDownload('/mining/shift-briefing.pdf', `pre-shift-briefing-${new Date().toISOString().slice(0, 10)}.pdf`); } catch (x) { message.error(err(x)); } }}>Print pre-shift briefing</Button>
        <Button icon={<ReloadOutlined />} onClick={load}>Refresh</Button>
        <span><Switch checked={!!d.brief?.weekly} onChange={brief} /> <Text>E-mail this to company admins every Monday</Text></span>
      </Space>
      <Card size="small" title="Act today" style={{ borderRadius: 12, marginBottom: 16 }}>
        {d.act_today.length ? d.act_today.map((a, i) => (
          <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', padding: '6px 0', borderBottom: '1px solid #f0f0f0' }}>
            <Tag color={a.level === 'red' ? 'red' : 'orange'} style={{ minWidth: 70, textAlign: 'center' }}>{a.level === 'red' ? 'NOW' : 'TODAY'}</Tag>
            <div style={{ flex: 1, minWidth: 0 }}><Text strong>{a.risk}:</Text> {a.text}</div>
            <Button size="small" onClick={() => go(a.tab)}>Open</Button>
          </div>
        )) : <Empty description="Nothing urgent in the records" />}
      </Card>
      <Row gutter={[12, 12]}>
        {d.risks.map((r) => (
          <Col xs={24} md={12} xl={8} key={r.key}>
            <Card size="small" style={{ borderRadius: 12, height: '100%', borderTop: `4px solid ${COL[r.level]}` }}
              title={<span style={{ whiteSpace: 'normal' }}>{r.name}</span>} extra={<Tag color={r.level === 'red' ? 'red' : r.level === 'amber' ? 'orange' : 'green'}>{LAB[r.level]}</Tag>}>
              {r.reasons.slice(0, 4).map((x, i) => <div key={i} style={{ fontSize: 13, marginBottom: 6, color: x.level === 'grey' ? '#8c8c8c' : undefined }}>• {x.text}</div>)}
              {r.verification && (
                <Text type="secondary" style={{ fontSize: 12 }}>
                  Control checks (90 days): {r.verification.checks_90d}{r.verification.effective_pct != null ? `, ${r.verification.effective_pct}% effective` : ''}{r.verification.last ? `, last ${new Date(r.verification.last).toLocaleDateString()}` : ''}
                </Text>
              )}
              <div style={{ marginTop: 8 }}><Button size="small" onClick={() => go(r.tab)}>Open</Button></div>
            </Card>
          </Col>
        ))}
      </Row>
      <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 12 }}>{d.basis}</Paragraph>
    </Card>
  );
};
