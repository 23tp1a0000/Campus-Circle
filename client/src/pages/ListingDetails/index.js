import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import PdpGallery from './PdpGallery';
import BuyBox from './BuyBox';
import { SellerCard, DetailCard } from './DetailCards';
import ListingCard from '../../components/dashboard/ListingCard';
import ConfirmDialog from '../../components/marketplace/ConfirmDialog';
import { EmptyState, ErrorState, LoginPrompt, isNotFound, isUnauthorized } from '../../components/marketplace/Feedback';
import { ArrowRightIcon, ArrowLeftIcon } from '../../components/icons';
import useLoad from '../../components/marketplace/useLoad';
import { deleteListing, getListing, getRelatedListings, updateListing } from '../../services/listingService';
import { startConversation } from '../../services/chatService';
import { addFavorite, removeFavorite } from '../../services/favoriteService';
import { useAuth } from '../../context/AuthContext';
import { getErrorCode, getErrorMessage } from '../../utils/apiError';
import '../../components/marketplace/marketplace.css';
import './pdp.css';


export default function ListingDetails() {
  const { id } = useParams();
  const { isAuthenticated } = useAuth();
  const { pathname, search, state: navState } = useLocation();
  const navigate = useNavigate();

  // Prefer real history so "Back" returns to the exact filtered view the user
  // came from; fall back to this listing's category, then the marketplace, so
  // the button always goes somewhere sensible on a direct visit.
  const goBack = () => {
    if (navState?.from) { navigate(navState.from); return; }
    // Only trust history when the visitor demonstrably arrived from a page in
    // this app. `history.length > 1` is true almost always, so on a direct
    // visit (bookmark, shared link, typed URL) it would walk out of the app.
    const ref = document.referrer;
    let sameOrigin = false;
    try { sameOrigin = Boolean(ref) && new URL(ref).origin === window.location.origin; } catch { sameOrigin = false; }
    if (sameOrigin && window.history.length > 1) { navigate(-1); return; }
    navigate(l?.category_id ? `/marketplace?category=${l.category_id}` : '/marketplace');
  };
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

  return (
    <div className="cc-ui-page pdp-page">
      <div className="pdp-crumbbar">
        <button type="button" className="pdp-back" onClick={goBack}>
          <ArrowLeftIcon width={15} height={15} aria-hidden="true" />
          <span>Back</span>
        </button>

        <nav className="pdp-crumbs" aria-label="Breadcrumb">
          <Link to="/marketplace">Marketplace</Link>
          <span aria-hidden="true">/</span>
          {l.category_name && (
            <>
              <Link to={`/marketplace?category=${l.category_id}`}>{l.category_name}</Link>
              <span aria-hidden="true">/</span>
            </>
          )}
          <span aria-current="page">{l.title}</span>
        </nav>
      </div>

      <div aria-live="polite">
        {navState?.justCreated && (
          <div className="pdp-alert success" role="status">Your listing is live!</div>
        )}
        {msg.text && (
          <div className={`pdp-alert ${msg.type}`} role={msg.type === 'error' ? 'alert' : 'status'}>{msg.text}</div>
        )}
      </div>

      {l.status === 'SOLD' && (
        <div className="pdp-alert warn" role="status">
          <strong>This item has been sold.</strong>{' '}
          {l.is_owner ? 'It no longer appears in marketplace browsing.' : 'Check the marketplace for similar items.'}
        </div>
      )}
      {l.status === 'RESERVED' && (
        <div className="pdp-alert warn" role="status">
          <strong>Reserved.</strong> The seller is holding this item for a buyer.
        </div>
      )}

      <div className="pdp-main">
        <div className="pdp-col pdp-col-main">
          <div className="pdp-slot slot-gallery">
            <PdpGallery images={l.media} alt={l.title} status={l.status} />
          </div>
          <div className="pdp-slot slot-story">
            <DetailCard listing={l} />
          </div>
          <div className="pdp-slot slot-seller">
            <SellerCard seller={l.seller} trust={l.trust} />
            {!l.is_owner && (
              <Link className="pdp-report" to={`/listings/${l.id}/report`}>
                Report this listing
              </Link>
            )}
          </div>
        </div>

        <div className="pdp-col pdp-col-side">
          <div className="pdp-slot slot-buy pdp-sticky">
            <BuyBox
              listing={l}
              busy={busy}
              msg={msg}
              onMessage={message}
              onToggleFav={toggleFav}
              onSetStatus={setStatus}
              onDelete={() => { setDeleteError(''); setConfirmDelete(true); }}
            />
          </div>
        </div>
      </div>

      <section className="pdp-related" aria-labelledby="pdp-related-title">
        <div className="pdp-related-head">
          <div>
            <span className="pdp-eyebrow">Picked for you</span>
            <h2 id="pdp-related-title">More on your campus</h2>
          </div>
          <Link to="/marketplace" className="pdp-related-more">
            Browse marketplace <ArrowRightIcon width={14} height={14} aria-hidden="true" />
          </Link>
        </div>
        {related.loading ? (
          <p className="pdp-hint" role="status">Finding similar items…</p>
        ) : related.error ? (
          <div className="pdp-alert error" role="alert">
            {getErrorMessage(related.error, 'Couldn’t load related items.')}{' '}
            <button type="button" className="pdp-inline-btn" onClick={() => setRelatedAttempt((a) => a + 1)}>Retry</button>
          </div>
        ) : related.items.length ? (
          <ul className="cc-ui-grid mk-grid">
            {related.items.map((item) => (
              <li key={item.id} className="mk-grid-item"><ListingCard listing={item} /></li>
            ))}
          </ul>
        ) : (
          <p className="pdp-hint">No similar items are available right now.</p>
        )}
      </section>

      <ConfirmDialog open={confirmDelete} danger busy={busy === 'del'} error={deleteError} title="Delete this listing?"
        message="It will be removed from the marketplace. This cannot be undone." confirmLabel="Delete listing"
        onConfirm={doDelete} onCancel={() => setConfirmDelete(false)} />
    </div>
  );
}
