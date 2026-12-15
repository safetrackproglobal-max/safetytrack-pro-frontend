// SDS lookup (2026-12-19): fill an SDS register entry from PubChem (free chemical database; only the name or CAS number is
// sent), and check a sheet's hazards against the reference classification of its substance. Server: app.py "SDS LOOKUP".
// The supplier's sheet stays the document of record: suggestions only fill empty fields and every one is to be checked.
import React, { useState } from 'react';
import { Alert, Button, Card, Input, List, Select, Space, Tag, Typography, message } from 'antd';
import { ExperimentOutlined, SearchOutlined } from '@ant-design/icons';
import sdsService, { sdsErr } from '../../services/sdsService';

const { Text } = Typography;
const ARR = ['cas_numbers', 'hazard_statements', 'precautionary', 'pictograms'];

export function PubchemFill({ form }) {
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);
  const [hits, setHits] = useState(null);
  const [note, setNote] = useState('');
  const [got, setGot] = useState(null);
  const search = async () => {
    if (q.trim().length < 2) return;
    setBusy(true); setGot(null); setNote('');
    try { const r = await sdsService.lookup(q.trim()); setHits(r.data || []); setNote(r.note || ''); } catch (e) { message.error(sdsErr(e)); } finally { setBusy(false); }
  };
  const use = async (cid) => {
    setBusy(true);
    try {
      const r = await sdsService.lookupDetail(cid);
      const d = r.data; const cur = form.getFieldsValue(); const set = {}; const filled = [];
      Object.entries(d.fields).forEach(([k, v]) => {
        const empty = cur[k] === undefined || cur[k] === null || cur[k] === '' || (Array.isArray(cur[k]) && !cur[k].length);
        if (!empty) return;
        set[k] = ARR.includes(k) ? String(v).split(',').filter(Boolean) : v;
        filled.push(k);
      });
      form.setFieldsValue(set);
      setGot({ ...d, filled }); setHits(null);
    } catch (e) { message.error(sdsErr(e)); } finally { setBusy(false); }
  };
  return (
    <Card size="small" style={{ margin: '10px 0', borderRadius: 10, background: '#f7fbff' }} data-testid="sds-pubchem"
      title={<span><ExperimentOutlined /> Fill from the chemical database</span>}>
      <Space.Compact style={{ width: '100%' }}>
        <Input value={q} onChange={(e) => setQ(e.target.value)} onPressEnter={search} maxLength={120} placeholder="Substance name or CAS number, e.g. acetone or 67-64-1" />
        <Button icon={<SearchOutlined />} loading={busy} onClick={search}>Search</Button>
      </Space.Compact>
      {hits && (hits.length ? (
        <List size="small" style={{ marginTop: 6 }} dataSource={hits} renderItem={(h) => (
          <List.Item actions={[<Button key="u" size="small" type="primary" onClick={() => use(h.cid)}>Use</Button>]}>
            <span><b>{h.name}</b> <Text type="secondary" style={{ fontSize: 12 }}>{h.formula}</Text></span>
          </List.Item>)} />) : <Alert style={{ marginTop: 6 }} type="info" showIcon message={note || 'Nothing found.'} />)}
      {got && (
        <div style={{ marginTop: 8 }}>
          <Alert type="success" showIcon message={`Filled ${got.filled.length} empty field(s) from ${got.fields.product_name}.`}
            description={<span style={{ fontSize: 12 }}>Classification from: {got.sources.classification || 'not given'}{got.sources.other_classifications ? ` (and ${got.sources.other_classifications} other source(s))` : ''}. Fields you had already filled were kept. <a href={got.pubchem_url} target="_blank" rel="noreferrer">Open the source record</a>{got.erg_url ? <> · <a href={got.erg_url} target="_blank" rel="noreferrer">Emergency response guide</a></> : null}</span>} />
          {got.un_note && (
            <Space style={{ marginTop: 6 }} wrap>
              <Text type="warning" style={{ fontSize: 12 }}>{got.un_note}</Text>
              <Select size="small" style={{ minWidth: 280 }} placeholder="Choose the UN number on the sheet" onChange={(v) => { const o = got.un_options.find((x) => x.un === v); form.setFieldsValue({ un_number: `UN${v}`, shipping_name: o?.shipping_name || undefined }); }}
                options={got.un_options.map((o) => ({ value: o.un, label: `UN${o.un}${o.shipping_name ? `: ${o.shipping_name.slice(0, 70)}` : ''}` }))} />
            </Space>)}
          <div style={{ marginTop: 4 }}><Text type="secondary" style={{ fontSize: 11 }}>{got.note}</Text></div>
        </div>)}
    </Card>
  );
}

export function ReferenceCheck({ sheetId }) {
  const [busy, setBusy] = useState(false);
  const [r, setR] = useState(null);
  const run = async () => {
    setBusy(true);
    try { const x = await sdsService.checkReference(sheetId); setR(x.data); } catch (e) { message.error(sdsErr(e)); } finally { setBusy(false); }
  };
  return (
    <Card size="small" style={{ marginBottom: 12 }} title="Check the hazards against the reference classification" data-testid="sds-refcheck"
      extra={<Button size="small" loading={busy} onClick={run}>{r ? 'Check again' : 'Check'}</Button>}>
      {!r ? <Text type="secondary" style={{ fontSize: 12 }}>Compares the H codes, pictograms and signal word on this sheet with the reference classification of its substance (single-substance sheets).</Text>
        : !r.checked ? <Text type="secondary">{r.reason}</Text> : (
          <div style={{ fontSize: 13 }}>
            {r.same ? <Alert type="success" showIcon message={`Same hazards as the reference for ${r.substance} (CAS ${r.cas}).`} /> : (
              <>
                {!!r.missing_h.length && <div><Text strong>In the reference, not on the sheet: </Text>{r.missing_h.map((c) => <Tag key={c} color="red">{c}</Tag>)}</div>}
                {!!r.extra_h.length && <div style={{ marginTop: 4 }}><Text strong>On the sheet, not in the reference: </Text>{r.extra_h.map((c) => <Tag key={c}>{c}</Tag>)}</div>}
                {!!r.missing_pictograms.length && <div style={{ marginTop: 4 }}><Text strong>Pictograms missing: </Text>{r.missing_pictograms.map((c) => <Tag key={c} color="red">{c}</Tag>)}</div>}
                {!!r.extra_pictograms.length && <div style={{ marginTop: 4 }}><Text strong>Extra pictograms: </Text>{r.extra_pictograms.map((c) => <Tag key={c}>{c}</Tag>)}</div>}
                {(r.signal_sheet || null) !== (r.signal_reference || null) && <div style={{ marginTop: 4 }}><Text strong>Signal word: </Text>sheet {r.signal_sheet || 'none'} · reference {r.signal_reference || 'none'}</div>}
              </>)}
            <div style={{ marginTop: 6 }}><Text type="secondary" style={{ fontSize: 12 }}>{r.note} Reference: {r.source || 'chemical database'}. <a href={r.pubchem_url} target="_blank" rel="noreferrer">Open the source record</a></Text></div>
          </div>)}
    </Card>
  );
}
