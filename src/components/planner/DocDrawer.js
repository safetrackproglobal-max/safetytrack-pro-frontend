// One planner document: read, edit by hand, ask the AI for a change, versions, review, downloads.
import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Button, Drawer, Dropdown, Input, Popconfirm, Skeleton, Space, Spin, Tag, message } from 'antd';
import { CheckCircleOutlined, DeleteOutlined, DownloadOutlined, EditOutlined, FolderAddOutlined, HistoryOutlined, ThunderboltOutlined } from '@ant-design/icons';
import { useHistory } from 'react-router-dom';
import { plannerDownload, plannerService } from '../../services/plannerService';
import { errorText } from '../../services/siteSafetyService';
import MdView from './MdView';

const RichEditor = lazy(() => import('./RichEditor'));     // the editor is only loaded when someone edits

const when = (d) => (d ? new Date(`${d}Z`).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '');

export default function DocDrawer({ id, rtl, formats, onClose, onChange }) {
  const history = useHistory();
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  const [editing, setEditing] = useState(false);
  const read = useRef(null);
  const first = useRef('');
  const [ask, setAsk] = useState('');
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => { try { setD(await plannerService.doc(id)); setErr(''); } catch (e) { setErr(errorText(e)); } }, [id]);
  useEffect(() => { setD(null); setEditing(false); setAsk(''); if (id) load(); }, [id, load]);
  const working = d?.job?.status === 'working';
  useEffect(() => {
    if (!working) return undefined;
    const t = setInterval(load, 4000);
    return () => clearInterval(t);
  }, [working, load]);
  useEffect(() => { if (d && d.job?.status !== 'working') onChange(); }, [d?.job?.status, d?.version]); // eslint-disable-line
  const act = async (fn, ok) => {
    setBusy(true);
    try { const r = await fn(); if (r?.id) setD(r); if (ok) message.success(ok); return true; } catch (e) { message.error(errorText(e)); return false; } finally { setBusy(false); }
  };
  const down = (fmt) => act(() => plannerDownload(`/documents/${id}/export.${fmt}`, `${d.title}.${fmt}`));
  const close = () => { if (editing && read.current && read.current() !== first.current && !window.confirm('Close without saving your changes?')) return; onClose(); };
  return (
    <Drawer open={!!id} onClose={close} width={Math.min(980, window.innerWidth)} title={d?.title || 'Document'} className="hp-doc" data-testid="planner-doc">
      {err && <Alert type="error" showIcon message={err} />}
      {!d && !err && <Skeleton active paragraph={{ rows: 10 }} />}
      {d && (
        <>
          <Space wrap className="hp-doc-bar">
            {!editing && <>
              <Button type="primary" icon={<DownloadOutlined />} disabled={!d.has_content} onClick={() => down(d.fmt)}>Download {formats[d.fmt]}</Button>
              <Dropdown disabled={!d.has_content} menu={{ items: Object.entries(formats).filter(([k]) => k !== d.fmt).map(([key, label]) => ({ key, label: key === 'csv' ? `${label} (tables only)` : label })), onClick: ({ key }) => down(key) }}>
                <Button>Other file types</Button></Dropdown></>}
            {!editing ? <Button icon={<EditOutlined />} disabled={!d.has_content || working} onClick={() => { read.current = null; setEditing(true); }}>Edit</Button>
              : <><Button type="primary" loading={busy} onClick={async () => { if (read.current && await act(() => plannerService.saveDoc(id, { content: read.current(), base_version: d.version }), 'Saved')) setEditing(false); }}>Save changes</Button><Button onClick={() => setEditing(false)}>Cancel</Button></>}
            <Button icon={<CheckCircleOutlined />} disabled={!d.has_content || working} onClick={() => act(() => plannerService.saveDoc(id, { reviewed: !d.reviewed_by }), d.reviewed_by ? 'Review removed' : 'Marked as reviewed by you')}>{d.reviewed_by ? 'Remove review' : 'I have reviewed it'}</Button>
            {d.dm_id && <Button type="link" onClick={() => history.push('/document-management?tab=documents')}>Open in Document management</Button>}
            {!editing && <Button icon={<FolderAddOutlined />} disabled={!d.has_content || working} loading={busy} onClick={() => act(async () => { await plannerService.toDocuments(id); await load(); }, 'Saved as a draft in Document management. Approval and signatures happen there.')}>{d.dm_id ? 'Save again to Document management' : 'Save to Document management'}</Button>}
            {d.versions?.length > 0 && (
              <Dropdown menu={{ items: [...d.versions].reverse().map((v) => ({ key: v.version, label: `Version ${v.version}, ${when(v.at)}: ${v.note}` })), onClick: ({ key }) => act(() => plannerService.saveDoc(id, { restore: Number(key) }), `Version ${key} is back`) }}>
                <Button icon={<HistoryOutlined />} disabled={working || editing}>Put back a version</Button>
              </Dropdown>
            )}
            <Popconfirm title="Delete this document?" onConfirm={async () => { if (await act(() => plannerService.removeDoc(id), 'Deleted')) { onChange(); onClose(); } }}><Button danger icon={<DeleteOutlined />} aria-label="Delete document" /></Popconfirm>
          </Space>
          <div className="hp-doc-meta">
            {d.version > 0 && <Tag>Version {d.version}</Tag>}{d.written_by && <Tag color="purple">{d.written_by === 'AI' ? 'AI-assisted' : d.written_by}</Tag>}
            {d.reviewed_by ? <Tag color="green">Reviewed by {d.reviewed_by}, {when(d.reviewed_at)}</Tag> : d.has_content && <Tag color="orange">Not reviewed yet</Tag>}
          </div>
          {working && <div className="hp-working" role="status"><Spin /> <span>{d.job.step || 'Working'}. This usually takes one to three minutes. You can close this window.</span></div>}
          {d.job?.status === 'failed' && <Alert type="error" showIcon message={d.job.error} action={!d.has_content && <Button size="small" onClick={() => act(() => plannerService.revise(id, ''))}>Try again</Button>} style={{ marginBottom: 12 }} />}
          {editing ? <Suspense fallback={<Skeleton active />}><RichEditor value={d.content} rtl={rtl} onReady={(get) => { read.current = get; first.current = get(); }} /></Suspense>
            : d.has_content && <MdView text={d.content} rtl={rtl} />}
          {d.has_content && !editing && !working && (
            <div className="hp-change">
              <label htmlFor="hp-change-box">Ask the AI to change this document</label>
              <Input.TextArea id="hp-change-box" value={ask} onChange={(e) => setAsk(e.target.value)} maxLength={4000} autoSize={{ minRows: 2, maxRows: 8 }} placeholder="For example: add a rescue plan for the tank roof, and make the PPE table shorter." />
              <Button type="primary" icon={<ThunderboltOutlined />} disabled={ask.trim().length < 5} loading={busy} onClick={async () => { if (await act(() => plannerService.revise(id, ask))) setAsk(''); }}>Change it</Button>
            </div>
          )}
        </>
      )}
    </Drawer>
  );
}
