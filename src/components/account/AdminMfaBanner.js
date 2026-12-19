// Reminder for administrators without an authenticator app. "Later" hides it for 7 days on this browser.
import React, { useState } from 'react';
import { Alert, Button, Space } from 'antd';
import { SafetyOutlined } from '@ant-design/icons';
import { useHistory } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const ADMIN_TYPES = ['admin', 'company_admin', 'super_admin'];
const WEEK = 7 * 864e5;

export default function AdminMfaBanner() {
  const { user } = useAuth() || {};
  const history = useHistory();
  const key = user ? `stp:mfa-nudge:${user.id}` : null;
  const [hidden, setHidden] = useState(() => {
    try { return key ? Date.now() - Number(localStorage.getItem(key) || 0) < WEEK : true; } catch (e) { return false; }
  });
  const isAdmin = user && (ADMIN_TYPES.includes(user.user_type) || user.is_super_admin);
  if (!isAdmin || user.mfa_enabled || hidden) return null;
  const later = () => { try { localStorage.setItem(key, String(Date.now())); } catch (e) { /* storage blocked */ } setHidden(true); };
  return (
    <Alert type="warning" showIcon icon={<SafetyOutlined />} style={{ margin: '8px 16px 0' }} banner
      message="Protect your administrator account: turn on two-factor authentication."
      description="It takes about a minute with Google Authenticator, Microsoft Authenticator or Authy. Without it, sign-ins through a new VPN need an e-mailed code."
      action={<Space direction="vertical" size={4}>
        <Button size="small" type="primary" onClick={() => history.push('/settings/security')}>Set it up</Button>
        <Button size="small" type="text" onClick={later}>Later</Button>
      </Space>} />
  );
}
