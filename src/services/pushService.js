// Alerts on this phone or computer through the browser's own push service. Off until the person switches it on, on each device.
import api, { apiGet } from './api';

const data = (p) => p.then((r) => (r?.data?.data !== undefined ? r.data.data : r.data));
const bytes = (s) => Uint8Array.from(atob((s + '='.repeat((4 - (s.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const same = (a, b) => { const x = new Uint8Array(a || []); return x.length === b.length && x.every((v, i) => v === b[i]); };

export const isApple = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const installed = () => window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true;
export const pushSupport = () => ('serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window ? 'yes' : isApple() && !installed() ? 'install' : 'no');

export const deviceName = () => {
  const ua = navigator.userAgent;
  const b = /Edg\//.test(ua) ? 'Edge' : /SamsungBrowser/.test(ua) ? 'Samsung Internet' : /Firefox|FxiOS/.test(ua) ? 'Firefox' : /Chrome|CriOS/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : 'Browser';
  const o = /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) || (isApple() && !/iPhone/.test(ua)) ? 'iPad' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : 'this device';
  return `${b} on ${o}`;
};

const current = async () => { const reg = await navigator.serviceWorker.getRegistration(); return reg ? reg.pushManager.getSubscription() : null; };
const save = (sub) => data(api.post('/push', { subscription: sub.toJSON(), label: deviceName() }));
const tail = async (url) => { const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(url)); return [...new Uint8Array(h)].slice(0, 8).map((x) => x.toString(16).padStart(2, '0')).join(''); };

/** {support, permission, on, key, devices: [{id, label, mine}]} */
export async function pushState() {
  const d = await apiGet('/push').then((r) => r.data);
  const support = pushSupport();
  let mine = null;
  if (support === 'yes') { const sub = await current().catch(() => null); if (sub) mine = await tail(sub.endpoint); }
  const devices = d.devices.map((x) => ({ ...x, mine: x.tail === mine }));
  return { support, permission: support === 'yes' ? Notification.permission : 'default', key: d.key, devices, on: devices.some((x) => x.mine) };
}

export async function pushOn() {
  const { key } = await apiGet('/push').then((r) => r.data);
  if (!key) throw new Error('Phone alerts are not available now.');
  if (await Notification.requestPermission() !== 'granted') throw new Error('Your browser did not allow notifications. Allow them for this site in the browser settings.');
  await navigator.serviceWorker.register('/sw.js');
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (sub && !same(sub.options?.applicationServerKey, bytes(key))) { await sub.unsubscribe(); sub = null; }
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(key) });
  try { await save(sub); } catch (e) {
    if (e?.response?.status !== 409) throw e;
    await sub.unsubscribe();
    await save(await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(key) }));
  }
}

/** Before signing out: this device gets no more alerts of this person. */
export async function pushOff() {
  if (pushSupport() !== 'yes') return;
  const sub = await current().catch(() => null);
  if (!sub) return;
  await api.delete('/push', { data: { endpoint: sub.endpoint }, validateStatus: () => true }).catch(() => null);
  await sub.unsubscribe().catch(() => null);
}

export const pushRemove = (id) => data(api.delete('/push', { data: { id } }));
export const pushTest = () => data(api.post('/push/test', {}));

/** The browser can renew the address of a device by itself: tell the server once a day. */
export async function pushSync() {
  try {
    if (pushSupport() !== 'yes' || Notification.permission !== 'granted') return;
    const sub = await current();
    if (!sub) return;
    const mark = `${new Date().toISOString().slice(0, 10)} ${await tail(sub.endpoint)}`;
    if (localStorage.getItem('pushSynced') === mark) return;
    await save(sub);
    localStorage.setItem('pushSynced', mark);
  } catch (e) { /* tried again tomorrow */ }
}
