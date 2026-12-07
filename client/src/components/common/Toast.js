import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangleIcon, CheckCircleIcon, InfoIcon, XIcon } from '../icons';
import './common.css';

const ToastContext = createContext({
  show: () => 0, success: () => 0, error: () => 0, info: () => 0, dismiss: () => {},
});

const ICONS = { success: CheckCircleIcon, error: AlertTriangleIcon, info: InfoIcon };
const DEFAULT_MS = { success: 3800, info: 4200, error: 6500 };

// Lightweight app-wide toasts. `const toast = useToast(); toast.success('Saved')`.
// Errors stay a little longer; an optional { action: { label, onClick } } adds a button (e.g. Undo).
export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const seq = useRef(0);
  const timers = useRef(new Map());

  const dismiss = useCallback((id) => {
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    setItems((cur) => cur.filter((t) => t.id !== id));
  }, []);

  const show = useCallback((type, message, options = {}) => {
    if (!message) return 0;
    const id = ++seq.current;
    setItems((cur) => [...cur.filter((t) => !(t.message === message && t.type === type)).slice(-3), { id, type, message, action: options.action }]);
    timers.current.set(id, setTimeout(() => dismiss(id), options.duration ?? DEFAULT_MS[type] ?? 4000));
    return id;
  }, [dismiss]);

  useEffect(() => {
    const map = timers.current;
    return () => { map.forEach((t) => clearTimeout(t)); map.clear(); };
  }, []);

  const api = useMemo(() => ({
    show,
    dismiss,
    success: (m, o) => show('success', m, o),
    error: (m, o) => show('error', m, o),
    info: (m, o) => show('info', m, o),
  }), [show, dismiss]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      {typeof document !== 'undefined' && createPortal(
        <div className="cc-toasts" role="region" aria-label="Notifications">
          {items.map((t) => {
            const Icon = ICONS[t.type] || InfoIcon;
            return (
              <div key={t.id} className={`cc-toast is-${t.type}`} role={t.type === 'error' ? 'alert' : 'status'}>
                <Icon width={20} height={20} aria-hidden="true" />
                <span className="cc-toast-msg">{t.message}</span>
                {t.action && (
                  <button type="button" className="cc-toast-action" onClick={() => { t.action.onClick?.(); dismiss(t.id); }}>{t.action.label}</button>
                )}
                <button type="button" className="cc-toast-x" aria-label="Dismiss notification" onClick={() => dismiss(t.id)}><XIcon width={16} height={16} aria-hidden="true" /></button>
              </div>
            );
          })}
        </div>,
        document.body,
      )}
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
