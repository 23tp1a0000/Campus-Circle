import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import ListingCard from '../../components/dashboard/ListingCard';
import Select from '../../components/common/Select';
import { EmptyState, ErrorState, GridSkeleton, LoginPrompt, isUnauthorized } from '../../components/marketplace/Feedback';
import useLoad from '../../components/marketplace/useLoad';
import { useToast } from '../../components/common/Toast';
import useDocumentTitle from '../../components/common/useDocumentTitle';
import { addFavorite, listFavorites } from '../../services/favoriteService';
import { useAuth } from '../../context/AuthContext';
import '../../components/marketplace/marketplace.css';

const SORTS = [['recent', 'Recently saved'], ['price_asc', 'Price: low to high'], ['price_desc', 'Price: high to low']];

export default function Favorites() {
  const { isAuthenticated } = useAuth();
  const toast = useToast();
  useDocumentTitle('Favorites');
  const { data, error, loading, reload, setData } = useLoad(() => (isAuthenticated ? listFavorites() : Promise.resolve([])), [isAuthenticated]);
  const [sort, setSort] = useState('recent');
  const order = useRef(new Map()); // remembers the API (recently-saved) position of each item

  const items = useMemo(() => {
    const list = [...(data || [])];
    list.forEach((l, i) => { if (!order.current.has(l.id)) order.current.set(l.id, i); });
    if (sort === 'price_asc') return list.sort((a, b) => a.price - b.price);
    if (sort === 'price_desc') return list.sort((a, b) => b.price - a.price);
    return list.sort((a, b) => order.current.get(a.id) - order.current.get(b.id));
  }, [data, sort]);

  if (!isAuthenticated) return <div className="cc-ui-page"><LoginPrompt title="Sign in to see your saved items" /></div>;

  // Optimistic unfavourite: the card disappears at once; "Undo" in the toast restores it.
  const onChanged = (id, favorited) => {
    if (favorited) return;
    const removed = (data || []).find((x) => x.id === id);
    setData((d) => d.filter((x) => x.id !== id));
    if (!removed) return;
    toast.info('Removed from saved items', {
      action: {
        label: 'Undo',
        onClick: async () => {
          try { await addFavorite(id); setData((d) => [...d, { ...removed, is_favorited: true }]); } catch { toast.error('Couldn’t restore that item.'); }
        },
      },
    });
  };

  return (
    <div className="cc-ui-page mk-page">
      <header className="cc-ui-head">
        <div><span className="cc-ui-eyebrow">Saved</span><h1>Favorites</h1><p>Items you’ve saved to come back to.</p></div>
        {items.length > 0 && (
          <div className="mk-row">
            <span className="cc-ui-chip" aria-live="polite">{items.length} saved</span>
            <label htmlFor="fav-sort" className="mk-sr">Sort saved items</label>
            <Select
              id="fav-sort"
              triggerClassName="cc-ui-select"
              wrapperClassName="cc-select-inline"
              value={sort}
              options={SORTS.map(([value, label]) => ({ value, label }))}
              onChange={(event) => setSort(event.target.value)}
            />
          </div>
        )}
      </header>
      {loading ? <GridSkeleton count={4} /> : error ? (
        isUnauthorized(error) ? <LoginPrompt title="Your session has expired" /> : <ErrorState error={error} onRetry={reload} title="Couldn't load saved items" />
      ) : items.length === 0 ? (
        <EmptyState title="No saved items yet" action={<Link to="/marketplace" className="cc-ui-btn">Browse marketplace</Link>}>Tap the heart on any listing to save it here.</EmptyState>
      ) : (
        <ul className="cc-ui-grid mk-grid">
          {items.map((l) => <li key={l.id} className="mk-grid-item"><ListingCard listing={l} onFavoriteChanged={onChanged} /></li>)}
        </ul>
      )}
    </div>
  );
}
