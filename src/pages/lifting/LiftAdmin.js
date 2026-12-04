// Lifting hub pages: competence cards (operator / rigger / signaller...) and plan templates.
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Empty, Input, Modal, Popconfirm, Select, Spin, Tag, message } from 'antd';
import { PlusOutlined, IdcardOutlined, DeleteOutlined, FileAddOutlined } from '@ant-design/icons';
import api from '../../services/api';
import { errData } from './errors';

const STATE = { ok: ['In date', 'green'], expiring: ['Expires within 30 days', 'orange'], expired: ['EXPIRED', 'red'] };

function CardForm({ open, card, roles, workers, meta, onClose, onSaved }) {
  const [v, setV] = useState({});
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  useEffect(() => {
    if (!open) return;
    setErr('');
    setV(card ? { ...card } : { role: 'operator', equipment: [] });
  }, [open, card]);
  const save = async () => {
    setBusy(true); setErr('');
    try {
      const body = { ...v, expires_on: v.expires_on || null };
      if (card) await api.put(`/lifting/cards/${card.id}`, body); else await api.post('/lifting/cards', body);
      onSaved();
    } catch (e) { setErr(errData(e).error || 'Could not save'); } finally { setBusy(false); }
  };
  const who = v.user_id ? 'user' : v.worker_id ? 'worker' : 'name';
  return (
    <Modal open={open} title={card ? `Card: ${card.person_name}` : 'Add a competence card'} okText="Save" confirmLoading={busy} onOk={save} onCancel={onClose} destroyOnClose>
      <div className="lp-stack">
        <label className="lp-f"><span>Role the card is for</span>
          <Select value={v.role} onChange={(x) => setV({ ...v, role: x })} options={Object.entries(roles).map(([k, l]) => ({ value: k, label: l }))} /></label>
        <label className="lp-f"><span>Who</span>
          <Select value={who} onChange={(x) => setV({ ...v, user_id: x === 'user' ? (meta.people[0] || {}).id : null, worker_id: x === 'worker' ? (workers[0] || {}).id : null })}
            options={[{ value: 'user', label: 'A person with an app account' }, { value: 'worker', label: 'A contractor worker' }, { value: 'name', label: 'Someone else (type the name)' }]} /></label>
        {who === 'user' && <label className="lp-f"><span>Person</span><Select showSearch optionFilterProp="label" value={v.user_id} onChange={(x) => setV({ ...v, user_id: x, person_name: '' })}
          options={(meta.people || []).map((p) => ({ value: p.id, label: p.name }))} /></label>}
        {who === 'worker' && <label className="lp-f"><span>Contractor worker</span><Select showSearch optionFilterProp="label" value={v.worker_id} onChange={(x) => setV({ ...v, worker_id: x, person_name: '' })}
          options={workers.map((w) => ({ value: w.id, label: w.name }))} notFoundContent="No contractor workers yet" /></label>}
        {who === 'name' && <label className="lp-f"><span>Name</span><Input value={v.person_name} maxLength={120} onChange={(e) => setV({ ...v, person_name: e.target.value })} /></label>}
        <div className="lp-row">
          <label className="lp-f"><span>Scheme / issuer</span><Input value={v.scheme} maxLength={80} placeholder="e.g. CPCS, NCCCO, LEEA, OPITO, NPORS" onChange={(e) => setV({ ...v, scheme: e.target.value })} /></label>
          <label className="lp-f"><span>Card / certificate no.</span><Input value={v.card_no} maxLength={80} onChange={(e) => setV({ ...v, card_no: e.target.value })} /></label>
        </div>
        <label className="lp-f"><span>Valid until</span>
          <Input type="date" value={v.expires_on || ''} onChange={(e) => setV({ ...v, expires_on: e.target.value || null })} /></label>
        {v.role === 'operator' && (
          <label className="lp-f"><span>Machines the card covers (empty = all)</span>
            <Select mode="multiple" allowClear value={v.equipment || []} onChange={(x) => setV({ ...v, equipment: x })}
              options={(meta.equipment_types || []).map((t) => ({ value: t.key, label: t.label }))} /></label>
        )}
        <label className="lp-f"><span>Notes</span><Input value={v.notes} maxLength={300} onChange={(e) => setV({ ...v, notes: e.target.value })} /></label>
        {err && <Alert type="error" showIcon message={err} />}
      </div>
    </Modal>
  );
}

export function CardsRegister({ meta }) {
  const [d, setD] = useState(null);
  const [edit, setEdit] = useState(null);
  const [open, setOpen] = useState(false);
  const [role, setRole] = useState('');
  const load = useCallback(() => api.get('/lifting/cards').then((r) => setD(r.data)).catch(() => setD({ data: [], roles: {}, workers: [] })), []);
  useEffect(() => { load(); }, [load]);
  if (!d) return <div className="lp-loading"><Spin /></div>;
  const rows = d.data.filter((c) => !role || c.role === role);
  const counts = d.data.reduce((a, c) => ({ ...a, [c.state]: (a[c.state] || 0) + 1 }), {});
  const del = async (c) => { try { await api.delete(`/lifting/cards/${c.id}`); load(); } catch (e) { message.error(errData(e).error || 'Could not remove'); } };
  return (
    <div className="cl">
      <div className="lt-card">
        <div className="cl-head">
          <div>
            <h2>Lifting competence cards</h2>
            <p className="lp-muted">Operator, rigger, signaller, appointed person and supervisor cards. Cards linked to a plan are checked against the lift date.
              Once you keep cards here, a lift cannot start without an in-date operator card and a rigger or signaller card.</p>
          </div>
          {d.can_edit && <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEdit(null); setOpen(true); }}>Add a card</Button>}
        </div>
        <div className="lc-kpis">
          <span><b>{d.data.length}</b> cards</span><span><Tag color="green">{counts.ok || 0} in date</Tag></span>
          <span><Tag color="orange">{counts.expiring || 0} expiring</Tag></span><span><Tag color="red">{counts.expired || 0} expired</Tag></span>
          <Select size="small" value={role} onChange={setRole} style={{ minWidth: 200 }} options={[{ value: '', label: 'All roles' }, ...Object.entries(d.roles).map(([k, l]) => ({ value: k, label: l }))]} />
        </div>
      </div>
      {rows.length === 0 ? <div className="lt-card"><Empty description="No cards yet" /></div> : (
        <div className="lt-card ll-table-wrap">
          <table className="lt-table">
            <thead><tr><th>Person</th><th>Role</th><th>Scheme / card</th><th>Machines</th><th>Valid until</th><th>Status</th><th aria-label="Actions" /></tr></thead>
            <tbody>
              {rows.map((c) => {
                const [l, col] = STATE[c.state] || STATE.ok;
                return (
                  <tr key={c.id}>
                    <td><IdcardOutlined /> <b>{c.person_name}</b></td><td>{c.role_label}</td>
                    <td>{[c.scheme, c.card_no].filter(Boolean).join(' · ') || '-'}</td>
                    <td>{c.equipment.length ? c.equipment.map((e) => (meta.equipment_types.find((t) => t.key === e) || {}).label || e).join(', ') : 'All'}</td>
                    <td>{c.expires_on || '-'}</td><td><Tag color={col}>{l}</Tag></td>
                    <td>{d.can_edit && <>
                      <Button size="small" onClick={() => { setEdit(c); setOpen(true); }}>Edit</Button>
                      <Popconfirm title="Remove this card?" onConfirm={() => del(c)}><Button size="small" type="text" icon={<DeleteOutlined />} aria-label="Remove card" /></Popconfirm>
                    </>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <CardForm open={open} card={edit} roles={d.roles} workers={d.workers || []} meta={meta} onClose={() => setOpen(false)} onSaved={() => { setOpen(false); load(); }} />
    </div>
  );
}

export function TemplatesPage({ meta, onUse }) {
  const [d, setD] = useState(null);
  const [ind, setInd] = useState('');
  const load = useCallback(() => api.get('/lifting/plan-templates').then((r) => setD(r.data)).catch(() => setD({ data: [] })), []);
  useEffect(() => { load(); }, [load]);
  if (!d) return <div className="lp-loading"><Spin /></div>;
  const lab = (list, k) => (list.find((x) => x.key === k) || {}).label || k;
  const rows = d.data.filter((t) => !ind || t.industry === ind);
  const del = async (t) => { try { await api.delete(`/lifting/plan-templates/${t.id}`); load(); } catch (e) { message.error(errData(e).error || 'Could not delete'); } };
  return (
    <div className="cl">
      <div className="lt-card">
        <div className="cl-head">
          <div>
            <h2>Lift plan templates</h2>
            <p className="lp-muted">Start a plan with the method, likely hazards and set-up already filled in. Weights, capacities and radii always come from the job.
              Save any plan as a company template from its page.</p>
          </div>
          <Select value={ind} onChange={setInd} style={{ minWidth: 220 }} options={[{ value: '', label: 'All industries' }, ...(meta.industries || []).map((x) => ({ value: x.key, label: x.label }))]} />
        </div>
      </div>
      <div className="cl-grid">
        {rows.map((t) => (
          <div key={t.key} className="cl-card lt-tpl">
            <h3>{t.label}</h3>
            <span className="lp-muted">{lab(meta.industries || [], t.industry)} · {lab(meta.equipment_types || [], t.equipment_type)}{t.lift_method !== 'single' ? ` · ${t.lift_method}` : ''}</span>
            <p>{t.description}</p>
            <div className="cl-actions">
              {t.company ? <Tag color="blue">Company template</Tag> : <Tag>Built in</Tag>}
              <Button type="primary" size="small" icon={<FileAddOutlined />} onClick={() => onUse(t)}>Use this template</Button>
              {t.company && d.can_edit && <Popconfirm title="Delete this template?" onConfirm={() => del(t)}><Button size="small" danger icon={<DeleteOutlined />} aria-label="Delete template" /></Popconfirm>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
