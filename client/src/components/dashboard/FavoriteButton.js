import { useEffect, useState } from 'react';
import { HeartIcon } from '../icons';
import { addFavorite, removeFavorite } from '../../services/favoriteService';
import './listingCard.css';

export default function FavoriteButton({ listingId, initialFavorited, onChanged, className = '' }) {
  const [favorited, setFavorited] = useState(Boolean(initialFavorited));
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setFavorited(Boolean(initialFavorited));
  }, [initialFavorited]);

  const toggle = async (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (busy) return;
    setBusy(true);
    const next = !favorited;
    setFavorited(next); // optimistic
    try {
      const result = next ? await addFavorite(listingId) : await removeFavorite(listingId);
      setFavorited(result.favorited);
      onChanged?.(result.favorited);
    } catch {
      setFavorited(!next); // revert on failure
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      className={`cc-favorite-btn${favorited ? ' cc-favorite-btn-active' : ''} ${className}`}
      onClick={toggle}
      disabled={busy}
      aria-pressed={favorited}
      aria-label={favorited ? 'Remove from saved items' : 'Add to saved items'}
    >
      <HeartIcon filled={favorited} width={16} height={16} />
    </button>
  );
}
