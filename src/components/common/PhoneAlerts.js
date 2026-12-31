// Switch: alerts on this phone or computer, with the devices on which they are on
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Skeleton, Space, message } from 'antd';
import { BellOutlined, DeleteOutlined } from '@ant-design/icons';
import { isApple, pushOff, pushOn, pushRemove, pushState, pushTest } from '../../services/pushService';
import './PhoneAlerts.css';

const words = (e) => e?.response?.data?.error || e?.message || 'Something went wrong.';

export default function PhoneAlerts({ compact }) {
  const [s, setS] = useState(null); const [busy, setBusy] = useState(''); const [err, setErr] = useState('');
  const load = useCallback(() => pushState().then(setS).catch((e) => setErr(words(e))), []);
  useEffect(() => { load(); }, [load]);
  if (!s) return err ? (compact ? null : <Alert type="error" showIcon message={err} />) : compact ? null : <Skeleton active paragraph={{ rows: 1 }} />;
  if (compact && (s.on || !s.key || s.support === 'no')) return null;
  const run = async (k, fn, ok) => { setBusy(k); setErr(''); try { const r = await fn(); message.success(typeof ok === 'function' ? ok(r) : ok); await load(); } catch (e) { setErr(words(e)); } setBusy(''); };
  const others = s.devices.filter((d) => !d.mine);
  let main;
  if (!s.key) main = <p>Phone alerts are not available now. You still get alerts in the app and by e-mail.</p>;
  else if (s.support === 'install') main = <p><b>On an iPhone or iPad:</b> open this page in Safari, press Share, choose "Add to Home Screen", open SafeTrack Pro from there and switch the alerts on. iOS 16.4 or newer is needed.</p>;
  else if (s.support === 'no') main = <p>This browser cannot receive alerts while the page is closed. Use a current version of Chrome, Edge, Firefox or Safari.</p>;
  else if (s.on) main = <Space wrap><b role="status">On for this device</b><Button loading={busy === 'test'} onClick={() => run('test', pushTest, (r) => (r.sent ? 'A test alert is on its way' : 'No device took the test alert'))}>Send a test alert</Button><Button loading={busy === 'off'} onClick={() => run('off', pushOff, 'Off for this device')}>Switch off</Button></Space>;
  else if (s.permission === 'denied') main = <p>Notifications are blocked for this site in your browser. Open the site settings (next to the address), allow notifications and load the page again.</p>;
  else main = <Button type="primary" icon={<BellOutlined />} loading={busy === 'on'} onClick={() => run('on', pushOn, 'Alerts are on for this device')}>Switch on for this device</Button>;
  return (
    <section className={compact ? 'pa pa-compact' : 'pa'} data-testid="phone-alerts" aria-label="Alerts on your phone">
      <div><h3>Get alerts on your phone</h3>
        <p>{compact ? 'Danger alerts and the morning brief reach you when SafeTrack Pro is closed.' : 'Danger alerts, urgent notifications and the morning brief of your sites, also when SafeTrack Pro is closed. Switch it on once on each phone or computer.'}</p></div>
      {main}
      {err && <Alert type="error" showIcon message={err} />}
      {!compact && others.length > 0 && <><h4>{s.on ? 'Also on' : 'On for these devices'}</h4><ul>{others.map((d) => <li key={d.id}><span>{d.label}</span><Button size="small" icon={<DeleteOutlined />} loading={busy === d.id} onClick={() => run(d.id, () => pushRemove(d.id), 'Removed')} aria-label={`Remove ${d.label}`}>Remove</Button></li>)}</ul></>}
      {!compact && s.key && <p className="pa-note">The text is encrypted for your device and carried by the push service of your browser{isApple() ? ' (Apple)' : ''}. A phone without signal, switched off or on silent does not ring, so keep the radio and the call list. Signing out switches the alerts off on this device.</p>}
    </section>
  );
}
