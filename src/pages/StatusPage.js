// Public status page (/status): current state of each part of the service and 90 days of daily uptime, from
// the service's own once-a-minute heartbeat (/api/public/status). States always pair colour with an icon and a word.
import React, { useEffect, useState } from 'react';
import { Button, Card, Skeleton, Table, Tooltip, Typography } from 'antd';
import { CheckCircleFilled, ExclamationCircleFilled, CloseCircleFilled, QuestionCircleFilled } from '@ant-design/icons';
import SEO from '../components/SEO';
import api from '../services/api';
import { needParts } from '../services/replyShape';
import { PageHero } from './marketing/shared';

const { Title, Text, Paragraph } = Typography;
const STATUS = { good: '#0aac23', warning: '#fbb315', serious: '#f18a59', critical: '#dc3c3d', none: '#e5e7eb' };
const STATE = {
  operational: { icon: <CheckCircleFilled style={{ color: STATUS.good }} />, word: 'Working' },
  degraded: { icon: <ExclamationCircleFilled style={{ color: STATUS.warning }} />, word: 'Slow or partly working' },
  down: { icon: <CloseCircleFilled style={{ color: STATUS.critical }} />, word: 'Not working' },
  unknown: { icon: <QuestionCircleFilled style={{ color: '#9ca3af' }} />, word: 'No recent check' },
};
const band = (p) => (p == null ? 'none' : p >= 99.9 ? 'good' : p >= 99 ? 'warning' : p >= 95 ? 'serious' : 'critical');

export default function StatusPage() {
  const [d, setD] = useState(null);
  const [err, setErr] = useState(false);
  const [table, setTable] = useState(false);
  useEffect(() => {
    let on = true;
    const load = () => api.get('/public/status').then((r) => { if (on) { setD(needParts(r.data, 'components', 'days')); setErr(false); } }).catch(() => on && setErr(true));
    load();
    const t = setInterval(load, 60000);
    return () => { on = false; clearInterval(t); };
  }, []);
  const all = d && d.components.every((c) => c.state === 'operational');
  const measured = d ? d.days.filter((x) => x.uptime_pct != null) : [];
  const firstDay = measured.length ? measured[0].day : null;
  const span = measured.length >= 90 ? 'last 90 days' : measured.length ? `since ${firstDay} (${measured.length} day${measured.length === 1 ? '' : 's'} measured)` : 'not measured yet';
  return (
    <div style={{ background: '#fff' }}>
      <SEO title="Service status | SafeTrack Pro Global" description="Live status of the SafeTrack Pro Global app, database and background jobs, with daily uptime for up to 90 days." canonical="/status" />
      <div className="mk-page"><PageHero small actions={false} photo="control-panel" eyebrow="Live, checked every minute" breadcrumbs={[{ name: 'Home', to: '/' }, { name: 'Service status', to: '/status' }]}
        h1="Service status" lead="See if every part of SafeTrack Pro is working now, with daily uptime for up to 90 days." /></div>
      <div style={{ maxWidth: 1000, margin: '0 auto', padding: '40px 16px 72px' }}>
      {err && !d && <Card><Text>We could not reach the service to check its status. If this lasts, the service may be down; e-mail info@safetrackproglobal.com.</Text></Card>}
      {!d && !err && <Skeleton active />}
      {d && (
        <>
          <Card style={{ marginBottom: 16, borderColor: all ? STATUS.good : STATUS.warning }}>
            <Title level={4} style={{ margin: 0 }}>{all ? STATE.operational.icon : STATE.degraded.icon} {all ? 'Everything is working' : 'Some parts need attention'}</Title>
            <Text type="secondary">Checked {new Date(d.checked_at).toLocaleString()}</Text>
          </Card>
          <Card title="Parts of the service" style={{ marginBottom: 16 }}>
            {d.components.map((c) => (
              <div key={c.key} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #f0f0f0' }}>
                <Text>{c.label}</Text>
                <span>{(STATE[c.state] || STATE.unknown).icon} <Text>{(STATE[c.state] || STATE.unknown).word}</Text>{c.latency_ms != null ? <Text type="secondary"> · {c.latency_ms} ms</Text> : null}</span>
              </div>
            ))}
          </Card>
          <Card title={`Uptime, ${span}${d.uptime_pct != null ? `: ${d.uptime_pct}%` : ''}`} extra={<Button size="small" onClick={() => setTable(!table)}>{table ? 'Show as bars' : 'Show as a table'}</Button>}>
            {!table ? (
              <div role="img" aria-label={`Daily uptime for the last 90 days${d.uptime_pct != null ? `, average ${d.uptime_pct} percent` : ''}`} style={{ display: 'flex', gap: 2, height: 36, alignItems: 'stretch' }}>
                {d.days.map((x) => (
                  <Tooltip key={x.day} title={`${x.day}: ${x.uptime_pct == null ? 'not measured yet' : `${x.uptime_pct}% up`}`}>
                    <div style={{ flex: 1, minWidth: 3, borderRadius: 2, background: STATUS[band(x.uptime_pct)] }} />
                  </Tooltip>
                ))}
              </div>
            ) : (
              <Table size="small" rowKey="day" pagination={{ pageSize: 15, hideOnSinglePage: true }} dataSource={[...measured].reverse()} locale={{ emptyText: 'No day measured yet' }}
                columns={[{ title: 'Day', dataIndex: 'day' }, { title: 'Uptime', key: 'u', render: (_, x) => (x.uptime_pct == null ? 'not measured yet' : `${x.uptime_pct}%`) }]} />
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6 }}><Text type="secondary" style={{ fontSize: 12 }}>90 days ago</Text><Text type="secondary" style={{ fontSize: 12 }}>Today</Text></div>
            <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', marginTop: 10, fontSize: 12 }}>
              {[['good', '99.9% or more'], ['warning', '99% to 99.9%'], ['serious', '95% to 99%'], ['critical', 'under 95%'], ['none', 'not measured yet']].map(([k, l]) => (
                <span key={k}><span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 2, background: STATUS[k], marginRight: 5, verticalAlign: 'middle' }} />{l}</span>
              ))}
            </div>
            {measured.length > 0 && measured.length < 90 && (
              <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 10, marginBottom: 0 }}>Measuring started on {firstDay}. The page will show a full 90 days once 90 days have been measured; days before that have no data and are not counted.</Paragraph>
            )}
            <Paragraph type="secondary" style={{ fontSize: 12, marginTop: 12 }}>{d.method}{d.measured_since ? ` Measured since ${new Date(d.measured_since).toLocaleDateString()}.` : ''}</Paragraph>
          </Card>
        </>
      )}
      </div>
    </div>
  );
}
