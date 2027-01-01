// New project from a ready-made template or from an earlier project: choose, give name, place and dates, and the plan is there to change
import React, { useEffect, useState } from 'react';
import { Alert, Button, Input, InputNumber, Modal, Segmented, Select, Skeleton, message } from 'antd';
import { plannerService } from '../../services/plannerService';
import { errorText } from '../../services/siteSafetyService';
import { needParts } from '../../services/replyShape';
import { count } from './planUtil';

const NONE = { name: '', country: '', location: '', client: '', start_date: '', workforce: null };

export default function Templates({ open, onClose, onDone }) {
  const [d, setD] = useState(null); const [err, setErr] = useState(''); const [from, setFrom] = useState('ready'); const [pick, setPick] = useState(null); const [v, setV] = useState(NONE); const [busy, setBusy] = useState(false);
  useEffect(() => { if (!open) return; setErr(''); setPick(null); setFrom('ready'); setV(NONE); setD(null); plannerService.templates().then((r) => setD(needParts(r, 'templates', 'projects'))).catch((e) => setErr(errorText(e))); }, [open]);
  const t = from === 'ready' ? d?.templates.find((x) => x.key === pick) : d?.projects.find((x) => x.id === pick);
  const set = (x) => setV((o) => ({ ...o, ...x }));
  const save = async () => {
    if (v.name.trim().length < 3) { setErr('Give the project a name.'); return; }
    setBusy(true); setErr('');
    try { const p = await plannerService.fromTemplate({ ...(from === 'ready' ? { template: pick } : { project_id: pick }), ...v, name: v.name.trim(), start_date: v.start_date || null }); message.success('Project ready. Look through the plan and change what does not fit.', 6); onDone(p.id); } catch (e) { setErr(errorText(e)); }
    setBusy(false);
  };
  return (
    <Modal open={open} onCancel={onClose} title="Start from a template" width={900} destroyOnClose className="sw-dialog" footer={t ? [<Button key="b" onClick={() => { setPick(null); setErr(''); }}>Back</Button>, <Button key="s" type="primary" loading={busy} onClick={save}>Create the project</Button>] : null}>
      {!d ? (err ? <Alert type="error" showIcon message={err} /> : <Skeleton active />) : !t ? <div data-testid="planner-templates">
        <p>You get phases, activities, risks with controls, permits, training and PPE, and the kinds of site such a project has. No AI is used, and every line can be changed.</p>
        {d.projects.length > 0 && <Segmented value={from} onChange={(x) => { setFrom(x); setPick(null); }} options={[{ value: 'ready', label: 'Ready-made' }, { value: 'own', label: 'One of our projects' }]} aria-label="Which templates" />}
        {from === 'ready' ? <ul className="pt-grid">{d.templates.map((x) => <li key={x.key}><button type="button" onClick={() => setPick(x.key)}><b>{x.name}</b><span>{x.about}</span><small>{count(x.weeks, 'week')}, {count(x.phases.length, 'phase')}, {count(x.activities, 'activity', 'activities')}, {count(x.permits.length, 'kind of permit', 'kinds of permit')}</small><small>Sites: {x.sites.join(', ')}</small></button></li>)}</ul>
          : <div style={{ marginTop: 14 }}><label className="hp-label" htmlFor="pt-old">Copy the plan and the kinds of site from</label><Select id="pt-old" showSearch optionFilterProp="label" placeholder="Choose a project" onChange={(x) => { const o = d.projects.find((y) => y.id === x); setPick(x); set({ client: o?.client || '' }); }} options={d.projects.map((x) => ({ value: x.id, label: x.client ? `${x.name} (${x.client})` : x.name }))} style={{ width: '100%' }} />
            <p className="hp-dim">Dates, logs, permits, stock, reviews and people are not copied. The sites are marked on the map again.</p></div>}
      </div> : <div data-testid="planner-template-form">
        <p><b>{t.name}</b>{t.weeks ? `: ${t.phases.join(', ')}.` : '. The plan is copied as it is now.'}</p>
        {t.permits && <p className="hp-dim">Permits in this plan: {t.permits.join(', ')}.</p>}
        <div className="hp-two">
          <label>Project name<Input autoFocus value={v.name} maxLength={200} onChange={(e) => set({ name: e.target.value })} /></label><label>Client<Input value={v.client} maxLength={200} onChange={(e) => set({ client: e.target.value })} /></label>
          <label>Country<Input value={v.country} maxLength={80} onChange={(e) => set({ country: e.target.value })} /></label><label>Site or city<Input value={v.location} maxLength={200} onChange={(e) => set({ location: e.target.value })} /></label>
          <label>First day<Input type="date" value={v.start_date} onChange={(e) => set({ start_date: e.target.value })} /></label><label htmlFor="pt-men">Workers at the peak<InputNumber id="pt-men" min={1} max={100000} precision={0} value={v.workforce} onChange={(x) => set({ workforce: x })} style={{ width: '100%' }} /></label></div>
        <Alert type="info" showIcon style={{ marginTop: 14 }} message="This is a starting point, not a finished plan. A competent person must change it to fit your site, your country and your client, and then review it." />
        {err && <Alert type="error" showIcon message={err} style={{ marginTop: 10 }} />}</div>}
    </Modal>
  );
}
