// Point-of-use SDS page (/sds/:token): what a worker sees after scanning the QR on the store or container.
import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Alert, Button, Card, Descriptions, Result, Segmented, Space, Spin, Tag, Typography } from 'antd';
import { FilePdfOutlined, PhoneOutlined } from '@ant-design/icons';
import api from '../services/api';
import sdsService, { sdsErr } from '../services/sdsService';

const { Title, Text, Paragraph } = Typography;

export default function PublicSdsPage() {
  const { token } = useParams();
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  const [lang, setLang] = useState(/^fr/i.test(navigator.language || '') ? 'fr' : 'en');
  useEffect(() => {
    sdsService.publicGet(token, lang).then((r) => setD(r.data)).catch((e) => setErr(sdsErr(e, 'This safety data sheet link is not active.')));
  }, [token, lang]);
  const fileUrl = `${String(api.defaults.baseURL || '').replace(/\/$/, '')}/public/sds/${encodeURIComponent(token)}/file`;

  if (err) return <Result status="warning" title="Safety data sheet not available" subTitle={`${err} In an emergency, follow your site emergency procedure.`} />;
  if (!d) return <div style={{ textAlign: 'center', padding: 60 }}><Spin size="large" /></div>;
  return (
    <div style={{ maxWidth: 760, margin: '0 auto', padding: 16 }}>
      <Card>
        <Space style={{ justifyContent: 'space-between', width: '100%' }}><Text type="secondary">{d.company} - safety data sheet</Text>
          <Segmented size="small" value={lang} onChange={setLang} options={[{ value: 'en', label: 'EN' }, { value: 'fr', label: 'FR' }]} /></Space>
        <Title level={3} style={{ margin: '4px 0 8px' }}>{d.product_name}</Title>
        <Space wrap style={{ marginBottom: 12 }}>
          {d.signal_word && <Tag color={d.signal_word === 'Danger' ? 'red' : 'orange'} style={{ fontSize: 16, padding: '4px 10px' }}>{(d.signal_word_local || d.signal_word).toUpperCase()}</Tag>}
          {Object.entries(d.pictogram_names || {}).map(([k, v]) => <img key={k} src={`/ghs/${k}.svg`} alt={`${k} ${v}`} title={v} width={64} height={64} />)}
          {d.un_number && <Tag>{d.un_number}</Tag>}
        </Space>
        {d.emergency_phone && (
          <Alert type="error" showIcon icon={<PhoneOutlined />} style={{ marginBottom: 12 }}
            message={<span>Supplier emergency phone: <a href={`tel:${d.emergency_phone.replace(/[^+\d]/g, '')}`}>{d.emergency_phone}</a></span>} />
        )}
        {d.first_aid && <Card size="small" title="First aid" style={{ marginBottom: 12 }}><Paragraph style={{ whiteSpace: 'pre-wrap', margin: 0 }}>{d.first_aid}</Paragraph></Card>}
        {d.ppe && <Card size="small" title="Protective equipment" style={{ marginBottom: 12 }}><Paragraph style={{ whiteSpace: 'pre-wrap', margin: 0 }}>{d.ppe}</Paragraph></Card>}
        {d.storage && <Card size="small" title="Storage" style={{ marginBottom: 12 }}><Paragraph style={{ whiteSpace: 'pre-wrap', margin: 0 }}>{d.storage}</Paragraph></Card>}
        <Descriptions size="small" column={1} items={[
          { key: 's', label: 'Supplier', children: d.supplier || '-' },
          { key: 'c', label: 'CAS numbers', children: (d.cas_numbers || []).join(', ') || '-' },
          { key: 'h', label: 'Hazard statements', children: (d.hazard_statements || []).length ? d.hazard_statements.map((c) => <div key={c}>{c} {d.statements?.[c] || ''}</div>) : '-' },
          { key: 'p', label: 'Precautionary statements', children: (d.precautionary || []).length ? d.precautionary.map((c) => <div key={c}>{c} {d.statements?.[c] || ''}</div>) : '-' },
          { key: 'r', label: 'Sheet revision', children: `${d.revision_date || '-'}${d.version_label ? ` (version ${d.version_label})` : ''}` },
        ]} />
        {d.has_file && <Button type="primary" size="large" block icon={<FilePdfOutlined />} href={fileUrl} target="_blank" rel="noopener noreferrer" style={{ marginTop: 16 }}>Open the full supplier SDS (PDF)</Button>}
        <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 16 }}>
          This is the current revision approved by {d.company || 'your employer'}. The supplier's PDF is the full safety data sheet; read it before use and ask your supervisor if anything is unclear.
        </Paragraph>
      </Card>
    </div>
  );
}
