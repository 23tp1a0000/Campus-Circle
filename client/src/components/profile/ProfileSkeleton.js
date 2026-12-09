/**
 * Skeleton with the exact dimensions of the real cards, so the swap is silent
 * (no layout shift when the profile and summary land).
 */
export default function ProfileSkeleton() {
  return (
    <div className="cc-pg-skel" aria-busy="true" aria-live="polite">
      <div className="cc-pg-skel-hero">
        <div className="cc-ui-skeleton cc-pg-skel-cover" />
        <div className="cc-pg-skel-hero-row">
          <div className="cc-ui-skeleton cc-pg-skel-avatar" />
          <div className="cc-pg-skel-hero-text">
            <div className="cc-ui-skeleton" style={{ height: 24, width: 210 }} />
            <div className="cc-ui-skeleton" style={{ height: 13, width: 320 }} />
            <div className="cc-ui-skeleton" style={{ height: 13, width: 260 }} />
          </div>
        </div>
        <div className="cc-pg-skel-kpis">
          {[0, 1, 2, 3].map((i) => <div className="cc-ui-skeleton" key={i} style={{ height: 52 }} />)}
        </div>
      </div>

      <div className="cc-ui-skeleton cc-pg-skel-bar" />

      <div className="cc-pg-grid">
        <div className="cc-pg-col-main">
          <div className="cc-ui-skeleton cc-pg-skel-card" />
        </div>
        <div className="cc-pg-col-side">
          <div className="cc-ui-skeleton cc-pg-skel-card" />
          <div className="cc-ui-skeleton cc-pg-skel-card" style={{ height: 300 }} />
        </div>
      </div>

      <span className="mk-sr">Loading your profile…</span>
    </div>
  );
}
