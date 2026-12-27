// Settings > API & webhooks (company administrators): API keys with scopes per area, and signed webhooks.
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Card, Descriptions, Drawer, Input, InputNumber, Modal, Popconfirm, Radio, Space, Table, Tag, Tooltip, Typography, message } from 'antd';
import { CopyOutlined, PlusOutlined } from '@ant-design/icons';
import api from '../../services/api';

const { Text, Paragraph } = Typography;
const LV = { none: 'No access', view: 'Read', edit: 'Read and write', full: 'Full' };
const errOf = (e, d) => (e && e.response && e.response.data && e.response.data.error) || d;
const copy = (v) => { if (navigator.clipboard) navigator.clipboard.writeText(v); message.success('Copied'); };

export default function ApiAndWebhooks() {
  const [keys, setKeys] = useState({ data: [], areas: [], base_url: '', people: {}, levels: {} });
  const [hooks, setHooks] = useState({ data: [], examples: [] });
  const [newKey, setNewKey] = useState(null);
  const [draft, setDraft] = useState(null);
  const [hookDraft, setHookDraft] = useState(null);
  const [secret, setSecret] = useState('');
  const [log, setLog] = useState(null);
  const load = useCallback(async () => {
    try { const [k, h] = await Promise.all([api.get('/enterprise/api-keys'), api.get('/enterprise/webhooks')]); setKeys(k.data); setHooks(h.data); }
    catch (e) { message.error(errOf(e, 'Could not load API settings.')); }
  }, []);
  useEffect(() => { load(); }, [load]);
  const makeKey = async () => {
    try { const r = await api.post('/enterprise/api-keys', draft); setNewKey(r.data.key); setDraft(null); setReview(false); load(); }
    catch (e) { message.error(errOf(e, 'Could not make the key.')); }
  };
  const [review, setReview] = useState(false);
  const setAll = (lv) => setDraft({ ...draft, scopes: Object.fromEntries((keys.areas || []).map((a) => [a.key, lv])) });
  const rotate = (k) => Modal.confirm({
    title: `Rotate "${k.name}"?`,
    content: 'You get a new secret for the same key, with the same access and expiry. The old secret stops working at once, so update the system that uses it straight away.',
    okText: 'Rotate now',
    onOk: async () => { try { const r = await api.post(`/enterprise/api-keys/${k.id}/rotate`); setNewKey(r.data.key); load(); } catch (e) { message.error(errOf(e, 'Could not rotate it.')); } },
  });
  const chosen = draft ? Object.entries(draft.scopes || {}).filter(([, v]) => v && v !== 'none') : [];
  const revoke = async (k) => { try { await api.delete(`/enterprise/api-keys/${k.id}`); load(); } catch (e) { message.error(errOf(e, 'Could not revoke it.')); } };
  const addHook = async () => {
    const body = { ...hookDraft, events: String(hookDraft.eventsText || '*').split(/[\s,]+/).filter(Boolean) };
    try { const r = await api.post('/enterprise/webhooks', body); setSecret(r.data.secret); setHookDraft(null); load(); }
    catch (e) { message.error(errOf(e, 'Could not add the webhook.')); }
  };
  const test = async (h) => {
    try { const r = await api.post(`/enterprise/webhooks/${h.id}/test`); if (r.data.delivered) message.success(`Delivered (HTTP ${r.data.status_code})`); else message.warning(`Not delivered: ${r.data.error || r.data.status_code}`); load(); }
    catch (e) { message.error(errOf(e, 'Could not send the test.')); }
  };
  const toggle = async (h) => { try { await api.put(`/enterprise/webhooks/${h.id}`, { active: !h.active }); load(); } catch (e) { message.error(errOf(e, 'Could not change it.')); } };
  const delHook = async (h) => { try { await api.delete(`/enterprise/webhooks/${h.id}`); load(); } catch (e) { message.error(errOf(e, 'Could not remove it.')); } };
  const openLog = async (h) => { try { const r = await api.get(`/enterprise/webhooks/${h.id}/deliveries`); setLog({ hook: h, rows: r.data.data }); } catch (e) { message.error('Could not load deliveries.'); } };
  const retry = async (d) => { try { await api.post(`/enterprise/webhook-deliveries/${d.id}/retry`); message.success('Queued'); openLog(log.hook); } catch (e) { message.error('Could not retry.'); } };
  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <Card title="API keys" extra={<Button type="primary" icon={<PlusOutlined />} onClick={() => setDraft({ name: '', expires_days: 365, scopes: {} })}>New key</Button>}>
        <Paragraph type="secondary">Connect your own systems (ERP, HR, Power BI, a data warehouse) to SafeTrack. A key works like its own account limited to the areas you choose; send it as <Text code>Authorization: Bearer stp_...</Text> to the same addresses the app uses under <Text code>{keys.base_url}</Text>. Everything a key changes is in the audit trail.</Paragraph>
        <Paragraph type="secondary" style={{ fontSize: 12 }}>
          Up to {keys.rate_limit_per_minute || 600} requests a minute per key; above that the answer is HTTP 429 with a <Text code>Retry-After</Text> header (seconds to wait).
          {keys.ip_rules_on ? ' Your network rules are on: keys work only from the listed addresses.' : ' If you turn on network rules, keys work only from the listed addresses too.'}
          {' '}Keys never reach company settings, people, billing, sign-in, your own account pages or hospital (patient) data.
        </Paragraph>
        {newKey && <Alert style={{ marginBottom: 12 }} type="warning" showIcon message="Copy the key now: it is shown only once"
          description={<Space direction="vertical"><Space wrap><Text code style={{ wordBreak: 'break-all' }}>{newKey}</Text><Button size="small" icon={<CopyOutlined />} onClick={() => copy(newKey)}>Copy</Button></Space>
            <Text type="secondary">We keep only a fingerprint. If you lose it, rotate the key.</Text><Button size="small" onClick={() => setNewKey(null)}>I have copied it</Button></Space>} />}
        <Table size="small" rowKey="id" pagination={false} dataSource={keys.data} locale={{ emptyText: 'No keys yet' }}
          columns={[
            { title: 'Key', key: 'n', render: (_, k) => <span><b>{k.name}</b><br /><Text type="secondary" code>{k.prefix}…</Text>{k.reason ? <div><Text type="secondary" style={{ fontSize: 12 }}>{k.reason}</Text></div> : null}</span> },
            { title: 'Created', key: 'c', render: (_, k) => <span>{new Date(k.created_at).toLocaleDateString()}<div><Text type="secondary" style={{ fontSize: 12 }}>by {(keys.people || {})[String(k.created_by)] || 'unknown'}{k.rotated_at ? ` · rotated ${new Date(k.rotated_at).toLocaleDateString()}` : ''}</Text></div></span> },
            { title: 'Access', key: 's', render: (_, k) => Object.entries(k.scopes).filter(([, v]) => v !== 'none').map(([a, v]) => <Tag key={a}>{(keys.areas.find((x) => x.key === a) || {}).label || a}: {LV[v]}</Tag>) },
            { title: 'Last used', key: 'u', render: (_, k) => (k.last_used_at ? `${new Date(k.last_used_at).toLocaleString()} · ${k.requests} calls` : 'never') },
            { title: 'Expires', key: 'e', render: (_, k) => (k.revoked ? <Tag>revoked</Tag> : k.expires_at ? new Date(k.expires_at).toLocaleDateString() : 'never') },
            { title: '', key: 'x', render: (_, k) => (!k.revoked && <Space><Button size="small" onClick={() => rotate(k)}>Rotate</Button><Popconfirm title="Revoke this key? Anything using it stops at once." onConfirm={() => revoke(k)}><Button size="small" danger>Revoke</Button></Popconfirm></Space>) }]} />
      </Card>
      <Card title="Webhooks" extra={<Button icon={<PlusOutlined />} onClick={() => setHookDraft({ url: '', description: '', eventsText: '*' })}>New webhook</Button>}>
        <Paragraph type="secondary">We send a signed HTTPS POST to your address when something changes: who did it (name and e-mail), what was done, in which area and on which item number. The record's own fields (descriptions, readings, files) are not sent; fetch them with an API key. Administrator and SCIM events carry their one-line summary, which can name the role, project, contractor or person that was changed. Check the header <Text code>X-SafeTrack-Signature</Text> = <Text code>v1=</Text>HMAC-SHA256 of <Text code>timestamp.body</Text> with your secret. Failed deliveries are retried for about 9 hours.</Paragraph>
        {secret && <Alert style={{ marginBottom: 12 }} type="success" showIcon closable onClose={() => setSecret('')} message="Signing secret (shown once)"
          description={<Space><Text code>{secret}</Text><Button size="small" icon={<CopyOutlined />} onClick={() => copy(secret)}>Copy</Button></Space>} />}
        <Table size="small" rowKey="id" pagination={false} dataSource={hooks.data} locale={{ emptyText: 'No webhooks yet' }}
          columns={[
            { title: 'Address', key: 'u', render: (_, h) => <span><Text code style={{ wordBreak: 'break-all' }}>{h.url}</Text>{h.description ? <div><Text type="secondary">{h.description}</Text></div> : null}</span> },
            { title: 'Events', key: 'e', render: (_, h) => h.events.map((x) => <Tag key={x}>{x}</Tag>) },
            { title: 'State', key: 's', render: (_, h) => {
              const st = h.state || (h.active ? 'active' : 'paused');
              return <span><Tag color={{ active: 'green', failing: 'orange', paused: 'default' }[st]}>{{ active: 'Active', failing: 'Failing', paused: 'Paused' }[st]}</Tag>
                {st === 'failing' && <div><Text type="warning" style={{ fontSize: 12 }}>{h.failure_count} failed in a row{h.last_failure_at ? `, last ${new Date(h.last_failure_at).toLocaleString()}` : ''}</Text></div>}
                {h.disabled_reason ? <div><Text type="danger" style={{ fontSize: 12 }}>{h.disabled_reason}</Text></div> : null}</span>;
            } },
            { title: '', key: 'x', render: (_, h) => (
              <Space wrap><Button size="small" onClick={() => test(h)}>Send a test</Button><Button size="small" onClick={() => openLog(h)}>Deliveries</Button>
                <Button size="small" onClick={() => toggle(h)}>{h.active ? 'Turn off' : 'Turn on'}</Button>
                <Popconfirm title="Remove this webhook?" onConfirm={() => delHook(h)}><Button size="small" danger>Remove</Button></Popconfirm></Space>) }]} />
      </Card>
      <Drawer open={!!draft} onClose={() => { setDraft(null); setReview(false); }} width={640} title="New API key" extra={<Button type="primary" onClick={() => setReview(true)} disabled={!draft || !String(draft.name || '').trim() || !chosen.length}>Review</Button>}>
        {draft && (
          <Space direction="vertical" style={{ width: '100%' }}>
            <Input addonBefore="Name" placeholder="e.g. Power BI, SAP sync" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} aria-label="Key name" />
            <Input addonBefore="Reason" placeholder="Why it is needed, e.g. monthly board dashboard (optional)" maxLength={200} value={draft.reason} onChange={(e) => setDraft({ ...draft, reason: e.target.value })} aria-label="Reason for the key" />
            <InputNumber addonBefore="Expires after" addonAfter="days" min={1} max={730} value={draft.expires_days} onChange={(v) => setDraft({ ...draft, expires_days: v })} />
            <Space wrap><Text strong>What the key can reach</Text><Button size="small" onClick={() => setAll('view')}>Set all to Read</Button><Button size="small" onClick={() => setAll('none')}>Set all to No access</Button></Space>
            <div style={{ fontSize: 12, color: '#64748b' }}>{['view', 'edit', 'full'].map((l) => <div key={l}><b>{LV[l]}:</b> {(keys.levels || {})[l] || ''}</div>)}</div>
            <Table size="small" pagination={false} rowKey="key" dataSource={keys.areas}
              columns={[{ title: 'Area', dataIndex: 'label' }, { title: 'Access', key: 'l', render: (_, a) => (
                <Radio.Group size="small" optionType="button" value={draft.scopes[a.key] || 'none'} aria-label={`Key access to ${a.label}`}
                  onChange={(e) => setDraft({ ...draft, scopes: { ...draft.scopes, [a.key]: e.target.value } })} options={['none', 'view', 'edit', 'full'].map((l) => ({ value: l, label: <Tooltip title={(keys.levels || {})[l]}>{LV[l]}</Tooltip> }))} />) }]} />
          </Space>
        )}
      </Drawer>
      <Modal open={review && !!draft} onCancel={() => setReview(false)} onOk={makeKey} okText="Make the key" title="Check the new key">
        {draft && <Descriptions size="small" column={1} bordered>
          <Descriptions.Item label="Name">{draft.name}</Descriptions.Item>
          {draft.reason ? <Descriptions.Item label="Reason">{draft.reason}</Descriptions.Item> : null}
          <Descriptions.Item label="Expires">{draft.expires_days ? `after ${draft.expires_days} days` : 'never'}</Descriptions.Item>
          <Descriptions.Item label="Access">{chosen.map(([a, v]) => <Tag key={a} color={v === 'full' ? 'red' : v === 'edit' ? 'orange' : 'default'}>{(keys.areas.find((x) => x.key === a) || {}).label || a}: {LV[v]}</Tag>)}</Descriptions.Item>
        </Descriptions>}
        <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 8 }}>Making the key, and everything done with it, is written to the audit trail. The key is shown once on the next screen.</Paragraph>
      </Modal>
      <Drawer open={!!hookDraft} onClose={() => setHookDraft(null)} width={560} title="New webhook" extra={<Button type="primary" onClick={addHook} disabled={!hookDraft || !String(hookDraft.url || '').startsWith('https://')}>Add</Button>}>
        {hookDraft && (
          <Space direction="vertical" style={{ width: '100%' }}>
            <Input addonBefore="HTTPS address" placeholder="https://your-system.example.com/safetrack" value={hookDraft.url} onChange={(e) => setHookDraft({ ...hookDraft, url: e.target.value })} aria-label="Webhook address" />
            <Input addonBefore="Description" value={hookDraft.description} onChange={(e) => setHookDraft({ ...hookDraft, description: e.target.value })} />
            <Input addonBefore="Events" value={hookDraft.eventsText} onChange={(e) => setHookDraft({ ...hookDraft, eventsText: e.target.value })} aria-label="Events" />
            <Text type="secondary">Separate with spaces or commas. Examples: {hooks.examples.map((x) => <Tag key={x}>{x}</Tag>)}</Text>
          </Space>
        )}
      </Drawer>
      <Drawer open={!!log} onClose={() => setLog(null)} width={760} title={log ? `Deliveries: ${log.hook.url}` : ''}>
        {log && <Table size="small" rowKey="id" pagination={{ pageSize: 25 }} dataSource={log.rows}
          columns={[{ title: 'When', key: 'w', render: (_, d) => new Date(d.created_at).toLocaleString() }, { title: 'Event', dataIndex: 'type' },
            { title: 'Result', key: 'r', render: (_, d) => <Tag color={d.status === 'sent' ? 'green' : d.status === 'failed' ? 'red' : 'orange'}>{d.status}{d.code ? ` · ${d.code}` : ''}</Tag> },
            { title: 'Tries', dataIndex: 'attempts' }, { title: 'Problem', dataIndex: 'error' },
            { title: '', key: 'x', render: (_, d) => (d.status !== 'sent' && <Button size="small" onClick={() => retry(d)}>Retry now</Button>) }]} />}
      </Drawer>
    </Space>
  );
}
