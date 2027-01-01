// Read-only link for the client. The company chooses what it shows and can withdraw it at any time.
import React, { useEffect, useState } from 'react';
import { Alert, Button, Checkbox, Input, InputNumber, Modal, Popconfirm, Spin, Tag, message } from 'antd';
import { plannerService } from '../../services/plannerService';
import { errorText } from '../../services/siteSafetyService';
import { nice, when } from './planUtil';

const CARE = ['sites', 'names', 'problems', 'incidents', 'score'];      // never on by itself
const ALONE = ['plan', 'progress', 'log', 'documents', 'sites'];

export default function ClientLink({ open, onClose, p, pro }) {
  const [d, setD] = useState(null); const [name, setName] = useState(''); const [days, setDays] = useState(30); const [show, setShow] = useState(['plan', 'progress']); const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) { setD(null); setName(p.client || ''); plannerService.shares(p.id).then(setD).catch((e) => { message.error(errorText(e)); setD({ links: [], parts: [], link: null }); }); } }, [open, p.id, p.client]);
  const run = async (fn) => { setBusy(true); try { setD(await fn()); } catch (e) { message.error(errorText(e), 7); } setBusy(false); };
  const copy = async () => { try { await navigator.clipboard.writeText(d.link); message.success('Copied'); } catch (e) { message.error('Your browser did not allow copying. Select the link instead.'); } };
  const parts = d?.parts || [];
  const box = (keys) => <Checkbox.Group value={show} onChange={(v) => setShow([...show.filter((k) => !keys.some((x) => x.key === k)), ...v.filter((k) => keys.some((x) => x.key === k))])} options={keys.map((x) => ({ value: x.key, label: x.label }))} className="hp-share-parts" />;
  return (
    <Modal open={open} onCancel={onClose} footer={null} title="Link for the client" width={640}>
      {!d ? <Spin /> : <div data-testid="planner-share">
        <p>The client reads the parts you choose, without an account. They cannot change anything. The page always shows the state of now.</p>
        {d.link && <Alert type="success" style={{ marginBottom: 12 }} message="Copy this link now. It is shown only once." description={<div className="hp-daybar" style={{ marginBottom: 0 }}><Input readOnly value={d.link} onFocus={(e) => e.target.select()} aria-label="Link for the client" /><Button type="primary" onClick={copy}>Copy</Button></div>} />}
        {pro ? <><label className="hp-label" htmlFor="hp-share-name">Who is the link for?</label><Input id="hp-share-name" value={name} maxLength={160} onChange={(e) => setName(e.target.value)} />
          <span className="hp-label">What may they see?</span>{box(parts.filter((x) => !CARE.includes(x.key)))}<span className="hp-label">Off unless you choose it</span>{box(parts.filter((x) => CARE.includes(x.key)))}
          {show.includes('sites') && <p className="hp-dim">The client sees the names of the sites, the number of weather, fire and flood alerts, how often work was stopped, inspections, permits and hours of the last 4 weeks, and if the emergency plan is complete. Results, late points and injuries show only when you also choose problems or injuries.</p>}{show.includes('score') && !show.includes('sites') && <p className="hp-dim">The score needs the safety summary of the sites.</p>}
          {show.some((k) => CARE.includes(k)) && <p className="hp-dim">Check that the people concerned and your contract allow this.</p>}
          <label className="hp-label" htmlFor="hp-share-days">Valid for (days)</label><InputNumber id="hp-share-days" min={1} max={365} precision={0} value={days} onChange={(v) => setDays(v || 30)} />
          <div style={{ marginTop: 14 }}><Button type="primary" loading={busy} disabled={name.trim().length < 2 || !show.some((k) => ALONE.includes(k)) || (show.includes('score') && !show.includes('sites'))} onClick={() => run(() => plannerService.share(p.id, { client_name: name.trim(), days, show }))}>Make the link</Button></div></> : <p className="hp-dim">New links are part of the Pro plan and higher.</p>}
        {d.links.length > 0 && <><h4 style={{ marginTop: 18 }}>Links of this project</h4>{d.links.map((x) => <div key={x.id} className="hp-rec"><div>{x.client_name}<small>Shows {x.show.map((k) => parts.find((y) => y.key === k)?.label.toLowerCase().split(':')[0] || k).join(', ')}. Until {nice(x.expires_at)}. Opened {x.views} {x.views === 1 ? 'time' : 'times'}{x.last_viewed_at ? `, last ${when(x.last_viewed_at)}` : ''}.</small></div>
          <Tag color={x.state === 'active' ? 'green' : 'default'}>{x.state === 'active' ? 'Active' : x.state === 'expired' ? 'Expired' : 'Withdrawn'}</Tag>{x.state === 'active' && <Popconfirm title="Withdraw this link?" description="The client can no longer open it." onConfirm={() => run(() => plannerService.unshare(p.id, x.id))}><Button size="small" danger>Withdraw</Button></Popconfirm>}</div>)}</>}
      </div>}
    </Modal>
  );
}
