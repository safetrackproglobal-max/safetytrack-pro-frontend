// Help centre: /help inside the app and /help-center for everybody (same articles, src/data/helpDocs.js).
import React, { useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Card, Col, Collapse, Input, Row, Tag, Typography } from 'antd';
import { MailOutlined, QuestionCircleOutlined, SearchOutlined } from '@ant-design/icons';
import { HELP_ARTICLES, HELP_CATEGORIES, HELP_META, searchHelp } from '../data/helpDocs';
import HelpAssistant from '../components/HelpAssistant';

const { Title, Paragraph, Text } = Typography;

export function HelpArticle({ a }) {
  return (
    <div className="hc-article">
      <Paragraph>{a.summary}</Paragraph>
      <ol style={{ paddingLeft: 20 }}>{a.steps.map((s) => <li key={s} style={{ marginBottom: 4 }}>{s}</li>)}</ol>
      {(a.notes || []).map((n) => <Paragraph key={n} type="secondary" style={{ marginBottom: 6 }}>{n}</Paragraph>)}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {(a.links || []).map(([label, to]) => <Link key={to} to={to}><Tag color="blue" style={{ cursor: 'pointer', padding: '2px 10px' }}>{label}</Tag></Link>)}
      </div>
    </div>
  );
}

export default function HelpCenterPage({ embedded = false }) {
  const topic = new URLSearchParams(useLocation().search).get('topic');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(topic ? [topic] : []);
  const found = useMemo(() => (q.trim() ? searchHelp(q, 8) : null), [q]);

  const panel = (a) => ({ key: a.id, label: <span id={`help-${a.id}`}>{a.title}</span>, children: <HelpArticle a={a} /> });

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto', padding: embedded ? '8px 4px 40px' : '32px 16px 60px' }} data-testid="help-center">
      <Title level={2} style={{ marginBottom: 4 }}><QuestionCircleOutlined /> {HELP_META.h1}</Title>
      <Paragraph type="secondary" style={{ fontSize: 15 }}>{HELP_META.lead}</Paragraph>
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={15}>
          <Input size="large" allowClear prefix={<SearchOutlined />} placeholder="Search help, for example: register my company" value={q}
            onChange={(e) => setQ(e.target.value)} aria-label="Search help" style={{ marginBottom: 16 }} />
          {found ? (
            found.length ? <Collapse accordion items={found.map(panel)} defaultActiveKey={[found[0].id]} />
              : <Card><Text>No article matches. Try other words, ask the help assistant, or email <a href="mailto:info@safetrackproglobal.com">info@safetrackproglobal.com</a>.</Text></Card>
          ) : HELP_CATEGORIES.map(([cat, name]) => (
            <div key={cat} style={{ marginBottom: 18 }}>
              <Title level={4} style={{ marginBottom: 8 }}>{name}</Title>
              <Collapse activeKey={open} onChange={(k) => setOpen(Array.isArray(k) ? k : [k])} items={HELP_ARTICLES.filter((a) => a.cat === cat).map(panel)} />
            </div>
          ))}
        </Col>
        <Col xs={24} lg={9}>
          <HelpAssistant inline />
          <Card size="small" style={{ marginTop: 16 }}>
            <Text strong>Need a person?</Text>
            <Paragraph style={{ margin: '6px 0 0' }}><MailOutlined /> <a href="mailto:info@safetrackproglobal.com">info@safetrackproglobal.com</a><br />+974 3325 1705<br /><Link to="/contact">Contact form</Link><br /><Link to="/status">System status</Link>: is the service working right now?</Paragraph>
          </Card>
        </Col>
      </Row>
    </div>
  );
}
