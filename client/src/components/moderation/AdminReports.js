import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Select from '../common/Select';
import { adminListReports, adminUpdateReport, downloadReportEvidence } from '../../services/reportService';
import { EmptyState, ErrorState, LoadMore } from '../marketplace/Feedback';
import { REPORT_STATUS_LABELS, REPORT_STATUS_TONE } from '../marketplace/constants';
import ConfirmDialog from '../marketplace/ConfirmDialog';
import { reasonLabel } from './MyReports';
import { formatRelativeTime } from '../../utils/formatters';
import { getErrorMessage } from '../../utils/apiError';

const LIMIT = 20;
const FILTERS = ['', 'PENDING', 'UNDER_REVIEW', 'RESOLVED', 'DISMISSED'];

export default function AdminReports() {
  const [filter, setFilter] = useState('PENDING');
  const [state, setState] = useState({ items: [], total: 0, loading: true, more: false, error: null });
  const [busyId, setBusyId] = useState(null);
  const [evidenceId, setEvidenceId] = useState(null);
  const [notice, setNotice] = useState({ type: '', text: '' });
  const [removing, setRemoving] = useState(null);

  const load = useCallback(async (append = false, offset = 0) => {
    setState((s) => ({ ...s, loading: !append, more: append, error: null }));
    try {
      const data = await adminListReports({ status: filter || undefined, limit: LIMIT, offset });
      setState((s) => ({ items: append ? [...s.items, ...data.items] : data.items, total: data.total, loading: false, more: false, error: null }));
    } catch (error) { setState((s) => ({ ...s, loading: false, more: false, error })); }
  }, [filter]);
  useEffect(() => { load(false, 0); }, [load]);

  const downloadEvidence = async (report) => {
    setEvidenceId(report.id);
    try {
      const blob = await downloadReportEvidence(report.id);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `safety-evidence-${report.id.slice(0, 8)}.jpg`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      setNotice({ type: 'error', text: getErrorMessage(error, 'Could not download private report evidence.') });
    } finally { setEvidenceId(null); }
  };

  const update = async (report, status, removeListing = false) => {
    setBusyId(report.id); setNotice({ type: '', text: '' });
    try {
      const updated = await adminUpdateReport(report.id, { status, remove_listing: removeListing });
      setState((s) => ({
        ...s,
        items: filter && updated.status !== filter ? s.items.filter((x) => x.id !== report.id) : s.items.map((x) => (x.id === report.id ? updated : x)),
        total: filter && updated.status !== filter ? Math.max(0, s.total - 1) : s.total,
      }));
      setNotice({ type: 'success', text: `Report marked ${REPORT_STATUS_LABELS[updated.status].toLowerCase()}${removeListing ? ' and listing removed' : ''}.` });
      setRemoving(null);
    } catch (err) { setNotice({ type: 'error', text: getErrorMessage(err) }); setRemoving(null); } finally { setBusyId(null); }
  };

  return (
    <section className="mk-admin" aria-labelledby="adm-h">
      <h2 id="adm-h" className="mk-h2">Moderation queue <span className="cc-ui-chip">Admin</span></h2>
      <div className="mk-chips" role="group" aria-label="Filter reports by status">
        {FILTERS.map((f) => <button key={f || 'all'} type="button" className="cc-ui-pill-btn" aria-pressed={filter === f} onClick={() => setFilter(f)}>{f ? REPORT_STATUS_LABELS[f] : 'All'}</button>)}
      </div>
      <div aria-live="polite">{notice.text && <div className={`cc-ui-alert ${notice.type}`} role={notice.type === 'error' ? 'alert' : 'status'}>{notice.text}</div>}</div>
      {state.loading ? <div className="cc-ui-skeleton" style={{ height: 160 }} role="status" aria-label="Loading reports" />
        : state.error ? <ErrorState error={state.error} onRetry={() => load(false, 0)} title="Couldn't load reports" />
        : state.items.length === 0 ? <EmptyState title="Queue is clear">No reports match this filter.</EmptyState> : (
          <>
            <div className="mk-table-wrap">
              <table className="mk-table">
                <caption className="mk-sr">Reports</caption>
                <thead><tr><th scope="col">Reason</th><th scope="col">Target</th><th scope="col">Reporter</th><th scope="col">Filed</th><th scope="col">Status</th><th scope="col">Actions</th></tr></thead>
                <tbody>
                  {state.items.map((r) => (
                    <tr key={r.id}>
                      <td><strong>{reasonLabel(r.reason)}</strong>{r.safety_category && <small className="cc-ui-hint">{r.safety_category.replaceAll('_', ' ')}</small>}{r.description && <p className="cc-ui-hint">{r.description}</p>}{r.has_evidence && <button type="button" className="cc-ui-btn ghost sm" disabled={evidenceId===r.id} onClick={()=>downloadEvidence(r)}>{evidenceId===r.id?'Downloading…':'Download screenshot'}</button>}</td>
                      <td>
                        {r.listing_id ? <Link to={`/listings/${r.listing_id}`}>{r.listing_title || 'Listing'}</Link> : '—'}
                        {r.listing_status && <small className="cc-ui-hint"> ({r.listing_status.toLowerCase()})</small>}
                        {r.reported_user_name && <p className="cc-ui-hint">Seller: <Link to={`/users/${r.reported_user_id}`}>{r.reported_user_name}</Link></p>}
                        {r.target_reference && <p className="cc-ui-hint">Reference: {r.target_reference}</p>}
                      </td>
                      <td>{r.reporter_name || '—'}</td>
                      <td>{formatRelativeTime(r.created_at)}</td>
                      <td><span className={`cc-ui-chip ${REPORT_STATUS_TONE[r.status]}`}>{REPORT_STATUS_LABELS[r.status]}</span></td>
                      <td>
                        <label className="mk-sr" htmlFor={`st-${r.id}`}>Change status for report {reasonLabel(r.reason)}</label>
                        <Select
                          id={`st-${r.id}`}
                          triggerClassName="cc-ui-select"
                          value={r.status}
                          options={FILTERS.filter(Boolean).map((status) => ({ value: status, label: REPORT_STATUS_LABELS[status] }))}
                          disabled={busyId === r.id}
                          onChange={(event) => update(r, event.target.value)}
                        />
                        {r.listing_id && r.listing_status && r.listing_status !== 'REMOVED' && (
                          <button type="button" className="cc-ui-btn danger sm" disabled={busyId === r.id} onClick={() => setRemoving(r)}>Remove listing</button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <LoadMore hasMore={state.items.length < state.total} loading={state.more} shown={state.items.length} total={state.total} onClick={() => load(true, state.items.length)} />
          </>
        )}
      <ConfirmDialog open={!!removing} danger busy={!!removing && busyId === removing.id} title="Remove this listing?"
        message="The listing is hidden from the marketplace and the report is marked resolved."
        confirmLabel="Remove & resolve" onConfirm={() => update(removing, 'RESOLVED', true)} onCancel={() => setRemoving(null)} />
    </section>
  );
}
