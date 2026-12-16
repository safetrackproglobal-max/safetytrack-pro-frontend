// Language picker, translated labels and the Listen button for the public SDS pages (/sds/:token, /sds-site/:token).
// English and French come from the official GHS wording; every other language is machine translated by the server
// (company-approved wording first) and always shown next to the English, which stays the reference.
// Voice: the server reads English and the Ghanaian/East African languages it supports; for the other languages the
// phone's own text-to-speech reads the translated summary.
import React, { useEffect, useRef, useState } from 'react';
import { Alert, Button, Select, Typography } from 'antd';
import { PauseCircleOutlined, SoundOutlined } from '@ant-design/icons';
import api from '../../services/api';

const { Text } = Typography;
const KEY = 'sds_lang';
const AFRICAN = new Set(['twi', 'fat', 'gaa', 'ewe', 'dag', 'gur', 'kus', 'yor', 'kik', 'mer', 'luo', 'sw', 'ha', 'am', 'so', 'zu', 'ig']);
// phone speech codes
const BCP47 = { ar: 'ar-SA', hi: 'hi-IN', ne: 'ne-NP', fil: 'fil-PH', zh: 'zh-CN', ur: 'ur-PK', bn: 'bn-IN', ta: 'ta-IN', si: 'si-LK', th: 'th-TH',
  vi: 'vi-VN', id: 'id-ID', ms: 'ms-MY', my: 'my-MM', es: 'es-ES', pt: 'pt-PT', ru: 'ru-RU', tr: 'tr-TR', fa: 'fa-IR', de: 'de-DE', it: 'it-IT',
  pl: 'pl-PL', ro: 'ro-RO', uk: 'uk-UA', sw: 'sw-KE', ha: 'ha-NG', am: 'am-ET', so: 'so-SO', zu: 'zu-ZA', ig: 'ig-NG', fr: 'fr-FR' };
const ALT = { fil: ['fil', 'tl'], ms: ['ms', 'id'] };

export const startLang = () => {
  try { const v = localStorage.getItem(KEY); if (v && /^[a-z]{2,3}$/.test(v)) return v; } catch (e) { /* private mode */ }
  return /^fr/i.test(navigator.language || '') ? 'fr' : 'en';
};

export const rememberLang = (v) => { try { localStorage.setItem(KEY, v); } catch (e) { /* private mode */ } };

export function LangPicker({ value, onChange, machine }) {
  const all = Object.entries(machine || {});
  const opt = ([k, n]) => ({ value: k, label: n });
  const options = [{ label: 'Official wording', options: [{ value: 'en', label: 'English' }, { value: 'fr', label: 'Français' }] }];
  const af = all.filter(([k]) => AFRICAN.has(k)); const intl = all.filter(([k]) => !AFRICAN.has(k));
  if (af.length) options.push({ label: 'African languages (machine translated)', options: af.map(opt) });
  if (intl.length) options.push({ label: 'International languages (machine translated)', options: intl.map(opt) });
  return (
    <Select size="small" value={value} style={{ minWidth: 170 }} aria-label="Language" options={options} virtual={false} listHeight={420}
      showSearch optionFilterProp="label" onChange={(v) => { rememberLang(v); onChange(v); }} />
  );
}

// label in the chosen language, falling back to English
export const ui = (local, en) => (local?.ui?.[en] && local.ui[en] !== en ? local.ui[en] : en);
const dir = (local) => (local?.rtl ? 'rtl' : undefined);

// translated text with the English underneath; plain English when there is no translation
export function Both({ local, en, field, style }) {
  const t = local?.[field];
  if (!t || t === en) return <span style={{ whiteSpace: 'pre-wrap', ...style }}>{en}</span>;
  return (
    <span style={style}>
      <span dir={dir(local)} style={{ whiteSpace: 'pre-wrap', fontSize: '1.05em', display: 'block' }}>{t}</span>
      <Text type="secondary" style={{ display: 'block', fontSize: 12, whiteSpace: 'pre-wrap' }}>English: {en}</Text>
    </span>
  );
}

export function Statement({ local, code, en }) {
  const t = local?.statements?.[code];
  return (
    <div style={{ marginBottom: 4 }}>
      {code} {t && t !== en ? <span dir={dir(local)}>{t}</span> : en}
      {t && t !== en && <Text type="secondary" style={{ display: 'block', fontSize: 12 }}>English: {en}</Text>}
    </div>
  );
}

export function MachineNote({ local }) {
  if (!local?.machine) return null;
  return <Alert type="info" showIcon style={{ marginBottom: 12 }} message={local.name}
    description={local.available === false
      ? (local.pending ? 'The translation is being prepared. The English text is shown for now: open this page again in a few minutes.'
        : 'The translation is not available right now: the English text is shown.')
      : `${local.note}${local.pending ? ' Some lines are still being translated.' : ''}`} />;
}

// what the phone reads aloud: product, signal word, hazards, first aid (translated where available)
export function speechText(sheet, local) {
  const hz = (sheet.hazard_statements || []).slice(0, 5).map((c) => local?.statements?.[c] || sheet.statements?.[c]).filter(Boolean);
  const parts = [sheet.product_name, local?.signal_word || sheet.signal_word, hz.join('. '),
    `${ui(local, 'First aid')}: ${(local?.first_aid || sheet.first_aid || '').slice(0, 400)}`];
  return parts.filter(Boolean).join('. ');
}

const findVoice = (lang) => {
  const vs = (window.speechSynthesis && window.speechSynthesis.getVoices()) || [];
  const want = ALT[lang] || [String(BCP47[lang] || lang).split('-')[0]];
  return vs.find((v) => v.lang && v.lang.toLowerCase() === String(BCP47[lang] || '').toLowerCase())
    || vs.find((v) => want.some((w) => (v.lang || '').toLowerCase().replace('_', '-').startsWith(w)));
};

// Listen: server voice (MP3) when it speaks the language, otherwise the phone's own reader
export function ListenButton({ path, lang, local, block, voiceLangs, text }) {
  const ref = useRef(null);
  const [state, setState] = useState('idle');   // idle | loading | playing | error | novoice
  const serverLang = lang === 'en' || lang === 'fr' ? 'eng' : lang;
  const useServer = (voiceLangs || []).includes(serverLang);
  const src = `${String(api.defaults.baseURL || '').replace(/\/$/, '')}${path}?lang=${encodeURIComponent(useServer ? serverLang : 'eng')}`;
  const stop = () => {
    if (ref.current) { ref.current.pause(); ref.current = null; }
    if (window.speechSynthesis) window.speechSynthesis.cancel();
  };
  useEffect(() => stop, []);
  useEffect(() => { stop(); setState('idle'); }, [src, lang, text]);
  useEffect(() => {   // some phones load their voices late
    if (window.speechSynthesis && window.speechSynthesis.getVoices().length === 0) window.speechSynthesis.getVoices();
  }, []);
  const playServer = (url) => {
    const a = new Audio(url);
    a.onplaying = () => setState('playing');
    a.onended = () => setState('idle');
    a.onerror = () => setState('error');
    ref.current = a;
    setState('loading');
    a.play().catch(() => setState('error'));
  };
  const toggle = () => {
    if (state === 'playing') { stop(); setState('idle'); return; }
    if (useServer) { playServer(src); return; }
    const v = window.speechSynthesis && findVoice(lang);
    if (!v) { setState('novoice'); return; }
    const u = new SpeechSynthesisUtterance(text || '');
    u.voice = v; u.lang = v.lang; u.rate = 0.9;
    u.onend = () => setState('idle'); u.onerror = () => setState('idle');
    window.speechSynthesis.cancel(); window.speechSynthesis.speak(u);
    setState('playing');
  };
  const englishVoice = (voiceLangs || []).includes('eng');
  return (
    <>
      <Button size="large" block={block} icon={state === 'playing' ? <PauseCircleOutlined /> : <SoundOutlined />} loading={state === 'loading'}
        onClick={toggle} aria-label="Listen to the safety summary">{ui(local, 'Listen')}</Button>
      {state === 'error' && <Text type="danger" style={{ display: 'block', fontSize: 12 }}>Voice is not available right now. Read the sheet or ask your supervisor.</Text>}
      {state === 'novoice' && (
        <Text type="warning" style={{ display: 'block', fontSize: 12 }}>
          This phone has no voice for {local?.name || 'this language'}. Add it in the phone settings (Text-to-speech), or
          {englishVoice ? <Button type="link" size="small" style={{ padding: '0 4px' }} onClick={() => playServer(`${String(api.defaults.baseURL || '').replace(/\/$/, '')}${path}?lang=eng`)}>listen in English</Button> : ' ask your supervisor'}.
        </Text>
      )}
    </>
  );
}
