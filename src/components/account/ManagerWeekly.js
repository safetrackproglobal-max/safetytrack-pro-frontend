// Monday summary for managers (2026-12-29): company switch (admins), include supervisors, my own opt-out, preview, send me one now.
// API: GET/PUT /manager-weekly, POST /manager-weekly/send-me
import React, { useEffect, useState } from 'react';
import { Alert, Button, Card, Space, Switch, Tag, Typography, message } from 'antd';
import { MailOutlined } from '@ant-design/icons';
import { apiGet, apiPost, apiPut } from '../../services/api';

const { Text, Paragraph } = Typography;
const err = (e) => e?.data?.error || e?.response?.data?.error || e?.message || 'Something went wrong';
const COL = { red: 'red', amber: 'orange', info: 'blue' };

export default function ManagerWeekly() {
  const [d, setD] = useState(null);
  const [busy, setBusy] = useState(false);
  const [hidden, setHidden] = useState(false);
  useEffect(() => { apiGet('/manager-weekly').then((r) => setD(r.data)).catch(() => setHidden(true)); }, []);
  if (hidden || !d) return null;            // only managers and admins have it
  const put = async (body) => {
    setBusy(true);
    try { const r = await apiPut('/manager-weekly', body); setD(r.data); message.success('Saved'); } catch (x) { message.error(err(x)); }
    setBusy(false);
  };
  const sendMe = async () => {
    setBusy(true);
    try { const r = await apiPost('/manager-weekly/send-me', {}); message.info(r.data.message); } catch (x) { message.error(err(x)); }
    setBusy(false);
  };
  return (
    <Card title={<span><MailOutlined /> Monday summary</span>} style={{ marginTop: 16 }} data-testid="manager-weekly">
      <Paragraph type="secondary" style={{ marginTop: 0 }}>
        A short e-mail each Monday with what needs attention: overdue actions, permits, last week&apos;s incidents, inspections and missing ESG data. {d.when}
      </Paragraph>
      <Space direction="vertical" size={10} style={{ width: '100%' }}>
        {d.can_manage && (
          <>
            <Space><Switch checked={d.on} disabled={busy} onChange={(v) => put({ on: v })} aria-label="Company Monday summary" />
              <Text>Send the Monday summary for the company</Text>{d.on && d.recipients !== null && <Tag>{d.recipients} recipient(s)</Tag>}</Space>
            <Space><Switch checked={d.supervisors} disabled={busy || !d.on} onChange={(v) => put({ supervisors: v })} aria-label="Include supervisors" />
              <Text>Also send it to safety officers and managers (not only admins)</Text></Space>
          </>
        )}
        {d.i_am_recipient && (
          <Space><Switch checked={d.me} disabled={busy} onChange={(v) => put({ me: v })} aria-label="Send it to me" /><Text>Send it to me</Text></Space>
        )}
        {!d.on && <Alert type="info" showIcon message={d.can_manage ? 'The Monday summary is off for your company. Switch it on above to send it each Monday.' : 'The Monday summary is off for your company. A company admin can switch it on.'} />}
        <div>
          <Text strong>This week it would say:</Text>
          {d.preview.length ? (
            <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>
              {d.preview.map((x) => <li key={x.key}><Tag color={COL[x.level]}>{x.count}</Tag><a href={x.link}>{x.title}</a> <Text type="secondary">· {x.detail}</Text></li>)}
            </ul>
          ) : <div><Text type="secondary">Nothing needs attention right now, so no e-mail would be sent.</Text></div>}
        </div>
        <Button onClick={sendMe} loading={busy} disabled={!d.preview.length}>Send me this summary now</Button>
      </Space>
    </Card>
  );
}
