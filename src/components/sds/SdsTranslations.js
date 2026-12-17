// Review the machine translations used on the public SDS pages and the offline QR. A supervisor who speaks the
// language corrects or confirms each line; approved wording is used for this company instead of the machine one.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Button, Card, Input, Modal, Progress, Segmented, Select, Space, Table, Tag, Typography, message } from 'antd';
import { CheckOutlined } from '@ant-design/icons';
import sdsService, { sdsErr } from '../../services/sdsService';
import { apiGet, apiPut } from '../../services/api';

const { Paragraph, Text } = Typography;

function Row({ row, lang, onSaved }) {
  const [v, setV] = useState(row.out || '');
  const [busy, setBusy] = useState(false);
  useEffect(() => setV(row.out || ''), [row.out]);
  const save = () => {
    if (!v.trim()) return;
    setBusy(true);
    sdsService.saveTranslation(lang, row.src, v.trim()).then(() => { message.success('Wording approved'); onSaved(row.src, v.trim()); })
      .catch((e) => message.error(sdsErr(e))).finally(() => setBusy(false));
  };
  return (
    <Space.Compact style={{ width: '100%' }}>
      <Input.TextArea dir={['ar', 'ur', 'fa'].includes(lang) ? 'rtl' : undefined} autoSize={{ minRows: 1, maxRows: 6 }} value={v} onChange={(e) => setV(e.target.value)} placeholder="Not translated yet" />
      <Button type={row.approved && v === row.out ? 'default' : 'primary'} icon={<CheckOutlined />} loading={busy} onClick={save}>
        {row.approved && v === row.out ? 'Approved' : 'Approve'}
      </Button>
    </Space.Compact>
  );
}

// languages the company's workers use: every current sheet is translated into them ahead, so the first scan never waits
function Ahead({ languages }) {
  const [d, setD] = useState(null);
  const [langs, setLangs] = useState([]);
  const [saving, setSaving] = useState(false);
  const load = useCallback(() => apiGet('/sds/languages').then((r) => { setD(r.data); setLangs(r.data.langs); }).catch(() => setD(null)), []);
  useEffect(() => { load(); }, [load]);
  if (!d) return null;
  const save = async () => {
    setSaving(true);
    try { await apiPut('/sds/languages', { langs }); message.success('Saved: translation has started in the background'); setTimeout(load, 4000); }
    catch (e) { message.error(sdsErr(e)); } finally { setSaving(false); }
  };
  return (
    <Card size="small" style={{ marginBottom: 12 }} title="Languages your workers use (translated ahead)"
      extra={<Button size="small" onClick={load}>Refresh</Button>}>
      <Space wrap style={{ width: '100%' }}>
        <Select mode="multiple" style={{ minWidth: 360 }} value={langs} onChange={setLangs} maxCount={d.max} optionFilterProp="label" placeholder="Choose up to 8"
          options={Object.entries(d.options || languages || {}).map(([value, label]) => ({ value, label }))} />
        <Button type="primary" loading={saving} onClick={save}>Save and translate</Button>
      </Space>
      <div style={{ marginTop: 8 }}>
        {(d.progress?.languages || []).map((x) => (
          <Tag key={x.lang} color={x.lines && x.done >= x.lines ? 'green' : 'blue'}>
            {x.name}: {x.lines ? Math.round((100 * x.done) / x.lines) : 0}% of {d.progress.sheets} sheet(s){x.pending ? ' (in progress)' : ''}
          </Tag>))}
      </div>
      <Text type="secondary" style={{ fontSize: 12 }}>Every current sheet is translated into these languages in the background, and each new sheet when it is approved,
        so the first worker who scans a QR does not wait. African languages take a few minutes per sheet.</Text>
    </Card>
  );
}

export default function SdsTranslations({ open, onClose, languages }) {
  const codes = Object.keys(languages || {});
  const [lang, setLang] = useState(codes.includes('twi') ? 'twi' : codes[0] || 'twi');
  const [d, setD] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [show, setShow] = useState('todo');

  const load = useCallback((fetch) => {
    setBusy(true); setErr('');
    sdsService.translations(lang, fetch).then((r) => setD(r.data)).catch((e) => setErr(sdsErr(e, 'Could not load the translations.'))).finally(() => setBusy(false));
  }, [lang]);
  useEffect(() => { if (open) load(false); }, [open, load]);

  const rows = useMemo(() => (d?.rows || []).filter((r) => show === 'all' || !r.approved), [d, show]);
  const approved = (d?.rows || []).filter((r) => r.approved).length;
  const total = d?.rows?.length || 0;
  const onSaved = (src, out) => setD((x) => ({ ...x, rows: x.rows.map((r) => (r.src === src ? { ...r, out, approved: true } : r)) }));

  return (
    <Modal open={open} onCancel={onClose} footer={null} width={980} destroyOnClose title="Languages on the public SDS pages">
      <Paragraph type="secondary">
        Workers can choose these languages when they scan a QR, and press Listen to hear the summary. The wording is machine translated
        at first. Ask someone who speaks the language to check each line and approve it: approved wording is then used for your company.
        English always stays on the page as the reference.
      </Paragraph>
      <Ahead languages={languages} />
      {d && !d.enabled && <Alert type="warning" showIcon style={{ marginBottom: 12 }} message="Translation is not switched on for this server yet." />}
      <Space wrap style={{ marginBottom: 12 }}>
        <Select value={lang} onChange={setLang} style={{ minWidth: 220 }} showSearch optionFilterProp="label" virtual={false} listHeight={420} options={Object.entries(languages || {}).map(([k, n]) => ({ value: k, label: n }))} />
        <Segmented value={show} onChange={setShow} options={[{ value: 'todo', label: 'Still to check' }, { value: 'all', label: 'All lines' }]} />
        <Button loading={busy} onClick={() => load(true)}>Translate missing lines</Button>
        {total > 0 && <Space><Progress type="circle" size={36} percent={Math.round((approved / total) * 100)} /><Text>{approved} of {total} approved</Text></Space>}
      </Space>
      {err && <Alert type="error" showIcon message={err} style={{ marginBottom: 12 }} />}
      <Table size="small" rowKey="src" loading={busy} dataSource={rows} pagination={{ pageSize: 12 }}
        locale={{ emptyText: show === 'todo' && total ? 'Every line is approved.' : 'Nothing to translate yet: approve a current SDS first.' }}
        columns={[
          { title: 'English (reference)', dataIndex: 'src', width: '42%', render: (t, r) => <span>{t} {r.approved && <Tag color="green">approved</Tag>}</span> },
          { title: languages?.[lang] || lang, key: 'out', render: (_, r) => <Row row={r} lang={lang} onSaved={onSaved} /> },
        ]} />
    </Modal>
  );
}
