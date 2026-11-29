// Public, read-only safety record a contractor shared with a client: /shared/<token>. Not indexed.
import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Alert, Button, Card, Col, Result, Row, Skeleton, Statistic, Table, Tag, Typography } from 'antd';
import { DownloadOutlined, SafetyCertificateOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import api, { apiGet } from '../services/api';

const { Title, Text, Paragraph } = Typography;

const SharedRecordPage = () => {
  const { token } = useParams();
  const [s, setS] = useState({ loading: true });
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let robots = document.querySelector('meta[name="robots"]');
    if (!robots) { robots = document.createElement('meta'); robots.name = 'robots'; document.head.appendChild(robots); }
    robots.content = 'noindex, nofollow';
    document.title = 'Shared safety record | SafeTrack Pro';
    let live = true;
    apiGet(`/public/shared/${encodeURIComponent(token)}`).then((r) => live && setS({ d: r.data })).catch((e) => live && setS({ error: e?.data?.error || 'This link is not valid.' }));
    return () => { live = false; };
  }, [token]);
  const pdf = async () => {
    setBusy(true);
    try {
      const r = await api.get(`/public/shared/${encodeURIComponent(token)}/pdf`, { responseType: 'blob', timeout: 180000 });
      const url = URL.createObjectURL(r.data); const a = document.createElement('a'); a.href = url; a.download = 'safety_record.pdf';
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (e) { /* message shown on the page below */ setS((x) => ({ ...x, pdfError: true })); } finally { setBusy(false); }
  };
  const d = s.d;
  return (
    <div style={{ minHeight: '100vh', background: '#f0f2f5', padding: 16 }}>
      <div style={{ maxWidth: 1100, margin: '0 auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
          <SafetyCertificateOutlined style={{ fontSize: 22, color: '#1677ff' }} /><Text strong>Shared safety record</Text>
        </div>
        {s.loading && <Card style={{ borderRadius: 16 }}><Skeleton active /></Card>}
        {s.error && <Card style={{ borderRadius: 16 }}><Result status="warning" title={s.error} /></Card>}
        {d && (
          <>
            <Card style={{ borderRadius: 16, marginBottom: 12 }}>
              <Title level={3} style={{ marginTop: 0 }}>{d.company}</Title>
              <Paragraph>Safety record shared with <Text strong>{d.client_name}</Text>, {dayjs(d.from).format('D MMM YYYY')} to {dayjs(d.to).format('D MMM YYYY')}. Link valid until {dayjs(d.expires_at).format('D MMM YYYY')}.</Paragraph>
              {d.message && <Alert type="info" message={d.message} style={{ marginBottom: 8 }} />}
              <Button type="primary" icon={<DownloadOutlined />} loading={busy} onClick={pdf}>Download PDF</Button>
              {s.pdfError && <Text type="danger" style={{ marginLeft: 8 }}>The PDF could not be made. Try again.</Text>}
              <Paragraph type="secondary" style={{ marginTop: 8, marginBottom: 0 }}>{d.note}</Paragraph>
            </Card>
            {d.gaps && (
              <Card size="small" style={{ borderRadius: 12, marginBottom: 12 }} title="Open points today">
                {d.gaps.length === 0 ? <Text>No open points found in the records.</Text> : d.gaps.map((g) => <div key={g.text}><Tag color="orange">{g.count}</Tag>{g.text}</div>)}
              </Card>
            )}
            {d.sections.map((x) => (
              <Card key={x.key} size="small" style={{ borderRadius: 12, marginBottom: 12 }} title={<span>{x.group}: {x.label}{x.snapshot && <Tag style={{ marginLeft: 6 }}>today</Tag>}</span>}>
                {x.summary.length > 0 && (
                  <Row gutter={[12, 12]} style={{ marginBottom: 8 }}>
                    {x.summary.map(([k, v]) => <Col xs={12} md={6} key={k}><Statistic title={k} value={v} /></Col>)}
                  </Row>
                )}
                {x.error ? <Text type="danger">This section could not be read.</Text> : x.rows.length === 0 ? <Text type="secondary">No records.</Text> : (
                  <Table size="small" pagination={false} scroll={{ x: 640 }} rowKey={(_, i) => i}
                    dataSource={x.rows.map((r) => Object.fromEntries(r.map((c, i) => [i, c])))}
                    columns={x.cols.map((c, i) => ({ title: c, dataIndex: i }))} />
                )}
                {x.cut && <Text type="secondary">Showing the latest {x.rows.length} of {x.total}. The PDF has more.</Text>}
              </Card>
            ))}
            <Paragraph type="secondary" style={{ textAlign: 'center' }}>Kept in <Link to="/">SafeTrack Pro</Link>: live figures from the company's own records.</Paragraph>
          </>
        )}
      </div>
    </div>
  );
};

export default SharedRecordPage;
