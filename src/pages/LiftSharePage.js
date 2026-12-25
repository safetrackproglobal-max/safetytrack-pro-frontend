// Public, read-only 3D view of a shared lift plan (/lift/:token). No sign-in, no names; the link expires or can be stopped.
import React, { Suspense, lazy, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Alert, Card, Col, Result, Row, Skeleton, Spin, Statistic, Tag, Typography } from 'antd';
import api from '../services/api';

const Lift3D = lazy(() => import('./lifting/Lift3D'));
const { Title, Text, Paragraph } = Typography;

export default function LiftSharePage() {
  const { token } = useParams();
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  const [ground, setGround] = useState(null);
  useEffect(() => {
    api.get(`/public/lift/${encodeURIComponent(token)}`).then((r) => setD(r.data)).catch((e) => setErr(e.response?.data?.error || 'This link is not valid or has expired.'));
  }, [token]);
  useEffect(() => {
    if (!d || !d.data || !d.data.data || (d.data.data.site3d || {}).ground !== 'satellite') return undefined;
    let url = null;
    api.get(`/public/lift/${encodeURIComponent(token)}/imagery`, { responseType: 'blob' }).then((r) => {
      url = URL.createObjectURL(r.data);
      setGround({ url, rect: JSON.parse(r.headers['x-plan-rect'] || 'null'), attribution: r.headers['x-attribution'] || '' });
    }).catch(() => {});
    return () => { if (url) URL.revokeObjectURL(url); };
  }, [d, token]);
  if (err) return <Result status="404" title="Link not available" subTitle={err} />;
  if (!d) return <div style={{ padding: 24 }}><Skeleton active /></div>;
  const p = d.data; const res = p.result || {}; const scene = res.diagram && res.diagram.scene;
  const shapes = (p.drawing && p.drawing.shapes) || [];
  const site = { ground, cad: shapes.filter((s) => s.type === 'cad'), models: [], geo: p.data && p.data.geo, attribution: ground && ground.attribution };
  return (
    <div style={{ maxWidth: 1300, margin: '0 auto', padding: 16 }} data-testid="lift-share">
      <Title level={3} style={{ marginBottom: 0 }}>{p.ref} · {p.title}</Title>
      <Text type="secondary">{p.site || ''}{p.planned_start ? ` · planned ${new Date(p.planned_start).toLocaleString()}` : ''} · shared lift plan (read-only)</Text>
      <Row gutter={12} style={{ margin: '12px 0' }}>
        <Col xs={12} md={6}><Card size="small"><Statistic title="Capacity used" value={res.utilization_pct ?? '-'} suffix="%" /></Card></Col>
        <Col xs={12} md={6}><Card size="small"><Statistic title="Total lifted" value={res.gross_t ?? '-'} suffix="t" /></Card></Col>
        <Col xs={12} md={6}><Card size="small"><Statistic title="Radius" value={res.governing_radius_m ?? '-'} suffix="m" /></Card></Col>
        <Col xs={12} md={6}><Card size="small"><Statistic title="Wind limit" value={res.wind_limit_ms ?? '-'} suffix="m/s" /></Card></Col>
      </Row>
      <Tag color={{ routine: 'green', complex: 'orange', critical: 'red' }[res.category] || 'default'}>{res.category || 'lift'}</Tag>
      <Tag>{p.status}</Tag>
      {scene ? (
        <Suspense fallback={<div style={{ height: 560, display: 'grid', placeItems: 'center' }}><Spin tip="Loading 3D" /></div>}>
          <Lift3D scene={scene} height={560} title={`${p.ref} ${p.title}`} slewPath={res.slew} liftPath={res.lift_path}
            underground={shapes.filter((s) => s.type === 'underground')} live={res} site={site} />
        </Suspense>
      ) : <Alert type="info" showIcon message="The 3D view needs a calculated plan." />}
      <Paragraph type="secondary" style={{ marginTop: 12, fontSize: 12 }}>
        Read-only view shared by the lift planner{d.expires_at ? `, link valid until ${new Date(d.expires_at).toLocaleDateString()}` : ''}. The checks use the numbers in the plan; they do not replace the crane maker&apos;s load chart or a competent person.
      </Paragraph>
    </div>
  );
}
