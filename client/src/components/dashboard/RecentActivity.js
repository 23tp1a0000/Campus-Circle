import { Link } from 'react-router-dom';
import { MessageIcon, EyeIcon, HeartIcon, UserPlusIcon, ShoppingBagIcon } from '../icons';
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

export default function RecentActivity({ activity }) {
  return (
    <section className="cc-ui-card cc-db-side-card">
      <div className="cc-db-sec-head">
        <h2>Recent activity</h2>
        <Link to="/notifications" className="cc-db-link">View all</Link>
      </div>
      {activity.length === 0 ? (
        <DashboardEmptyState icon={<EyeIcon width={20} height={20} />} title="No recent activity." />
      ) : (
        <ul className="cc-db-activity">
          {activity.map((item) => {
            const Icon = ICONS[item.activity_type] || EyeIcon;
            return (
              <li key={item.id}>
                <span className="cc-db-cat-icon sm" aria-hidden="true"><Icon width={15} height={15} /></span>
                <span><p>{item.message}</p><time dateTime={item.created_at}>{formatRelativeTime(item.created_at)}</time></span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
