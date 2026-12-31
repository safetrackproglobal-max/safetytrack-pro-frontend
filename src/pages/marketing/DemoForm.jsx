import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { INDUSTRIES, CONTACT } from '../../data/marketingPages';
import { API_BASE } from '../../services/workplaceVoiceService';
import { adParams, track } from '../../services/tracker';

export const DEMO_TOPICS = [['lift-planning', 'Lift planning'], ['hse-document-control', 'HSE document control'], ['environmental-management', 'Environmental management'],
  ['permit-to-work', 'Permit to work'], ['general', 'Something else / several tools']];

/** Demo request saved on our server (/api/public/demo-request). `topic` fixed = short form for an ad page. */
export default function DemoForm({ topic }) {
  const [form, setForm] = useState({ name: '', email: '', company: '', phone: '', industry: '', message: '', website: '', topic: topic || 'general' });
  const [state, setState] = useState('idle');         // idle | busy | done
  const [error, setError] = useState('');
  const box = useRef(null);
  const update = (field) => (event) => { const { value } = event.target; setForm((prev) => ({ ...prev, [field]: value })); };

  useEffect(() => {                                    // count "saw the form" once
    if (!box.current || typeof IntersectionObserver === 'undefined') return undefined;
    const io = new IntersectionObserver((es) => { if (es.some((x) => x.isIntersecting)) { track('demo_view', { x: topic || 'general' }); io.disconnect(); } }, { threshold: 0.4 });
    io.observe(box.current);
    return () => io.disconnect();
  }, [topic]);

  const submit = async (event) => {
    event.preventDefault();
    if (state === 'busy') return;
    setState('busy'); setError('');
    try {
      const res = await fetch(`${API_BASE}/public/demo-request`, { method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, page: window.location.pathname, ...adParams() }) });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success) { setState('done'); return; }
      setError(res.status === 429 ? 'Too many requests from this network. Please wait a few minutes, or e-mail us.' : (data.error || 'We could not send your request. Please try again or e-mail us.'));
    } catch (e) {
      setError('We could not reach the server. Check your connection and try again, or e-mail us.');
    }
    setState('idle');
  };

  if (state === 'done') {
    return (
      <div className="mk-form mk-form-done" role="status" data-testid="demo-done">
        <h3>Thank you, we have your request</h3>
        <p>We will reply to {form.email} within 24 hours. If you do not see it, look in your spam folder.</p>
      </div>
    );
  }
  return (
    <form className="mk-form" onSubmit={submit} ref={box} data-testid="demo-form">
      <label>Full name<input type="text" required minLength={2} maxLength={100} value={form.name} onChange={update('name')} autoComplete="name" /></label>
      <label>Work e-mail<input type="email" required maxLength={254} value={form.email} onChange={update('email')} autoComplete="email" inputMode="email" /></label>
      <label>Company<input type="text" required maxLength={200} value={form.company} onChange={update('company')} autoComplete="organization" /></label>
      <label>Phone (optional)<input type="tel" maxLength={30} value={form.phone} onChange={update('phone')} autoComplete="tel" inputMode="tel" /></label>
      {!topic && (
        <label>What would you like to see?
          <select value={form.topic} onChange={update('topic')}>{DEMO_TOPICS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        </label>)}
      {!topic && (
        <label>Industry
          <select value={form.industry} onChange={update('industry')}>
            <option value="">Select an industry</option>
            {INDUSTRIES.map((i) => <option key={i.slug} value={i.name}>{i.name}</option>)}
            <option value="Other">Other</option>
          </select>
        </label>)}
      <label>{topic ? 'Anything we should know? (optional)' : 'Tell us about your sites (optional)'}
        <textarea rows={3} maxLength={2000} value={form.message} onChange={update('message')} /></label>
      <input type="text" name="website" value={form.website} onChange={update('website')} tabIndex={-1} autoComplete="off" aria-hidden="true" className="mk-hp" />
      {error && <p className="mk-form-error" role="alert">{error} <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a></p>}
      <button type="submit" className="mk-btn mk-btn-primary" disabled={state === 'busy'}>{state === 'busy' ? 'Sending…' : 'Request a demo'}</button>
      <p className="mk-form-small">We use these details only to answer you. <Link to="/privacy">Privacy policy</Link></p>
    </form>
  );
}
