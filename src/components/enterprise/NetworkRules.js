// Settings > Enterprise > Network rules: the company's staff and API keys work only from listed addresses.
// While typing, POST /enterprise/ip-allowlist/check says whether the admin's own address is inside the list.
import React, { useEffect, useState } from 'react';
import { Alert, Button, Card, Input, Modal, Space, Switch, Typography, message } from 'antd';
import api from '../../services/api';

const { Text, Paragraph } = Typography;

export default function NetworkRules() {
  const [d, setD] = useState(null);
  const [text, setText] = useState('');
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [chk, setChk] = useState(null);
  useEffect(() => {
    api.get('/enterprise/ip-allowlist').then((r) => { setD(r.data); setText((r.data.ranges || []).join('\n')); setOn(!!r.data.enabled); }).catch(() => {});
  }, []);
  useEffect(() => {
    if (!d) return undefined;
    if (!text.trim()) { setChk(null); return undefined; }
    const t = setTimeout(() => {
      api.post('/enterprise/ip-allowlist/check', { ranges: text }).then((r) => setChk(r.data && typeof r.data.inside === 'boolean' ? { matched_by: [], bad: [], ...r.data } : null)).catch(() => setChk(null));
    }, 400);
    return () => clearTimeout(t);
  }, [text, d]);
  const doSave = async () => {
    setBusy(true);
    try { const r = await api.put('/enterprise/ip-allowlist', { enabled: on, ranges: text }); setD(r.data); setText(r.data.ranges.join('\n')); message.success(on ? 'Network rules are on' : 'Network rules saved (off)'); }
    catch (e) { message.error((e.response && e.response.data && e.response.data.error) || 'Could not save.'); }
    setBusy(false);
  };
  const save = () => {
    if (on && !d.enabled) {
      Modal.confirm({
        title: 'Turn on network rules?',
        content: 'Staff and API keys outside these addresses are refused at once, including people signed in now on another network. Automatic provisioning (SCIM) keeps working.',
        okText: 'Turn on', onOk: doSave,
      });
      return;
    }
    doSave();
  };
  if (!d) return null;
  const blocked = on && chk && (!chk.inside || (chk.bad || []).length > 0);
  return (
    <Card title="Network rules (IP allowlist)">
      <Paragraph type="secondary">When this is on, your staff and your API keys can use SafeTrack only from these addresses, for example your offices and your VPN. Sign-in from anywhere else is refused. Automatic provisioning (SCIM) is not limited. Write one address or range per line (IPv4 or IPv6, e.g. 41.66.1.0/24).</Paragraph>
      <Space direction="vertical" style={{ width: '100%' }}>
        <Input.TextArea rows={4} value={text} onChange={(e) => setText(e.target.value)} placeholder={'41.66.1.0/24\n2001:db8::/32'} aria-label="Allowed addresses" />
        {chk ? (
          <Alert type={chk.inside ? 'success' : 'warning'} showIcon data-testid="ip-check"
            message={chk.inside ? <span>Your address <Text code>{chk.your_ip}</Text> is in the list (matched by {chk.matched_by.join(', ')}).</span>
              : <span>Your address <Text code>{chk.your_ip}</Text> is <b>not</b> in the list. Add it, or turning the rules on is refused so you cannot lock yourself out.</span>}
            description={(chk.bad || []).length ? `Not an address or range: ${chk.bad.join(', ')}` : null} />
        ) : (
          <Alert type="info" showIcon message={<span>Your address right now: <Text code>{d.your_ip}</Text>. It must be in the list before you turn the rules on.</span>} />
        )}
        <Space><Switch checked={on} onChange={setOn} aria-label="Network rules on" /><Text>Only allow these addresses</Text></Space>
        <Button type="primary" loading={busy} onClick={save} disabled={blocked}>Save network rules</Button>
      </Space>
    </Card>
  );
}
