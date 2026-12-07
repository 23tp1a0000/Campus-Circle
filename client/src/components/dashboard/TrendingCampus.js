import { Link } from 'react-router-dom';
import { BookmarkIcon, ClockIcon, BoltIcon, TagIcon } from '../icons';

const TILES = [
  { key: 'most_saved', Icon: BookmarkIcon },
  { key: 'recently_added', Icon: ClockIcon },
  { key: 'selling_fast', Icon: BoltIcon },
  { key: 'best_deals', Icon: TagIcon },
];

export default function TrendingCampus({ trending }) {
  return (
    <section className="cc-db-section cc-ui-card">
      <div className="cc-db-sec-head">
        <div><h2>Trending on campus</h2><p>What&rsquo;s hot right now in your community.</p></div>
        <Link to="/marketplace" className="cc-db-link">Explore →</Link>
      </div>
      <div className="cc-db-trending">
        {TILES.map(({ key, Icon }) => {
          const m = trending?.[key];
          return (
            <div className="cc-db-trend" key={key}>
              <span className="cc-db-cat-icon" aria-hidden="true"><Icon width={18} height={18} /></span>
              <strong>{m?.label || key.replace('_', ' ')}</strong>
              <span>{m?.available ? `${m.value} items` : 'Not enough data yet'}</span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
