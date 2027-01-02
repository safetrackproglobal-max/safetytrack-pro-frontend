// Help centre: /help inside the app and /help-center for everybody (same articles, src/data/helpDocs.js).
import React, { useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Button, Card, Col, Collapse, Input, Row, Space, Tag, Timeline, Typography } from 'antd';
import { DislikeOutlined, LikeOutlined, MailOutlined, QuestionCircleOutlined, SearchOutlined } from '@ant-design/icons';
import api from '../services/api';
import { HELP_ARTICLES, HELP_CATEGORIES, HELP_META, RELEASE_NOTES, searchHelp } from '../data/helpDocs';
import HelpAssistant from '../components/HelpAssistant';
import { PageHero } from './marketing/shared';
import YouTubeLite from '../components/YouTubeLite';
import { PHOTOS } from '../data/pagePhotos';

const { Title, Paragraph, Text } = Typography;

const FB_KEY = (id) => `stp:helpfb:${id}`;

function WasHelpful({ id, page }) {
  const [state, setState] = useState(() => { try { return localStorage.getItem(FB_KEY(id)) || ''; } catch (e) { return ''; } });
  const [comment, setComment] = useState('');
  const send = (helpful, text) => {
    api.post('/public/help-feedback', { article: id, helpful, comment: text || undefined, page }).catch(() => {});
    const v = helpful ? 'yes' : (text ? 'no-sent' : 'no');
    setState(v);
    try { localStorage.setItem(FB_KEY(id), v === 'no' ? 'no-sent' : v); } catch (e) { /* private mode */ }
  };
  if (state === 'yes' || state === 'no-sent') return <Text type="secondary" style={{ fontSize: 13 }} data-testid="help-fb-thanks">Thank you for the feedback.</Text>;
  if (state === 'no') {
    return (
      <Space direction="vertical" style={{ width: '100%' }} size={6}>
        <Text style={{ fontSize: 13 }}>What was missing or wrong? (optional; please do not include names or personal details)</Text>
        <Input.TextArea rows={2} maxLength={500} value={comment} onChange={(e) => setComment(e.target.value)} aria-label="What was missing" />
        <Space><Button size="small" type="primary" onClick={() => { send(false, comment.trim()); }}>Send</Button><Button size="small" onClick={() => { send(false, ''); }}>Skip</Button></Space>
      </Space>
    );
  }
  return (
    <Space size={8} wrap data-testid="help-fb">
      <Text style={{ fontSize: 13 }}>Was this helpful?</Text>
      <Button size="small" icon={<LikeOutlined />} onClick={() => send(true)}>Yes</Button>
      <Button size="small" icon={<DislikeOutlined />} onClick={() => setState('no')}>No</Button>
    </Space>
  );
}

export function HelpArticle({ a, page = 'public' }) {
  return (
    <div className="hc-article">
      <Paragraph>{a.summary}</Paragraph>
      {a.video && (
        <div style={{ maxWidth: 480, marginBottom: 16 }} data-testid="help-video">
          <YouTubeLite id={a.video.id} title={`Tutorial: ${a.video.title}`} poster={PHOTOS[a.video.photo].src} />
          <Text style={{ display: 'block', marginTop: 6 }}>Video: {a.video.title} ({a.video.time}, English). <a href={`https://youtu.be/${a.video.id}`} target="_blank" rel="noopener noreferrer">Open on YouTube</a></Text>
        </div>
      )}
      <ol style={{ paddingLeft: 20 }}>{a.steps.map((s) => <li key={s} style={{ marginBottom: 4 }}>{s}</li>)}</ol>
      {(a.notes || []).map((n) => <Paragraph key={n} type="secondary" style={{ marginBottom: 6 }}>{n}</Paragraph>)}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {(a.links || []).map(([label, to]) => <Link key={to} to={to}><Tag color="blue" style={{ cursor: 'pointer', padding: '2px 10px' }}>{label}</Tag></Link>)}
      </div>
      <div style={{ marginTop: 12, paddingTop: 10, borderTop: '1px solid #f0f0f0' }}><WasHelpful id={a.id} page={page} /></div>
    </div>
  );
}

export default function HelpCenterPage({ embedded = false }) {
  const topic = new URLSearchParams(useLocation().search).get('topic');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(topic ? [topic] : []);
  const found = useMemo(() => (q.trim() ? searchHelp(q, 8) : null), [q]);

  const panel = (a) => ({ key: a.id, label: <span id={`help-${a.id}`}>{a.title}</span>, children: <HelpArticle a={a} page={embedded ? 'app' : 'public'} /> });

  return (
    <div data-testid="help-center" style={embedded ? undefined : { background: '#fff' }}>
      {!embedded && (
        <div className="mk-page"><PageHero small photo="training" eyebrow="Help" breadcrumbs={[{ name: 'Home', to: '/' }, { name: 'Help centre', to: '/help-center' }]} h1={HELP_META.h1} lead={HELP_META.lead}
          primary={{ label: 'Contact Us', to: '/contact' }} secondary={{ label: 'Service status', to: '/status' }} /></div>
      )}
      <div style={{ maxWidth: embedded ? 1100 : 1280, margin: '0 auto', padding: embedded ? '8px 4px 40px' : '40px 16px 72px' }}>
      {embedded && <><Title level={1} style={{ marginBottom: 4, fontSize: 30 }}><QuestionCircleOutlined /> {HELP_META.h1}</Title><Paragraph type="secondary" style={{ fontSize: 15 }}>{HELP_META.lead}</Paragraph></>}
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={15}>
          <Input size="large" allowClear prefix={<SearchOutlined />} placeholder="Search help, for example: register my company" value={q}
            onChange={(e) => setQ(e.target.value)} aria-label="Search help" style={{ marginBottom: 16 }} />
          {found ? (
            found.length ? <Collapse accordion items={found.map(panel)} defaultActiveKey={[found[0].id]} />
              : <Card><Text>No article matches. Try other words, ask the help assistant, or email <a href="mailto:info@safetrackproglobal.com">info@safetrackproglobal.com</a>.</Text></Card>
          ) : HELP_CATEGORIES.map(([cat, name]) => (
            <div key={cat} style={{ marginBottom: 18 }}>
              <Title level={2} style={{ marginBottom: 8, fontSize: 20 }}>{name}</Title>
              <Collapse activeKey={open} onChange={(k) => setOpen(Array.isArray(k) ? k : [k])} items={HELP_ARTICLES.filter((a) => a.cat === cat).map(panel)} />
            </div>
          ))}
        </Col>
        <Col xs={24} lg={9}>
          <HelpAssistant inline />
          <Card size="small" style={{ marginTop: 16 }}>
            <Text strong>Need a person?</Text>
            <Paragraph style={{ margin: '6px 0 0' }}><MailOutlined /> <a href="mailto:info@safetrackproglobal.com">info@safetrackproglobal.com</a><br />+974 3325 1705<br /><Link to="/contact">Contact form</Link><br /><Link to="/status">System status</Link>: is the service working right now?</Paragraph>
            <Paragraph type="secondary" style={{ margin: '8px 0 0', fontSize: 12 }}>Response times: we answer every message and reply within 24 hours. For a problem affecting your whole team, say so in the subject line.</Paragraph>
          </Card>
          <Card size="small" style={{ marginTop: 16 }} title="What's new" data-testid="release-notes">
            <Timeline style={{ marginTop: 8, marginBottom: -16 }} items={RELEASE_NOTES.map(([day, items]) => ({
              children: <div><Text strong>{day}</Text><ul style={{ paddingLeft: 18, margin: '4px 0 0' }}>{items.map((x) => <li key={x} style={{ fontSize: 13, marginBottom: 2 }}>{x}</li>)}</ul></div>,
            }))} />
          </Card>
        </Col>
      </Row>
      </div>
    </div>
  );
}
