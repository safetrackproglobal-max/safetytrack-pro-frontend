// Public page opened by the QR code on a practice-exam certificate: /verify/<certificate id>.
import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Alert, Card, Descriptions, Result, Skeleton, Typography } from 'antd';
import { SafetyCertificateOutlined } from '@ant-design/icons';
import { apiGet } from '../services/api';

const { Text, Paragraph } = Typography;

const VerifyCertificatePage = () => {
  const { id } = useParams();
  const [s, setS] = useState({ loading: true });
  useEffect(() => {
    let live = true;
    const clean = String(id || '').trim().slice(0, 100);
    if (!/^[A-Za-z0-9_-]{4,100}$/.test(clean)) { setS({ missing: true }); return undefined; }
    apiGet(`/ai/certificates/verify/${encodeURIComponent(clean)}`)
      .then((r) => { if (live) setS(r?.valid && r.certificate ? { cert: r.certificate } : { missing: true }); })
      .catch((e) => { if (live) setS(e?.status === 404 || e?.data?.code === 'CERTIFICATE_NOT_FOUND' ? { missing: true } : { error: true }); });
    return () => { live = false; };
  }, [id]);
  const c = s.cert;
  return (
    <div style={{ minHeight: '100vh', background: '#f0f2f5', padding: 16 }}>
      <div style={{ maxWidth: 640, margin: '0 auto' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
          <SafetyCertificateOutlined style={{ fontSize: 22, color: '#1677ff' }} /><Text strong>SafeTrack Pro Global: certificate check</Text>
        </div>
        <Card style={{ borderRadius: 16 }}>
          {s.loading && <Skeleton active />}
          {s.missing && (
            <Result status="warning" title="No certificate found with this ID"
              subTitle="Check the ID printed on the certificate. A certificate that is not in our records was not issued by SafeTrack Pro Global." />
          )}
          {s.error && <Result status="error" title="The check could not be completed" subTitle="Please try again in a moment." />}
          {c && (
            <>
              <Result status="success" style={{ padding: '8px 0' }} title="This certificate is in SafeTrack Pro Global's records"
                subTitle={<Text>Issued to <Text strong>{c.recipient_name}</Text></Text>} />
              <Descriptions bordered size="small" column={1}>
                <Descriptions.Item label="Certificate ID"><Text code>{c.certificate_id}</Text></Descriptions.Item>
                <Descriptions.Item label="Type">{c.certificate_type || 'Practice exam - certificate of completion'}</Descriptions.Item>
                <Descriptions.Item label="Exam">Safety Professional Practice Exam (CSP-style)</Descriptions.Item>
                {c.credential_level && <Descriptions.Item label="Level">{c.credential_level}</Descriptions.Item>}
                {c.exam_score != null && <Descriptions.Item label="Score">{c.exam_score}%</Descriptions.Item>}
                <Descriptions.Item label="Issued">{c.issue_date}</Descriptions.Item>
              </Descriptions>
              <Alert style={{ marginTop: 12 }} type="info" showIcon message="What this certificate means"
                description={c.disclaimer || 'This is a certificate of completion for a practice exam. It is not a professional certification, licence, accreditation or CEU award.'} />
            </>
          )}
          <Paragraph type="secondary" style={{ marginTop: 16, marginBottom: 0 }}>
            Want to practise too? <Link to="/">Visit SafeTrack Pro Global</Link>.
          </Paragraph>
        </Card>
      </div>
    </div>
  );
};

export default VerifyCertificatePage;
