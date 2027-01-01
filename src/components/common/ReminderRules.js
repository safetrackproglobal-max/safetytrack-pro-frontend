// "Warn us before the day": used for documents that expire and for environmental reports that are due. The server sends them once a day.
import React, { useEffect, useState } from 'react';
import { Alert, Checkbox, Modal, Spin, Switch } from 'antd';

const say = (d) => (d === 1 ? 'The day before' : d % 30 === 0 ? `${d / 30} month${d > 30 ? 's' : ''} before` : d % 7 === 0 ? `${d / 7} week${d > 7 ? 's' : ''} before` : `${d} days before`);

export default function ReminderRules({ open, title, what, load, save, onClose }) {
  const [f, setF] = useState(null); const [bad, setBad] = useState(''); const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!open) return undefined;
    let on = true; setF(null); setBad('');
    load().then((d) => { if (on) setF(d); }).catch((e) => { if (on) setBad(e?.response?.data?.error || 'The settings could not be loaded.'); });
    return () => { on = false; };
  }, [open]);
  const set = (x) => setF((o) => ({ ...o, ...x }));
  const ok = async () => { setBusy(true); setBad(''); try { await save({ active: f.active, days: f.days, admins: f.admins, email: f.email }); onClose(true); } catch (e) { setBad(e?.response?.data?.error || e?.message || 'It could not be saved.'); } setBusy(false); };
  const locked = f && f.may_change === false;
  return (
    <Modal open={open} title={title} onCancel={() => onClose(false)} onOk={ok} okText="Save" confirmLoading={busy} okButtonProps={{ disabled: !f || locked }} destroyOnClose>
      {bad && <Alert type="error" showIcon message={bad} style={{ marginBottom: 12 }} />}
      {!f && !bad && <Spin />}
      {f && <div data-testid="reminder-rules" style={{ display: 'grid', gap: 14 }}>
        {locked && <Alert type="info" showIcon message="Only HSE staff can change this." />}
        <label style={{ display: 'flex', gap: 10, alignItems: 'center', fontWeight: 600 }}><Switch checked={f.active} disabled={locked} aria-label="Send reminders by themselves" onChange={(v) => set({ active: v })} />Send reminders by themselves</label>
        <div>{what}</div>
        <div><div style={{ fontWeight: 600, marginBottom: 6 }}>When?</div>
          <Checkbox.Group disabled={locked || !f.active} value={f.days} onChange={(v) => set({ days: v })} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 6 }} options={(f.choices || [90, 60, 30, 14, 7, 1]).map((d) => ({ value: d, label: say(d) }))} />
          <div style={{ marginTop: 6, color: '#616b78', fontSize: 13 }}>There is always one more on the day itself.</div></div>
        <Checkbox disabled={locked || !f.active} checked={f.admins} onChange={(e) => set({ admins: e.target.checked })}>Tell the administrators of the company too</Checkbox>
        <Checkbox disabled={locked || !f.active} checked={f.email} onChange={(e) => set({ email: e.target.checked })}>Also by e-mail</Checkbox>
      </div>}
    </Modal>
  );
}
