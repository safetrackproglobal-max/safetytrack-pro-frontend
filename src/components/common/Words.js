// Alerts and briefs in the language of the reader. The English text always stays below, because a machine translation can be wrong
import React, { createContext, useContext, useEffect, useState } from 'react';
import { Alert, Select, message } from 'antd';
import { plannerService } from '../../services/plannerService';
import { errorText } from '../../services/siteSafetyService';

const Words = createContext(null);
/** One text: the translation with the English below, or only the English. short: for buttons, the English is in the tooltip. */
export function T({ t, short }) {
  const w = useContext(Words); const x = w?.[t];
  if (!x || x === t) return <>{t}</>;
  return short ? <span dir="auto" title={t}>{x}</span> : <span className="wd"><span dir="auto">{x}</span><small lang="en" dir="ltr">{t}</small></span>;
}

/** Wraps a page. d: its data with d.lang, load: gets the same data with d.words. */
export function InWords({ d, load, children }) {
  const [w, setW] = useState(null); const [state, setState] = useState(''); const k = !d.lang || d.lang === 'en' ? '' : `${d.lang}|${d.title}|${d.text || (d.lines || []).join()}`;
  useEffect(() => {
    if (!k) { setW(null); setState(''); return undefined; }
    let on = true; let t; setState('wait');
    const ask = (n) => load().then((r) => {
      if (!on) return;
      const x = r.words || {}; const more = r.more && n < 3;     // long texts arrive a little later: ask again, at most three times
      setW(x); setState(more ? 'wait' : Object.keys(x).length ? 'ok' : 'none'); if (more) t = setTimeout(() => ask(n + 1), 6000);
    }).catch(() => on && setState(n > 1 ? 'ok' : 'none'));
    ask(1);
    return () => { on = false; clearTimeout(t); };
  }, [k]); // eslint-disable-line
  return <Words.Provider value={w}>{state === 'wait' && <p className="hp-dim no-print" role="status">Getting this page in your language. You can read the English now.</p>}{state === 'none' && <Alert className="no-print" type="info" showIcon message="The translation is not available now. This is the English text." style={{ marginBottom: 12 }} />}{children}</Words.Provider>;
}

export function AlertLanguage({ onChange }) {
  const [d, setD] = useState(null); const [busy, setBusy] = useState(false);
  useEffect(() => { plannerService.alertLanguage().then(setD).catch(() => {}); }, []);
  if (!(d?.options?.length > 1)) return null;
  const pick = async (v) => { setBusy(true); try { setD(await plannerService.alertLanguage(v)); message.success('Saved'); if (onChange) onChange(); } catch (e) { message.error(errorText(e)); } setBusy(false); };
  return (
    <section className="pa no-print" data-testid="alert-language"><div><h3>Language of my alerts</h3><p>Danger alerts, morning briefs and weekly look backs come in this language, with the English text below. An AI service translates; names and numbers are taken out before and put back unchanged. A translation can be wrong: the English counts.</p></div>
      <Select value={d.lang} loading={busy} showSearch optionFilterProp="label" onChange={pick} options={d.options.map((o) => ({ value: o.key, label: o.label }))} aria-label="Language of my alerts" style={{ width: 260, maxWidth: '100%' }} /></section>
  );
}
