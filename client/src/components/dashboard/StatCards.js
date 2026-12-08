import { Link } from 'react-router-dom';
import {
  LayersIcon,
  TagIcon as TagIconAlias,
  HeartIcon,
  MessageIcon,
  BellIcon,
  ArrowRightIcon,
} from '../icons';
import useCountUp from '../common/useCountUp';

function Stat({ to, label, value, Icon, tone, hint }) {
  const shown = useCountUp(value);
  return (
    <Link to={to} className={`cc-db-stat tone-${tone}`}>
      <span className="cc-db-stat-icon" aria-hidden="true">
        <Icon width={19} height={19} />
      </span>
      <span className="cc-db-stat-body">
        <strong aria-label={`${value} ${label}`}>{shown}</strong>
        <span className="cc-db-stat-label">{label}</span>
        {hint && <em className={`cc-db-stat-hint ${hint.tone || ''}`}>{hint.text}</em>}
      </span>
      <ArrowRightIcon className="cc-db-stat-go" width={15} height={15} aria-hidden="true" />
    </Link>
  );
}

/**
 * The four numbers a student checks first. Sits directly under the hero so the
 * dashboard answers "what needs me?" before it shows any browsing content.
 */
export default function StatCards({ saved, messages, notifications, myStats }) {
  return (
    <div className="cc-db-stats" aria-label="Your numbers">
      <Stat
        to="/my-listings"
        label="Active listings"
        value={myStats?.active_listings ?? 0}
        Icon={LayersIcon}
        tone="violet"
        hint={
          (myStats?.active_listings ?? 0) > 0
            ? { text: 'Live on campus', tone: 'up' }
            : { text: 'List your first item', tone: 'flat' }
        }
      />
      <Stat
        to="/my-listings?status=SOLD"
        label="Items sold"
        value={myStats?.sold_listings ?? 0}
        Icon={TagIconAlias}
        tone="teal"
        hint={
          (myStats?.sold_listings ?? 0) > 0
            ? { text: 'Nice work', tone: 'up' }
            : { text: 'Nothing sold yet', tone: 'flat' }
        }
      />
      <Stat
        to="/messages"
        label="Unread messages"
        value={messages ?? 0}
        Icon={MessageIcon}
        tone="blue"
        hint={
          (messages ?? 0) > 0
            ? { text: 'Needs a reply', tone: 'up' }
            : { text: 'All caught up', tone: 'flat' }
        }
      />
      <Stat
        to="/favorites"
        label="Saved items"
        value={saved ?? 0}
        Icon={HeartIcon}
        tone="pink"
        hint={
          (saved ?? 0) > 0
            ? { text: 'On your wishlist', tone: 'flat' }
            : { text: 'Save what you like', tone: 'flat' }
        }
      />
      {notifications > 0 && (
        <Stat
          to="/notifications"
          label="New notifications"
          value={notifications}
          Icon={BellIcon}
          tone="amber"
          hint={{ text: 'Unread', tone: 'up' }}
        />
      )}
    </div>
  );
}
