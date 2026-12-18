// A random id this browser keeps so the account owner can be told about sign-ins from new devices.
// It is not a fingerprint: it is made up here, stored only in this browser, and clearing site data removes it.
const KEY = 'stp:device-id';

export function getDeviceId() {
  try {
    let v = localStorage.getItem(KEY);
    if (!v || !/^[A-Za-z0-9-]{16,64}$/.test(v)) {
      const rnd = (window.crypto && window.crypto.randomUUID)
        ? window.crypto.randomUUID()
        : Array.from((window.crypto || {}).getRandomValues ? window.crypto.getRandomValues(new Uint8Array(16)) : Array.from({ length: 16 }, () => Math.floor(Math.random() * 256)))
          .map((b) => b.toString(16).padStart(2, '0')).join('');
      v = `d-${rnd}`;
      localStorage.setItem(KEY, v);
    }
    return v;
  } catch (e) {
    return undefined;   // storage blocked: sign-in works, just without new-device alerts
  }
}
