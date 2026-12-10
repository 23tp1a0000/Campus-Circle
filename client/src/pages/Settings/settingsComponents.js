import { useEffect, useRef } from 'react';
import { CheckCircleIcon, XIcon } from '../../components/icons';
import useDialogFocus from '../../components/common/useDialogFocus';

export function SettingsIcon({ name, size = 18 }) {
  const paths = {
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></>,
    user: <><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></>,
    block: <><circle cx="12" cy="12" r="9"/><path d="m5.6 5.6 12.8 12.8"/></>,
    shield: <><path d="M12 3 20 6v6c0 5-3.4 8-8 9-4.6-1-8-4-8-9V6l8-3Z"/><path d="m8.5 12 2.2 2.2 4.8-5"/></>,
    copy: <><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/></>,
    mail: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></>,
    safety: <><path d="M12 3 20 6v6c0 5-3.4 8-8 9-4.6-1-8-4-8-9V6l8-3Z"/><path d="M12 8v4m0 4h.01"/></>,
    privacy: <><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 4v3"/></>,
    flag: <><path d="M5 21V4m0 0h14l-3 4 3 4H5"/></>,
    chevron: <path d="m9 18 6-6-6-6"/>,
    search: <><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/></>,
    arrow: <><path d="M5 12h14m-6-6 6 6-6 6"/></>,
    check: <path d="m5 12 4 4L19 6"/>,
    shieldcheck: <><path d="M12 3 20 6v6c0 5-3.4 8-8 9-4.6-1-8-4-8-9V6l8-3Z"/><path d="m8.5 12 2.2 2.2 4.8-5"/></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name] || paths.shield}</svg>;
}

export function SettingsModal({ title, description, children, onClose, actions, size = 'default', initialFocus = 'button, input, select, textarea' }) {
  const ref = useRef(null);
  useDialogFocus(true, ref, onClose, initialFocus);
  useEffect(() => {
    const onClick = (event) => { if (event.target === event.currentTarget) onClose(); };
    const node = ref.current?.parentElement;
    node?.addEventListener('click', onClick);
    return () => node?.removeEventListener('click', onClick);
  }, [onClose]);
  return (
    <div className="settings-modal-backdrop" role="presentation">
      <section ref={ref} className={`settings-modal${size === 'large' ? ' is-large' : ''}`} role="dialog" aria-modal="true" aria-labelledby="settings-modal-title">
        <header className="settings-modal-head"><div><h2 id="settings-modal-title">{title}</h2>{description && <p>{description}</p>}</div><button type="button" className="settings-modal-close" aria-label="Close dialog" onClick={onClose}><XIcon width={16} height={16}/></button></header>
        <div className="settings-modal-content">{children}{actions && <div className="settings-modal-actions">{actions}</div>}</div>
      </section>
    </div>
  );
}

export function StatusBadge({ children, tone = 'verified', className = '' }) { return <span className={`settings-${tone} ${className}`.trim()}>{tone === 'verified' && <CheckCircleIcon width={13} height={13}/ >}{children}</span>; }
export function LoadingPanel() { return <div className="settings-panel settings-panel-skeleton" aria-label="Loading settings"><div className="settings-skeleton-line" style={{width:'34%',height:20}}/><div className="settings-skeleton-line" style={{width:'66%'}}/>{[1,2,3,4].map((n)=><div className="settings-skeleton-line" key={n} style={{width:`${n%2?90:76}%`,marginTop:30}} />)}</div>; }
