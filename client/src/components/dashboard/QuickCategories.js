import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import categoryIcon from './categoryIcon';
import DashboardEmptyState from './DashboardEmptyState';
import CategoryPicker from '../common/CategoryPicker';
import { ChevronRightIcon, GridIcon } from '../icons';

const VISIBLE = 8;

/** Tighter label for the tile; the full name stays in the tooltip/aria. */
function shortName(name = '') {
  const clean = name.replace(/^Academic\s+/i, '').replace(/\s+Equipment$/i, '');
  return clean.length > 14 ? `${clean.slice(0, 13)}…` : clean;
}

// Show the busiest categories plus a searchable picker for the full list.
export default function QuickCategories({ categories = [] }) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const total = categories.length;
  const ranked = useMemo(
    () => [...categories].sort((a, b) => (b.listing_count || 0) - (a.listing_count || 0)),
    [categories]
  );
  const visible = ranked.slice(0, VISIBLE);
  const maxCount = Math.max(1, ...ranked.map((c) => c.listing_count || 0));

  return (
    <section className="cc-db-panel" aria-labelledby="cc-db-cats-title">
      <div className="cc-db-panel-head">
        <div>
          <h2 id="cc-db-cats-title">Browse by category</h2>
          <p className="cc-db-panel-sub">Jump straight to what students are listing.</p>
        </div>
        <Link to="/marketplace" className="cc-db-panel-link">View all</Link>
      </div>

      {total === 0 ? (
        <DashboardEmptyState icon={<GridIcon width={22} height={22} />} title="No categories available yet." />
      ) : (
        <div className="cc-db-cats">
          {visible.map((category) => {
            const Icon = categoryIcon(category.name);
            const count = category.listing_count || 0;
            return (
              <Link
                key={category.id}
                to={`/marketplace?category=${category.id}`}
                className="cc-db-cat"
                title={category.name}
              >
                <span className="cc-db-cat-icon" aria-hidden="true">
                  <Icon width={18} height={18} />
                </span>
                <strong className="cc-db-cat-name">{shortName(category.name)}</strong>
                <span className="cc-db-cat-count">
                  {count > 0 ? `${count} live` : 'Post one'}
                </span>
                <span className="cc-db-cat-bar" aria-hidden="true">
                  <i style={{ width: `${Math.max(count > 0 ? 9 : 0, (count / maxCount) * 100)}%` }} />
                </span>
              </Link>
            );
          })}
          <button
            type="button"
            className="cc-db-cat cc-db-cat-all"
            onClick={() => setPickerOpen(true)}
            aria-haspopup="dialog"
            aria-label={`Browse all ${total} categories`}
          >
            <span className="cc-db-cat-icon" aria-hidden="true">
              <GridIcon width={18} height={18} />
            </span>
            <strong className="cc-db-cat-name">All {total}</strong>
            <span className="cc-db-cat-count">
              categories
              <ChevronRightIcon width={13} height={13} aria-hidden="true" />
            </span>
          </button>
        </div>
      )}

      <CategoryPicker open={pickerOpen} categories={categories} onClose={() => setPickerOpen(false)} />
    </section>
  );
}
