import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import ListingCard from '../dashboard/ListingCard';
import CategoryRail from './CategoryRail';
import FilterPopover from './FilterPopover';
import Select from '../common/Select';
import BrowseHero from './BrowseHero';
import CategoryPicker from '../common/CategoryPicker';
import { SearchIcon, XIcon } from '../icons';
import { browseListings } from '../../services/listingService';
import { getCategories } from '../../services/marketplaceService';
import { useAuth } from '../../context/AuthContext';
import { CONDITION_LABELS, SORT_OPTIONS } from '../marketplace/constants';
import { EmptyState, ErrorState, GridSkeleton, LoadMore, LoginPrompt, isUnauthorized } from '../marketplace/Feedback';
import { formatPrice } from '../../utils/formatters';
import '../marketplace/marketplace.css';
import './explore.css';

const PAGE_SIZE = 24;

// Shared engine for /marketplace (browse) and /search (query-driven). Filters live in the URL.
export default function ListingBrowser({ mode = 'browse' }) {
  const { isAuthenticated } = useAuth();
  const [params, setParams] = useSearchParams();
  const isSearch = mode === 'search';
  const q = params.get('q') || '';
  const category = params.get('category') || '';
  const condition = params.get('condition') || '';
  const minPrice = params.get('min_price') || '';
  const maxPrice = params.get('max_price') || '';
  const sort = params.get('sort') || 'newest';

  const [categories, setCategories] = useState([]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [searchText, setSearchText] = useState(q);
  const [state, setState] = useState({ items: [], total: 0, page: 0, hasMore: false, loading: true, loadingMore: false, error: null });
  const reqId = useRef(0);

  const update = useCallback((patch) => {
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      Object.entries(patch).forEach(([k, v]) => {
        if (v === '' || v == null || (k === 'sort' && v === 'newest')) next.delete(k); else next.set(k, v);
      });
      return next;
    }, { replace: true });
  }, [setParams]);

  // Keep the local input in sync when the URL changes externally (back/forward, header search).
  useEffect(() => { setSearchText(q); }, [q]);

  // Debounce typing into the URL.
  useEffect(() => {
    if (searchText === q) return undefined;
    const t = setTimeout(() => update({ q: searchText.trim() }), 450);
    return () => clearTimeout(t);
  }, [searchText, q, update]);

  useEffect(() => {
    if (!isAuthenticated) return;
    getCategories().then(setCategories).catch(() => setCategories([]));
  }, [isAuthenticated]);

  const filterKey = [q, category, condition, minPrice, maxPrice, sort].join('|');
  const canFetch = isAuthenticated && (!isSearch || q.length > 0);

  const fetchPage = useCallback(async (page, append) => {
    const id = ++reqId.current;
    setState((s) => ({ ...s, loading: !append, loadingMore: append, error: null }));
    try {
      const data = await browseListings({
        q: q || undefined, category_id: category, condition, min_price: minPrice, max_price: maxPrice, sort, page, page_size: PAGE_SIZE,
      });
      if (id !== reqId.current) return;
      setState((s) => ({
        items: append ? [...s.items, ...data.items.filter((n) => !s.items.some((o) => o.id === n.id))] : data.items,
        total: data.total, page: data.page, hasMore: data.has_more, loading: false, loadingMore: false, error: null,
      }));
    } catch (error) {
      if (id === reqId.current) setState((s) => ({ ...s, loading: false, loadingMore: false, error }));
    }
  }, [q, category, condition, minPrice, maxPrice, sort]);

  useEffect(() => {
    if (!canFetch) { reqId.current += 1; setState((s) => ({ ...s, items: [], total: 0, loading: false, error: null })); return; }
    fetchPage(1, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterKey, canFetch]);

  const popoverCount = [condition, minPrice, maxPrice].filter(Boolean).length;
  const chips = useMemo(() => {
    const list = [];
    const cat = categories.find((c) => c.id === category);
    if (category) list.push({ key: 'category', label: cat ? cat.name : 'Category', clear: { category: '' } });
    if (condition) list.push({ key: 'condition', label: CONDITION_LABELS[condition] || condition, clear: { condition: '' } });
    if (minPrice) list.push({ key: 'min', label: `Min ${formatPrice(Number(minPrice))}`, clear: { min_price: '' } });
    if (maxPrice) list.push({ key: 'max', label: `Max ${formatPrice(Number(maxPrice))}`, clear: { max_price: '' } });
    if (!isSearch && q) list.push({ key: 'q', label: `“${q}”`, clear: { q: '' } });
    return list;
  }, [categories, category, condition, minPrice, maxPrice, q, isSearch]);

  const hasFilters = chips.length > 0;
  const clearAll = () => update({ category: '', condition: '', min_price: '', max_price: '', ...(isSearch ? {} : { q: '' }) });

  const heading = isSearch ? (q ? `Results for “${q}”` : 'Search') : 'Marketplace';
  const sub = isSearch ? 'Find books, gadgets, hostel gear and more from verified students on your campus.' : 'Everything your campus is selling — verified students only.';

  return (
    <div className="cc-ui-page mk-page cc-mk">
      {!isAuthenticated ? (
        <>
          <header className="cc-ui-head">
            <div>
              <span className="cc-ui-eyebrow">{isSearch ? 'Search' : 'Explore'}</span>
              <h1>{heading}</h1>
              <p>{sub}</p>
            </div>
          </header>
          <LoginPrompt title="Sign in to browse your campus marketplace" />
        </>
      ) : (
        <>
          {isSearch ? (
            <header className="cc-ui-head cc-mk-searchhead">
              <div>
                <span className="cc-ui-eyebrow">Search</span>
                <h1>{heading}</h1>
              </div>
            </header>
          ) : (
            <BrowseHero
              searchText={searchText}
              onSearchChange={setSearchText}
              onSubmit={() => update({ q: searchText.trim() })}
              onSell={() => { window.location.assign('/sell'); }}
              total={state.total}
            />
          )}

          {categories.length > 0 && (
            <CategoryRail categories={categories} activeId={category} onSelect={(id) => update({ category: id })} onOpenAll={() => setPickerOpen(true)} />
          )}

          <div className="mk-toolbar">
            {isSearch && (
              <form className="mk-tsearch cc-ui-searchfield" role="search" onSubmit={(e) => { e.preventDefault(); update({ q: searchText.trim() }); }}>
                <label htmlFor="mk-q" className="mk-sr">Search listings</label>
                <SearchIcon width={18} height={18} aria-hidden="true" />
                <input id="mk-q" type="search" className="cc-ui-input" placeholder="Search books, calculators, cycles…" value={searchText} maxLength={100} onChange={(e) => setSearchText(e.target.value)} />
              </form>
            )}
            <label htmlFor="mk-sort" className="mk-sr">Sort by</label>
            <Select
              id="mk-sort"
              triggerClassName="cc-ui-select"
              wrapperClassName="mk-toolbar-select"
              value={sort}
              options={SORT_OPTIONS}
              onChange={(event) => update({ sort: event.target.value })}
            />
            <FilterPopover
              condition={condition} minPrice={minPrice} maxPrice={maxPrice} activeCount={popoverCount}
              onApply={(v) => update({ condition: v.condition, min_price: v.min_price, max_price: v.max_price })}
              onReset={() => update({ condition: '', min_price: '', max_price: '' })}
            />
            <span className="mk-toolbar-count">
              {state.loading ? 'Loading…' : `${state.total} ${state.total === 1 ? 'item' : 'items'}`}
            </span>
          </div>

          {hasFilters && (
            <div className="mk-active" aria-label="Active filters">
              {chips.map((c) => (
                <span key={c.key} className="cc-ui-chip">
                  {c.label}
                  <button type="button" onClick={() => update(c.clear)} aria-label={`Remove filter ${c.label}`}><XIcon width={13} height={13} aria-hidden="true" /></button>
                </span>
              ))}
              <button type="button" className="mk-clearall" onClick={clearAll}>Clear all</button>
            </div>
          )}

          <div aria-live="polite" className="mk-sr">{state.loading ? 'Loading listings' : `${state.total} items found`}</div>

          {isSearch && !q ? (
            <EmptyState title="What are you looking for?" icon={<SearchIcon width={34} height={34} />}>Type a keyword above to search every active listing on your campus.</EmptyState>
          ) : state.error ? (
            isUnauthorized(state.error)
              ? <LoginPrompt title="Your session has expired">Please log in again to keep browsing.</LoginPrompt>
              : <ErrorState error={state.error} title="Couldn't load listings" onRetry={() => fetchPage(1, false)} />
          ) : state.loading ? (
            <GridSkeleton />
          ) : state.items.length === 0 ? (
            <EmptyState title={q || hasFilters ? 'No listings match your search' : 'Nothing listed yet'}
              action={<div className="mk-row mk-center">
                {(q || hasFilters) && <button type="button" className="cc-ui-btn ghost" onClick={clearAll}>Clear filters</button>}
                <Link to="/sell" className="cc-ui-btn">List an item</Link>
              </div>}>
              {q || hasFilters ? 'Try a different keyword or loosen the filters.' : 'Be the first on your campus to list something.'}
            </EmptyState>
          ) : (
            <>
              <h2 className="mk-grid-title">{hasFilters ? 'Filtered results' : 'Fresh on campus'}</h2>
              <ul className="cc-ui-grid mk-grid">
                {state.items.map((l) => <li key={l.id} className="mk-grid-item"><ListingCard listing={l} /></li>)}
              </ul>
              {state.loadingMore && <p className="cc-ui-hint mk-center" role="status">Loading more…</p>}
              <LoadMore hasMore={state.hasMore} loading={state.loadingMore} shown={state.items.length} total={state.total} onClick={() => fetchPage(state.page + 1, true)} />
            </>
          )}
          <CategoryPicker open={pickerOpen} categories={categories} activeId={category} onClose={() => setPickerOpen(false)}
            onSelect={(c) => { update({ category: c.id }); setPickerOpen(false); }} />
        </>
      )}
    </div>
  );
}
