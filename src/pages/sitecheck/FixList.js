// Fix list: every problem a site check found. Supervisors assign fixes (owner + due date from the risk); the person fixing
// it closes it with an after photo that the detector checks again. Possible problems are confirmed or dismissed first.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Button, Checkbox, DatePicker, Empty, Input, Modal, Segmented, Select, Space, Spin, Tag, Upload, message } from 'antd';
import { CameraOutlined, CheckOutlined, CloseOutlined, UserAddOutlined, WarningOutlined } from '@ant-design/icons';
import { AuthImage, RISK, STATUS, err, siteApi } from './siteApi';

const DUE = { critical: 'today', high: 'in 2 days', medium: 'in 7 days', low: 'in 14 days' };

function AssignModal({ open, issues, people, onClose, onDone }) {
  const [owner, setOwner] = useState(null);
  const [due, setDue] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) { setOwner(null); setDue(null); } }, [open]);
  const ok = async () => {
    if (!owner) { message.warning('Choose who will fix it'); return; }
    setBusy(true);
    try {
      const r = await siteApi.assign({ issue_ids: issues.map((i) => i.id), owner_id: owner, due_date: due ? due.format('YYYY-MM-DD') : undefined });
      message.success(`${r.made} fix action(s) assigned${r.skipped?.length ? `, ${r.skipped.length} already had one` : ''}`);
      onDone();
    } catch (e) { message.error(err(e)); } finally { setBusy(false); }
  };
  return (
    <Modal open={open} title={`Assign ${issues.length} fix(es)`} onCancel={onClose} onOk={ok} okText="Assign" confirmLoading={busy} destroyOnClose>
      <p style={{ marginTop: 0 }}>Each issue becomes a fix action in CAPA with its owner. The owner is told and closes it with an after photo.</p>
      <div className="sc-field"><label htmlFor="sc-owner">Who fixes it</label>
        <Select id="sc-owner" showSearch optionFilterProp="label" value={owner} onChange={setOwner} style={{ width: '100%' }} placeholder="Choose a person"
          options={people.map((p) => ({ value: p.id, label: p.name }))} /></div>
      <div className="sc-field"><label htmlFor="sc-due">Due date</label>
        <DatePicker id="sc-due" value={due} onChange={setDue} style={{ width: '100%' }} placeholder="From the risk" />
        <small>Left empty: critical today, high in 2 days, medium in 7, low in 14.</small></div>
      <ul className="sc-mini">{issues.slice(0, 8).map((i) => <li key={i.id}><Tag color={RISK[i.risk]}>{i.risk}</Tag>{i.title}{i.location ? ` · ${i.location}` : ''}</li>)}</ul>
    </Modal>
  );
}

function FixModal({ issue, canManage, onClose, onDone }) {
  const [file, setFile] = useState(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [reason, setReason] = useState('');
  useEffect(() => { setFile(null); setNote(''); setResult(null); setReason(''); }, [issue]);
  if (!issue) return null;
  const preview = file ? URL.createObjectURL(file) : null;
  const send = async () => {
    if (!file) { message.warning('Take a photo of the place now'); return; }
    setBusy(true);
    try {
      const r = await siteApi.fix(issue.id, file, note);
      setResult(r);
      if (r.verdict !== 'still_there') { message.success(r.message); onDone(); }
    } catch (e) { message.error(err(e)); } finally { setBusy(false); }
  };
  const override = async () => {
    setBusy(true);
    try { const r = await siteApi.override(issue.id, reason); message.success(r.message); onDone(); } catch (e) { message.error(err(e)); } finally { setBusy(false); }
  };
  const still = result?.verdict === 'still_there';
  const last = still ? result.data.after.length - 1 : null;
  return (
    <Modal open title={`Close: ${issue.title}`} onCancel={onClose} footer={null} width={720} destroyOnClose>
      <div className="sc-fix">
        <div><div className="sc-cap">Before</div><AuthImage path={`/safety-vision/issues/${issue.id}/before`} alt="Before the fix" className="sc-fiximg" /></div>
        <div><div className="sc-cap">After</div>
          {still ? <AuthImage path={`/safety-vision/issues/${issue.id}/after/${last}`} alt="After photo, problem still seen" className="sc-fiximg" />
            : preview ? <img src={preview} alt="After the fix" className="sc-fiximg" /> : <div className="sc-noimg sc-fiximg">Take a photo of the same place after the fix</div>}
        </div>
      </div>
      {still ? (
        <>
          <Alert type="warning" showIcon style={{ margin: '12px 0' }} message="The problem is still seen in the after photo" description={result.message} />
          {canManage && (
            <div className="sc-field"><label htmlFor="sc-ovr">Close anyway (supervisor): what did you check on site?</label>
              <Input.TextArea id="sc-ovr" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={1000} />
              <Button danger style={{ marginTop: 8 }} disabled={reason.trim().length < 15} loading={busy} onClick={override}>Close with my reason</Button></div>
          )}
          <Button style={{ marginTop: 8 }} onClick={() => { setResult(null); setFile(null); }}>Take another photo</Button>
        </>
      ) : (
        <>
          <ol className="sc-todo">{(issue.controls || []).map((c) => <li key={c}>{c}</li>)}</ol>
          <Space wrap style={{ marginTop: 8 }}>
            <Upload accept="image/jpeg,image/png" capture="environment" showUploadList={false} beforeUpload={(f) => { setFile(f); return false; }}>
              <Button icon={<CameraOutlined />}>{file ? 'Retake photo' : 'Take after photo'}</Button></Upload>
            <Input value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} placeholder="What was done (optional)" style={{ width: 280 }} />
            <Button type="primary" disabled={!file} loading={busy} onClick={send}>Check and close</Button>
          </Space>
          <p className="sc-hint">The detector looks at the after photo. The issue closes only if the problem is no longer seen.</p>
        </>
      )}
    </Modal>
  );
}

function IssueCard({ i, me, canManage, selected, onSelect, onFix, onStatus, focus }) {
  const [st, sc] = STATUS[i.status] || [i.status, 'default'];
  const mine = i.action?.owner_id === me;
  const canFix = ['open', 'action'].includes(i.status) && (canManage || mine || (!i.action && i.found_by_me));
  return (
    <li className={`sc-issue${focus ? ' focus' : ''}`} id={`issue-${i.id}`}>
      {canManage && ['open', 'to_confirm'].includes(i.status) && !i.action && <Checkbox checked={selected} onChange={(e) => onSelect(i.id, e.target.checked)} aria-label={`Select ${i.title}`} className="sc-check" />}
      <AuthImage path={`/safety-vision/issues/${i.id}/before`} alt={i.title} className="sc-thumb" />
      <div className="sc-body">
        <div className="sc-row1">
          <strong>{i.title}</strong>
          {i.count > 1 && <Tag color="geekblue">{i.count} in this picture</Tag>}
          {i.level === 'possible' ? <Tag>possible</Tag> : <Tag color={RISK[i.risk]}>{i.risk}</Tag>}
          <Tag color={sc}>{st}</Tag>
          {i.often_cited && <Tag color="purple" title="Falls under a standard on OSHA's most-cited list">often cited: {i.often_cited}</Tag>}
        </div>
        <div className="sc-meta">{i.location || 'No location'} · found {(i.found_at || '').slice(0, 10)} by {i.found_by || '-'} · {i.age_days} day(s) open · {i.category}</div>
        {i.action ? (
          <div className={`sc-act${i.action.overdue ? ' late' : ''}`}>{i.action.overdue && <WarningOutlined />} {i.action.number}: {i.action.owner}, due {i.action.due}{i.action.overdue ? ' (overdue)' : ''}</div>
        ) : ['open'].includes(i.status) && <div className="sc-act none">No one assigned · fix {DUE[i.risk] || 'soon'}</div>}
        {i.status === 'fixed' && <div className="sc-act done">Fixed {(i.fixed_at || '').slice(0, 10)} by {i.fixed_by}{i.override_reason ? ` (supervisor: ${i.override_reason})` : ' · after photo checked'}</div>}
        {i.status === 'dismissed' && <div className="sc-meta">Not a problem: {i.dismissed_reason}</div>}
        {i.after?.length > 0 && i.status !== 'fixed' && <div className="sc-meta">Last after photo: {i.after[i.after.length - 1].verdict === 'still_there' ? 'problem still seen' : 'clear'}</div>}
        <Space wrap size={6} style={{ marginTop: 6 }}>
          {canFix && <Button size="small" type="primary" icon={<CameraOutlined />} onClick={() => onFix(i)}>Fixed? Add after photo</Button>}
          {i.status === 'to_confirm' && <>
            <Button size="small" icon={<CheckOutlined />} onClick={() => onStatus(i, 'open')}>It is a problem</Button>
            <Button size="small" icon={<CloseOutlined />} onClick={() => onStatus(i, 'dismissed')}>Not a problem</Button></>}
          {i.status === 'open' && !i.action && <Button size="small" icon={<CloseOutlined />} onClick={() => onStatus(i, 'dismissed')}>Not a problem</Button>}
        </Space>
      </div>
    </li>
  );
}

export default function FixList({ reportId, focus }) {
  const [rows, setRows] = useState(null);
  const [meta, setMeta] = useState({});
  const [status, setStatus] = useState('open');
  const [loc, setLoc] = useState('');
  const [sel, setSel] = useState([]);
  const [people, setPeople] = useState([]);
  const [assign, setAssign] = useState(false);
  const [fixing, setFixing] = useState(null);
  const load = useCallback(() => {
    siteApi.issues({ status, ...(reportId ? { report_id: reportId } : {}) })
      .then((r) => { setRows(r.data || []); setMeta({ can: r.can_manage, me: r.me }); })
      .catch((e) => { message.error(err(e)); setRows([]); });
  }, [status, reportId]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { if (meta.can) siteApi.people().then(setPeople).catch(() => {}); }, [meta.can]);
  useEffect(() => {
    if (focus && rows) { const el = document.getElementById(`issue-${focus}`); if (el) el.scrollIntoView({ block: 'center' }); }
  }, [focus, rows]);
  const locs = useMemo(() => Array.from(new Set((rows || []).map((r) => r.location).filter(Boolean))), [rows]);
  const shown = (rows || []).filter((r) => !loc || r.location === loc).map((r) => ({ ...r, found_by_me: !!meta.me && r.found_by_id === meta.me }));
  const [dismiss, setDismiss] = useState(null);
  const [why, setWhy] = useState('');
  const setOne = async (i, st, reason) => {
    if (st === 'dismissed' && reason === undefined) { setWhy(''); setDismiss(i); return; }
    try { await siteApi.setStatus(i.id, st, reason); setDismiss(null); load(); } catch (e) { message.error(err(e)); }
  };
  const selRows = shown.filter((r) => sel.includes(r.id));
  const counts = { critical: 0, high: 0, overdue: 0 };
  shown.forEach((r) => { if (['open', 'action'].includes(r.status)) { if (r.risk === 'critical') counts.critical += 1; if (r.risk === 'high') counts.high += 1; if (r.action?.overdue) counts.overdue += 1; } });
  return (
    <div className="sc-wrap">
      <div className="sc-bar">
        <Segmented value={status} onChange={(v) => { setStatus(v); setSel([]); }} options={[{ value: 'open', label: 'Open' }, { value: 'fixed', label: 'Fixed' }, { value: 'dismissed', label: 'Not a problem' }, { value: 'all', label: 'All' }]} />
        <Select value={loc} onChange={setLoc} style={{ minWidth: 180 }} options={[{ value: '', label: 'All locations' }, ...locs.map((l) => ({ value: l, label: l }))]} aria-label="Location" />
        {meta.can && <Button type="primary" icon={<UserAddOutlined />} disabled={!selRows.length} onClick={() => setAssign(true)}>Assign fix{selRows.length ? ` (${selRows.length})` : ''}</Button>}
        {meta.can && status === 'open' && <Button onClick={() => setSel(shown.filter((r) => ['open', 'to_confirm'].includes(r.status) && !r.action).map((r) => r.id))}>Select all unassigned</Button>}
      </div>
      {reportId && <Alert type="info" showIcon style={{ marginBottom: 10 }} message="Showing the issues from one check." action={<a href="/site-check?tab=issues">Show all</a>} />}
      {status === 'open' && rows && rows.length > 0 && (
        <div className="sc-sum">
          <span className="crit">{counts.critical} critical</span><span className="high">{counts.high} high</span><span className="late">{counts.overdue} overdue</span><span>{shown.length} open in total</span>
        </div>
      )}
      {rows === null ? <div className="sc-load"><Spin /></div> : !shown.length ? <Empty description={status === 'open' ? 'Nothing open. Run a site check to find problems before an inspector does.' : 'Nothing here'} /> : (
        <ul className="sc-list">{shown.map((i) => (
          <IssueCard key={i.id} i={i} me={meta.me} canManage={meta.can} selected={sel.includes(i.id)} focus={String(i.id) === String(focus)}
            onSelect={(id, on) => setSel((s) => (on ? [...s, id] : s.filter((x) => x !== id)))} onFix={setFixing} onStatus={setOne} />))}</ul>
      )}
      <AssignModal open={assign} issues={selRows} people={people} onClose={() => setAssign(false)} onDone={() => { setAssign(false); setSel([]); load(); }} />
      <Modal open={!!dismiss} title="Not a problem?" okText="Mark as not a problem" okButtonProps={{ disabled: why.trim().length < 5 }}
        onOk={() => setOne(dismiss, 'dismissed', why)} onCancel={() => setDismiss(null)} destroyOnClose>
        <p style={{ marginTop: 0 }}>{dismiss?.title}{dismiss?.location ? ` · ${dismiss.location}` : ''}</p>
        <div className="sc-field"><label htmlFor="sc-why">Why? This helps train the detector.</label>
          <Input.TextArea id="sc-why" rows={2} value={why} onChange={(e) => setWhy(e.target.value)} maxLength={300} placeholder="For example: it is a shadow, the floor is dry" /></div>
      </Modal>
      <FixModal issue={fixing} canManage={meta.can} onClose={() => setFixing(null)} onDone={() => { setFixing(null); load(); }} />
    </div>
  );
}
