// Reports > Report builder > Document reports: the register of documents with filters, and the list of what you exported before.
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Col, DatePicker, Empty, Popconfirm, Row, Select, Space, Spin, Table, Tag, Typography, message } from 'antd';
import { FileExcelOutlined, FilePdfOutlined } from '@ant-design/icons';
import api from '../../services/api';
import { exportRows } from '../../utils/exportRows';

const { Text } = Typography;
const words = (v) => String(v || '').replace(/_/g, ' ');
const day = (v) => (v ? new Date(v).toLocaleDateString() : '');
const COLS = [['title', 'Title'], ['document_type', 'Type'], ['status', 'Status'], ['version', 'Version'], ['created_by', 'Made by'], ['created_at', 'Made on'], ['updated_at', 'Last change']];
const cell = (k, v) => (k.endsWith('_at') ? day(v) : k === 'title' || k === 'created_by' || k === 'version' ? v ?? '' : words(v));

export const noteExport = (b) => api.post('/reports/export-history', b).catch(() => {});

export function DocumentReport({ start }) {
  const [all, setAll] = useState(null); const [bad, setBad] = useState(''); const [f, setF] = useState(start || {}); const [range, setRange] = useState(null);
  useEffect(() => {
    let on = true;
    api.post('/dm-documents/custom-reports/run', { data_source: 'documents', limit: 5000, sort_by: [{ field: 'updated_at', direction: 'desc' }] }).then((r) => { if (on) setAll(r.data.rows || []); }).catch(() => { if (on) setBad('The documents could not be loaded. Try again.'); });
    return () => { on = false; };
  }, []);
  if (bad) return <Alert type="error" showIcon message={bad} />;
  if (!all) return <Spin />;
  const pick = (k) => [...new Set(all.map((r) => r[k]).filter(Boolean))].sort().map((v) => ({ value: v, label: words(v) }));
  const rows = all.filter((r) => (!f.status?.length || f.status.includes(r.status)) && (!f.document_type?.length || f.document_type.includes(r.document_type))
    && (!range || (new Date(r.created_at) >= range[0].startOf('day').toDate() && new Date(r.created_at) <= range[1].endOf('day').toDate())));
  const flat = rows.map((r) => Object.fromEntries(COLS.map(([k, l]) => [l, cell(k, r[k])])));
  const note = (format) => noteExport({ type: 'documents', format, rows: rows.length, filters: f });
  const excel = async () => { if (await exportRows('document-report', [{ name: 'Documents', rows: flat }])) note('excel'); };
  const pdf = async () => {
    try {
      const [{ default: JsPDF }, { default: autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')]);
      const d = new JsPDF({ orientation: 'landscape' }); d.setFontSize(15); d.text('Document report', 14, 15); d.setFontSize(10); d.text(`${rows.length} documents, ${new Date().toLocaleDateString()}`, 14, 21);
      autoTable(d, { startY: 26, head: [COLS.map(([, l]) => l)], body: flat.map((r) => Object.values(r).map(String)), styles: { fontSize: 8 }, headStyles: { fillColor: [22, 104, 220] } });
      d.save(`document-report-${new Date().toISOString().slice(0, 10)}.pdf`); note('pdf');
    } catch (e) { message.error('The PDF could not be made.'); }
  };
  return (<div data-testid="doc-report">
    <Row gutter={[12, 12]} style={{ marginBottom: 12 }}>
      <Col xs={24} md={8}><Select mode="multiple" allowClear style={{ width: '100%' }} placeholder="Every status" aria-label="Status" value={f.status} onChange={(v) => setF({ ...f, status: v })} options={pick('status')} /></Col>
      <Col xs={24} md={8}><Select mode="multiple" allowClear style={{ width: '100%' }} placeholder="Every type" aria-label="Type" value={f.document_type} onChange={(v) => setF({ ...f, document_type: v })} options={pick('document_type')} /></Col>
      <Col xs={24} md={8}><DatePicker.RangePicker style={{ width: '100%' }} value={range} onChange={setRange} placeholder={['Made from', 'until']} /></Col>
    </Row>
    <Space wrap style={{ marginBottom: 12 }}><b>{rows.length} documents</b><Button icon={<FileExcelOutlined />} disabled={!rows.length} onClick={excel}>Excel</Button><Button icon={<FilePdfOutlined />} disabled={!rows.length} onClick={pdf}>PDF</Button></Space>
    <Table size="small" rowKey="id" scroll={{ x: 'max-content' }} dataSource={rows} pagination={{ pageSize: 20, showSizeChanger: false }} columns={COLS.map(([k, l]) => ({ title: l, dataIndex: k, render: (v) => (k === 'status' ? <Tag>{words(v)}</Tag> : cell(k, v)) }))} />
  </div>);
}

export function ExportHistory({ onAgain }) {
  const [rows, setRows] = useState(null);
  const load = useCallback(() => api.get('/reports/export-history').then((r) => setRows(r.data.data)).catch(() => setRows([])), []);
  useEffect(() => { load(); }, [load]);
  const clear = async () => { try { await api.delete('/reports/export-history'); setRows([]); } catch (e) { message.error('It could not be cleared.'); } };
  if (!rows) return <Spin />;
  if (!rows.length) return <Empty description="You have not exported a report yet. Your last 20 will be listed here." />;
  return (<div data-testid="export-history">{rows.map((r) => <div key={r.id} style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center', padding: '10px 0', borderBottom: '1px solid #eef2f7' }}>
    <b>{r.type === 'documents' ? 'Document report' : 'Incident report'}</b><Tag>{{ excel: 'Excel', pdf: 'PDF', print: 'Printed', csv: 'CSV' }[r.format]}</Tag><Text type="secondary">{new Date(r.at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}{r.rows != null ? `, ${r.rows} rows` : ''}</Text>
    <Button size="small" style={{ marginLeft: 'auto' }} onClick={() => onAgain(r)}>Open this report again</Button></div>)}
    <Popconfirm title="Clear the list?" okText="Clear" onConfirm={clear}><Button style={{ marginTop: 12 }} size="small">Clear the list</Button></Popconfirm></div>);
}
