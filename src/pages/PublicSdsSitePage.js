// Location SDS page (/sds-site/:token): every current safety data sheet kept at one store or area, for workers who scan
// the QR at the entrance. No sign-in.
import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Alert, Button, Collapse, Empty, Input, Result, Space, Spin, Tag, Typography } from 'antd';
import { FilePdfOutlined, PhoneOutlined } from '@ant-design/icons';
import api from '../services/api';
import sdsService, { sdsErr } from '../services/sdsService';
import { Both, LangPicker, ListenButton, MachineNote, Statement, speechText, startLang, ui } from '../components/sds/SdsLanguage';

const { Title, Text, Paragraph } = Typography;

export default function PublicSdsSitePage() {
  const { token } = useParams();
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [lang, setLang] = useState(startLang);
  useEffect(() => {
    setBusy(true);
    sdsService.publicSite(token, lang).then((r) => { setD(r.data); setErr(''); })
      .catch((e) => { if (lang !== 'en') setLang('en'); else setErr(sdsErr(e, 'This location link is not active.')); })
      .finally(() => setBusy(false));
  }, [token, lang]);
  const base = String(api.defaults.baseURL || '').replace(/\/$/, '');

  if (err) return <Result status="warning" title="Safety data sheets not available" subTitle={`${err} In an emergency, follow your site emergency procedure.`} />;
  if (!d) return <div style={{ textAlign: 'center', padding: 60 }}><Spin size="large" /></div>;
  const list = d.sheets.filter((s) => `${s.product_name} ${s.supplier} ${s.un_number}`.toLowerCase().includes(q.toLowerCase()));
  const loc = (s) => (s.local && s.local.lang === lang ? s.local : null);
  const first = d.sheets.map(loc).find(Boolean);
  return (
    <div style={{ maxWidth: 760, margin: '0 auto', padding: 16 }}>
      <Spin spinning={busy}>
      <Space style={{ justifyContent: 'space-between', width: '100%' }} wrap><Text type="secondary">{d.company}</Text>
        <LangPicker value={lang} onChange={setLang} machine={d.languages_machine} /></Space>
      <Title level={3} style={{ margin: '4px 0 4px' }}>Safety data sheets: {d.location}</Title>
      <MachineNote local={first} />
      <Paragraph type="secondary">{d.sheets.length} chemical(s) with a current SDS kept here. Tap a product for its hazards and first aid.</Paragraph>
      {d.sheets.length > 6 && <Input.Search allowClear placeholder="Search product" value={q} onChange={(e) => setQ(e.target.value)} style={{ marginBottom: 12 }} />}
      {!list.length ? <Empty description="No current safety data sheets for this location." /> : (
        <Collapse items={list.map((s) => { const L = loc(s); return {
          key: s.id,
          label: <Space wrap><b>{s.product_name}</b>{s.signal_word && <Tag color={s.signal_word === 'Danger' ? 'red' : 'orange'}>{String(L?.signal_word || s.signal_word_local || s.signal_word).toUpperCase()}</Tag>}{s.un_number && <Tag>{s.un_number}</Tag>}</Space>,
          children: (
            <div>
              <Space wrap style={{ marginBottom: 8 }}>{Object.entries(L?.pictogram_names || s.pictogram_names || {}).map(([k, v]) => <img key={k} src={`/ghs/${k}.svg`} alt={`${k} ${v}`} title={v} width={64} height={64} />)}</Space>
              {(d.voice || L) && <div style={{ marginBottom: 8 }}><ListenButton path={`/public/sds-site/${encodeURIComponent(token)}/audio/${s.id}`} lang={lang} local={L} voiceLangs={d.voice_langs} text={speechText(s, L)} /></div>}
              {s.emergency_phone && <Alert type="error" showIcon icon={<PhoneOutlined />} style={{ marginBottom: 8 }} message={<span>{ui(L, 'Supplier emergency phone')}: <a href={`tel:${s.emergency_phone.replace(/[^+\d]/g, '')}`}>{s.emergency_phone}</a></span>} />}
              {s.first_aid && <Paragraph><b>{ui(L, 'First aid')}:</b> <Both local={L} field="first_aid" en={s.first_aid} /></Paragraph>}
              {s.ppe && <Paragraph><b>{ui(L, 'Protective equipment')}:</b> <Both local={L} field="ppe" en={s.ppe} /></Paragraph>}
              {s.storage && <Paragraph><b>{ui(L, 'Storage')}:</b> <Both local={L} field="storage" en={s.storage} /></Paragraph>}
              {!!s.hazard_statements?.length && <Paragraph><b>{ui(L, 'Hazard statements')}:</b>{s.hazard_statements.map((c) => <Statement key={c} local={L} code={c} en={s.statements?.[c] || ''} />)}</Paragraph>}
              {!!s.precautionary?.length && <Paragraph style={{ fontSize: 13 }}><b>{ui(L, 'Precautionary statements')}:</b>{s.precautionary.map((c) => <Statement key={c} local={L} code={c} en={s.statements?.[c] || ''} />)}</Paragraph>}
              <Text type="secondary" style={{ fontSize: 12 }}>Supplier: {s.supplier || '-'} · Revision {s.revision_date || '-'}</Text>
              {s.has_file && <Button type="primary" block icon={<FilePdfOutlined />} style={{ marginTop: 10 }}
                href={`${base}/public/sds-site/${encodeURIComponent(token)}/file/${s.id}`} target="_blank" rel="noopener noreferrer">{ui(L, 'Open the full supplier safety data sheet')} (PDF)</Button>}
            </div>
          ),
        }; })} />
      )}
      <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 16 }}>These are the revisions approved by {d.company || 'your employer'}. Read the full SDS before use and ask your supervisor if anything is unclear.</Paragraph>
      </Spin>
    </div>
  );
}
