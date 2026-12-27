// Help assistant: answers from the help centre articles only (src/data/helpDocs.js), in the browser.
// Nothing typed here is sent to an AI provider or to our server.
import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Card, Input, Tooltip } from 'antd';
import { CloseOutlined, MessageOutlined, SendOutlined, QuestionCircleOutlined } from '@ant-design/icons';
import { HELP_BY_ID, searchHelp } from '../data/helpDocs';

const STARTERS = ['How do I register my company?', 'Why is a tool locked?', 'How do I use a promo code?', 'How do I pay?'];
const HELLO = { who: 'bot', text: 'Hi! Ask me how to register, pay or use a tool. I answer from the SafeTrack Pro help articles.' };

function Answer({ a }) {
  return (
    <div>
      <div style={{ fontWeight: 600, marginBottom: 4 }}>{a.title}</div>
      <ol style={{ paddingLeft: 18, margin: '0 0 6px' }}>{a.steps.map((s) => <li key={s}>{s}</li>)}</ol>
      {(a.notes || []).slice(0, 1).map((n) => <div key={n} style={{ color: '#64748b', fontSize: 12.5, marginBottom: 6 }}>{n}</div>)}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {(a.links || []).slice(0, 3).map(([label, to]) => <Link key={to} to={to} style={{ fontSize: 13 }}>{label} →</Link>)}
      </div>
    </div>
  );
}

function Chat({ onClose }) {
  const [msgs, setMsgs] = useState([HELLO]);
  const [q, setQ] = useState('');
  const end = useRef(null);
  useEffect(() => { end.current?.scrollIntoView?.({ block: 'nearest' }); }, [msgs]);
  const ask = (text) => {
    const t = String(text || '').trim().slice(0, 300);
    if (!t) return;
    const hits = searchHelp(t, 2);
    const reply = hits.length
      ? hits.map((a) => ({ who: 'bot', id: a.id }))
      : [{ who: 'bot', text: 'I could not find that in the help articles. Email info@safetrackproglobal.com and the team will help you.' }];
    setMsgs((m) => [...m, { who: 'me', text: t }, ...reply]);
    setQ('');
  };
  return (
    <Card size="small" data-testid="help-assistant"
      title={<span><MessageOutlined /> Help assistant</span>}
      extra={onClose && <Button type="text" size="small" icon={<CloseOutlined />} onClick={onClose} aria-label="Close help assistant" />}
      styles={{ body: { padding: 10 } }}>
      <div style={{ maxHeight: 360, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 8, paddingRight: 2 }} aria-live="polite">
        {msgs.map((m, i) => (
          <div key={i} style={{ alignSelf: m.who === 'me' ? 'flex-end' : 'flex-start', maxWidth: '92%', background: m.who === 'me' ? '#1677ff' : '#f1f5f9',
            color: m.who === 'me' ? '#fff' : '#0f172a', borderRadius: 10, padding: '7px 10px', fontSize: 13.5, lineHeight: 1.45 }}>
            {m.id ? <Answer a={HELP_BY_ID[m.id]} /> : m.text}
          </div>
        ))}
        {msgs.length === 1 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {STARTERS.map((s) => <Button key={s} size="small" onClick={() => ask(s)}>{s}</Button>)}
          </div>
        )}
        <div ref={end} />
      </div>
      <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
        <Input value={q} onChange={(e) => setQ(e.target.value)} onPressEnter={() => ask(q)} placeholder="Ask a question" maxLength={300} aria-label="Ask the help assistant" />
        <Button type="primary" icon={<SendOutlined />} onClick={() => ask(q)} aria-label="Send" />
      </div>
      <div style={{ fontSize: 11.5, color: '#94a3b8', marginTop: 6 }}>Answers come from our help articles. Nothing you type here is sent anywhere.{' '}
        <Link to="/help-center">Help centre</Link> · <Link to="/status">System status</Link></div>
    </Card>
  );
}

export default function HelpAssistant({ inline = false, header = false }) {
  const [open, setOpen] = useState(false);
  if (inline) return <Chat />;
  if (header) {
    // in the app's top bar: a small button; the chat opens over the page only when asked for
    return (
      <>
        <Tooltip title="Help"><Button type="text" shape="circle" icon={<QuestionCircleOutlined style={{ fontSize: 18 }} />} onClick={() => setOpen((o) => !o)}
          aria-label="Help" data-testid="help-header" /></Tooltip>
        {open && <div style={{ position: 'fixed', right: 16, top: 72, zIndex: 1100, width: 'min(360px, calc(100vw - 32px))' }}><Chat onClose={() => setOpen(false)} /></div>}
      </>
    );
  }
  return (
    <div style={{ position: 'fixed', right: 16, bottom: 16, zIndex: 1000, width: open ? 'min(360px, calc(100vw - 32px))' : 'auto' }}>
      {open ? <Chat onClose={() => setOpen(false)} />
        : <Button type="primary" shape="round" size="large" icon={<MessageOutlined />} onClick={() => setOpen(true)} data-testid="help-bubble"
            style={{ boxShadow: '0 6px 18px rgba(22,119,255,.35)' }}>Help</Button>}
    </div>
  );
}
