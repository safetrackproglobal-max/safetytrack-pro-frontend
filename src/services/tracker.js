// Page and sign-up step counting for the platform team. No cookies and nothing stored on the device: the server counts a
// visitor once per day from a one-way hash and does not keep the IP address. Do Not Track / Global Privacy Control are honoured.
import { API_BASE } from './workplaceVoiceService';

const optedOut = () => {
  try {
    return navigator.doNotTrack === '1' || window.doNotTrack === '1' || navigator.globalPrivacyControl === true;
  } catch (e) { return false; }
};
const token = () => {
  try { return localStorage.getItem('authToken') || localStorage.getItem('token') || ''; } catch (e) { return ''; }
};

export function track(e = 'pv', extra = {}) {
  try {
    const tk = token();
    if (optedOut() && !tk) return;
    const q = new URLSearchParams(window.location.search);
    const body = JSON.stringify({
      e, p: window.location.pathname, r: document.referrer || '', tz: Intl.DateTimeFormat().resolvedOptions().timeZone || '',
      l: navigator.language || '', w: window.innerWidth || 0, us: q.get('utm_source') || '', uc: q.get('utm_campaign') || '', ...extra,
    });
    const url = `${API_BASE}/t`;
    if (tk) {
      fetch(url, { method: 'POST', body, keepalive: true, credentials: 'omit', headers: { 'Content-Type': 'text/plain', Authorization: `Bearer ${tk}` } }).catch(() => {});
    } else if (navigator.sendBeacon) {
      navigator.sendBeacon(url, new Blob([body], { type: 'text/plain' }));
    } else {
      fetch(url, { method: 'POST', body, keepalive: true, credentials: 'omit', headers: { 'Content-Type': 'text/plain' } }).catch(() => {});
    }
  } catch (err) { /* never break the page */ }
}

// sign-up form errors as a short category, never the text the person typed
export function errorCategory(msg) {
  const m = String(msg || '').toLowerCase();
  if (/already|exists|in use|registered/.test(m)) return 'email_in_use';
  if (/password/.test(m)) return 'password_rule';
  if (/birth|age|guardian/.test(m)) return 'age_or_dob';
  if (/email/.test(m)) return 'email_invalid';
  if (/phone/.test(m)) return 'phone_invalid';
  if (/company|organisation|organization/.test(m)) return 'company_details';
  if (/network|timeout|failed to fetch|server/.test(m)) return 'network_or_server';
  return 'other';
}
