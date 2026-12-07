// Where a notification should take the user when opened.
export function notificationTarget(n) {
  if (n?.type === 'report_update') return '/reports';
  if (n?.conversation_id) return `/messages/${n.conversation_id}`;
  if (n?.listing_id) return `/listings/${n.listing_id}`;
  return '/notifications';
}

// "Today" / "Earlier" buckets for the notifications page.
export function groupByDay(items) {
  const startOfToday = new Date(); startOfToday.setHours(0, 0, 0, 0);
  const today = []; const earlier = [];
  items.forEach((n) => (new Date(n.created_at) >= startOfToday ? today : earlier).push(n));
  return [['Today', today], ['Earlier', earlier]].filter(([, list]) => list.length > 0);
}
