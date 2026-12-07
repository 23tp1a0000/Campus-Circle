export default function DashboardSkeleton() {
  return (
    <div className="cc-db" aria-busy="true" aria-label="Loading your dashboard">
      <div className="cc-ui-skeleton" style={{ height: 230, borderRadius: 24 }} />
      <div className="cc-db-skeleton-main">
        <div className="cc-ui-skeleton" style={{ height: 112 }} />
        <div className="cc-ui-skeleton" style={{ height: 280 }} />
        <div className="cc-ui-skeleton" style={{ height: 100 }} />
      </div>
      <div className="cc-db-skeleton-rail">
        <div className="cc-ui-skeleton" style={{ height: 108 }} />
        <div className="cc-ui-skeleton" style={{ height: 190 }} />
        <div className="cc-ui-skeleton" style={{ height: 150 }} />
      </div>
    </div>
  );
}
