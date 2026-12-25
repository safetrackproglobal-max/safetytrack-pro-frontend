// "Sign in with company SSO" on the login page: ask for the work email, find the company's single sign-on
// (POST /api/sso/discover) and go to the company's identity provider. Errors come back as /login#social_error=sso_*.
import React, { useState } from 'react';
import { Button, Input, Modal, Typography, message } from 'antd';
import { SafetyCertificateOutlined } from '@ant-design/icons';
import api from '../services/api';

const { Text } = Typography;

export default function CompanySSOButton({ disabled = false, defaultEmail = '' }) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const go = async () => {
    const e = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(e)) { setNote('Enter your work email address.'); return; }
    setBusy(true); setNote('');
    try {
      const r = await api.post('/sso/discover', { email: e, origin: window.location.origin });
      if (r.data && r.data.sso && r.data.start_url) {
        window.location.href = r.data.start_url;
        return;
      }
      setNote("Your company hasn't set up single sign-on for this email. Sign in with your email and password, or ask your administrator.");
    } catch (err) {
      message.error('Could not check single sign-on right now. Please try again.');
    }
    setBusy(false);
  };
  return (
    <>
      <Button block size="large" icon={<SafetyCertificateOutlined />} disabled={disabled} style={{ marginBottom: 12 }}
        onClick={() => { setEmail(defaultEmail || ''); setNote(''); setOpen(true); }}>
        Sign in with company SSO
      </Button>
      <Modal open={open} title="Sign in with company SSO" okText="Continue" onOk={go} confirmLoading={busy} onCancel={() => setOpen(false)} destroyOnClose>
        <p>Enter your work email. We will take you to your company&apos;s sign-in page (for example Microsoft Entra ID, Okta or Google Workspace).</p>
        <Input autoFocus type="email" placeholder="you@yourcompany.com" value={email} onChange={(ev) => setEmail(ev.target.value)} onPressEnter={go} aria-label="Work email" />
        {note && <Text type="warning" style={{ display: 'block', marginTop: 10 }}>{note}</Text>}
      </Modal>
    </>
  );
}
