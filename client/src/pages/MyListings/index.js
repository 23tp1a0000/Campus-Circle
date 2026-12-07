import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import ListingCard from '../../components/dashboard/ListingCard';
import ActionMenu from '../../components/common/ActionMenu';
import { useToast } from '../../components/common/Toast';
import useDocumentTitle from '../../components/common/useDocumentTitle';
import ConfirmDialog from '../../components/marketplace/ConfirmDialog';
import { EmptyState, ErrorState, GridSkeleton, LoginPrompt, StatusChip, isUnauthorized } from '../../components/marketplace/Feedback';
import useLoad from '../../components/marketplace/useLoad';
import { CheckCircleIcon, EditIcon, TrashIcon, UndoIcon } from '../../components/icons';
import { deleteListing, myListings, updateListing } from '../../services/listingService';
import { useAuth } from '../../context/AuthContext';
import { getErrorMessage } from '../../utils/apiError';
import { formatPrice } from '../../utils/formatters';
import '../../components/marketplace/marketplace.css';
import './myListings.css';

const TABS = [['ALL', 'All'], ['ACTIVE', 'Active'], ['RESERVED', 'Reserved'], ['SOLD', 'Sold']];

export default function MyListings() {
  const { isAuthenticated } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  useDocumentTitle('My listings');
  const [params, setParams] = useSearchParams();
  const tab = TABS.some(([k]) => k === params.get('status')) ? params.get('status') : 'ALL';
  const { data, error, loading, reload, setData } = useLoad(() => (isAuthenticated ? myListings() : Promise.resolve([])), [isAuthenticated]);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  const items = useMemo(() => data || [], [data]);
  const counts = useMemo(() => {
    const c = { ALL: items.length, ACTIVE: 0, RESERVED: 0, SOLD: 0 };
    items.forEach((i) => { if (c[i.status] !== undefined) c[i.status] += 1; });
    return c;
  }, [items]);
  const activeValue = useMemo(() => items.filter((i) => i.status === 'ACTIVE').reduce((sum, i) => sum + Number(i.price || 0), 0), [items]);
  const shown = tab === 'ALL' ? items : items.filter((i) => i.status === tab);

  if (!isAuthenticated) return <div className="cc-ui-page"><LoginPrompt title="Sign in to manage your listings" /></div>;

  // Optimistic status change with rollback.
  const setStatus = async (item, status) => {
    const prev = item.status;
    setData((d) => d.map((x) => (x.id === item.id ? { ...x, status } : x)));
    try {
      await updateListing(item.id, { status });
      toast.success(status === 'SOLD' ? `“${item.title}” marked as sold.` : `“${item.title}” is now ${status.toLowerCase()}.`);
    } catch (err) {
      setData((d) => d.map((x) => (x.id === item.id ? { ...x, status: prev } : x)));
      toast.error(getErrorMessage(err));
    }
  };

  const confirmDelete = async () => {
    setDeleting(true); setDeleteError('');
    try {
      await deleteListing(toDelete.id);
      setData((d) => d.filter((x) => x.id !== toDelete.id));
      toast.success(`“${toDelete.title}” was deleted.`);
      setToDelete(null);
    } catch (err) { setDeleteError(getErrorMessage(err)); } finally { setDeleting(false); }
  };

  const menuFor = (item) => [
    { key: 'edit', label: 'Edit', icon: <EditIcon width={16} height={16} aria-hidden="true" />, onSelect: () => navigate(`/listings/${item.id}/edit`) },
    { key: 'sold', label: 'Mark as sold', hidden: item.status === 'SOLD', icon: <CheckCircleIcon width={16} height={16} aria-hidden="true" />, onSelect: () => setStatus(item, 'SOLD') },
    { key: 'reserve', label: 'Mark as reserved', hidden: item.status !== 'ACTIVE', icon: <CheckCircleIcon width={16} height={16} aria-hidden="true" />, onSelect: () => setStatus(item, 'RESERVED') },
    { key: 'active', label: 'Mark as active', hidden: item.status === 'ACTIVE', icon: <UndoIcon width={16} height={16} aria-hidden="true" />, onSelect: () => setStatus(item, 'ACTIVE') },
    { key: 'd', divider: true },
    { key: 'delete', label: 'Delete', danger: true, icon: <TrashIcon width={16} height={16} aria-hidden="true" />, onSelect: () => { setDeleteError(''); setToDelete(item); } },
  ];

  return (
    <div className="cc-ui-page mk-page">
      <header className="cc-ui-head">
        <div><span className="cc-ui-eyebrow">Selling</span><h1>My listings</h1><p>Manage everything you’re selling on campus.</p></div>
        <Link to="/sell" className="cc-ui-btn">+ New listing</Link>
      </header>

      {!loading && !error && items.length > 0 && (
        <div className="ml-summary" aria-label="Listing summary">
          <div className="cc-ui-card ml-stat"><span>Total</span><strong>{counts.ALL}</strong></div>
          <div className="cc-ui-card ml-stat"><span>Active</span><strong>{counts.ACTIVE}</strong></div>
          <div className="cc-ui-card ml-stat"><span>Sold</span><strong>{counts.SOLD}</strong></div>
          <div className="cc-ui-card ml-stat"><span>Active value</span><strong>{formatPrice(activeValue)}</strong></div>
        </div>
      )}

      <div className="cc-ui-tabs" role="tablist" aria-label="Filter by status">
        {TABS.map(([key, label]) => (
          <button key={key} role="tab" type="button" aria-selected={tab === key} className="cc-ui-tab"
            onClick={() => setParams(key === 'ALL' ? {} : { status: key }, { replace: true })}>
            {label} <span className="ml-count">{counts[key]}</span>
          </button>
        ))}
      </div>

      {loading ? <GridSkeleton count={4} /> : error ? (
        isUnauthorized(error) ? <LoginPrompt title="Your session has expired" /> : <ErrorState error={error} onRetry={reload} title="Couldn't load your listings" />
      ) : shown.length === 0 ? (
        <EmptyState title={items.length === 0 ? 'You haven’t listed anything yet' : `No ${tab.toLowerCase()} listings`}
          action={items.length === 0 ? <Link to="/sell" className="cc-ui-btn">Create your first listing</Link> : undefined}>
          {items.length === 0 ? 'Turn your old books, gadgets and gear into cash.' : 'Switch tabs to see your other listings.'}
        </EmptyState>
      ) : (
        <ul className="cc-ui-grid mk-grid">
          {shown.map((item) => (
            <li key={item.id} className="ml-item">
              <ListingCard listing={item} />
              <div className="ml-bar">
                <StatusChip status={item.status} />
                <ActionMenu label={`Actions for ${item.title}`} items={menuFor(item)} />
              </div>
            </li>
          ))}
        </ul>
      )}
      <ConfirmDialog open={!!toDelete} danger busy={deleting} error={deleteError} title="Delete this listing?"
        message={toDelete ? `“${toDelete.title}” will be removed from the marketplace. This can’t be undone.` : ''} confirmLabel="Delete"
        onConfirm={confirmDelete} onCancel={() => setToDelete(null)} />
    </div>
  );
}
