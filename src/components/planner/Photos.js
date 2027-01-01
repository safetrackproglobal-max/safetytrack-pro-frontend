// Photos of one day of the log. The server stores a smaller copy without hidden data such as the place it was taken.
import React, { useEffect, useRef, useState } from 'react';
import { Button, Input, Popconfirm, Select, message } from 'antd';
import { CameraOutlined, DeleteOutlined } from '@ant-design/icons';
import { plannerService } from '../../services/plannerService';
import { addPhoto } from '../../services/plannerOffline';
import { errorText } from '../../services/siteSafetyService';

function Thumb({ x, locked, onRemove, sites, onSite }) {
  const [src, setSrc] = useState(''); const [bad, setBad] = useState(false); const [big, setBig] = useState(false);
  useEffect(() => { let url = ''; let on = true; plannerService.photo(x.id).then((b) => { if (on) { url = URL.createObjectURL(b); setSrc(url); } }).catch(() => on && setBad(true)); return () => { on = false; if (url) URL.revokeObjectURL(url); }; }, [x.id]);
  const alt = x.caption || `Site photo of ${x.day}`;
  return (
    <figure className={big ? 'hp-photo-big' : ''}>{src ? <button type="button" onClick={() => setBig(!big)} aria-label={`${big ? 'Smaller' : 'Larger'}: ${alt}`}><img src={src} alt={alt} /></button> : <div className="hp-dim">{bad ? 'The photo could not be loaded' : 'Loading'}</div>}
      <figcaption>{x.caption || 'No caption'}{x.by ? `, ${x.by}` : ''}{!locked && <Popconfirm title="Remove this photo?" onConfirm={() => onRemove(x)}><Button type="text" size="small" icon={<DeleteOutlined />} aria-label={`Remove photo: ${alt}`} /></Popconfirm>}{sites.length > 0 && <Select size="small" value={x.site_id || 0} disabled={locked} onChange={(v) => onSite(x, v || null)} aria-label={`Site of the photo: ${alt}`} options={[{ value: 0, label: 'Whole project' }, ...sites.map((y) => ({ value: y.id, label: y.name }))]} style={{ width: '100%', marginTop: 4 }} />}</figcaption></figure>
  );
}

export default function Photos({ day, s, pid, locked, setSite, onQueued, offline, spot }) {
  const [caption, setCaption] = useState(''); const [busy, setBusy] = useState(false); const input = useRef(null); const sites = s.sites || [];
  const list = (s.photos || []).filter((x) => x.day === day && (!spot || (spot === -1 ? !x.site_id : x.site_id === spot))); const at = sites.find((x) => x.id === spot);
  const add = async (files) => {
    setBusy(true);
    for (const f of files) {
      if (f.size > 12 * 1024 * 1024) { message.error(`${f.name} is larger than 12 MB.`); continue; }
      try { const r = await addPhoto(pid, day, f, caption, at?.id); if (r.queued) { message.info('No signal. The photo is kept on this device and sent later.'); onQueued(); } else setSite(r.site); } catch (e) { message.error(errorText(e), 7); break; }
    }
    setCaption(''); setBusy(false); if (input.current) input.current.value = '';
  };
  const remove = async (x) => { try { setSite(await plannerService.removePhoto(x.id)); } catch (e) { message.error(errorText(e)); } };
  const move = async (x, v) => { try { setSite(await plannerService.photoSite(x.id, v)); message.success('Saved'); } catch (e) { message.error(errorText(e)); } };
  return (
    <section className="hp-card" data-testid="planner-photos"><h3>Photos{at ? ` of ${at.name}` : ''} ({list.length})</h3>
      {list.length > 0 && !offline && <div className="hp-photos">{list.map((x) => <Thumb key={x.id} x={x} locked={locked} onRemove={remove} sites={sites} onSite={move} />)}</div>}
      {list.length > 0 && offline && <p className="hp-dim">Saved photos show again when you have signal.</p>}
      {!locked && <div className="hp-daybar" style={{ marginBottom: 0 }}><Input value={caption} maxLength={300} onChange={(e) => setCaption(e.target.value)} placeholder="What does the photo show?" aria-label="Caption" style={{ maxWidth: 280 }} />
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => add([...e.target.files])} data-testid="planner-photo-input" /><Button icon={<CameraOutlined />} loading={busy} onClick={() => input.current.click()}>Add photos</Button></div>}
      <p className="hp-dim">Ask people before you take their picture. The place where a photo was taken is removed from the file.</p></section>
  );
}
