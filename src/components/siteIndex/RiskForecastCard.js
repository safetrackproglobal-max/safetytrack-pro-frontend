// Risk forecast per site (backend: /api/risk-forecast). Learned from the company's own last 16 weeks; labelled
// "indicative" when it does not beat simply assuming each site's average. Never presented as a promise.
import React, { useEffect, useState } from 'react';
import { Alert, Card, Space, Table, Tag, Typography } from 'antd';
import { apiGet } from '../../services/api';

const { Text, Paragraph } = Typography;
const STATE = { rising: ['red', 'Rising risk'], steady: ['blue', 'Steady'], falling: ['green', 'Falling risk'], not_enough_data: ['default', 'Not enough data'] };
const fmt = (v) => (v == null ? '-' : Math.round(v * 10) / 10);

export default function RiskForecastCard({ style }) {
  const [d, setD] = useState(null);
  const [e, setE] = useState('');
  useEffect(() => {
    apiGet('/risk-forecast').then((r) => setD(r.data)).catch((x) => setE(x?.response?.data?.error || x?.message || 'Could not load the forecast.'));
  }, []);
  if (e) return <Card style={style} title="Risk forecast: next 2 weeks"><Alert type="warning" showIcon message={e} /></Card>;
  if (!d) return null;
  const m = d.model || {};
  const quality = m.status === 'ok'
    ? <Alert type="success" showIcon message={`Back-tested on your history: ${fmt(m.better_than_naive_pct)}% less error than assuming each site's average.`} />
    : m.status === 'indicative'
      ? <Alert type="warning" showIcon message="Indicative only: on your history the forecast does not yet beat assuming each site's average. Use the trend and drivers, not the numbers." />
      : m.status === 'no_link'
        ? <Alert type="info" showIcon message="In your history a lower index has not been followed by more incidents, so incident numbers are not forecast. The index trend is still shown." />
        : <Alert type="info" showIcon message={`Not enough history yet to forecast incidents (${m.pairs || 0} site-weeks and ${m.incidents_in_history || 0} incidents; needs 12 and 3). The index trend is still shown.`} />;
  return (
    <Card style={style} title="Risk forecast: next 2 weeks" data-testid="risk-forecast">
      <Space direction="vertical" style={{ width: '100%' }}>
        {quality}
        <Table size="small" pagination={false} rowKey="key" dataSource={d.sites}
          columns={[
            { title: 'Site', dataIndex: 'name' },
            { title: 'Forecast', key: 's', width: 140, render: (_, s) => <Tag color={STATE[s.state][0]}>{STATE[s.state][1]}</Tag> },
            { title: 'Index now', key: 'n', width: 90, render: (_, s) => fmt(s.index_now) },
            { title: 'Index in 2 weeks', key: 'p', width: 120, render: (_, s) => (s.index_in_2_weeks == null ? '-' : `${fmt(s.index_in_2_weeks)} (${s.index_slope_per_week > 0 ? '+' : ''}${fmt(s.index_slope_per_week)}/week)`) },
            { title: 'Expected incidents', key: 'x', width: 150, render: (_, s) => (s.expected_incidents_2_weeks == null ? '-' : `${fmt(s.expected_incidents_2_weeks)} (usual ${fmt(s.average_incidents_2_weeks)})`) },
            { title: 'What drives it', key: 'd', render: (_, s) => {
              const xs = (s.drivers && s.drivers.length ? s.drivers : s.weakest || []).slice(0, 2);
              return xs.length ? xs.map((x) => <div key={x.part}><Text strong style={{ fontSize: 12 }}>{x.name}</Text><Text type="secondary" style={{ fontSize: 12 }}> - {x.action}</Text></div>) : <Text type="secondary">-</Text>;
            } }
          ]} />
        <Paragraph type="secondary" style={{ fontSize: 12, margin: 0 }}>{d.method} {d.note}</Paragraph>
      </Space>
    </Card>
  );
}
