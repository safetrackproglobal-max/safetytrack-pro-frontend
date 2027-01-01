// All notifications: what happened, when, and one press to the page it is about
import React, { useCallback, useEffect, useState } from 'react';
import { useHistory } from 'react-router-dom';
import { Alert, Button, Segmented, Skeleton, Tag } from 'antd';
import { CheckOutlined, InfoCircleOutlined, WarningOutlined } from '@ant-design/icons';
import notificationService from '../services/notificationService';
import './NotificationsPage.css';

const STEP = 30;
const LEVEL = { critical: ['red', 'Urgent'], high: ['orange', 'Important'] };
const date = (v) => { const s = String(v || ''); const d = new Date(/Z$|[+-]\d\d:\d\d$/.test(s) ? s : `${s}Z`); return Number.isNaN(d.getTime()) ? null : d; };
const dayOf = (d) => { const a = new Date(); const b = new Date(a); b.setDate(a.getDate() - 1); return !d ? 'Earlier' : d.toDateString() === a.toDateString() ? 'Today' : d.toDateString() === b.toDateString() ? 'Yesterday' : d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); };

export default function NotificationsPage() {
  const [rows, setRows] = useState(null); const [err, setErr] = useState(false); const [show, setShow] = useState('all'); const [max, setMax] = useState(STEP); const [busy, setBusy] = useState(false);
  const history = useHistory();
  const load = useCallback(async () => { setErr(false); try { setRows((await notificationService.getNotifications({ strict: true })) || []); } catch (e) { setErr(true); } }, []);
  useEffect(() => { load(); }, [load]);
  const isNew = (n) => !n.read && !n.is_read;
  const open = (n) => {
    if (isNew(n)) Promise.resolve(notificationService.markAsRead(n.id)).catch(() => {});
    history.push(/^\/(?!\/)/.test(n.action_url || '') ? n.action_url : `/notifications/${n.id}`);
  };
  const readAll = async () => { setBusy(true); try { await notificationService.markAllRead(); await load(); } catch (e) { setErr(true); } setBusy(false); };
  const fresh = (rows || []).filter(isNew).length; const list = (rows || []).filter((n) => show === 'all' || isNew(n)); let day = null;
  return (
    <div className="nt-page" data-testid="notifications">
      <div className="nt-head"><h1>Notifications</h1><div>{rows?.length > 0 && <Segmented value={show} onChange={(v) => { setShow(v); setMax(STEP); }} options={[{ value: 'all', label: 'All' }, { value: 'new', label: `New (${fresh})` }]} aria-label="Which notifications" />}
        {fresh > 0 && <Button icon={<CheckOutlined />} loading={busy} onClick={readAll}>Mark all as read</Button>}</div></div>
      {err && <Alert type="error" showIcon message="The notifications could not be loaded." action={<Button size="small" onClick={load}>Try again</Button>} style={{ marginBottom: 14 }} />}
      {!rows ? !err && <Skeleton active paragraph={{ rows: 6 }} /> : !list.length ? <p className="nt-none">{show === 'new' ? 'Nothing new. You have read everything.' : 'No notifications yet.'}</p> : list.slice(0, max).map((n) => {
        const d = date(n.created_at || n.date); const title = dayOf(d); const head = title !== day; day = title; const [color, word] = LEVEL[n.priority] || []; const warn = n.type === 'warning' || n.type === 'error' || n.priority === 'critical';
        return (
          <React.Fragment key={n.id}>{head && <h2>{title}</h2>}
            <button type="button" className={`nt-row${isNew(n) ? ' new' : ''}${warn ? ' warn' : ''}`} onClick={() => open(n)}>
              <span className="nt-icon" aria-hidden="true">{warn ? <WarningOutlined /> : <InfoCircleOutlined />}</span>
              <span className="nt-text"><b>{n.title}</b><span>{n.message}</span></span>
              <span className="nt-side"><small>{d ? d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }) : ''}</small>{word && <Tag color={color}>{word}</Tag>}{isNew(n) && <Tag color="blue">New</Tag>}</span>
            </button></React.Fragment>); })}
      {list.length > max && <Button onClick={() => setMax(max + STEP)} style={{ marginTop: 12 }}>Show older</Button>}
    </div>
  );
}
