// Settings > Enterprise > Network rules: the company's staff and API keys work only from listed addresses.
import React, { useEffect, useState } from 'react';
import { Alert, Button, Card, Input, Space, Switch, Typography, message } from 'antd';
import api from '../../services/api';

const { Text, Paragraph } = Typography;

export default function NetworkRules() {
  const [d, setD] = useState(null);
  const [text, setText] = useState('');
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    api.get('/enterprise/ip-allowlist').then((r) => { setD(r.data); setText((r.data.ranges || []).join('\n')); setOn(!!r.data.enabled); }).catch(() => {});
  }, []);
  const save = async () => {
    setBusy(true);
    try { const r = await api.put('/enterprise/ip-allowlist', { enabled: on, ranges: text }); setD(r.data); setText(r.data.ranges.join('\n')); message.success(on ? 'Network rules are on' : 'Network rules saved (off)'); }
    catch (e) { message.error((e.response && e.response.data && e.response.data.error) || 'Could not save.'); }
    setBusy(false);
  };
  if (!d) return null;
  return (
    <Card title="Network rules (IP allowlist)">
      <Paragraph type="secondary">When this is on, your staff and your API keys can use SafeTrack only from these addresses, for example your offices and your VPN. Sign-in from anywhere else is refused. Automatic provisioning (SCIM) is not limited. Write one address or range per line (IPv4 or IPv6, e.g. 41.66.1.0/24).</Paragraph>
      <Alert type="info" showIcon style={{ marginBottom: 12 }} message={<span>Your address right now: <Text code>{d.your_ip}</Text>. It must be in the list, or saving is refused so you cannot lock yourself out.</span>} />
      <Space direction="vertical" style={{ width: '100%' }}>
        <Input.TextArea rows={4} value={text} onChange={(e) => setText(e.target.value)} placeholder={'41.66.1.0/24\n2001:db8::/32'} aria-label="Allowed addresses" />
        <Space><Switch checked={on} onChange={setOn} aria-label="Network rules on" /><Text>Only allow these addresses</Text></Space>
        <Button type="primary" loading={busy} onClick={save}>Save network rules</Button>
      </Space>
    </Card>
  );
}
