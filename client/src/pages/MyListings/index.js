import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useToast } from '../../components/common/Toast';
import useDocumentTitle from '../../components/common/useDocumentTitle';
import ConfirmDialog from '../../components/marketplace/ConfirmDialog';
import { EmptyState, ErrorState, LoginPrompt, isUnauthorized } from '../../components/marketplace/Feedback';
import ActionMenu from '../../components/common/ActionMenu';
import Select from '../../components/common/Select';
import {
  CheckCircleIcon, CheckIcon, DollarIcon, EditIcon, EyeIcon, GridIcon, HeartIcon,
  ListIcon, MessageIcon, PlusIcon, RepeatIcon, SearchIcon, TagIcon, TrashIcon, UndoIcon, XIcon,
} from '../../components/icons';
import { deleteListing, myListings, myListingsOverview, updateListing } from '../../services/listingService';
import { useAuth } from '../../context/AuthContext';
import { getErrorMessage } from '../../utils/apiError';
import { formatPrice, formatRelativeTime } from '../../utils/formatters';
import { mediaUrl } from '../../utils/media';
import '../../components/marketplace/marketplace.css';
import './myListings.css';

const TABS = [['ALL', 'All'], ['ACTIVE', 'Active'], ['RESERVED', 'Reserved'], ['SOLD', 'Sold']];
const VIEWS = [['list', 'List'], ['grid', 'Grid']];
const VIEW_STORAGE_KEY = 'cc_my_listings_view';
const SORTS = [['recent', 'Newest'], ['views', 'Most viewed'], ['saves', 'Most saved'], ['price', 'Highest price']];
const STATUS_LABEL = { ACTIVE: 'Active', RESERVED: 'Reserved', SOLD: 'Sold' };

const compact = (n) => {
  const v = Number(n || 0);
  if (v < 1000) return String(v);
  if (v < 1_000_000) return `${(v / 1000).toFixed(v < 10_000 ? 1 : 0).replace(/\.0$/, '')}k`;
  return `${(v / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
};

export default function MyListings() {
  const { isAuthenticated } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  useDocumentTitle('My listings');

  const [params, setParams] = useSearchParams();
  const tab = TABS.some(([k]) => k === params.get('status')) ? params.get('status') : 'ALL';
  const sort = SORTS.some(([k]) => k === params.get('sort')) ? params.get('sort') : 'recent';
  const query = params.get('q') || '';
  // Layout preference: URL first (shareable, keeps back/forward honest), then
  // whatever this browser used last, then list.
  // The URL wins once the user picks a layout; localStorage only supplies the
  // initial choice for someone arriving without a `view` param.
  const urlView = params.get('view');
  const initialView = useRef(null);
  if (initialView.current === null) {
    let stored = null;
    try { stored = localStorage.getItem(VIEW_STORAGE_KEY); } catch { stored = null; }
    initialView.current = VIEWS.some(([k]) => k === stored) ? stored : 'list';
  }
  const view = VIEWS.some(([k]) => k === urlView) ? urlView : initialView.current;

  const [data, setData] = useState(null); // { items, insights }
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sel, setSel] = useState(() => new Set());
  const [busyIds, setBusyIds] = useState(() => new Set());
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [search, setSearch] = useState(query);
  const [broken, setBroken] = useState(() => new Set());
  const searchRef = useRef(null);

  const load = useCallback(async () => {
    if (!isAuthenticated) { setLoading(false); return; }
    setLoading(true); setError(null);
    try {
      // One round trip for the rows, one for the per-listing counters.
      const [items, overview] = await Promise.all([
        myListings(),
        myListingsOverview().catch(() => null),
      ]);
      const byId = new Map((overview?.insights || []).map((i) => [i.listing_id, i]));
      setData({
        items: items || [],
        insight: (id) => byId.get(id) || { views: 0, saves: 0, conversations: 0, days_listed: 0 },
        totals: overview || null,
      });
    } catch (err) { setError(err); } finally { setLoading(false); }
  }, [isAuthenticated]);

  useEffect(() => { load(); }, [load]);

  const items = useMemo(() => data?.items || [], [data]);
  const insight = data?.insight;

  const counts = useMemo(() => {
    const c = { ALL: items.length, ACTIVE: 0, RESERVED: 0, SOLD: 0 };
    items.forEach((i) => { if (c[i.status] !== undefined) c[i.status] += 1; });
    return c;
  }, [items]);

  const totals = useMemo(() => {
    if (data?.totals) return data.totals;
    const value = (s) => items.filter((i) => i.status === s).reduce((t, i) => t + Number(i.price || 0), 0);
    return { active_value: value('ACTIVE'), sold: counts.SOLD, total_saves: 0, total_views: 0 };
  }, [data, items, counts.SOLD]);

  const shown = useMemo(() => {
    let rows = tab === 'ALL' ? items : items.filter((i) => i.status === tab);
    const q = query.trim().toLowerCase();
    if (q) rows = rows.filter((i) => `${i.title} ${i.category || ''}`.toLowerCase().includes(q));
    const rank = (i) => (insight ? insight(i.id) : { views: 0, saves: 0 });
    const sorted = [...rows];
    if (sort === 'views') sorted.sort((a, b) => rank(b).views - rank(a).views);
    else if (sort === 'saves') sorted.sort((a, b) => rank(b).saves - rank(a).saves);
    else if (sort === 'price') sorted.sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
    else sorted.sort((a, b) => new Date(b.created_at || 0) - new Date(a.created_at || 0));
    return sorted;
  }, [items, tab, query, sort, insight]);

  const allShownSelected = shown.length > 0 && shown.every((i) => sel.has(i.id));

  // Keep the selection honest when rows disappear from the current view.
  useEffect(() => {
    setSel((prev) => {
      if (!prev.size) return prev;
      const visible = new Set(shown.map((i) => i.id));
      const next = new Set([...prev].filter((id) => visible.has(id)));
      return next.size === prev.size ? prev : next;
    });
  }, [shown]);

  const markBroken = useCallback((id) => setBroken((prev) => (prev.has(id) ? prev : new Set(prev).add(id))), []);

  const toggle = (id) => setSel((prev) => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });

  const setBusy = (id, on) => setBusyIds((prev) => {
    const next = new Set(prev);
    if (on) next.add(id); else next.delete(id);
    return next;
  });

  if (!isAuthenticated) return <div className="cc-ui-page"><LoginPrompt title="Sign in to manage your listings" /></div>;

  // Optimistic status change with rollback, so the row never lags the click.
  const setStatus = async (item, status) => {
    if (item.status === status) return;
    const prev = item.status;
    setData((d) => ({ ...d, items: d.items.map((x) => (x.id === item.id ? { ...x, status } : x)) }));
    setBusy(item.id, true);
    try {
      await updateListing(item.id, { status });
      toast.success(status === 'SOLD' ? `“${item.title}” marked as sold.` : `“${item.title}” is now ${status.toLowerCase()}.`);
    } catch (err) {
      setData((d) => ({ ...d, items: d.items.map((x) => (x.id === item.id ? { ...x, status: prev } : x)) }));
      toast.error(getErrorMessage(err));
    } finally { setBusy(item.id, false); }
  };

  const bulkStatus = async (status) => {
    const targets = items.filter((i) => sel.has(i.id) && i.status !== status);
    if (!targets.length) { toast.info?.('Nothing to update in that selection.'); return; }
    setSel(new Set());
    await Promise.all(targets.map((i) => setStatus(i, status)));
  };

  const confirmDelete = async () => {
    setDeleting(true); setDeleteError('');
    try {
      await deleteListing(toDelete.id);
      setData((d) => ({ ...d, items: d.items.filter((x) => x.id !== toDelete.id) }));
      toast.success(`“${toDelete.title}” was deleted.`);
      setToDelete(null);
    } catch (err) { setDeleteError(getErrorMessage(err)); } finally { setDeleting(false); }
  };

  const menuFor = (item) => [
    { key: 'edit', label: 'Edit listing', icon: <EditIcon width={16} height={16} aria-hidden="true" />, onSelect: () => navigate(`/listings/${item.id}/edit`) },
    { key: 'sold', label: 'Mark as sold', hidden: item.status === 'SOLD', icon: <CheckCircleIcon width={16} height={16} aria-hidden="true" />, onSelect: () => setStatus(item, 'SOLD') },
    { key: 'reserve', label: 'Mark as reserved', hidden: item.status !== 'ACTIVE', icon: <TagIcon width={16} height={16} aria-hidden="true" />, onSelect: () => setStatus(item, 'RESERVED') },
    { key: 'active', label: 'Mark as active', hidden: item.status === 'ACTIVE', icon: <UndoIcon width={16} height={16} aria-hidden="true" />, onSelect: () => setStatus(item, 'ACTIVE') },
    { key: 'd', divider: true },
    { key: 'delete', label: 'Delete', danger: true, icon: <TrashIcon width={16} height={16} aria-hidden="true" />, onSelect: () => { setDeleteError(''); setToDelete(item); } },
  ];

  const setView = (next) => {
    try { localStorage.setItem(VIEW_STORAGE_KEY, next); } catch { /* private mode */ }
    initialView.current = next;
    // Always write the param, including "list": leaving it out would let the
    // remembered preference win and make the toggle look broken.
    patch({ view: next });
  };

  const patch = (next) => {
    const merged = { ...Object.fromEntries(params), ...next };
    Object.keys(merged).forEach((k) => { if (!merged[k]) delete merged[k]; });
    setParams(merged, { replace: true });
  };

  const stats = [
    { key: 'active', label: 'Active', value: counts.ACTIVE, icon: <TagIcon width={15} height={15} aria-hidden="true" />, tone: 'brand' },
    { key: 'sold', label: 'Sold', value: counts.SOLD, icon: <CheckCircleIcon width={15} height={15} aria-hidden="true" />, tone: 'ok' },
    { key: 'value', label: 'Active value', value: formatPrice(totals.active_value), icon: <DollarIcon width={15} height={15} aria-hidden="true" />, tone: 'gold' },
    { key: 'views', label: 'Views', value: compact(totals.total_views), icon: <EyeIcon width={15} height={15} aria-hidden="true" />, tone: 'plain' },
  ];

  return (
    <div className="cc-ui-page mk-page ml-page">
      <header className="ml-head">
        <div className="ml-head-left">
          <h1>My listings</h1>
          <p>
            {loading ? 'Loading your shelf…' : items.length
              ? <><b>{counts.ACTIVE}</b> live · <b>{counts.SOLD}</b> sold · {counts.ALL} total</>
              : 'Manage everything you’re selling on campus.'}
          </p>
        </div>
        <div className="ml-head-actions">
          <Link to="/sell" className="cc-ui-btn ml-new"><PlusIcon width={15} height={15} aria-hidden="true" /><span>New listing</span></Link>
        </div>
      </header>

      {!loading && !error && items.length > 0 && (
        <div className="ml-stats" aria-label="Listing summary">
          {stats.map((s) => (
            <div key={s.key} className={`ml-stat tone-${s.tone}`}>
              <span className="ml-stat-ico" aria-hidden="true">{s.icon}</span>
              <span className="ml-stat-body">
                <b>{s.value}</b>
                <small>{s.label}</small>
              </span>
            </div>
          ))}
        </div>
      )}

      {!loading && !error && items.length > 0 && (
        <div className="ml-toolbar">
          <div className="ml-tabs" role="tablist" aria-label="Filter by status">
            {TABS.map(([key, label]) => (
              <button key={key} role="tab" type="button" aria-selected={tab === key} className="ml-tab"
                onClick={() => patch({ status: key === 'ALL' ? '' : key })}>
                {label}<span className="ml-tab-count">{counts[key]}</span>
              </button>
            ))}
          </div>

          <label className="ml-search">
            <SearchIcon width={14} height={14} aria-hidden="true" />
            <input
              ref={searchRef}
              type="search"
              value={search}
              placeholder="Search your listings"
              aria-label="Search your listings"
              onChange={(e) => { setSearch(e.target.value); patch({ q: e.target.value }); }}
            />
            {search && (
              <button type="button" aria-label="Clear search" onClick={() => { setSearch(''); patch({ q: '' }); searchRef.current?.focus(); }}>
                <XIcon width={13} height={13} aria-hidden="true" />
              </button>
            )}
          </label>

          <label className="ml-sort">
            <span className="cc-visually-hidden">Sort listings</span>
            <Select
              triggerClassName="cc-ui-select"
              wrapperClassName="ml-sort-select"
              aria-label="Sort listings"
              value={sort}
              options={SORTS.map(([value, label]) => ({ value, label }))}
              onChange={(event) => patch({ sort: event.target.value === 'recent' ? '' : event.target.value })}
            />
          </label>

          <div className="ml-viewswitch" role="group" aria-label="Layout">
            {VIEWS.map(([key, label]) => {
              const Icon = key === 'grid' ? GridIcon : ListIcon;
              return (
                <button
                  key={key} type="button" className="ml-viewbtn"
                  aria-pressed={view === key} title={`${label} layout`}
                  onClick={() => setView(key)}
                >
                  <Icon width={14} height={14} aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          <button type="button" className="ml-selectall" aria-pressed={allShownSelected}
            onClick={() => setSel(allShownSelected ? new Set() : new Set(shown.map((i) => i.id)))}>
            <span className={`ml-check${allShownSelected ? ' is-on' : ''}`} aria-hidden="true">{allShownSelected && <CheckIcon width={11} height={11} />}</span>
            {allShownSelected ? 'Clear' : 'Select'}
          </button>
        </div>
      )}

      <div className="ml-body">
      {loading ? (
        <div className="ml-skel-list" aria-busy="true" aria-label="Loading listings">
          {[0, 1, 2, 3].map((i) => <div key={i} className="ml-skel" />)}
        </div>
      ) : error ? (
        isUnauthorized(error)
          ? <LoginPrompt title="Your session has expired" />
          : <ErrorState error={error} onRetry={load} title="Couldn't load your listings" />
      ) : shown.length === 0 ? (
        <EmptyState
          title={items.length === 0 ? 'You haven’t listed anything yet' : query ? `No matches for “${query}”` : `No ${tab.toLowerCase()} listings`}
          action={items.length === 0 ? <Link to="/sell" className="cc-ui-btn">Create your first listing</Link> : undefined}
        >
          {items.length === 0 ? 'Turn your old books, gadgets and gear into cash.' : 'Try another tab or clear the search.'}
        </EmptyState>
      ) : view === 'grid' ? (
        <ul className="ml-cards">
          {shown.map((item) => {
            const stats = insight ? insight(item.id) : { views: 0, saves: 0, conversations: 0, days_listed: 0 };
            const isSel = sel.has(item.id);
            const busy = busyIds.has(item.id);
            return (
              <li key={item.id} className={`ml-card s-${item.status.toLowerCase()}${isSel ? ' is-selected' : ''}${busy ? ' is-busy' : ''}`}>
                <div className="ml-card-media">
                  <Link to={`/listings/${item.id}`} className="ml-card-img" tabIndex={-1} aria-hidden="true">
                    {item.primary_image_url && !broken.has(item.id)
                      ? <img src={mediaUrl(item.primary_image_url)} alt="" loading="lazy" onError={() => markBroken(item.id)} />
                      : <TagIcon width={22} height={22} />}
                  </Link>
                  <span className={`ml-badge s-${item.status.toLowerCase()} ml-card-badge`}>{STATUS_LABEL[item.status] || item.status}</span>
                  <button type="button" className={`ml-check ml-card-check${isSel ? ' is-on' : ''}`}
                    aria-pressed={isSel} aria-label={`${isSel ? 'Deselect' : 'Select'} ${item.title}`} onClick={() => toggle(item.id)}>
                    {isSel && <CheckIcon width={11} height={11} />}
                  </button>
                </div>

                <div className="ml-card-body">
                  <Link to={`/listings/${item.id}`} className="ml-card-title">{item.title}</Link>
                  <span className="ml-card-price">{formatPrice(item.price)}</span>
                  <div className="ml-card-stats" aria-label="Listing activity">
                    <span title={`${stats.views} views`}><EyeIcon width={12} height={12} aria-hidden="true" />{compact(stats.views)}</span>
                    <span title={`${stats.saves} saves`}><HeartIcon width={12} height={12} aria-hidden="true" />{compact(stats.saves)}</span>
                    <span title={`${stats.conversations} chats`}><MessageIcon width={12} height={12} aria-hidden="true" />{compact(stats.conversations)}</span>
                  </div>
                  <div className="ml-card-actions">
                    {item.status === 'SOLD' && (
                      <button type="button" className="ml-relist" disabled={busy} onClick={() => setStatus(item, 'ACTIVE')}>
                        <RepeatIcon width={12} height={12} aria-hidden="true" /><span>Relist</span>
                      </button>
                    )}
                    {item.status === 'ACTIVE' && (
                      <button type="button" className="ml-quick" disabled={busy} onClick={() => setStatus(item, 'SOLD')}>
                        <CheckCircleIcon width={12} height={12} aria-hidden="true" /><span>Mark sold</span>
                      </button>
                    )}
                    <ActionMenu label={`Actions for ${item.title}`} items={menuFor(item)} />
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <ul className="ml-list">
          {shown.map((item) => {
            const stats = insight ? insight(item.id) : { views: 0, saves: 0, conversations: 0, days_listed: 0 };
            const isSel = sel.has(item.id);
            const busy = busyIds.has(item.id);
            return (
              <li key={item.id} className={`ml-row s-${item.status.toLowerCase()}${isSel ? ' is-selected' : ''}${busy ? ' is-busy' : ''}`}>
                <button type="button" className={`ml-check ml-row-check${isSel ? ' is-on' : ''}`}
                  aria-pressed={isSel} aria-label={`${isSel ? 'Deselect' : 'Select'} ${item.title}`} onClick={() => toggle(item.id)}>
                  {isSel && <CheckIcon width={11} height={11} />}
                </button>

                <Link to={`/listings/${item.id}`} className="ml-thumb" tabIndex={-1} aria-hidden="true">
                  {item.primary_image_url && !broken.has(item.id)
                    ? <img src={mediaUrl(item.primary_image_url)} alt="" loading="lazy" onError={() => markBroken(item.id)} />
                    : <TagIcon width={18} height={18} />}
                </Link>

                <div className="ml-row-main">
                  <Link to={`/listings/${item.id}`} className="ml-row-title">{item.title}</Link>
                  <div className="ml-row-meta">
                    <Link to={`/listings/${item.id}`} className="ml-price">{formatPrice(item.price)}</Link>
                    <span className="ml-dot" />
                    <span className={`ml-badge s-${item.status.toLowerCase()}`}>{STATUS_LABEL[item.status] || item.status}</span>
                    <span className="ml-dot" />
                    <span className="ml-age">
                      {stats.days_listed > 0 ? `Listed ${stats.days_listed}d ago` : `Listed ${formatRelativeTime(item.created_at)}`}
                    </span>
                  </div>
                </div>

                <div className="ml-metrics" aria-label="Listing activity">
                  <span title={`${stats.views} views`}><EyeIcon width={13} height={13} aria-hidden="true" />{compact(stats.views)}</span>
                  <span title={`${stats.saves} saves`}><HeartIcon width={13} height={13} aria-hidden="true" />{compact(stats.saves)}</span>
                  <span title={`${stats.conversations} chats`}><MessageIcon width={13} height={13} aria-hidden="true" />{compact(stats.conversations)}</span>
                </div>

                <div className="ml-row-actions">
                  {item.status === 'SOLD' && (
                    <button type="button" className="ml-relist" disabled={busy} onClick={() => setStatus(item, 'ACTIVE')}>
                      <RepeatIcon width={13} height={13} aria-hidden="true" /><span>Relist</span>
                    </button>
                  )}
                  {item.status === 'ACTIVE' && (
                    <button type="button" className="ml-quick" disabled={busy} onClick={() => setStatus(item, 'SOLD')}>
                      <CheckCircleIcon width={13} height={13} aria-hidden="true" /><span>Mark sold</span>
                    </button>
                  )}
                  <ActionMenu label={`Actions for ${item.title}`} items={menuFor(item)} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
      </div>

      {sel.size > 0 && (
        <div className="ml-bulk" role="toolbar" aria-label="Bulk actions">
          <span className="ml-bulk-count">{sel.size} selected</span>
          <button type="button" onClick={() => bulkStatus('ACTIVE')}><UndoIcon width={13} height={13} aria-hidden="true" />Set active</button>
          <button type="button" onClick={() => bulkStatus('RESERVED')}><TagIcon width={13} height={13} aria-hidden="true" />Reserve</button>
          <button type="button" onClick={() => bulkStatus('SOLD')}><CheckCircleIcon width={13} height={13} aria-hidden="true" />Mark sold</button>
          <button type="button" className="ml-bulk-clear" onClick={() => setSel(new Set())} aria-label="Clear selection">
            <XIcon width={14} height={14} aria-hidden="true" />
          </button>
        </div>
      )}

      <ConfirmDialog open={!!toDelete} danger busy={deleting} error={deleteError} title="Delete this listing?"
        message={toDelete ? `“${toDelete.title}” will be removed from the marketplace. This can’t be undone.` : ''} confirmLabel="Delete"
        onConfirm={confirmDelete} onCancel={() => setToDelete(null)} />
    </div>
  );
}
