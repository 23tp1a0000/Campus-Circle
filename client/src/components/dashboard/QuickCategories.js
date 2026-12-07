import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import categoryIcon from './categoryIcon';
import DashboardEmptyState from './DashboardEmptyState';
import CategoryPicker from '../common/CategoryPicker';
import { ChevronRightIcon, GridIcon } from '../icons';

const VISIBLE = 7;

// Show the busiest categories plus a searchable picker for the full list.
export default function QuickCategories({ categories = [] }) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const total = categories.length;
  const ranked = useMemo(() => [...categories].sort((a, b) => (b.listing_count || 0) - (a.listing_count || 0)), [categories]);
  const visible = ranked.slice(0, VISIBLE);

  return (
    <section className="cc-db-section cc-ui-card" aria-labelledby="cc-db-cats-title">
      <div className="cc-db-sec-head">
        <div><h2 id="cc-db-cats-title">Quick categories</h2><p>Jump straight to what students are listing.</p></div>
        <Link to="/marketplace" className="cc-db-link">View all →</Link>
      </div>
      {total === 0 ? (
        <DashboardEmptyState icon={<GridIcon width={22} height={22} />} title="No categories available yet." />
      ) : (
        <div className="cc-db-cats">
          {visible.map((category) => {
            const Icon = categoryIcon(category.name);
            return (
              <Link key={category.id} to={`/marketplace?category=${category.id}`} className="cc-db-cat">
                <span className="cc-db-cat-icon" aria-hidden="true"><Icon width={20} height={20} /></span>
                <span className="cc-db-cat-text">
                  <strong>{category.name}</strong>
                  <span>{category.listing_count} listing{category.listing_count === 1 ? '' : 's'}</span>
                </span>
              </Link>
            );
          })}
          <button type="button" className="cc-db-cat cc-db-cat-all" onClick={() => setPickerOpen(true)} aria-haspopup="dialog" aria-label={`Browse all ${total} categories`}>
            <span className="cc-db-cat-icon" aria-hidden="true"><GridIcon width={20} height={20} /></span>
            <span className="cc-db-cat-text"><strong>More</strong><span>{total} categories</span></span>
            <ChevronRightIcon width={16} height={16} aria-hidden="true" />
          </button>
        </div>
      )}
      <CategoryPicker open={pickerOpen} categories={categories} onClose={() => setPickerOpen(false)} />
    </section>
  );
}
