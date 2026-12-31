// Wind measured on site with an instrument, typed by a person. It counts together with the weather service: the higher value decides
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Input, InputNumber, Modal, Segmented, message } from 'antd';
import { plannerService } from '../../services/plannerService';
import { errorText } from '../../services/siteSafetyService';
import { when } from './planUtil';

const UNITS = [['ms', 'm/s'], ['kmh', 'km/h'], ['mph', 'mph'], ['kn', 'knots']];
const saved = () => { try { return localStorage.getItem('sw:unit') || 'ms'; } catch (e) { return 'ms'; } };
const n1 = (v) => Number(v).toLocaleString(undefined, { maximumFractionDigits: 1 });
export const windText = (r) => [r.gust !== null && `gusts ${n1(r.gust)} m/s`, r.wind !== null && `steady ${n1(r.wind)} m/s`, r.height_m !== null && `${n1(r.height_m)} m above the ground`, r.place, r.instrument].filter(Boolean).join(', ');

export default function WindReading({ siteId, name, onDone, primary }) {
  const [open, setOpen] = useState(false); const [d, setD] = useState(null); const [v, setV] = useState({ unit: saved(), minutes_ago: 0 }); const [busy, setBusy] = useState(''); const [err, setErr] = useState('');
  const load = useCallback(() => plannerService.wind(siteId).then(setD).catch((e) => setErr(errorText(e))), [siteId]);
  useEffect(() => { if (open) load(); }, [open, load]);
  const set = (x) => setV((o) => ({ ...o, ...x }));
  const save = async () => { setBusy('save'); setErr(''); try { const r = await plannerService.addWind(siteId, v); setD(r); set({ wind: null, gust: null }); try { localStorage.setItem('sw:unit', v.unit); } catch (e) { /* private window */ } if (onDone) onDone(); } catch (e) { setErr(errorText(e)); } setBusy(''); };
  const back = async (id) => { setBusy(id); try { setD(await plannerService.removeWind(siteId, id)); message.success('Taken back'); if (onDone) onDone(); } catch (e) { setErr(errorText(e)); } setBusy(''); };
  const box = (k, label, more) => <label>{label}<InputNumber value={v[k]} min={0} onChange={(x) => set({ [k]: x })} inputMode="decimal" style={{ width: '100%' }} aria-label={label} {...more} /></label>;
  return (
    <><Button type={primary ? 'primary' : 'default'} size={primary ? 'large' : 'middle'} onClick={() => setOpen(true)}>Enter measured wind</Button>
      <Modal open={open} title={`Wind measured at ${name}`} onCancel={() => setOpen(false)} onOk={save} okText="Save reading" confirmLoading={busy === 'save'} okButtonProps={{ disabled: (v.wind ?? null) === null && (v.gust ?? null) === null }} width={600} destroyOnClose className="sw-dialog">
        <p className="hp-dim">Read it from an anemometer, as high as the load or the platform. It counts for {d?.fresh_minutes || 30} minutes, together with the weather service: the higher value decides.</p>
        <Segmented value={v.unit} onChange={(unit) => set({ unit })} options={UNITS.map(([value, label]) => ({ value, label }))} aria-label="Unit" />
        <div className="hp-two" style={{ marginTop: 12 }}>{box('gust', 'Highest gust')}{box('wind', 'Steady wind')}{box('height_m', 'Height above the ground, in metres', { max: 300 })}{box('minutes_ago', 'Minutes ago', { max: 30 })}
          <label>Where<Input value={v.place} maxLength={120} onChange={(e) => set({ place: e.target.value })} placeholder="Next to the crane" /></label><label>Instrument<Input value={v.instrument} maxLength={120} onChange={(e) => set({ instrument: e.target.value })} placeholder="Handheld anemometer" /></label></div>
        {err && <Alert type="error" showIcon message={err} style={{ marginTop: 10 }} />}
        {d?.said && <Alert type={d.said.level === 'stop' ? 'error' : 'success'} showIcon message={d.said.text} style={{ marginTop: 10 }} />}
        {d?.rows.length > 0 && <><h4>Last readings</h4><ul className="sw-permits">{d.rows.slice(0, 6).map((r) => <li key={r.id}><div>{windText(r)}<small>{when(r.at)}{r.by ? `, ${r.by}` : ''}</small></div>{r.mine && <Button size="small" loading={busy === r.id} onClick={() => back(r.id)}>It was a mistake</Button>}</li>)}</ul></>}
      </Modal></>
  );
}
