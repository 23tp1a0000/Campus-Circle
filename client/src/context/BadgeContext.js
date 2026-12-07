import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext';
import { unreadMessageCount } from '../services/chatService';
import { unreadNotificationCount } from '../services/notificationService';

// Unread counters for the sidebar/header badges. Pages that change read state
// (Chat, Notifications) call refresh() so badges update immediately; otherwise
// counters poll every 20s while the tab is visible.
const BadgeContext = createContext({ messages: 0, notifications: 0, refresh: () => {} });

export function BadgeProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [counts, setCounts] = useState({ messages: 0, notifications: 0 });

  const refresh = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const [m, n] = await Promise.all([unreadMessageCount(), unreadNotificationCount()]);
      setCounts({ messages: m.unread, notifications: n.unread });
    } catch {
      /* badges are best-effort */
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) return undefined;
    refresh();
    const t = setInterval(() => {
      if (document.visibilityState === 'visible') refresh();
    }, 20000);
    return () => clearInterval(t);
  }, [isAuthenticated, refresh]);

  const value = useMemo(() => ({ ...counts, refresh }), [counts, refresh]);
  return <BadgeContext.Provider value={value}>{children}</BadgeContext.Provider>;
}

export const useBadges = () => useContext(BadgeContext);
