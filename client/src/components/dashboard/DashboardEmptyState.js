export default function DashboardEmptyState({ icon, title, action }) {
  return (
    <div className="cc-db-empty">
      {icon && <span className="cc-db-empty-icon">{icon}</span>}
      <p>{title}</p>
      {action}
    </div>
  );
}
