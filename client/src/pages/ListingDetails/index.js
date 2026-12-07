import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import ImageGallery from '../../components/marketplace/ImageGallery';
import ListingCard from '../../components/dashboard/ListingCard';
import ConfirmDialog from '../../components/marketplace/ConfirmDialog';
import { CONDITION_LABELS } from '../../components/marketplace/constants';
import { EmptyState, ErrorState, LoginPrompt, StatusChip, isNotFound, isUnauthorized } from '../../components/marketplace/Feedback';
import useLoad from '../../components/marketplace/useLoad';
import { deleteListing, getListing, getRelatedListings, updateListing } from '../../services/listingService';
import { startConversation } from '../../services/chatService';
import { addFavorite, removeFavorite } from '../../services/favoriteService';
import { useAuth } from '../../context/AuthContext';
import { getErrorCode, getErrorMessage } from '../../utils/apiError';
import { formatPrice } from '../../utils/formatters';
import { initials, mediaUrl } from '../../utils/media';
import '../../components/marketplace/marketplace.css';

const Heart = ({ filled }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z" /></svg>
);
const memberSince = (iso) => (iso ? new Date(iso).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }) : null);

export default function ListingDetails() {
  const { id } = useParams();
  const { isAuthenticated } = useAuth();
  const { pathname, search, state: navState } = useLocation();
  const navigate = useNavigate();
  const { data: l, error, loading, reload, setData } = useLoad(() => (isAuthenticated ? getListing(id) : Promise.resolve(null)), [id, isAuthenticated]);
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [relatedAttempt, setRelatedAttempt] = useState(0);
  const [related, setRelated] = useState({ items: [], loading: true, error: null });

  useEffect(() => {
    if (!isAuthenticated) {
      setRelated({ items: [], loading: false, error: null });
      return undefined;
    }
    let active = true;
    setRelated({ items: [], loading: true, error: null });
    getRelatedListings(id).then((items) => {
      if (active) setRelated({ items, loading: false, error: null });
    }).catch((error) => {
      if (active) setRelated({ items: [], loading: false, error });
    });
    return () => { active = false; };
  }, [id, isAuthenticated, relatedAttempt]);

  const next = encodeURIComponent(pathname + search);
  if (!isAuthenticated) {
    return <div className="cc-ui-page mk-narrow"><LoginPrompt title="Log in to view this listing">Listings are visible to verified students of your campus only.</LoginPrompt></div>;
  }
  if (loading) {
    return (
      <div className="cc-ui-page" role="status" aria-label="Loading listing">
        <div className="mk-detail"><div className="cc-ui-skeleton" style={{ aspectRatio: '4/3' }} /><div className="cc-ui-skeleton" style={{ height: 380 }} /></div>
      </div>
    );
  }
  if (error) {
    return (
      <div className="cc-ui-page mk-narrow">
        {isNotFound(error)
          ? <EmptyState title="Listing not found" action={<Link to="/marketplace" className="cc-ui-btn">Browse marketplace</Link>}>This listing may have been removed, sold privately or is not available on your campus.</EmptyState>
          : isUnauthorized(error)
            ? <div className="cc-ui-card"><h2>Your session has expired</h2><Link className="cc-ui-btn" to={`/login?next=${next}`}>Log in again</Link></div>
            : <ErrorState error={error} onRetry={reload} title="Couldn't load this listing" />}
      </div>
    );
  }
  if (!l) return null;

  const active = l.status === 'ACTIVE';
  const run = async (key, fn) => {
    setBusy(key); setMsg({ type: '', text: '' });
    try { await fn(); } catch (err) { setMsg({ type: 'error', text: getErrorMessage(err) }); } finally { setBusy(''); }
  };

  const toggleFav = () => run('fav', async () => {
    const wasFav = l.is_favorited;
    setData((d) => ({ ...d, is_favorited: !wasFav, favorites_count: Math.max(0, d.favorites_count + (wasFav ? -1 : 1)) }));
    try {
      const r = wasFav ? await removeFavorite(l.id) : await addFavorite(l.id);
      setData((d) => ({ ...d, is_favorited: r.favorited }));
    } catch (err) {
      setData((d) => ({ ...d, is_favorited: wasFav, favorites_count: Math.max(0, d.favorites_count + (wasFav ? 1 : -1)) }));
      throw err;
    }
  });

  const message = () => run('msg', async () => {
    if (l.conversation_id) { navigate(`/messages/${l.conversation_id}`); return; }
    try {
      const conv = await startConversation(l.id);
      navigate(`/messages/${conv.id}`);
    } catch (err) {
      const code = getErrorCode(err);
      if (code === 'listing_unavailable') { setData((d) => ({ ...d, status: d.status === 'ACTIVE' ? 'SOLD' : d.status })); }
      throw err;
    }
  });

  const setStatus = (status) => run(`s${status}`, async () => {
    const updated = await updateListing(l.id, { status });
    setData(updated);
    setMsg({ type: 'success', text: `Marked as ${status.toLowerCase()}.` });
  });

  const doDelete = async () => {
    setBusy('del'); setDeleteError('');
    try { await deleteListing(l.id); navigate('/my-listings', { replace: true }); }
    catch (err) { setDeleteError(getErrorMessage(err)); setBusy(''); }
  };

  const since = memberSince(l.seller.member_since);
  return (
    <div className="cc-ui-page mk-page">
      <nav className="mk-crumbs" aria-label="Breadcrumb">
        <Link to="/marketplace">Marketplace</Link><span aria-hidden="true">/</span>
        {l.category_name && <><span>{l.category_name}</span><span aria-hidden="true">/</span></>}
        <span aria-current="page">{l.title}</span>
      </nav>

      <div aria-live="polite">
        {navState?.justCreated && <div className="cc-ui-alert success" role="status">Your listing is live!</div>}
        {msg.text && <div className={`cc-ui-alert ${msg.type}`} role={msg.type === 'error' ? 'alert' : 'status'}>{msg.text}</div>}
      </div>
      {l.status === 'SOLD' && <div className="mk-banner sold" role="status"><strong>This item has been sold.</strong> {l.is_owner ? 'It no longer appears in marketplace browsing.' : 'Check the marketplace for similar items.'}</div>}
      {l.status === 'RESERVED' && <div className="mk-banner reserved" role="status"><strong>Reserved.</strong> The seller is holding this item for a buyer.</div>}

      <div className="mk-detail">
        <ImageGallery images={l.media} alt={l.title} />

        <div className="mk-info">
          <div className="cc-ui-card mk-info-card">
            <div className="mk-chiprow">
              <StatusChip status={l.status} />
              <span className="cc-ui-chip">{CONDITION_LABELS[l.condition] || l.condition}</span>
              {l.category_name && <span className="cc-ui-chip">{l.category_name}</span>}
            </div>
            <h1 className="mk-title">{l.title}</h1>
            <p className="mk-price">{formatPrice(l.price)} {l.negotiable && <span className="cc-ui-chip ok">Negotiable</span>}</p>
            {l.location && <p className="mk-loc"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0z" /><circle cx="12" cy="10" r="3" /></svg> {l.location}</p>}

            <div className="mk-actions">
              {l.is_owner ? (
                <>
                  <Link className="cc-ui-btn" to={`/listings/${l.id}/edit`}>Edit listing</Link>
                  {l.status !== 'ACTIVE' && <button type="button" className="cc-ui-btn ghost" disabled={!!busy} onClick={() => setStatus('ACTIVE')}>Mark active</button>}
                  {l.status !== 'RESERVED' && <button type="button" className="cc-ui-btn ghost" disabled={!!busy} onClick={() => setStatus('RESERVED')}>Mark reserved</button>}
                  {l.status !== 'SOLD' && <button type="button" className="cc-ui-btn ghost" disabled={!!busy} onClick={() => setStatus('SOLD')}>Mark sold</button>}
                  <button type="button" className="cc-ui-btn danger" disabled={!!busy} onClick={() => { setDeleteError(''); setConfirmDelete(true); }}>Delete</button>
                </>
              ) : (
                <>
                  <button type="button" className="cc-ui-btn" disabled={!!busy || (!l.conversation_id && !active)} onClick={message}>
                    {busy === 'msg' ? 'Opening chat…' : l.conversation_id ? 'Open chat' : 'Message seller'}
                  </button>
                  <button type="button" className={`cc-ui-btn ghost mk-fav${l.is_favorited ? ' is-on' : ''}`} aria-pressed={l.is_favorited} disabled={!!busy || (!active && !l.is_favorited)} onClick={toggleFav}>
                    <Heart filled={l.is_favorited} /> {l.is_favorited ? 'Saved' : 'Save'}
                  </button>
                </>
              )}
            </div>
            {!l.is_owner && !active && !l.conversation_id && <p className="cc-ui-hint">Messaging is closed because this item is no longer available.</p>}

            <dl className="mk-stats">
              <div><dt>Views</dt><dd>{l.views_count}</dd></div>
              <div><dt>Saved by</dt><dd>{l.favorites_count}</dd></div>
              <div><dt>Listed</dt><dd>{new Date(l.created_at).toLocaleDateString()}</dd></div>
            </dl>
          </div>

          <div className="cc-ui-card mk-seller">
            <Link to={`/users/${l.seller.id}`} className="mk-seller-link" aria-label={`View ${l.seller.full_name}'s profile`}>
              <span className="cc-ui-avatar">{l.seller.profile_image_url ? <img src={mediaUrl(l.seller.profile_image_url)} alt="" /> : initials(l.seller.full_name)}</span>
              <span>
                <strong>{l.seller.full_name}</strong>
                {l.seller.is_verified && <span className="cc-ui-chip ok mk-vchip">✓ Verified student</span>}
                <small>{[l.seller.college_name, since && `Member since ${since}`].filter(Boolean).join(' · ')}</small>
                <small>{l.seller.active_listings} active {l.seller.active_listings === 1 ? 'listing' : 'listings'}</small>
              </span>
            </Link>
          </div>
        </div>

        <div className="cc-ui-card mk-desc">
          <h2>Description</h2>
          {l.description ? <p>{l.description}</p> : <p className="cc-ui-hint">The seller didn’t add a description.</p>}
          {!l.is_owner && <Link className="mk-report" to={`/listings/${l.id}/report`}>⚑ Report this listing</Link>}
        </div>
      </div>

      <section className="mk-related" aria-labelledby="mk-related-title">
        <div className="mk-related-heading">
          <div><span className="cc-ui-eyebrow">Picked for you</span><h2 id="mk-related-title">Related items</h2></div>
          <Link to="/marketplace" className="mk-related-more">Browse marketplace</Link>
        </div>
        {related.loading ? (
          <p className="cc-ui-hint" role="status">Finding similar items…</p>
        ) : related.error ? (
          <div className="cc-ui-alert error" role="alert">
            {getErrorMessage(related.error, 'Couldn’t load related items.')} <button type="button" className="cc-ui-btn ghost sm" onClick={() => {
              setRelatedAttempt((attempt) => attempt + 1);
            }}>Retry</button>
          </div>
        ) : related.items.length ? (
          <ul className="cc-ui-grid mk-grid mk-related-grid">
            {related.items.map((item) => <li key={item.id} className="mk-grid-item"><ListingCard listing={item} /></li>)}
          </ul>
        ) : (
          <p className="cc-ui-hint">No similar items are available right now. Check back as more items are listed.</p>
        )}
      </section>

      <ConfirmDialog open={confirmDelete} danger busy={busy === 'del'} error={deleteError} title="Delete this listing?"
        message="It will be removed from the marketplace. This cannot be undone." confirmLabel="Delete listing"
        onConfirm={doDelete} onCancel={() => setConfirmDelete(false)} />
    </div>
  );
}
