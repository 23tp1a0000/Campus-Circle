export default function ProfileSkeleton() {
  return (
    <div className="cc-pf" aria-busy="true" aria-live="polite">
      <div className="cc-ui-skeleton" style={{ height: 320, borderRadius: 24 }} />
      <div className="cc-pf-grid">
        <div className="cc-ui-skeleton" style={{ height: 320 }} />
        <div className="cc-ui-skeleton" style={{ height: 320 }} />
      </div>
      <span className="cc-visually-hidden">Loading your profile…</span>
    </div>
  );
}
