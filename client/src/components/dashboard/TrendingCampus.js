import { Link } from 'react-router-dom';
import { BookmarkIcon, ClockIcon, BoltIcon, TagIcon, ArrowRightIcon } from '../icons';

const TILES = [
  { key: 'most_saved', Icon: BookmarkIcon, tone: 'violet' },
  { key: 'recently_added', Icon: ClockIcon, tone: 'blue' },
  { key: 'selling_fast', Icon: BoltIcon, tone: 'amber' },
  { key: 'best_deals', Icon: TagIcon, tone: 'teal' },
];

/**
 * Trending as a single compact strip. Rendered in the rail when there is room,
 * otherwise it stacks — it is deliberately lighter than the main panels.
 */
export default function TrendingCampus({ trending }) {
  return (
    <section className="cc-db-panel cc-db-trending-panel" aria-labelledby="cc-db-trend-title">
      <div className="cc-db-panel-head">
        <div>
          <h2 id="cc-db-trend-title">Trending on campus</h2>
        </div>
        <Link to="/marketplace" className="cc-db-panel-link">Explore</Link>
      </div>

      <ul className="cc-db-trending">
        {TILES.map(({ key, Icon, tone }) => {
          const m = trending?.[key];
          const available = Boolean(m?.available);
          return (
            <li className={`cc-db-trend tone-${tone}${available ? '' : ' is-empty'}`} key={key}>
              <span className="cc-db-trend-icon" aria-hidden="true">
                <Icon width={16} height={16} />
              </span>
              <span className="cc-db-trend-body">
                <strong>{m?.label || key.replace(/_/g, ' ')}</strong>
                <span className="cc-db-trend-hint">
                  {available ? `${m.value} items` : 'Not enough data yet'}
                </span>
              </span>
              {available && <span className="cc-db-trend-value">{m.value}</span>}
              {!available && (
                <span className="cc-db-trend-cta" aria-hidden="true">
                  <ArrowRightIcon width={13} height={13} />
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
