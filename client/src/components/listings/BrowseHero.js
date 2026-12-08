import { Link } from 'react-router-dom';
import { SearchIcon, PlusIcon, ShieldCheckIcon, BoltIcon, TagIcon } from '../icons';
import { categoryArt } from '../../utils/categoryArt';
import '../common/shell.css';

const COLLAGE = [
  { src: '/market/laptops.jpg', label: 'Laptops' },
  { src: '/market/books.jpg', label: 'Books' },
  { src: '/market/bicycles.jpg', label: 'Cycles' },
];

/**
 * Marketplace masthead: one photograph-heavy panel that states what the page is
 * in a single line and drops straight into search, instead of a heading block
 * followed by another card of controls.
 */
export default function BrowseHero({ searchText, onSearchChange, onSubmit, onSell, total }) {
  return (
    <section className="cc-mk-hero" aria-labelledby="cc-mk-hero-title">
      <span className="cc-mk-hero-glow" aria-hidden="true" />

      <div className="cc-mk-hero-copy">
        <span className="cc-mk-hero-eyebrow">
          <ShieldCheckIcon width={13} height={13} aria-hidden="true" />
          Verified students only
        </span>

        <h1 id="cc-mk-hero-title">
          Everything your campus
          <span className="accent"> is selling.</span>
        </h1>

        <form
          className="cc-mk-search"
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit();
          }}
        >
          <label htmlFor="mk-hero-q" className="cc-sr-only">
            Search listings
          </label>
          <SearchIcon width={18} height={18} aria-hidden="true" />
          <input
            id="mk-hero-q"
            type="search"
            placeholder="Search books, calculators, cycles…"
            value={searchText}
            maxLength={100}
            onChange={(e) => onSearchChange(e.target.value)}
          />
          <button type="submit" className="cc-mk-search-btn">
            Search
          </button>
        </form>

        <div className="cc-mk-hero-meta">
          <span>
            <BoltIcon width={13} height={13} aria-hidden="true" />
            {total != null && total > 0 ? `${total} items live` : 'Fresh listings daily'}
          </span>
          <span>
            <TagIcon width={13} height={13} aria-hidden="true" />
            Negotiate in chat
          </span>
          <Link to="/sell" className="cc-mk-hero-sell">
            <PlusIcon width={14} height={14} aria-hidden="true" />
            Sell an item
          </Link>
        </div>
      </div>

      <div className="cc-mk-hero-collage" aria-hidden="true">
        {COLLAGE.map((tile, i) => (
          <figure key={tile.src} className={`cc-mk-hero-shot shot-${i + 1}`}>
            <img src={categoryArt(tile.label)} alt="" loading={i === 0 ? 'eager' : 'lazy'} />
            <figcaption>{tile.label}</figcaption>
          </figure>
        ))}
      </div>

      {/* Kept for the sell CTA when the collage is hidden on small screens. */}
      <button type="button" className="cc-mk-hero-sell-mobile" onClick={onSell}>
        <PlusIcon width={15} height={15} aria-hidden="true" />
        Sell an item
      </button>
    </section>
  );
}
