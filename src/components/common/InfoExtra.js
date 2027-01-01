// The real content of the public pages /info/documentation, /info/guides, /info/blog and /info/api-docs.
import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Alert, Button, Input, Select, Tabs, Typography } from 'antd';
import { DOC_LINKS, GUIDE_LINKS, ARTICLES, API_BASE_URL, OPENAPI_URL, API_FACTS, API_ROUTES, API_SAMPLES, API_WEBHOOKS, API_FEED } from '../../data/infoContent';
import './InfoExtra.css';

const { Title, Paragraph } = Typography;

const LinkGroups = ({ groups }) => (
  <div data-testid="info-links">
    {groups.map(([name, intro, items]) => (
      <section key={name} className="ix-group">
        <Title level={2} className="ix-h">{name}</Title>
        <p className="ix-intro">{intro}</p>
        <div className="ix-grid">
          {items.map(([label, to, text]) => (
            <Link key={to} to={to} className="ix-card"><strong>{label}</strong><span>{text}</span></Link>
          ))}
        </div>
      </section>
    ))}
  </div>
);

const Articles = () => {
  const { hash } = useLocation();
  useEffect(() => {
    const el = hash && document.getElementById(hash.slice(1));
    if (el) el.scrollIntoView();
  }, [hash]);
  return (
    <div data-testid="info-articles">
      <nav aria-label="Articles" className="ix-toc">
        {ARTICLES.map((a) => <a key={a.id} href={`#${a.id}`}><span>{a.topic}</span>{a.title}</a>)}
      </nav>
      {ARTICLES.map((a) => (
        <article key={a.id} id={a.id} className="ix-article">
          <p className="ix-topic">{a.topic} · {a.date} · SafeTrack Pro Global</p>
          <Title level={2} className="ix-h">{a.title}</Title>
          {a.text.map((t) => <Paragraph key={t}>{t}</Paragraph>)}
          <p className="ix-src">Sources: {a.sources.map(([n, u], i) => <React.Fragment key={u}>{i > 0 && ', '}<a href={u} target="_blank" rel="noopener noreferrer">{n}</a></React.Fragment>)}</p>
          <p className="ix-src">In SafeTrack Pro: {a.more.map(([n, u], i) => <React.Fragment key={u}>{i > 0 && ', '}<Link to={u}>{n}</Link></React.Fragment>)}</p>
        </article>
      ))}
      <Alert type="info" showIcon message="General information, not legal advice. Rules change, so check the official source before you rely on a date or a number." />
    </div>
  );
};

const ApiReference = () => {
  const [spec, setSpec] = useState(null);
  const [route, setRoute] = useState('/incidents');
  const [id, setId] = useState('');
  const [key, setKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [answer, setAnswer] = useState(null);

  useEffect(() => {
    let on = true;
    fetch(OPENAPI_URL).then((r) => (r.ok ? r.json() : null)).then((j) => { if (on && j && j.paths) setSpec(j); }).catch(() => {});
    return () => { on = false; };
  }, []);

  const routes = useMemo(() => (spec
    ? Object.entries(spec.paths).flatMap(([p, ms]) => Object.entries(ms).map(([m, d]) => [m.toUpperCase(), p, d.summary]))
    : API_ROUTES), [spec]);
  const needsId = route.includes('{id}');

  const run = async () => {
    setBusy(true); setAnswer(null);
    try {
      const r = await fetch(API_BASE_URL + route.replace('{id}', encodeURIComponent(id.trim())), { headers: { Authorization: `Bearer ${key.trim()}` } });
      const text = await r.text();
      let body = text;
      try { body = JSON.stringify(JSON.parse(text), null, 2); } catch (e) { /* not JSON: shown as it is */ }
      setAnswer({ code: r.status, body: body.length > 6000 ? `${body.slice(0, 6000)}\n... (shortened here)` : body });
    } catch (e) {
      setAnswer({ code: 0, body: 'No answer. Check your internet connection and try again.' });
    }
    setBusy(false);
  };

  return (
    <div data-testid="info-api">
      <Title level={2} className="ix-h">The basics</Title>
      <dl className="ix-facts">{API_FACTS.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>

      <Title level={2} className="ix-h">Addresses you can read</Title>
      <div className="ix-scroll">
        <table className="ix-table" data-testid="info-api-routes">
          <thead><tr><th>Method</th><th>Address</th><th>What you get</th></tr></thead>
          <tbody>{routes.map(([m, p, t]) => <tr key={m + p}><td>{m}</td><td><code>{p}</code></td><td>{t}</td></tr>)}</tbody>
        </table>
      </div>
      <p><a href={OPENAPI_URL} target="_blank" rel="noopener noreferrer">Open the OpenAPI file</a> and load it into your own API tool.</p>

      <Title level={2} className="ix-h">Try it</Title>
      <p className="ix-intro">This reads real data of your company. Your key stays in this page and is forgotten when you leave it.</p>
      <div className="ix-try" data-testid="info-api-try">
        <label>Address
          <Select value={route} onChange={setRoute} style={{ width: '100%' }} options={routes.filter(([m]) => m === 'GET').map(([, p, t]) => ({ value: p, label: `${p} (${t})` }))} />
        </label>
        {needsId && <label>Item number<Input value={id} onChange={(e) => setId(e.target.value)} inputMode="numeric" placeholder="12" /></label>}
        <label>Your key<Input.Password value={key} onChange={(e) => setKey(e.target.value)} placeholder="stp_..." autoComplete="off" /></label>
        <Button type="primary" loading={busy} disabled={!key.trim() || (needsId && !id.trim())} onClick={run}>Send</Button>
      </div>
      {answer && (
        <div role="status" data-testid="info-api-answer">
          <p><strong>{answer.code ? `Answer ${answer.code}` : 'No answer'}</strong>{answer.code === 401 ? ': the key is wrong, expired or revoked.' : answer.code === 403 ? ': this key has no access to that area.' : answer.code === 429 ? ': too many requests, wait a moment.' : ''}</p>
          <pre className="ix-code" tabIndex={0}>{answer.body}</pre>
        </div>
      )}

      <Title level={2} className="ix-h">Sample code</Title>
      <Tabs items={Object.entries(API_SAMPLES).map(([name, code]) => ({ key: name, label: name, children: <><pre className="ix-code" tabIndex={0}>{code}</pre><Typography.Text copyable={{ text: code }}>Copy the code</Typography.Text></> }))} />

      <Title level={2} className="ix-h">Webhooks</Title>
      <ul>{API_WEBHOOKS.map((t) => <li key={t}>{t}</li>)}</ul>
      <Title level={2} className="ix-h">Dashboards and spreadsheets</Title>
      <p>{API_FEED}</p>
    </div>
  );
};

const InfoExtra = ({ sectionKey }) => {
  if (sectionKey === 'documentation') return <LinkGroups groups={DOC_LINKS} />;
  if (sectionKey === 'guides') return <LinkGroups groups={GUIDE_LINKS} />;
  if (sectionKey === 'blog') return <Articles />;
  if (sectionKey === 'api-docs') return <ApiReference />;
  return null;
};

export default InfoExtra;
