import { useMemo, useState } from 'react';
import { useToast } from '../../components/common/Toast';
import { unblockUser } from '../../services/chatService';
import { SettingsIcon, SettingsModal } from './settingsComponents';

function initials(name = '') { return name.trim().split(/\s+/).slice(0,2).map((part)=>part[0]?.toUpperCase()).join('') || 'S'; }
function formatDate(value) { if (!value) return 'Date unavailable'; const date = new Date(value); return Number.isNaN(date.getTime()) ? 'Date unavailable' : `Blocked ${date.toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'})}`; }

export default function BlockedUsersSection({ users, setUsers, loading, error, reload }) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const filtered = useMemo(()=>users.filter((u)=>`${u.full_name} ${u.username || ''}`.toLowerCase().includes(query.toLowerCase())),[users,query]);
  const confirmUnblock = async () => {
    if (!selected) return;
    setBusy(true);
    try { await unblockUser(selected.id); setUsers((list)=>list.filter((u)=>u.id !== selected.id)); toast.success(`${selected.full_name} has been unblocked.`); setSelected(null); }
    catch { toast.error('Could not unblock this student. Please try again.'); }
    finally { setBusy(false); }
  };

  return <section className="settings-panel" aria-labelledby="settings-blocked-title">
    <header className="settings-panel-head"><div><h2 id="settings-blocked-title">Blocked users</h2><p>Blocked students cannot view your active listings or send you messages.</p></div>{users.length > 0 && <span className="settings-count">{users.length} {users.length === 1 ? 'student' : 'students'}</span>}</header>
    {loading ? <div className="settings-panel-skeleton" aria-label="Loading blocked users"><div className="settings-skeleton-line" style={{width:'45%'}}/><div className="settings-skeleton-line" style={{marginTop:35}}/></div> : error ? <div className="settings-load-error" role="alert">We couldn’t load blocked users. <button type="button" className="settings-inline-link" onClick={reload}>Try again</button></div> : users.length === 0 ? <div className="settings-empty"><div className="settings-empty-icon"><SettingsIcon name="shieldcheck" size={26}/></div><h3>No blocked users</h3><p>Anyone you block from chat or their profile will appear here.</p></div> : <div className="settings-body" style={{paddingTop:12}}>
      <div className="settings-blocked-search"><SettingsIcon name="search" size={15}/><input type="search" aria-label="Search blocked users" placeholder="Search blocked students" value={query} onChange={(e)=>setQuery(e.target.value)}/></div>
      {filtered.length === 0 ? <p className="settings-helper" style={{padding:'18px 0'}}>No blocked students match “{query}”.</p> : filtered.map((user)=><div className="settings-row" key={user.id}><div className="settings-person"><span className="settings-avatar">{initials(user.full_name)}</span><div><div className="settings-person-name">{user.full_name}</div><div className="settings-person-detail">@{user.username || 'student'} · {formatDate(user.blocked_at)}</div></div></div><button type="button" className="settings-button" onClick={()=>setSelected(user)}>Unblock</button></div>)}
    </div>}
    {selected && <SettingsModal title={`Unblock ${selected.full_name}?`} description="They may be able to see your active listings and message you again." onClose={()=>!busy && setSelected(null)}><div className="settings-modal-actions"><button type="button" className="settings-button" disabled={busy} onClick={()=>setSelected(null)}>Cancel</button><button type="button" className="settings-button primary" disabled={busy} onClick={confirmUnblock}>{busy?'Unblocking…':'Unblock student'}</button></div></SettingsModal>}
  </section>;
}
