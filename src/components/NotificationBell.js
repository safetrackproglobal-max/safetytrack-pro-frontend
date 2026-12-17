// Notification bell in the top bar: the unread count refreshes on its own (every minute while the tab is open, and when
// the person comes back to the tab), so new notifications show without clicking. Clicking opens the notifications page.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Badge, Button } from 'antd';
import { BellOutlined } from '@ant-design/icons';
import { useHistory } from 'react-router-dom';
import notificationService from '../services/notificationService';

const EVERY_MS = 60000;

const unreadFrom = (s) => {
  const v = s?.unread ?? s?.data?.unread ?? s?.stats?.unread ?? s?.data?.stats?.unread ?? s?.unread_count ?? s?.data?.unread_count;
  return Number.isFinite(Number(v)) ? Number(v) : null;
};

export default function NotificationBell() {
  const [unreadCount, setUnreadCount] = useState(0);
  const history = useHistory();
  const busy = useRef(false);

  const refresh = useCallback(async () => {
    if (busy.current || document.hidden) return;
    busy.current = true;
    try {
      let n = unreadFrom(await notificationService.getNotificationStats());
      if (n === null) n = (await notificationService.getNotifications() || []).filter((x) => !x.read && !x.is_read).length;
      setUnreadCount(n);
    } catch (e) { /* keep the last count; the next tick tries again */ } finally { busy.current = false; }
  }, []);

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, EVERY_MS);
    const onShow = () => { if (!document.hidden) refresh(); };
    document.addEventListener('visibilitychange', onShow);
    window.addEventListener('focus', onShow);
    window.addEventListener('safetrack:notifications-changed', refresh);   // pages can ask for an immediate refresh
    const unlisten = history.listen(() => setTimeout(refresh, 1500));      // e.g. after reading them on the notifications page
    return () => {
      unlisten();
      clearInterval(id);
      document.removeEventListener('visibilitychange', onShow);
      window.removeEventListener('focus', onShow);
      window.removeEventListener('safetrack:notifications-changed', refresh);
    };
  }, [refresh, history]);

  return (
    <Badge count={unreadCount} size="small" overflowCount={99}>
      <Button type="text" icon={<BellOutlined />} aria-label={`Notifications${unreadCount ? `, ${unreadCount} unread` : ''}`}
        onClick={() => history.push('/notifications')} />
    </Badge>
  );
}
