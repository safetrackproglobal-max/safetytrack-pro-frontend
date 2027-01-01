// Settings > Import (company administrators): people, sites, equipment and contractors from a spreadsheet.
// Upload -> every row checked (nothing saved) -> import the good rows; the others are listed with the reason.
import React, { useState } from 'react';
import { Alert, Button, Card, Checkbox, Segmented, Space, Table, Tag, Typography, Upload, message } from 'antd';
import { DownloadOutlined, UploadOutlined } from '@ant-design/icons';
import api from '../../services/api';

const { Text, Paragraph } = Typography;
const KINDS = [
  { value: 'people', label: 'People', hint: 'Name and e-mail are needed. Position, department, staff ID, phone, home site and access role are optional.' },
  { value: 'sites', label: 'Sites', hint: 'Name is needed. Put regions above their sites; "parent" is the name of the unit it sits under.' },
  { value: 'equipment', label: 'Equipment', hint: 'Name is needed. Each item gets the next tag number and its own QR code.' },
  { value: 'contractors', label: 'Contractors', hint: 'Firm name is needed. Firms are added as pending, for approval as usual.' },
  { value: 'training', label: 'Training', hint: 'The course and the person are needed (e-mail, staff ID or name). The person must be in SafeTrack already. Records go into the competence matrix.' },
];

export default function BulkImport() {
  const [kind, setKind] = useState('people');
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [done, setDone] = useState(null);
  const [welcome, setWelcome] = useState(false);
  const [busy, setBusy] = useState('');
  const send = async (commit, f = file) => {
    const fd = new FormData(); fd.append('file', f); if (welcome) fd.append('send_welcome', 'true');
    setBusy(commit ? 'commit' : 'preview');
    try {
      const r = await api.post(`/enterprise/import/${kind}/${commit ? 'commit' : 'preview'}`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      if (commit) { setDone(r.data); setPreview(null); setFile(null); message.success(`${r.data.ok} added`); } else setPreview(r.data);
    } catch (e) { message.error((e.response && e.response.data && e.response.data.error) || 'Could not read the file.'); }
    setBusy('');
  };
  const template = async () => {
    try {
      const r = await api.get(`/enterprise/import/${kind}/template.csv`, { responseType: 'blob' });
      const u = URL.createObjectURL(r.data); const a = document.createElement('a'); a.href = u; a.download = `safetrack-${kind}-template.csv`; a.click();
      setTimeout(() => URL.revokeObjectURL(u), 30000);
    } catch (e) { message.error('Could not download the template.'); }
  };
  const k = KINDS.find((x) => x.value === kind);
  const shown = (done || preview);
  const cols = shown && shown.rows.length ? Object.keys(shown.rows.reduce((a, r) => ({ ...a, ...r.data }), {})) : [];
  return (
    <Card title="Import from a spreadsheet">
      <Paragraph type="secondary">Add many people, sites, equipment items, contractors or training records at once from a CSV or Excel file (up to 2000 rows). You see every row checked first; nothing is saved until you press Import. Column names are matched loosely, so your own headings usually work.</Paragraph>
      <Space direction="vertical" style={{ width: '100%' }}>
        <Segmented value={kind} onChange={(v) => { setKind(v); setPreview(null); setDone(null); setFile(null); }} options={KINDS.map(({ value, label }) => ({ value, label }))} />
        <Text type="secondary">{k.hint}</Text>
        <Space wrap>
          <Button icon={<DownloadOutlined />} onClick={template}>Download the template</Button>
          <Upload accept=".csv,.xlsx" maxCount={1} showUploadList={false} beforeUpload={(f) => { setFile(f); setDone(null); send(false, f); return false; }}>
            <Button type="primary" icon={<UploadOutlined />} loading={busy === 'preview'}>Choose a file and check it</Button>
          </Upload>
          {kind === 'people' && <Checkbox checked={welcome} onChange={(e) => setWelcome(e.target.checked)}>Send each new person a welcome e-mail with a first password</Checkbox>}
        </Space>
        {kind === 'people' && !welcome && <Text type="secondary" style={{ fontSize: 12 }}>Without the welcome e-mail, people sign in with company SSO or use "Forgot password" to set their own.</Text>}
        {preview && (
          <Alert type={preview.errors ? 'warning' : 'success'} showIcon
            message={`${preview.ok} row(s) ready to import${preview.errors ? `, ${preview.errors} will be skipped` : ''}${preview.warnings ? ` (${preview.warnings} with a note)` : ''}.`}
            description={<Space direction="vertical">
              {preview.ignored_columns && preview.ignored_columns.length > 0 && <Text type="secondary">Columns not used: {preview.ignored_columns.join(', ')}</Text>}
              <Button type="primary" disabled={!preview.ok} loading={busy === 'commit'} onClick={() => send(true)}>Import {preview.ok} row(s)</Button>
            </Space>} />
        )}
        {done && <Alert type={done.errors ? 'warning' : 'success'} showIcon message={`Done: ${done.ok} added, ${done.errors} skipped.`} />}
        {shown && (
          <Table size="small" rowKey="row" pagination={{ pageSize: 25 }} dataSource={shown.rows} scroll={{ x: true }}
            columns={[
              { title: 'Row', dataIndex: 'row', width: 60 },
              { title: 'Result', key: 's', width: 110, render: (_, r) => (r.status === 'ok' ? <Tag color={done ? 'green' : 'blue'}>{done ? 'added' : 'ready'}</Tag> : <Tag color="red">skipped</Tag>) },
              ...cols.map((c) => ({ title: c.replace(/_/g, ' '), key: c, render: (_, r) => r.data[c] || '' })),
              { title: 'Notes', key: 'm', render: (_, r) => (r.messages || []).map((m, i) => <div key={i}><Text type={r.status === 'ok' ? 'secondary' : 'danger'}>{m}</Text></div>) }]} />
        )}
      </Space>
    </Card>
  );
}
