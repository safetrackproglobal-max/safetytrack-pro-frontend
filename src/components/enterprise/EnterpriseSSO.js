// Settings > Enterprise: company single sign-on (SAML 2.0 or OpenID Connect) and automatic user provisioning (SCIM 2.0).
// Steps: 1 prove the email domain (DNS TXT), 2 connect the identity provider, 3 test, 4 turn on / require.
import React, { useCallback, useEffect, useState } from 'react';
import {
  Alert, Button, Card, Descriptions, Input, Modal, Popconfirm, Segmented, Space, Steps, Switch, Table, Tag, Typography, message,
} from 'antd';
import { CopyOutlined, CheckCircleFilled, ExclamationCircleFilled } from '@ant-design/icons';
import { useLocation, useHistory } from 'react-router-dom';
import api from '../../services/api';
import NetworkRules from './NetworkRules';

const { Text, Paragraph, Title } = Typography;

const copy = (v) => { if (navigator.clipboard) navigator.clipboard.writeText(v); message.success('Copied'); };
const Copyable = ({ value }) => (
  <Space size={4} style={{ maxWidth: '100%' }}>
    <Text code style={{ wordBreak: 'break-all' }}>{value}</Text>
    <Button size="small" type="text" icon={<CopyOutlined />} onClick={() => copy(value)} aria-label="Copy" />
  </Space>
);
const errOf = (e, d) => (e && e.response && e.response.data && e.response.data.error) || d;

export default function EnterpriseSSO() {
  const [cfg, setCfg] = useState(null);
  const [planOk, setPlanOk] = useState(true);
  const [domain, setDomain] = useState('');
  const [md, setMd] = useState('');
  const [oidc, setOidc] = useState({ issuer: '', client_id: '', client_secret: '' });
  const [busy, setBusy] = useState('');
  const [test, setTest] = useState(null);
  const [tokens, setTokens] = useState({ data: [], base_url: '' });
  const [newToken, setNewToken] = useState('');
  const location = useLocation();
  const history = useHistory();

  const load = useCallback(async () => {
    try {
      const r = await api.get('/enterprise/sso');
      setCfg(r.data.data); setPlanOk(!!r.data.plan_ok);
      setOidc((o) => ({ ...o, issuer: r.data.data.oidc.issuer || '', client_id: r.data.data.oidc.client_id || '' }));
    } catch (e) { message.error(errOf(e, 'Could not load the sign-in settings.')); }
    try { const t = await api.get('/enterprise/scim-tokens'); setTokens(t.data); } catch (e) { /* not admin */ }
  }, []);
  useEffect(() => { load(); }, [load]);

  // back from "Test sign-in": /settings/enterprise#sso_test=...
  useEffect(() => {
    const h = new URLSearchParams((location.hash || '').replace(/^#/, ''));
    const tok = h.get('sso_test');
    if (!tok) return;
    history.replace('/settings/enterprise');
    api.post('/enterprise/sso/test-result', { token: tok }).then((r) => { setTest(r.data.data); load(); })
      .catch((e) => message.error(errOf(e, 'Could not read the test result.')));
  }, [location.hash]); // eslint-disable-line

  const save = async (body, ok) => {
    setBusy('save');
    try { const r = await api.put('/enterprise/sso', body); setCfg(r.data.data); if (ok) message.success(ok); return true; }
    catch (e) { message.error(errOf(e, 'Could not save.')); return false; }
    finally { setBusy(''); }
  };
  const addDomain = async () => {
    setBusy('dom');
    try { const r = await api.post('/enterprise/sso/domains', { domain }); setCfg(r.data.data); setDomain(''); }
    catch (e) { message.error(errOf(e, 'Could not add the domain.')); }
    setBusy('');
  };
  const verify = async (id) => {
    setBusy(`v${id}`);
    try { const r = await api.post(`/enterprise/sso/domains/${id}/verify`); setCfg(r.data.data); message.success('Domain verified'); }
    catch (e) { message.warning(errOf(e, 'Not verified yet.')); }
    setBusy('');
  };
  const delDomain = async (id) => {
    try { const r = await api.delete(`/enterprise/sso/domains/${id}`); setCfg(r.data.data); } catch (e) { message.error(errOf(e, 'Could not remove it.')); }
  };
  const runTest = async () => {
    try { const r = await api.post('/enterprise/sso/test', { origin: window.location.origin }); window.location.href = r.data.start_url; }
    catch (e) { message.error(errOf(e, 'Finish the set-up first.')); }
  };
  const makeToken = async () => {
    try { const r = await api.post('/enterprise/scim-tokens', { label: 'Identity provider' }); setNewToken(r.data.token); load(); }
    catch (e) { message.error(errOf(e, 'Could not make a token.')); }
  };
  const requireSso = (v) => {
    if (!v) { save({ enforced: false }, 'SSO is optional again'); return; }
    Modal.confirm({
      title: 'Require company SSO for your staff?',
      content: (<div>
        <p>From now on your staff can only sign in through your identity provider. Passwords and Google / Microsoft / LinkedIn sign-in stop working for them.</p>
        <p>People who are signed in now stay signed in until their session ends. Company administrators keep their password and two-factor sign-in as a way back in.</p>
        <p>Check first that everyone who needs access is assigned to the app in your identity provider.</p></div>),
      okText: 'Require SSO', okButtonProps: { danger: true }, cancelText: 'Cancel',
      onOk: () => save({ enforced: true }, 'SSO is now required for your staff'),
    });
  };
  const moveAddress = () => Modal.confirm({
    title: 'Move to the new address?',
    content: 'Change the Entity ID, Reply (ACS) URL and redirect URI in your identity provider to the new values first, or straight after. Until both sides match, company sign-in fails. Do it at a quiet time.',
    okText: 'Move now',
    onOk: async () => { try { await api.post('/enterprise/sso/move-address'); message.success('Moved to the new address'); load(); } catch (e) { message.error(errOf(e, 'Could not move it.')); } },
  });
  const revoke = async (id) => { try { await api.delete(`/enterprise/scim-tokens/${id}`); load(); } catch (e) { message.error(errOf(e, 'Could not revoke it.')); } };

  if (!cfg) return <Card loading />;
  const verified = cfg.domains.some((d) => d.verified);
  const idpDone = cfg.protocol === 'saml' ? !!(cfg.saml.sso_url && cfg.saml.certificates.length) : !!(cfg.oidc.issuer && cfg.oidc.client_id && cfg.oidc.client_secret_set);
  const step = !verified ? 0 : !idpDone ? 1 : !cfg.last_login_at ? 2 : 3;
  const soonCert = cfg.saml.certificates.find((c) => new Date(c.expires_at) - Date.now() < 30 * 86400000);

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      {!planOk && <Alert type="info" showIcon message="Company single sign-on and automatic provisioning are part of the Enterprise plan." description="You can look at the settings; saving needs the Enterprise plan." />}
      <Card title="Company single sign-on (SSO)" extra={cfg.enabled ? <Tag color="green">On{cfg.enforced ? ' · required' : ''}</Tag> : <Tag>Off</Tag>}>
        <Paragraph type="secondary">Your staff sign in with your company account (Microsoft Entra ID, Okta, Google Workspace, OneLogin, JumpCloud or any SAML 2.0 / OpenID Connect provider). Two-factor and our other sign-in checks still apply.</Paragraph>
        <Steps size="small" current={step} style={{ marginBottom: 20 }} items={[{ title: 'Prove your domain' }, { title: 'Connect your identity provider' }, { title: 'Test' }, { title: 'Turn on' }]} />

        {cfg.addresses && !cfg.addresses.on_new_address && (
          <Alert style={{ marginBottom: 16 }} type="info" showIcon message="New sign-in address available"
            description={<div>
              <Paragraph style={{ marginBottom: 6 }}>Your identity provider was set up with our old address ({cfg.addresses.current_base}). It keeps working. When convenient, move to {cfg.addresses.new_base}:</Paragraph>
              <Descriptions size="small" column={1} bordered>
                <Descriptions.Item label="New Entity ID"><Copyable value={cfg.addresses.new.entity_id} /></Descriptions.Item>
                <Descriptions.Item label="New Reply / ACS URL"><Copyable value={cfg.addresses.new.acs_url} /></Descriptions.Item>
                <Descriptions.Item label="New OIDC redirect URI"><Copyable value={cfg.addresses.new.oidc_redirect_uri} /></Descriptions.Item>
              </Descriptions>
              <Button style={{ marginTop: 8 }} onClick={moveAddress}>Move to the new address</Button>
            </div>} />
        )}
        <Title level={5} id="sso-step-1">1. Your email domains</Title>
        <Paragraph type="secondary">Single sign-on only works for email addresses on domains you prove you own. Add this TXT record at your DNS provider, then press Verify.</Paragraph>
        <Table size="small" pagination={false} rowKey="id" dataSource={cfg.domains} locale={{ emptyText: 'No domain yet' }}
          columns={[
            { title: 'Domain', dataIndex: 'domain' },
            { title: 'DNS TXT record', key: 'txt', render: (_, d) => (d.verified ? <Tag color="green" icon={<CheckCircleFilled />}>Verified</Tag> : (
              <div><div>Name: <Copyable value={d.txt_name} /></div><div>Value: <Copyable value={d.txt_value} /></div></div>)) },
            { title: '', key: 'x', render: (_, d) => (
              <Space>
                {!d.verified && <Button size="small" type="primary" loading={busy === `v${d.id}`} onClick={() => verify(d.id)}>Verify</Button>}
                <Popconfirm title="Remove this domain?" onConfirm={() => delDomain(d.id)}><Button size="small" danger>Remove</Button></Popconfirm>
              </Space>) }]} />
        <Space style={{ marginTop: 8 }}>
          <Input placeholder="yourcompany.com" value={domain} onChange={(e) => setDomain(e.target.value)} onPressEnter={addDomain} style={{ width: 240 }} aria-label="Domain" />
          <Button onClick={addDomain} loading={busy === 'dom'} disabled={!domain.trim()}>Add domain</Button>
        </Space>

        <Title level={5} style={{ marginTop: 24 }}>2. Connect your identity provider</Title>
        <Segmented value={cfg.protocol} onChange={(v) => save({ protocol: v })} options={[{ value: 'saml', label: 'SAML 2.0' }, { value: 'oidc', label: 'OpenID Connect' }]} style={{ marginBottom: 12 }} />
        {cfg.protocol === 'saml' ? (
          <>
            <Paragraph type="secondary">In your identity provider, create a SAML app with these details (or give it our metadata URL). Send the email address as the NameID or as an "email" attribute.</Paragraph>
            <Alert style={{ marginBottom: 12 }} type="info" showIcon message="Assertion encryption: leave it off"
              description="We check the signature on every response and the connection is always HTTPS. Encrypted assertions are not supported yet: if your identity provider forces encryption, sign-in will fail with a clear error. Tell us at info@safetrackproglobal.com if your policy requires it." />
            <Descriptions size="small" column={1} bordered>
              <Descriptions.Item label="Entity ID / Identifier"><Copyable value={cfg.sp.entity_id} /></Descriptions.Item>
              <Descriptions.Item label="Reply / ACS URL"><Copyable value={cfg.sp.acs_url} /></Descriptions.Item>
              <Descriptions.Item label="Metadata URL"><Copyable value={cfg.sp.metadata_url} /></Descriptions.Item>
            </Descriptions>
            <Paragraph style={{ marginTop: 12 }}>Then paste your identity provider&apos;s <b>federation metadata XML</b> here:</Paragraph>
            <Input.TextArea rows={4} value={md} onChange={(e) => setMd(e.target.value)} placeholder="<EntityDescriptor ...>" aria-label="IdP metadata XML" />
            <Button style={{ marginTop: 8 }} type="primary" loading={busy === 'save'} disabled={!md.trim()} onClick={async () => { if (await save({ protocol: 'saml', saml_metadata: md }, 'Identity provider saved')) setMd(''); }}>Save identity provider</Button>
            {cfg.saml.sso_url && (
              <Descriptions size="small" column={1} style={{ marginTop: 12 }}>
                <Descriptions.Item label="IdP entity ID">{cfg.saml.idp_entity_id}</Descriptions.Item>
                <Descriptions.Item label="IdP sign-on URL">{cfg.saml.sso_url}</Descriptions.Item>
                {cfg.saml.certificates.map((c) => <Descriptions.Item key={c.sha256} label="Signing certificate">{c.subject} · expires {new Date(c.expires_at).toLocaleDateString()}</Descriptions.Item>)}
              </Descriptions>
            )}
            {soonCert && <Alert style={{ marginTop: 8 }} type="warning" showIcon message="The signing certificate expires within 30 days. Paste the new metadata when your provider rotates it, or sign-in will stop." />}
          </>
        ) : (
          <>
            <Paragraph type="secondary">Register a web app in your identity provider with this redirect URI, then enter its details.</Paragraph>
            <Descriptions size="small" column={1} bordered><Descriptions.Item label="Redirect URI"><Copyable value={cfg.sp.oidc_redirect_uri} /></Descriptions.Item></Descriptions>
            <Space direction="vertical" style={{ width: '100%', marginTop: 12 }}>
              <Input addonBefore="Issuer URL" placeholder="https://login.microsoftonline.com/<tenant-id>/v2.0" value={oidc.issuer} onChange={(e) => setOidc({ ...oidc, issuer: e.target.value })} aria-label="Issuer URL" />
              <Input addonBefore="Client ID" value={oidc.client_id} onChange={(e) => setOidc({ ...oidc, client_id: e.target.value })} aria-label="Client ID" />
              <Input.Password addonBefore="Client secret" placeholder={cfg.oidc.client_secret_set ? 'Saved (type a new one to replace it)' : ''} value={oidc.client_secret} onChange={(e) => setOidc({ ...oidc, client_secret: e.target.value })} aria-label="Client secret" />
              <Button type="primary" loading={busy === 'save'} disabled={!oidc.issuer || !oidc.client_id || (!oidc.client_secret && !cfg.oidc.client_secret_set)}
                onClick={async () => { if (await save({ protocol: 'oidc', oidc_issuer: oidc.issuer, oidc_client_id: oidc.client_id, ...(oidc.client_secret ? { oidc_client_secret: oidc.client_secret } : {}) }, 'Identity provider saved')) setOidc({ ...oidc, client_secret: '' }); }}>Save identity provider</Button>
            </Space>
          </>
        )}

        <Title level={5} style={{ marginTop: 24 }}>3. Test</Title>
        <Paragraph type="secondary">Sign in at your identity provider and see what it sends us. Nobody is signed in or created by the test.</Paragraph>
        <Button onClick={runTest} disabled={!verified || !idpDone}>Test sign-in</Button>
        {test && (
          <Alert style={{ marginTop: 12 }} type={test.domain_ok ? 'success' : 'warning'} showIcon
            message={test.domain_ok ? 'Test passed: your identity provider is connected.' : `Signed in, but ${test.email || 'the email'} is not on a verified domain.`}
            description={<Descriptions size="small" column={1}>
              <Descriptions.Item label="Email">{test.email || <Text type="danger">none sent</Text>}</Descriptions.Item>
              <Descriptions.Item label="Name">{test.name || '-'}</Descriptions.Item>
              <Descriptions.Item label="Department">{test.department || '-'}</Descriptions.Item>
              <Descriptions.Item label="Identity provider ID">{test.subject}</Descriptions.Item>
            </Descriptions>} />
        )}
        {cfg.last_error && <Alert style={{ marginTop: 12 }} type="error" showIcon icon={<ExclamationCircleFilled />} message="Last sign-in problem" description={<Text code>{cfg.last_error}</Text>} />}

        <Title level={5} style={{ marginTop: 24 }}>4. Turn on</Title>
        <Space direction="vertical">
          <Space><Switch checked={cfg.enabled} disabled={!cfg.ready} onChange={(v) => save({ enabled: v }, v ? 'Single sign-on is on' : 'Single sign-on is off')} aria-label="SSO on" /> <Text>Single sign-on on (staff can choose "Sign in with company SSO")</Text></Space>
          <Space><Switch checked={cfg.jit} onChange={(v) => save({ jit: v })} aria-label="Create accounts" /> <Text>Create an account the first time someone from your domain signs in (as {cfg.default_role})</Text></Space>
          <Space><Switch checked={cfg.enforced} disabled={!cfg.enabled || !cfg.last_login_at} onChange={requireSso} aria-label="Require SSO" /> <Text>Require SSO: staff can no longer sign in with a password or Google / Microsoft / LinkedIn</Text></Space>
          <Space><Switch checked={cfg.allow_idp_initiated} onChange={(v) => save({ allow_idp_initiated: v })} aria-label="IdP-started sign-in" /> <Text>Allow sign-in started from your identity provider&apos;s app list (SAML only)</Text></Space>
          <Text type="secondary" style={{ fontSize: 12 }}>Company administrators can always sign in with their password and two-factor code, so you can get back in if your identity provider has a problem.</Text>
        </Space>
      </Card>

      <Card title="Automatic user provisioning (SCIM 2.0)">
        <Paragraph type="secondary">Your directory adds, updates and switches off people here automatically. When someone leaves and is removed or switched off in your directory, their account is switched off and all their sessions end at once (they are signed out on every device). In Microsoft Entra ID: Enterprise app &gt; Provisioning &gt; Automatic. In Okta: the app&apos;s Provisioning tab.</Paragraph>
        <Descriptions size="small" column={1} bordered>
          <Descriptions.Item label="Tenant / SCIM base URL"><Copyable value={tokens.base_url || cfg.sp.scim_base_url} /></Descriptions.Item>
        </Descriptions>
        {newToken && (
          <Alert style={{ marginTop: 12 }} type="warning" showIcon message="Copy the secret token now: it is shown only once"
            description={<><Copyable value={newToken} /><div><Text type="secondary">Paste it in your identity provider now. We keep only a fingerprint, so it cannot be shown again; if you lose it, make a new token and revoke this one.</Text></div>
              <Button size="small" style={{ marginTop: 8 }} onClick={() => setNewToken('')}>I have copied it</Button></>} />
        )}
        <Button style={{ marginTop: 12 }} onClick={makeToken} disabled={!verified}>Make a secret token</Button>
        {!verified && <Text type="secondary" style={{ marginLeft: 8 }}>Verify a domain first: <a href="#sso-step-1" onClick={(e) => { e.preventDefault(); document.getElementById('sso-step-1')?.scrollIntoView({ behavior: 'smooth' }); }}>go to step 1</a>.</Text>}
        {(tokens.data || []).length > 0 && (
          <Table style={{ marginTop: 12 }} size="small" pagination={false} rowKey="id" dataSource={tokens.data}
            columns={[
              { title: 'Token', dataIndex: 'label' },
              { title: 'Made', key: 'c', render: (_, t) => new Date(t.created_at).toLocaleDateString() },
              { title: 'Last used', key: 'u', render: (_, t) => (t.last_used_at ? new Date(t.last_used_at).toLocaleString() : 'never') },
              { title: '', key: 'x', render: (_, t) => (t.revoked ? <Tag>revoked</Tag> : <Popconfirm title="Revoke? Provisioning with this token stops." onConfirm={() => revoke(t.id)}><Button size="small" danger>Revoke</Button></Popconfirm>) }]} />
        )}
      </Card>
      <NetworkRules />
    </Space>
  );
}
