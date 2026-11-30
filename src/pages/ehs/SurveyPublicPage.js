// Public, anonymous safety culture survey behind the QR code: /survey/:token. No login. Data: /api/public/survey/<token>.
import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Alert, Button, Card, Input, Radio, Result, Select, Skeleton, Typography } from 'antd';
import api from '../../services/api';

const { Title, Paragraph, Text } = Typography;

export default function SurveyPublicPage() {
  const { token } = useParams();
  const [s, setS] = useState(null);
  const [err, setErr] = useState('');
  const [answers, setAnswers] = useState({});
  const [group, setGroup] = useState();
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  useEffect(() => {
    api.get(`/public/survey/${encodeURIComponent(token)}`).then((r) => setS(r.data)).catch((e) => setErr(e?.response?.data?.error || 'This survey link is not valid.'));
  }, [token]);
  const send = async () => {
    setBusy(true); setErr('');
    try { await api.post(`/public/survey/${encodeURIComponent(token)}`, { answers, group, comment }); setDone(true); }
    catch (e) { setErr(e?.response?.data?.error || 'Could not send. Try again.'); }
    finally { setBusy(false); }
  };
  const wrap = { maxWidth: 720, margin: '0 auto', padding: '24px 16px', background: '#f3f7fb', minHeight: '100vh' };
  if (done) return <div style={wrap}><Result status="success" title="Thank you" subTitle="Your answers were sent anonymously." /></div>;
  if (!s) return <div style={wrap}>{err ? <Alert type="error" message={err} /> : <Skeleton active />}</div>;
  if (!s.open) return <div style={wrap}><Result status="info" title="This survey is closed" /></div>;
  const answered = Object.keys(answers).length;
  return (
    <div style={wrap}>
      <Card>
        <Text type="secondary">{s.company}</Text>
        <Title level={3} style={{ marginTop: 4 }}>{s.title}</Title>
        <Paragraph>{s.intro || 'Your answers are anonymous. No name, login or IP address is stored with them.'}</Paragraph>
        {s.groups.length > 0 && <Select placeholder="Your crew or department (optional)" value={group} onChange={setGroup} allowClear style={{ width: '100%', marginBottom: 16 }} options={s.groups.map((g) => ({ value: g, label: g }))} />}
        {s.questions.map((q, i) => (
          <div key={q.id} style={{ padding: '12px 0', borderTop: '1px solid #eef2f6' }}>
            <Paragraph strong style={{ marginBottom: 8 }}>{i + 1}. {q.text}</Paragraph>
            <Radio.Group value={answers[q.id]} onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })} style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {s.scale.map((label, k) => <Radio.Button key={k} value={k + 1} style={{ flex: '1 1 110px', textAlign: 'center' }}>{label}</Radio.Button>)}
            </Radio.Group>
          </div>
        ))}
        <Paragraph strong style={{ marginTop: 12 }}>Anything else? (optional)</Paragraph>
        <Input.TextArea rows={3} maxLength={1500} value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Do not write names." />
        {err && <Alert type="error" message={err} style={{ marginTop: 12 }} />}
        <Button type="primary" size="large" block style={{ marginTop: 16 }} loading={busy} disabled={answered < Math.ceil(s.questions.length / 2)} onClick={send}>
          Send ({answered}/{s.questions.length} answered)
        </Button>
      </Card>
    </div>
  );
}
