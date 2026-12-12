// Location SDS page (/sds-site/:token): every current safety data sheet kept at one store or area, for workers who scan
// the QR at the entrance. No sign-in.
import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Alert, Button, Collapse, Empty, Input, Result, Segmented, Space, Spin, Tag, Typography } from 'antd';
import { FilePdfOutlined, PhoneOutlined } from '@ant-design/icons';
import api from '../services/api';
import sdsService, { sdsErr } from '../services/sdsService';

const { Title, Text, Paragraph } = Typography;

export default function PublicSdsSitePage() {
  const { token } = useParams();
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  const [q, setQ] = useState('');
  const [lang, setLang] = useState(/^fr/i.test(navigator.language || '') ? 'fr' : 'en');
  useEffect(() => {
    sdsService.publicSite(token, lang).then((r) => setD(r.data)).catch((e) => setErr(sdsErr(e, 'This location link is not active.')));
  }, [token, lang]);
  const base = String(api.defaults.baseURL || '').replace(/\/$/, '');

  if (err) return <Result status="warning" title="Safety data sheets not available" subTitle={`${err} In an emergency, follow your site emergency procedure.`} />;
  if (!d) return <div style={{ textAlign: 'center', padding: 60 }}><Spin size="large" /></div>;
  const list = d.sheets.filter((s) => `${s.product_name} ${s.supplier} ${s.un_number}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <div style={{ maxWidth: 760, margin: '0 auto', padding: 16 }}>
      <Space style={{ justifyContent: 'space-between', width: '100%' }}><Text type="secondary">{d.company}</Text>
        <Segmented size="small" value={lang} onChange={setLang} options={[{ value: 'en', label: 'EN' }, { value: 'fr', label: 'FR' }]} /></Space>
      <Title level={3} style={{ margin: '4px 0 4px' }}>Safety data sheets: {d.location}</Title>
      <Paragraph type="secondary">{d.sheets.length} chemical(s) with a current SDS kept here. Tap a product for its hazards and first aid.</Paragraph>
      {d.sheets.length > 6 && <Input.Search allowClear placeholder="Search product" value={q} onChange={(e) => setQ(e.target.value)} style={{ marginBottom: 12 }} />}
      {!list.length ? <Empty description="No current safety data sheets for this location." /> : (
        <Collapse items={list.map((s) => ({
          key: s.id,
          label: <Space wrap><b>{s.product_name}</b>{s.signal_word && <Tag color={s.signal_word === 'Danger' ? 'red' : 'orange'}>{(s.signal_word_local || s.signal_word).toUpperCase()}</Tag>}{s.un_number && <Tag>{s.un_number}</Tag>}</Space>,
          children: (
            <div>
              <Space wrap style={{ marginBottom: 8 }}>{Object.entries(s.pictogram_names || {}).map(([k, v]) => <img key={k} src={`/ghs/${k}.svg`} alt={`${k} ${v}`} title={v} width={64} height={64} />)}</Space>
              {s.emergency_phone && <Alert type="error" showIcon icon={<PhoneOutlined />} style={{ marginBottom: 8 }} message={<span>Supplier emergency phone: <a href={`tel:${s.emergency_phone.replace(/[^+\d]/g, '')}`}>{s.emergency_phone}</a></span>} />}
              {s.first_aid && <Paragraph style={{ whiteSpace: 'pre-wrap' }}><b>First aid:</b> {s.first_aid}</Paragraph>}
              {s.ppe && <Paragraph style={{ whiteSpace: 'pre-wrap' }}><b>PPE:</b> {s.ppe}</Paragraph>}
              {s.storage && <Paragraph style={{ whiteSpace: 'pre-wrap' }}><b>Storage:</b> {s.storage}</Paragraph>}
              {!!s.hazard_statements?.length && <Paragraph><b>Hazards:</b>{s.hazard_statements.map((c) => <div key={c}>{c} {s.statements?.[c] || ''}</div>)}</Paragraph>}
              {!!s.precautionary?.length && <Paragraph style={{ fontSize: 13 }}><b>Precautions:</b>{s.precautionary.map((c) => <div key={c}>{c} {s.statements?.[c] || ''}</div>)}</Paragraph>}
              <Text type="secondary" style={{ fontSize: 12 }}>Supplier: {s.supplier || '-'} · Revision {s.revision_date || '-'}</Text>
              {s.has_file && <Button type="primary" block icon={<FilePdfOutlined />} style={{ marginTop: 10 }}
                href={`${base}/public/sds-site/${encodeURIComponent(token)}/file/${s.id}`} target="_blank" rel="noopener noreferrer">Open the full supplier SDS (PDF)</Button>}
            </div>
          ),
        }))} />
      )}
      <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 16 }}>These are the revisions approved by {d.company || 'your employer'}. Read the full SDS before use and ask your supervisor if anything is unclear.</Paragraph>
    </div>
  );
}
