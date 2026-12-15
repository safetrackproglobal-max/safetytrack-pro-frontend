// Point-of-use SDS page (/sds/:token): what a worker sees after scanning the QR on the store or container.
// English / French official wording, African languages machine translated (English kept underneath), and a Listen
// button for people who cannot read the sheet.
import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Alert, Button, Card, Descriptions, Result, Space, Spin, Tag, Typography } from 'antd';
import { FilePdfOutlined, PhoneOutlined } from '@ant-design/icons';
import api from '../services/api';
import sdsService, { sdsErr } from '../services/sdsService';
import { Both, LangPicker, ListenButton, MachineNote, Statement, speechText, startLang, ui } from '../components/sds/SdsLanguage';

const { Title, Text, Paragraph } = Typography;

export default function PublicSdsPage() {
  const { token } = useParams();
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [lang, setLang] = useState(startLang);
  useEffect(() => {
    setBusy(true);
    sdsService.publicGet(token, lang).then((r) => { setD(r.data); setErr(''); })
      .catch((e) => { if (lang !== 'en') setLang('en'); else setErr(sdsErr(e, 'This safety data sheet link is not active.')); })
      .finally(() => setBusy(false));
  }, [token, lang]);
  const fileUrl = `${String(api.defaults.baseURL || '').replace(/\/$/, '')}/public/sds/${encodeURIComponent(token)}/file`;

  if (err) return <Result status="warning" title="Safety data sheet not available" subTitle={`${err} In an emergency, follow your site emergency procedure.`} />;
  if (!d) return <div style={{ textAlign: 'center', padding: 60 }}><Spin size="large" /></div>;
  const L = d.local && d.local.lang === lang ? d.local : null;
  const pics = L?.pictogram_names || d.pictogram_names || {};
  const sw = L?.signal_word || d.signal_word_local || d.signal_word;
  return (
    <div style={{ maxWidth: 760, margin: '0 auto', padding: 16 }}>
      <Spin spinning={busy}>
        <Card>
          <Space style={{ justifyContent: 'space-between', width: '100%' }} wrap>
            <Text type="secondary">{d.company} - {ui(L, 'Safety data sheet').toLowerCase()}</Text>
            <LangPicker value={lang} onChange={setLang} machine={d.languages_machine} />
          </Space>
          <Title level={3} style={{ margin: '4px 0 8px' }}>{d.product_name}</Title>
          <MachineNote local={L} />
          <Space wrap style={{ marginBottom: 12 }}>
            {d.signal_word && <Tag color={d.signal_word === 'Danger' ? 'red' : 'orange'} style={{ fontSize: 16, padding: '4px 10px' }}>{String(sw).toUpperCase()}</Tag>}
            {Object.entries(pics).map(([k, v]) => <img key={k} src={`/ghs/${k}.svg`} alt={`${k} ${v}`} title={v} width={64} height={64} />)}
            {d.un_number && <Tag>{d.un_number}</Tag>}
          </Space>
          {(d.voice || L) && <div style={{ marginBottom: 12 }}><ListenButton block path={`/public/sds/${encodeURIComponent(token)}/audio`} lang={lang} local={L} voiceLangs={d.voice_langs} text={speechText(d, L)} /></div>}
          {d.emergency_phone && (
            <Alert type="error" showIcon icon={<PhoneOutlined />} style={{ marginBottom: 12 }}
              message={<span>{ui(L, 'Supplier emergency phone')}: <a href={`tel:${d.emergency_phone.replace(/[^+\d]/g, '')}`}>{d.emergency_phone}</a></span>} />
          )}
          {d.first_aid && <Card size="small" title={ui(L, 'First aid')} style={{ marginBottom: 12 }}><Both local={L} field="first_aid" en={d.first_aid} /></Card>}
          {d.ppe && <Card size="small" title={ui(L, 'Protective equipment')} style={{ marginBottom: 12 }}><Both local={L} field="ppe" en={d.ppe} /></Card>}
          {d.storage && <Card size="small" title={ui(L, 'Storage')} style={{ marginBottom: 12 }}><Both local={L} field="storage" en={d.storage} /></Card>}
          <Descriptions size="small" column={1} items={[
            { key: 's', label: 'Supplier', children: d.supplier || '-' },
            { key: 'c', label: 'CAS numbers', children: (d.cas_numbers || []).join(', ') || '-' },
            { key: 'h', label: ui(L, 'Hazard statements'), children: (d.hazard_statements || []).length ? <div style={{ width: '100%' }}>{d.hazard_statements.map((c) => <Statement key={c} local={L} code={c} en={d.statements?.[c] || ''} />)}</div> : '-' },
            { key: 'p', label: ui(L, 'Precautionary statements'), children: (d.precautionary || []).length ? <div style={{ width: '100%' }}>{d.precautionary.map((c) => <Statement key={c} local={L} code={c} en={d.statements?.[c] || ''} />)}</div> : '-' },
            { key: 'r', label: 'Sheet revision', children: `${d.revision_date || '-'}${d.version_label ? ` (version ${d.version_label})` : ''}` },
          ]} />
          {d.has_file && <Button type="primary" size="large" block icon={<FilePdfOutlined />} href={fileUrl} target="_blank" rel="noopener noreferrer" style={{ marginTop: 16 }}>{ui(L, 'Open the full supplier safety data sheet')} (PDF)</Button>}
          <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 16 }}>
            This is the current revision approved by {d.company || 'your employer'}. The supplier's PDF is the full safety data sheet; read it before use and ask your supervisor if anything is unclear.
          </Paragraph>
        </Card>
      </Spin>
    </div>
  );
}
