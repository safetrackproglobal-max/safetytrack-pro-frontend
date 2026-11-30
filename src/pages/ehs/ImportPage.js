// Bulk CSV import: download a template, upload, see every row checked with the module's own rules, then import.
// Nothing is saved unless every row is valid. Data: /api/import/<kind>.
import React, { useState } from 'react';
import { Alert, Button, Card, List, Result, Select, Space, Steps, Typography, Upload, message } from 'antd';
import { DownloadOutlined, ImportOutlined, UploadOutlined } from '@ant-design/icons';
import api, { apiPost } from '../../services/api';
import { errText, PageHead, page, saveBlob } from './common';

const { Text, Paragraph } = Typography;
const KINDS = [
  ['equipment', 'Equipment register', 'category: forklift, crane, lifting_gear, mewp, vehicle, harness, ... or other. Dates as YYYY-MM-DD.'],
  ['contractors', 'Contractor firms', 'One firm per row. Duplicates of firms already on your list are refused.'],
  ['legal', 'Legal register', 'category: safety, environment, fire, chemicals, records, management, other.'],
  ['ghg', 'GHG activity data', 'period as YYYY-MM. source_key from the Emissions page (diesel, petrol, natural_gas, electricity_uk, r410a ...) or leave it empty and give description, unit, factor, factor_source, scope.'],
  ['injury_cases', 'Injury cases (past years)', 'outcome: first_aid, medical, restricted, lost_time, fatality. privacy_case: yes or no.'],
];

export default function ImportPage() {
  const [kind, setKind] = useState('equipment');
  const [csv, setCsv] = useState('');
  const [file, setFile] = useState('');
  const [check, setCheck] = useState(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  const info = KINDS.find((k) => k[0] === kind);
  const reset = () => { setCsv(''); setFile(''); setCheck(null); setDone(null); };
  const template = async () => {
    try { const r = await api.get(`/import/${kind}/template.csv`, { responseType: 'blob' }); saveBlob(r.data, `import_${kind}_template.csv`); } catch (e) { message.error('Download failed'); }
  };
  const run = async (commit) => {
    setBusy(true);
    try {
      const r = await apiPost(`/import/${kind}`, { csv, commit });
      if (r.committed) { setDone(r.imported); setCheck(null); } else setCheck(r);
    } catch (e) { message.error(errText(e)); } finally { setBusy(false); }
  };
  return (
    <div style={page}>
      <PageHead icon={<ImportOutlined />} title="Import from a spreadsheet" text="Bring in existing registers in one go. Every row is checked with the same rules as the form, and nothing is saved until all rows pass." />
      <Card style={{ maxWidth: 900 }}>
        {done != null ? <Result status="success" title={`${done} rows imported into the ${info[1].toLowerCase()}`} extra={<Button onClick={reset}>Import another file</Button>} /> : (
          <>
            <Steps size="small" current={check ? 2 : csv ? 1 : 0} items={[{ title: 'Choose and download the template' }, { title: 'Upload your CSV' }, { title: 'Check and import' }]} style={{ marginBottom: 20 }} />
            <Space wrap>
              <Select value={kind} onChange={(k) => { setKind(k); reset(); }} style={{ width: 260 }} options={KINDS.map(([v, l]) => ({ value: v, label: l }))} />
              <Button icon={<DownloadOutlined />} onClick={template}>Download template</Button>
            </Space>
            <Paragraph type="secondary" style={{ marginTop: 8 }}>{info[2]} Save from Excel as "CSV UTF-8". Up to 2,000 rows per file.</Paragraph>
            <Upload accept=".csv,text/csv" maxCount={1} showUploadList={false} beforeUpload={(f) => {
              if (f.size > 3 * 1024 * 1024) { message.error('The file is over 3 MB.'); return false; }
              const rd = new FileReader();
              rd.onload = () => { setCsv(String(rd.result || '')); setFile(f.name); setCheck(null); };
              rd.readAsText(f, 'utf-8');
              return false;
            }}>
              <Button icon={<UploadOutlined />}>{file ? `Change file (${file})` : 'Choose CSV file'}</Button>
            </Upload>
            {csv && !check && <Button type="primary" style={{ marginLeft: 8 }} loading={busy} onClick={() => run(false)}>Check the rows</Button>}
            {check && (
              <div style={{ marginTop: 16 }}>
                <Alert type={check.errors.length ? 'error' : 'success'} showIcon message={`${check.valid} of ${check.rows} rows are valid. ${check.message}`} />
                {check.errors.length > 0 && <List size="small" style={{ marginTop: 8, maxHeight: 320, overflow: 'auto' }} dataSource={check.errors}
                  renderItem={(x) => <List.Item><Text strong>Row {x.row}:</Text>&nbsp;{x.error}</List.Item>} />}
                {!check.errors.length && <Button type="primary" style={{ marginTop: 12 }} loading={busy} onClick={() => run(true)}>Import {check.valid} rows</Button>}
              </div>
            )}
          </>
        )}
      </Card>
    </div>
  );
}
