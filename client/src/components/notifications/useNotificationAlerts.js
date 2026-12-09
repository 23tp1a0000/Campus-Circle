import { useEffect, useRef } from 'react';
import { unreadNotificationCount } from '../../services/notificationService';
import {
  playNotificationSound, showDesktopNotification, getSoundPrefs,
} from '../../utils/notificationSound';

/**
 * Watches the unread count and alerts when it goes UP.
 *
 * Polling the full list would be wasteful; the count endpoint is a single
 * integer. Growing the count is the only thing worth interrupting someone for,
 * and comparing against the previous value means a page load never fires a
 * chime for notifications that were already there.
 *
 * Returns nothing — it exists purely for its side effect.
 */
export default function useNotificationAlerts({ enabled = true, intervalMs = 20000, title = 'New notification' } = {}) {
  const lastUnread = useRef(null);

  useEffect(() => {
    if (!enabled) return undefined;
    let alive = true;

    const tick = async () => {
      try {
        const { unread } = await unreadNotificationCount();
        if (!alive) return;
        const previous = lastUnread.current;
        lastUnread.current = unread;
        // Only alert on a genuine increase, and never on the first reading.
        if (previous === null || unread <= previous) return;
        if (document.visibilityState === 'visible') return;

        const prefs = getSoundPrefs();
        playNotificationSound({ force: true });
        if (prefs.desktopEnabled) {
          showDesktopNotification(title, `You have ${unread} unread notification${unread === 1 ? '' : 's'}.`);
        }
      } catch {
        /* offline or logged out — the next tick retries */
      }
    };

    tick();
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') tick();
    }, intervalMs);
    // Coming back to the tab is a good moment to resync without alerting.
    const onVisible = () => { if (document.visibilityState === 'visible') tick(); };
    document.addEventListener('visibilitychange', onVisible);

    return () => {
      alive = false;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [enabled, intervalMs, title]);
}
