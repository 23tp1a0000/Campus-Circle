import { AlertTriangleIcon, CheckCircleIcon, InfoIcon } from '../icons';

const ICONS = { error: AlertTriangleIcon, success: CheckCircleIcon, info: InfoIcon };

export default function AuthAlert({ type = 'error', children }) {
  if (!children) return null;
  const Icon = ICONS[type] || InfoIcon;
  return (
    <div className={`cc-alert cc-alert-${type}`} role={type === 'error' ? 'alert' : 'status'}>
      <Icon />
      <span>{children}</span>
    </div>
  );
}
