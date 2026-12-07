import { Link } from 'react-router-dom';
import { LayersIcon, TagIcon as TagIconAlias, HeartIcon, MessageIcon, BellIcon } from '../icons';
import useCountUp from '../common/useCountUp';

function Stat({ to, label, value, Icon, tone, hint }) {
  const shown = useCountUp(value);
  return (
    <Link to={to} className={`cc-ui-card is-hover cc-db-stat tone-${tone}`}>
      <span className="cc-db-stat-icon" aria-hidden="true"><Icon width={20} height={20} /></span>
      <span className="cc-db-stat-body">
        <strong aria-label={`${value} ${label}`}>{shown}</strong>
        <span>{label}</span>
        {hint && <em className={`cc-db-stat-hint ${hint.tone || ''}`}>{hint.text}</em>}
      </span>
    </Link>
  );
}

// `summary` is /users/me/summary (may be null while loading / on failure);
// unread counters come from the live badge counters.
export default function StatCards({ summary, saved, messages, notifications }) {
  return (
    <div className="cc-db-stats">
      {summary && <Stat to="/my-listings" label="Active listings" value={summary.active_listings ?? 0} Icon={LayersIcon} tone="violet" hint={(summary.active_listings ?? 0) > 0 ? { text: 'Live on campus', tone: 'up' } : { text: 'List your first item', tone: 'flat' }} />}
      {summary && <Stat to="/my-listings?status=SOLD" label="Items sold" value={summary.sold_listings ?? 0} Icon={TagIconAlias} tone="teal" hint={(summary.sold_listings ?? 0) > 0 ? { text: 'Nice work', tone: 'up' } : undefined} />}
      <Stat to="/favorites" label="Saved items" value={saved ?? 0} Icon={HeartIcon} tone="pink" />
      <Stat to="/messages" label="Unread messages" value={messages ?? 0} Icon={MessageIcon} tone="blue" hint={messages > 0 ? { text: 'Needs a reply', tone: 'up' } : { text: 'All caught up', tone: 'flat' }} />
      {!summary && <Stat to="/notifications" label="Notifications" value={notifications ?? 0} Icon={BellIcon} tone="teal" />}
    </div>
  );
}
