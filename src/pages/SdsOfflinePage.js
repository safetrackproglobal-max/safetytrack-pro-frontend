// /sds-offline: the safety data sheets saved on this device. Works with no signal and no sign-in (site kiosk / phone).
import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Button, Collapse, Empty, Input, Result, Segmented, Select, Space, Spin, Tag, Typography } from 'antd';
import { FilePdfOutlined, PhoneOutlined, WifiOutlined } from '@ant-design/icons';
import { loadOffline, offlineFileUrl, offlineMeta, offlinePictos, saveOffline } from '../services/sdsOffline';

const { Title, Text, Paragraph } = Typography;
const hasLogin = () => {
  try { return !!(localStorage.getItem('authToken') || localStorage.getItem('token')); } catch (e) { return false; }
};

export default function SdsOfflinePage() {
  const [pack, setPack] = useState(undefined);
  const [meta, setMeta] = useState(null);
  const [pics, setPics] = useState({});
  const [lang, setLang] = useState(/^fr/i.test(navigator.language || '') ? 'fr' : 'en');
  const [q, setQ] = useState('');
  const [loc, setLoc] = useState('');
  const [online, setOnline] = useState(navigator.onLine);
  const [refreshing, setRefreshing] = useState(false);

  const reload = async () => {
    setPack(await loadOffline()); setMeta(await offlineMeta()); setPics(await offlinePictos().catch(() => ({})));
  };
  useEffect(() => {
    reload();
    const on = () => setOnline(true); const off = () => setOnline(false);
    window.addEventListener('online', on); window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);
  // with signal and a signed-in user, a copy older than a day is refreshed by itself
  useEffect(() => {
    if (!online || !meta || !hasLogin() || refreshing) return;
    if (Date.now() - new Date(meta.saved_at).getTime() < 24 * 3600 * 1000) return;
    setRefreshing(true);
    saveOffline().then(reload).catch(() => {}).finally(() => setRefreshing(false));
  }, [online, meta]);

  const locations = useMemo(() => [...new Set((pack?.sheets || []).flatMap((s) => s.locations || []))].sort(), [pack]);
  const list = useMemo(() => (pack?.sheets || []).filter((s) => (!loc || (s.locations || []).includes(loc))
    && `${s.product_name} ${s.supplier} ${s.un_number} ${(s.chemicals || []).join(' ')}`.toLowerCase().includes(q.toLowerCase())), [pack, q, loc]);

  if (pack === undefined) return <div style={{ textAlign: 'center', padding: 60 }}><Spin size="large" /></div>;
  if (!pack) {
    return <Result status="info" title="No safety data sheets saved on this device"
      subTitle="With signal, sign in to SafeTrack Pro, open Safety data sheets and click &quot;Save for offline use&quot;. They will then open here without signal." />;
  }
  const savedDays = meta ? Math.floor((Date.now() - new Date(meta.saved_at).getTime()) / 86400000) : 0;
  const names = pack.pictogram_names?.[lang] || pack.pictogram_names?.en || {};
  const openPdf = async (s) => {
    const url = await offlineFileUrl(s.id);
    if (!url) return;
    const w = window.open(url, '_blank');
    if (!w) { const a = document.createElement('a'); a.href = url; a.download = `${s.product_name}_SDS.pdf`; document.body.appendChild(a); a.click(); a.remove(); }
  };
  return (
    <div style={{ maxWidth: 820, margin: '0 auto', padding: 16 }} data-testid="sds-offline">
      <Space style={{ justifyContent: 'space-between', width: '100%' }} wrap>
        <Text type="secondary">{pack.company} - safety data sheets on this device</Text>
        <Space>
          <Tag icon={<WifiOutlined />} color={online ? 'green' : 'default'}>{online ? 'online' : 'no signal'}</Tag>
          <Segmented size="small" value={lang} onChange={setLang} options={Object.entries(pack.languages || { en: 'English' }).map(([k]) => ({ value: k, label: k.toUpperCase() }))} />
        </Space>
      </Space>
      <Title level={3} style={{ margin: '6px 0' }}>Safety data sheets</Title>
      <Paragraph type="secondary" style={{ marginBottom: 8 }}>
        {pack.sheets.length} sheet(s), saved {meta ? new Date(meta.saved_at).toLocaleString() : ''}{refreshing ? ' - updating...' : ''}.
      </Paragraph>
      {savedDays >= 7 && <Alert type="warning" showIcon style={{ marginBottom: 8 }} message={`This copy is ${savedDays} days old. Connect to update it: a sheet may have a newer revision.`} />}
      {meta?.skipped?.length > 0 && <Alert type="info" showIcon style={{ marginBottom: 8 }} message={`PDF not saved for: ${meta.skipped.join(', ')}. The summary below is still available.`} />}
      <Space wrap style={{ marginBottom: 12, width: '100%' }}>
        <Input.Search allowClear placeholder="Search product, chemical or UN number" value={q} onChange={(e) => setQ(e.target.value)} style={{ width: 300 }} />
        {locations.length > 0 && <Select allowClear placeholder="All locations" value={loc || undefined} onChange={(v) => setLoc(v || '')} style={{ minWidth: 220 }}
          options={locations.map((l) => ({ value: l, label: l }))} />}
      </Space>
      {!list.length ? <Empty description="No sheet matches." /> : (
        <Collapse items={list.map((s) => ({
          key: s.id,
          label: <Space wrap><b>{s.product_name}</b>{s.signal_word && <Tag color={s.signal_word === 'Danger' ? 'red' : 'orange'}>{(s.signal_local?.[lang] || s.signal_word).toUpperCase()}</Tag>}{s.un_number && <Tag>{s.un_number}</Tag>}</Space>,
          children: (
            <div>
              <Space wrap style={{ marginBottom: 8 }}>{(s.pictograms || []).map((p) => (pics[p]
                ? <img key={p} src={pics[p]} alt={`${p} ${names[p] || ''}`} title={names[p]} width={64} height={64} />
                : <Tag key={p}>{p} {names[p]}</Tag>))}</Space>
              {s.emergency_phone && <Alert type="error" showIcon icon={<PhoneOutlined />} style={{ marginBottom: 8 }} message={<span>Supplier emergency phone: <a href={`tel:${s.emergency_phone.replace(/[^+\d]/g, '')}`}>{s.emergency_phone}</a></span>} />}
              {s.first_aid && <Paragraph style={{ whiteSpace: 'pre-wrap' }}><b>First aid:</b> {s.first_aid}</Paragraph>}
              {s.ppe && <Paragraph style={{ whiteSpace: 'pre-wrap' }}><b>PPE:</b> {s.ppe}</Paragraph>}
              {s.storage && <Paragraph style={{ whiteSpace: 'pre-wrap' }}><b>Storage:</b> {s.storage}</Paragraph>}
              {!!s.hazard_statements?.length && <Paragraph><b>Hazards:</b>{s.hazard_statements.map((c) => <div key={c}>{c} {s.statements?.[lang]?.[c] || s.statements?.en?.[c] || ''}</div>)}</Paragraph>}
              {!!s.precautionary?.length && <Paragraph style={{ fontSize: 13 }}><b>Precautions:</b>{s.precautionary.map((c) => <div key={c}>{c} {s.statements?.[lang]?.[c] || s.statements?.en?.[c] || ''}</div>)}</Paragraph>}
              {!!s.regulatory?.length && <Paragraph>{s.regulatory.map((r) => <Tag key={r.key} color="red">{r.label}</Tag>)}</Paragraph>}
              <Text type="secondary" style={{ fontSize: 12 }}>Supplier: {s.supplier || '-'} · Revision {s.revision_date || '-'}{s.locations?.length ? ` · Kept at: ${s.locations.join(', ')}` : ''}</Text>
              {s.has_file && <Button type="primary" block icon={<FilePdfOutlined />} style={{ marginTop: 10 }} onClick={() => openPdf(s)}>Open the full supplier SDS (PDF)</Button>}
            </div>
          ),
        }))} />
      )}
      <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 16 }}>A copy saved on this device for use without signal. The current revisions are in SafeTrack Pro.</Paragraph>
    </div>
  );
}
