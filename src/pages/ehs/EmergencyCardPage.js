// Public site emergency card behind the QR poster: /emergency/:token. Data: /api/public/emergency/<token>.
import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Alert, Card, Collapse, Skeleton, Typography } from 'antd';
import api from '../../services/api';

const { Title, Text } = Typography;

export default function EmergencyCardPage() {
  const { token } = useParams();
  const [p, setP] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { api.get(`/public/emergency/${encodeURIComponent(token)}`).then((r) => setP(r.data)).catch(() => setErr('This emergency card was not found.')); }, [token]);
  const wrap = { maxWidth: 640, margin: '0 auto', padding: '16px', background: '#fff7f5', minHeight: '100vh' };
  if (!p) return <div style={wrap}>{err ? <Alert type="error" message={err} /> : <Skeleton active />}</div>;
  return (
    <div style={wrap}>
      <Text type="secondary">{p.company}</Text>
      <Title level={2} style={{ marginTop: 0, color: '#b91c1c' }}>Emergency: {p.site}</Title>
      {p.address && <Text>{p.address}</Text>}
      <Card size="small" title="Call" style={{ marginTop: 12 }}>
        {p.contacts.map((c, i) => <a key={i} href={`tel:${c.phone}`} style={{ display: 'block', fontSize: 18, padding: '6px 0' }}><b>{c.role}</b> {c.name} · {c.phone}</a>)}
      </Card>
      <Card size="small" title="Go to the assembly point" style={{ marginTop: 12 }}>{p.assembly_points.map((a) => <div key={a} style={{ fontSize: 17 }}>📍 {a}</div>)}</Card>
      <Collapse style={{ marginTop: 12, background: '#fff' }} items={p.scenarios.map((s, i) => ({ key: String(i), label: <b>{s.title}</b>,
        children: <ol style={{ paddingLeft: 20, margin: 0, fontSize: 16 }}>{s.steps.map((x, k) => <li key={k} style={{ marginBottom: 6 }}>{x}</li>)}</ol> }))} />
    </div>
  );
}
