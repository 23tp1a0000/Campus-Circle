import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import categoryIcon from './categoryIcon';
import DashboardEmptyState from './DashboardEmptyState';
import CategoryPicker from '../common/CategoryPicker';
import SectionHead from '../common/SectionHead';
import { GridIcon } from '../icons';
import { categoryArt, categoryTone, shortCategoryName } from '../../utils/categoryArt';

const VISIBLE = 7; // 7 ranked tiles + the "All" tile fill a 4x2 grid exactly

/**
 * Image-led category grid.
 *
 * Each tile is a photo with a gradient scrim and a two-word label, so the block
 * reads at a glance instead of demanding that you parse eight text rows. The
 * busiest categories rank first; the last tile opens the full picker.
 */
export default function QuickCategories({ categories = [] }) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const total = categories.length;
  const ranked = useMemo(
    () => [...categories].sort((a, b) => (b.listing_count || 0) - (a.listing_count || 0)),
    [categories]
  );
  const visible = ranked.slice(0, VISIBLE);

  return (
    <section className="cc-db-panel cc-db-cats-panel" aria-labelledby="cc-db-cats-title">
      <SectionHead
        id="cc-db-cats-title"
        eyebrow="Shop by category"
        title="Browse"
        count={total}
        actionLabel="Marketplace"
        actionTo="/marketplace"
      />

      {total === 0 ? (
        <DashboardEmptyState icon={<GridIcon width={22} height={22} />} title="No categories yet." />
      ) : (
        <div className="cc-db-cat-grid">
          {visible.map((category) => {
            const Icon = categoryIcon(category.name);
            const count = category.listing_count || 0;
            const art = categoryArt(category.name);
            return (
              <Link
                key={category.id}
                to={`/marketplace?category=${category.id}`}
                className={`cc-db-cat-tile tone-${categoryTone(category.name)}${art ? ' has-art' : ''}`}
                title={category.name}
              >
                {art ? (
                  <img src={art} alt="" loading="lazy" decoding="async" />
                ) : (
                  <span className="cc-db-cat-fallback" aria-hidden="true">
                    <Icon width={30} height={30} />
                  </span>
                )}
                <span className="cc-db-cat-scrim" aria-hidden="true" />
                <span className="cc-db-cat-label">
                  <strong>{shortCategoryName(category.name)}</strong>
                  {count > 0 && <em>{count} live</em>}
                </span>
              </Link>
            );
          })}

          <button
            type="button"
            className="cc-db-cat-tile cc-db-cat-all"
            onClick={() => setPickerOpen(true)}
            aria-haspopup="dialog"
            aria-label={`Browse all ${total} categories`}
          >
            <span className="cc-db-cat-fallback" aria-hidden="true">
              <GridIcon width={30} height={30} />
            </span>
            <span className="cc-db-cat-label">
              <strong>All {total}</strong>
              <em>Categories</em>
            </span>
          </button>
        </div>
      )}

      <CategoryPicker open={pickerOpen} categories={categories} onClose={() => setPickerOpen(false)} />
    </section>
  );
}
