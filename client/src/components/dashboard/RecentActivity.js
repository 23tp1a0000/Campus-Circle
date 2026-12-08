import { Link } from 'react-router-dom';
import {
  MessageIcon, EyeIcon, HeartIcon, UserPlusIcon, ShoppingBagIcon, ArrowRightIcon,
} from '../icons';
import DashboardEmptyState from './DashboardEmptyState';
import { formatRelativeTime } from '../../utils/formatters';

const ICONS = {
  listing_favorited: HeartIcon,
  listing_created: ShoppingBagIcon,
  listing_removed: ShoppingBagIcon,
  listing_viewed: EyeIcon,
  message_received: MessageIcon,
  user_followed: UserPlusIcon,
};

const TONES = {
  listing_favorited: 'pink',
  listing_created: 'violet',
  listing_removed: 'flat',
  listing_viewed: 'blue',
  message_received: 'teal',
  user_followed: 'amber',
};

export default function RecentActivity({ activity }) {
  return (
    <section className="cc-db-panel" aria-labelledby="cc-db-activity-title">
      <div className="cc-db-panel-head">
        <h2 id="cc-db-activity-title">Recent activity</h2>
        <Link to="/notifications" className="cc-db-panel-link">
          View all
          <ArrowRightIcon width={13} height={13} aria-hidden="true" />
        </Link>
      </div>

      {activity.length === 0 ? (
        <DashboardEmptyState icon={<EyeIcon width={20} height={20} />} title="No recent activity yet." />
      ) : (
        <ul className="cc-db-activity">
          {activity.map((item) => {
            const Icon = ICONS[item.activity_type] || EyeIcon;
            const tone = TONES[item.activity_type] || 'flat';
            return (
              <li key={item.id} className={`tone-${tone}`}>
                <span className="cc-db-activity-node" aria-hidden="true">
                  <Icon width={14} height={14} />
                </span>
                <span className="cc-db-activity-body">
                  <p>{item.message}</p>
                  <time dateTime={item.created_at}>{formatRelativeTime(item.created_at)}</time>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
