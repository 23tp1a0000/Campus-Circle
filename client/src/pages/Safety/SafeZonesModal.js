import { useMemo, useRef, useState } from 'react';
import useDialogFocus from '../../components/common/useDialogFocus';
import { SAFE_ZONES } from './safetyData';

export default function SafeZonesModal({open,campusName,onClose}) {
  const ref=useRef(null);
  const [query,setQuery]=useState('');
  useDialogFocus(open,ref,onClose,'input,button');
  const zones=useMemo(()=>SAFE_ZONES.filter((spot)=>`${spot.name} ${spot.type} ${spot.hours}`.toLowerCase().includes(query.trim().toLowerCase())),[query]);
  if(!open)return null;
  return <div className="safety-overlay" role="presentation" onMouseDown={(e)=>{if(e.target===e.currentTarget)onClose();}}>
    <section ref={ref} className="safety-dialog safety-zones-dialog" role="dialog" aria-modal="true" aria-labelledby="safe-zones-title">
      <header className="safety-dialog-head"><div><span className="safety-kicker">Public, visible, well-travelled</span><h2 id="safe-zones-title">Safe meetup zones</h2><p>Suggested public locations near <strong>{campusName || 'your campus'}</strong>. Confirm current access and hours before you go.</p></div><button type="button" className="safety-icon-btn" aria-label="Close safe zones" onClick={onClose}>×</button></header>
      <div className="safety-zones-search"><label htmlFor="safe-zone-search">Filter locations</label><input id="safe-zone-search" value={query} onChange={(e)=>setQuery(e.target.value)} placeholder="Search a spot" type="search"/></div>
      <ul className="safety-zone-list">{zones.map((zone)=><li key={zone.name} className="safety-zone-item"><span className="safety-zone-marker" aria-hidden="true">⌖</span><div className="safety-zone-main"><strong>{zone.name}</strong><small>{zone.type}</small><div className="safety-zone-facts"><span>◉ {zone.lighting}</span><span>◷ {zone.cctv}</span><span>◷ {zone.hours}</span></div></div></li>)}</ul>
      {zones.length===0&&<p className="safety-no-zones">No locations match that search. Try another campus spot.</p>}
      <footer className="safety-zones-foot">These are suggested meetup areas, not live availability data. Stay aware of your surroundings and leave if a location feels unsafe.</footer>
    </section>
  </div>;
}
