// Competence matrix: who is trained and certified for what. People (employees and contractor workers) x competences,
// role requirements (what each job role must hold), evidence files, expiry, and "who can do this task".
// Lifting cards and contractor site inductions are read in from their own registers (shown, edited there).
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert, Button, Checkbox, DatePicker, Drawer, Empty, Form, Input, Modal, Popconfirm, Segmented, Select, Skeleton, Space, Table, Tag, Tooltip, Typography, Upload, message,
} from 'antd';
import { CheckCircleFilled, DownloadOutlined, ExclamationCircleFilled, FilePdfOutlined, PlusOutlined, SafetyCertificateOutlined, SearchOutlined, UploadOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import api from '../services/api';
import { errorText } from '../services/siteSafetyService';
import { needParts } from '../services/replyShape';
import './competence.css';

const { Title, Text, Paragraph } = Typography;
const STATE = {
  valid: { mark: '✓', word: 'Valid', cls: 'cm-ok' }, expiring: { mark: '!', word: 'Expiring', cls: 'cm-soon' },
  expired: { mark: '✕', word: 'Expired', cls: 'cm-bad' }, missing: { mark: 'NEEDED', word: 'Required, none on record', cls: 'cm-need' },
};
const SRC = { register: 'Competence register', lifting_card: 'Lifting card (edit in Lifting > Cards)', contractor_induction: 'Contractor induction (edit in Contractors)' };
const fmt = (d) => (d ? new Date(`${d}T12:00:00`).toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' }) : 'no expiry');

function Cell({ c }) {
  if (!c) return <span className="cm-cell cm-none" aria-label="Not held" />;
  const s = STATE[c.state];
  return (
    <Tooltip title={<>{s.word}{c.expires_on ? ` · ${c.state === 'expired' ? 'expired' : 'until'} ${fmt(c.expires_on)}` : ''}{c.source ? <><br />{SRC[c.source]}</> : ''}{c.number ? <><br />No. {c.number}</> : ''}{c.verified ? <><br />Certificate checked</> : ''}</>}>
      <span className={`cm-cell ${s.cls}`}>{s.mark}{c.verified ? <i className="cm-v" aria-label="checked" /> : null}</span>
    </Tooltip>
  );
}

function RecordForm({ open, onClose, people, types, initial, onSaved }) {
  const [form] = Form.useForm();
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (open) {
      form.resetFields(); setFile(null);
      if (initial) form.setFieldsValue({ ...initial, issued_on: initial.issued_on ? dayjs(initial.issued_on) : null, expires_on: initial.expires_on ? dayjs(initial.expires_on) : null });
    }
  }, [open, initial]); // eslint-disable-line
  const save = async () => {
    const v = await form.validateFields();
    const fd = new FormData();
    if (!initial?.id) fd.append('person', v.person);
    fd.append('type_key', v.type_key);
    ['number', 'provider', 'notes'].forEach((k) => fd.append(k, v[k] || ''));
    fd.append('issued_on', v.issued_on ? v.issued_on.format('YYYY-MM-DD') : '');
    fd.append('expires_on', v.expires_on ? v.expires_on.format('YYYY-MM-DD') : '');
    if (file) fd.append('file', file);
    setBusy(true);
    try {
      if (initial?.id) await api.post(`/competence/records/${initial.id}`, fd); else await api.post('/competence/records', fd);
      message.success('Saved'); onSaved(); onClose();
    } catch (e) { message.error(errorText(e)); }
    setBusy(false);
  };
  return (
    <Modal open={open} onCancel={onClose} onOk={save} confirmLoading={busy} okText="Save" title={initial?.id ? 'Edit competence record' : 'Add competence record'} destroyOnClose>
      <Form form={form} layout="vertical">
        {!initial?.id && (
          <Form.Item name="person" label="Person" rules={[{ required: true, message: 'Choose the person' }]}>
            <Select showSearch optionFilterProp="label" placeholder="Employee or contractor worker"
              options={people.map((p) => ({ value: p.key, label: `${p.name}${p.role ? ` · ${p.role}` : ''}${p.firm ? ` (${p.firm})` : ''}` }))} />
          </Form.Item>
        )}
        <Form.Item name="type_key" label="Competence" rules={[{ required: true, message: 'Choose the competence' }]}>
          <Select showSearch optionFilterProp="label" options={Object.entries(types.reduce((g, t) => ({ ...g, [t.group]: [...(g[t.group] || []), t] }), {}))
            .map(([g, ts]) => ({ label: g, options: ts.map((t) => ({ value: t.key, label: t.name })) }))} />
        </Form.Item>
        <Space wrap>
          <Form.Item name="number" label="Certificate / card number"><Input maxLength={100} /></Form.Item>
          <Form.Item name="provider" label="Issued by"><Input maxLength={160} placeholder="Training provider or scheme" /></Form.Item>
        </Space>
        <Space wrap>
          <Form.Item name="issued_on" label="Issued"><DatePicker /></Form.Item>
          <Form.Item name="expires_on" label="Expires" extra="Leave empty only if the certificate has no expiry date."><DatePicker /></Form.Item>
        </Space>
        <Form.Item label="Certificate (PDF, PNG or JPG, up to 10 MB)">
          <Upload beforeUpload={(f) => { setFile(f); return false; }} onRemove={() => setFile(null)} maxCount={1} accept=".pdf,.png,.jpg,.jpeg">
            <Button icon={<UploadOutlined />}>{initial?.file ? 'Replace file' : 'Choose file'}</Button>
          </Upload>
        </Form.Item>
        <Form.Item name="notes" label="Notes"><Input maxLength={300} /></Form.Item>
      </Form>
    </Modal>
  );
}

function PersonDrawer({ pkey, onClose, canManage, types, people, reload }) {
  const [d, setD] = useState(null);
  const [edit, setEdit] = useState(null);
  const load = useCallback(async () => {
    if (!pkey) return;
    try { const r = await api.get(`/competence/person/${pkey}`); setD(r.data.data); } catch (e) { message.error(errorText(e)); }
  }, [pkey]);
  useEffect(() => { setD(null); load(); }, [load]);
  const openFile = async (id) => {
    try {
      const r = await api.get(`/competence/records/${id}/file`, { responseType: 'blob' });
      const url = URL.createObjectURL(r.data); window.open(url, '_blank', 'noopener'); setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (e) { message.error('The file could not be opened.'); }
  };
  const act = async (fn, ok) => { try { await fn(); message.success(ok); load(); reload(); } catch (e) { message.error(errorText(e)); } };
  return (
    <Drawer open={!!pkey} onClose={onClose} width={Math.min(560, window.innerWidth)} title={d ? d.name : 'Loading'}>
      {!d ? <Skeleton active /> : (
        <>
          {canManage && <Button type="primary" icon={<PlusOutlined />} onClick={() => setEdit({ person: pkey })} style={{ marginBottom: 12 }}>Add record</Button>}
          {d.records.length === 0 && d.linked.length === 0 && <Empty description="No competence on record" />}
          {d.records.map((r) => (
            <div key={r.id} className={`cm-rec ${STATE[r.state].cls}`}>
              <div className="cm-rec-h"><b>{r.type_name}</b><Tag color={{ valid: 'green', expiring: 'orange', expired: 'red' }[r.state]}>{STATE[r.state].word}</Tag></div>
              <Text type="secondary">{r.number ? `No. ${r.number} · ` : ''}{r.provider ? `${r.provider} · ` : ''}{r.issued_on ? `issued ${fmt(r.issued_on)} · ` : ''}{r.expires_on ? `expires ${fmt(r.expires_on)}` : 'no expiry date'}</Text>
              {r.notes && <div><Text>{r.notes}</Text></div>}
              <Space wrap style={{ marginTop: 6 }}>
                {r.file && <Button size="small" icon={<FilePdfOutlined />} onClick={() => openFile(r.id)}>Certificate</Button>}
                {r.verified_at ? <Tag icon={<CheckCircleFilled />} color="green">Checked by {r.verified_by}</Tag>
                  : canManage && r.file && <Button size="small" onClick={() => act(() => api.post(`/competence/records/${r.id}`, { verify: true }), 'Marked as checked')}>I checked the certificate</Button>}
                {canManage && <Button size="small" onClick={() => setEdit(r)}>Edit</Button>}
                {canManage && <Popconfirm title="Remove this record?" onConfirm={() => act(() => api.delete(`/competence/records/${r.id}`), 'Removed')}><Button size="small" danger>Remove</Button></Popconfirm>}
              </Space>
            </div>
          ))}
          {d.linked.length > 0 && <Title level={5} style={{ marginTop: 16 }}>From other registers</Title>}
          {d.linked.map((l) => (
            <div key={`${l.source}${l.id}${l.type_key}`} className={`cm-rec ${STATE[l.state].cls}`}>
              <div className="cm-rec-h"><b>{l.type_name}</b><Tag color={{ valid: 'green', expiring: 'orange', expired: 'red' }[l.state]}>{STATE[l.state].word}</Tag></div>
              <Text type="secondary">{SRC[l.source]}{l.number ? ` · No. ${l.number}` : ''} · {l.expires_on ? `expires ${fmt(l.expires_on)}` : 'no expiry date'}</Text>
            </div>
          ))}
        </>
      )}
      <RecordForm open={!!edit} onClose={() => setEdit(null)} people={people} types={types} initial={edit && edit.id ? edit : edit ? { person: edit.person } : null}
        onSaved={() => { load(); reload(); }} />
    </Drawer>
  );
}

function Roles({ d, reload }) {
  const [role, setRole] = useState('');
  const [keys, setKeys] = useState([]);
  const [busy, setBusy] = useState(false);
  const roleNames = useMemo(() => [...new Set(d.rows.map((r) => r.role).filter(Boolean))].sort(), [d.rows]);
  const save = async (r, k) => {
    setBusy(true);
    try { await api.post('/competence/roles', { role: r, types: k }); message.success(k.length ? 'Requirement saved' : 'Requirement removed'); setRole(''); setKeys([]); reload(); } catch (e) { message.error(errorText(e)); }
    setBusy(false);
  };
  const tname = (k) => (d.types.find((t) => t.key === k) || { name: k }).name;
  return (
    <div className="cm-roles">
      <Paragraph type="secondary">Say what each job role must hold. People whose role matches (as written on their profile or contractor record) show a red NEEDED cell for anything missing or expired.</Paragraph>
      <Space wrap align="end" style={{ marginBottom: 12 }}>
        <label className="cm-f"><span>Job role</span><Select style={{ minWidth: 200 }} showSearch value={role || undefined} placeholder="e.g. Rigger" onChange={(v) => { setRole(v); const ex = d.roles.find((x) => x.role.toLowerCase() === String(v).toLowerCase()); setKeys(ex ? ex.types : []); }}
          onSearch={(v) => v && setRole(v)} options={roleNames.map((r) => ({ value: r, label: r }))} /></label>
        <label className="cm-f"><span>Must hold</span><Select mode="multiple" style={{ minWidth: 320 }} value={keys} onChange={setKeys} optionFilterProp="label"
          options={d.types.map((t) => ({ value: t.key, label: t.name }))} placeholder="Competences" /></label>
        <Button type="primary" disabled={!role} loading={busy} onClick={() => save(role, keys)}>Save requirement</Button>
      </Space>
      <Table size="small" rowKey="id" pagination={false} dataSource={d.roles} locale={{ emptyText: 'No role requirements yet.' }}
        columns={[{ title: 'Job role', dataIndex: 'role', width: 220 },
          { title: 'Must hold', dataIndex: 'types', render: (ks) => ks.map((k) => <Tag key={k}>{tname(k)}</Tag>) },
          { title: '', width: 160, render: (_, r) => <Space><Button size="small" onClick={() => { setRole(r.role); setKeys(r.types); }}>Edit</Button>
            <Popconfirm title="Remove this requirement?" onConfirm={() => save(r.role, [])}><Button size="small" danger>Remove</Button></Popconfirm></Space> }]} />
    </div>
  );
}

function Who({ d }) {
  const [keys, setKeys] = useState([]);
  const [on, setOn] = useState(dayjs());
  const [res, setRes] = useState(null);
  const find = async () => {
    try { const r = await api.get(`/competence/who?types=${keys.join(',')}&on=${on.format('YYYY-MM-DD')}`); setRes(r.data); } catch (e) { message.error(errorText(e)); }
  };
  return (
    <div>
      <Paragraph type="secondary">Find who can do a task on a given day: everyone who holds all the chosen competences, valid on that date.</Paragraph>
      <Space wrap align="end" style={{ marginBottom: 12 }}>
        <label className="cm-f"><span>Competences needed</span><Select mode="multiple" style={{ minWidth: 340 }} value={keys} onChange={setKeys} optionFilterProp="label"
          options={d.types.map((t) => ({ value: t.key, label: t.name }))} placeholder="e.g. Confined space entry + Gas testing" /></label>
        <label className="cm-f"><span>On</span><DatePicker value={on} onChange={(v) => setOn(v || dayjs())} allowClear={false} /></label>
        <Button type="primary" icon={<SearchOutlined />} disabled={!keys.length} onClick={find}>Find people</Button>
      </Space>
      {res && (res.data.length ? (
        <Table size="small" rowKey="key" pagination={false} dataSource={res.data}
          columns={[{ title: 'Person', dataIndex: 'name' }, { title: 'Role', dataIndex: 'role' }, { title: 'Contractor', dataIndex: 'firm', render: (f) => f || '-' },
            { title: 'First expiry', dataIndex: 'first_expiry', render: (x) => fmt(x) }]} />
      ) : <Alert type="warning" showIcon message={`Nobody holds ${res.types.join(' + ')} on ${fmt(res.on)}.`} />)}
    </div>
  );
}

export default function CompetencePage() {
  const [d, setD] = useState(null);
  const [err, setErr] = useState(null);
  const [tab, setTab] = useState('matrix');
  const [q, setQ] = useState('');
  const [kind, setKind] = useState('all');
  const [gapsOnly, setGapsOnly] = useState(false);
  const [person, setPerson] = useState(null);
  const [adding, setAdding] = useState(false);
  const [newType, setNewType] = useState('');
  const load = useCallback(async () => {
    try { const r = await api.get('/competence'); setD(needParts(r.data.data, 'rows', 'columns', 'stats')); setErr(null); } catch (e) { setErr(errorText(e)); }
  }, []);
  useEffect(() => { load(); }, [load]);
  const rows = useMemo(() => (d ? d.rows.filter((r) => (kind === 'all' || r.kind === kind) && (!gapsOnly || r.gaps.length || r.expiring.length)
    && (!q || `${r.name} ${r.role} ${r.firm || ''}`.toLowerCase().includes(q.toLowerCase()))) : []), [d, q, kind, gapsOnly]);
  const exportX = async () => {
    try {
      const r = await api.get('/competence/export.xlsx', { responseType: 'blob' });
      const url = URL.createObjectURL(r.data); const a = document.createElement('a'); a.href = url; a.download = 'competence-matrix.xlsx'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 3000);
    } catch (e) { message.error('Export failed.'); }
  };
  const addType = async () => {
    try { await api.post('/competence/types', { name: newType }); setNewType(''); message.success('Added to the list'); load(); } catch (e) { message.error(errorText(e)); }
  };
  if (err) return <div className="cm-page"><Alert type="error" showIcon message={err} /></div>;
  if (!d) return <div className="cm-page"><Skeleton active paragraph={{ rows: 8 }} /></div>;
  const s = d.stats;
  const columns = [
    { title: 'Person', dataIndex: 'name', fixed: 'left', width: 210, sorter: (a, b) => a.name.localeCompare(b.name),
      render: (n, r) => <button type="button" className="cm-person" onClick={() => setPerson(r.key)}><b>{n}</b><span>{r.role || 'No role'}{r.firm ? ` · ${r.firm}` : ''}</span></button> },
    ...d.columns.map((c) => ({ title: <span className="cm-col" title={`${c.name} (${c.group})`}>{c.name}</span>, key: c.key, width: 92, align: 'center',
      render: (_, r) => <button type="button" className="cm-cellbtn" onClick={() => setPerson(r.key)} aria-label={`${r.name}: ${c.name}`}><Cell c={r.cells[c.key]} /></button> })),
    { title: 'Gaps', key: 'gaps', width: 80, align: 'center', fixed: 'right', sorter: (a, b) => a.gaps.length - b.gaps.length,
      render: (_, r) => (r.gaps.length ? <Tag color="red">{r.gaps.length}</Tag> : r.required.length ? <CheckCircleFilled style={{ color: '#16a34a' }} /> : '') },
  ];
  return (
    <div className="cm-page">
      <div className="cm-head">
        <div><Title level={3} style={{ margin: 0 }}><SafetyCertificateOutlined /> Competence matrix</Title>
          <Text type="secondary">Who is trained and certified for what. Expiry alerts go to supervisors at 30 days, 7 days and on expiry.</Text></div>
        {d.can_manage && <Space wrap><Button icon={<DownloadOutlined />} onClick={exportX}>Excel</Button><Button type="primary" icon={<PlusOutlined />} onClick={() => setAdding(true)}>Add record</Button></Space>}
      </div>
      {s && (
        <div className="cm-kpis" data-testid="cm-kpis">
          <div><b>{s.people}</b><span>people</span></div>
          <div className={s.gaps ? 'cm-k-red' : ''}><b>{s.gaps}</b><span>required, missing or expired ({s.people_with_gaps} people)</span></div>
          <div className={s.expiring ? 'cm-k-amber' : ''}><b>{s.expiring}</b><span>expiring in {d.expiring_days} days</span></div>
          <div className={s.expired ? 'cm-k-red' : ''}><b>{s.expired}</b><span>expired</span></div>
          <div><b>{s.compliance_pct != null ? `${s.compliance_pct}%` : '-'}</b><span>{s.compliance_pct != null ? 'people with a role requirement who hold everything' : 'set role requirements to see compliance'}</span></div>
        </div>
      )}
      {d.can_manage && <Segmented value={tab} onChange={setTab} style={{ marginBottom: 12 }} options={[{ value: 'matrix', label: 'Matrix' }, { value: 'roles', label: 'Role requirements' }, { value: 'who', label: 'Who can do this?' }]} />}
      {tab === 'matrix' && (
        <>
          {d.can_manage && (
            <Space wrap style={{ marginBottom: 10 }}>
              <Input allowClear prefix={<SearchOutlined />} placeholder="Name, role or contractor" value={q} onChange={(e) => setQ(e.target.value)} style={{ width: 240 }} />
              <Segmented value={kind} onChange={setKind} options={[{ value: 'all', label: 'Everyone' }, { value: 'employee', label: 'Employees' }, { value: 'contractor', label: 'Contractors' }]} />
              <Checkbox checked={gapsOnly} onChange={(e) => setGapsOnly(e.target.checked)}>Only gaps and expiring</Checkbox>
            </Space>
          )}
          {d.columns.length === 0 ? (
            <Empty description={d.can_manage ? 'No competence on record yet. Add records, or set role requirements to see what each person needs.' : 'No competence on record for you yet. Ask your supervisor to add your certificates.'} />
          ) : (
            <Table className="cm-table" size="small" rowKey="key" dataSource={rows} columns={columns} scroll={{ x: 300 + d.columns.length * 92 }} pagination={{ pageSize: 50, hideOnSinglePage: true }} />
          )}
          <div className="cm-legend">
            {Object.entries(STATE).map(([k, v]) => <span key={k}><span className={`cm-cell ${v.cls}`}>{v.mark}</span> {v.word}</span>)}
            <span><span className="cm-cell cm-ok">✓<i className="cm-v" /></span> Certificate checked by a supervisor</span>
          </div>
          {d.can_manage && (
            <Space wrap style={{ marginTop: 10 }}>
              <Input value={newType} onChange={(e) => setNewType(e.target.value)} placeholder="Add a competence your company needs" style={{ width: 300 }} maxLength={120} />
              <Button onClick={addType} disabled={newType.trim().length < 3}>Add to the list</Button>
            </Space>
          )}
        </>
      )}
      {tab === 'roles' && <Roles d={d} reload={load} />}
      {tab === 'who' && <Who d={d} />}
      <PersonDrawer pkey={person} onClose={() => setPerson(null)} canManage={d.can_manage} types={d.types} people={d.rows} reload={load} />
      <RecordForm open={adding} onClose={() => setAdding(false)} people={d.rows} types={d.types} initial={null} onSaved={load} />
      <Paragraph type="secondary" className="cm-foot"><ExclamationCircleFilled /> Lifting cards come from Lifting &gt; Cards and contractor inductions from Contractors; they are shown here and edited there.</Paragraph>
    </div>
  );
}
