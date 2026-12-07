import { useCallback, useEffect, useRef, useState } from 'react';
import { ALLOWED_IMAGE_TYPES, MAX_IMAGE_MB } from './constants';
import { formatFileSize } from '../../utils/formatters';

let seq = 0;
const uid = () => `f${Date.now().toString(36)}${seq++}`;

// Controlled uploader. `items` = [{ id, file, url }]; first item is the cover/primary photo.
export default function ImageUploader({ items, onChange, max = 6, disabled = false, maxMB = MAX_IMAGE_MB, label = 'Photos' }) {
  const inputRef = useRef(null);
  const cameraRef = useRef(null);
  const [drag, setDrag] = useState(false);
  const [problems, setProblems] = useState([]);
  const itemsRef = useRef(items);
  itemsRef.current = items;

  // Release object URLs on unmount.
  useEffect(() => () => itemsRef.current.forEach((i) => URL.revokeObjectURL(i.url)), []);

  const addFiles = useCallback((fileList) => {
    const files = [...fileList];
    const next = [...itemsRef.current];
    const errs = [];
    for (const file of files) {
      if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
        errs.push(`${file.name}: only JPG, PNG or WebP images are allowed.`);
      } else if (file.size > maxMB * 1024 * 1024) {
        errs.push(`${file.name}: ${formatFileSize(file.size)} is over the ${maxMB} MB limit.`);
      } else if (next.length >= max) {
        errs.push(`${file.name}: you can add up to ${max} photos.`);
      } else if (next.some((i) => i.file.name === file.name && i.file.size === file.size && i.file.lastModified === file.lastModified)) {
        errs.push(`${file.name}: already added.`);
      } else {
        next.push({ id: uid(), file, url: URL.createObjectURL(file) });
      }
    }
    setProblems(errs);
    if (next.length !== itemsRef.current.length) onChange(next);
  }, [max, maxMB, onChange]);

  const remove = (id) => {
    const target = items.find((i) => i.id === id);
    if (target) URL.revokeObjectURL(target.url);
    setProblems([]);
    onChange(items.filter((i) => i.id !== id));
  };
  const makeCover = (id) => {
    const target = items.find((i) => i.id === id);
    onChange([target, ...items.filter((i) => i.id !== id)]);
  };
  const move = (idx, dir) => {
    const next = [...items];
    const j = idx + dir;
    if (j < 0 || j >= next.length) return;
    [next[idx], next[j]] = [next[j], next[idx]];
    onChange(next);
  };

  const full = items.length >= max;
  return (
    <div className="mk-uploader">
      <span className="cc-ui-label" id="mk-up-label">{label} <span className="cc-ui-hint">({items.length}/{max})</span></span>
      <div
        className={`mk-drop${drag ? ' is-drag' : ''}${disabled || full ? ' is-disabled' : ''}`}
        onDragOver={(e) => { e.preventDefault(); if (!disabled && !full) setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); if (!disabled && !full) addFiles(e.dataTransfer.files); }}
      >
        <input
          ref={inputRef} id="mk-file-input" type="file" accept={ALLOWED_IMAGE_TYPES.join(',')} multiple
          className="mk-sr" aria-labelledby="mk-up-label" disabled={disabled || full}
          onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }}
        />
        <input
          ref={cameraRef} type="file" accept={ALLOWED_IMAGE_TYPES.join(',')} capture="environment"
          className="mk-sr" aria-label={`Take ${label.toLowerCase()} with camera`} disabled={disabled || full}
          onChange={(e) => { addFiles(e.target.files); e.target.value = ''; }}
        />
        <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 16.5A4.5 4.5 0 0 1 6 8a6 6 0 0 1 11.6 1.5A4 4 0 0 1 17 17.5" /><path d="m12 12-3 3m3-3 3 3m-3-3v8" /></svg>
        <p>{full ? 'Photo limit reached' : 'Drag photos here, or'}</p>
        {!full && (
          <div className="mk-row mk-upload-actions">
            <button type="button" className="cc-ui-btn ghost sm" disabled={disabled} onClick={() => inputRef.current?.click()}>Choose files</button>
            <button type="button" className="cc-ui-btn ghost sm" disabled={disabled} onClick={() => cameraRef.current?.click()}>Take photo</button>
          </div>
        )}
        <p className="cc-ui-hint">JPG, PNG or WebP · up to {maxMB} MB each · first photo is the cover</p>
      </div>
      <div aria-live="polite">
        {problems.length > 0 && (
          <ul className="mk-problems">{problems.map((p) => <li key={p} className="cc-ui-error">{p}</li>)}</ul>
        )}
      </div>
      {items.length > 0 && (
        <ul className="mk-previews">
          {items.map((it, idx) => (
            <li key={it.id} className="mk-preview">
              <img src={it.url} alt={`Preview of ${it.file.name}`} />
              {idx === 0 && <span className="mk-cover-tag">Cover</span>}
              <div className="mk-preview-actions">
                {idx !== 0 && <button type="button" disabled={disabled} onClick={() => makeCover(it.id)} aria-label={`Make ${it.file.name} the cover photo`}>Set cover</button>}
                {idx > 0 && <button type="button" disabled={disabled} onClick={() => move(idx, -1)} aria-label={`Move ${it.file.name} earlier`}>◀</button>}
                {idx < items.length - 1 && <button type="button" disabled={disabled} onClick={() => move(idx, 1)} aria-label={`Move ${it.file.name} later`}>▶</button>}
                <button type="button" disabled={disabled} className="danger" onClick={() => remove(it.id)} aria-label={`Remove ${it.file.name}`}>✕</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
