// /reminders-off/:uid/:tok - stop sign-up help e-mails (link in each e-mail; no login needed).
import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Result, Spin } from 'antd';
import { API_BASE } from '../services/workplaceVoiceService';

export default function RemindersOff() {
  const { uid, tok } = useParams();
  const [st, setSt] = useState(null);
  useEffect(() => {
    fetch(`${API_BASE}/public/nudge-optout/${encodeURIComponent(uid)}/${encodeURIComponent(tok)}`, { method: 'POST', credentials: 'omit' })
      .then((r) => r.json().then((j) => setSt(r.ok ? { ok: true, msg: j.message } : { ok: false, msg: j.error })))
      .catch(() => setSt({ ok: false, msg: 'Could not reach the server. Please try again later.' }));
  }, [uid, tok]);
  if (!st) return <div style={{ padding: 48, textAlign: 'center' }}><Spin /></div>;
  return <Result status={st.ok ? 'success' : 'warning'} title={st.ok ? 'Reminders turned off' : 'This link did not work'} subTitle={st.msg} />;
}
