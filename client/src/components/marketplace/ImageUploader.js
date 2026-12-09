import { useCallback, useEffect, useRef, useState } from 'react';
import { ALLOWED_IMAGE_TYPES, MAX_IMAGE_MB } from './constants';
import { formatFileSize } from '../../utils/formatters';
import CameraCapture from './CameraCapture';
import { CameraIcon, FolderIcon, ImageIcon, StarIcon, TrashIcon, ChevronLeftIcon, ChevronRightIcon, AlertTriangleIcon } from '../icons';

let seq = 0;
const uid = () => `f${Date.now().toString(36)}${seq++}`;

/*
  Controlled photo uploader for the sell / edit forms.

  Three ways in, all pointing at the same validation path:
    • drag and drop      — files dragged onto the panel
    • browse your device — <input type="file" multiple> (any folder)
    • take a photo       — the CameraCapture sheet (getUserMedia, with the
                           native capture input as a fallback)

  `items` = [{ id, file, url }]; index 0 is the cover and is what the buyer sees
  first in the marketplace.
*/
export default function ImageUploader({
  items,
  onChange,
  max = 6,
  disabled = false,
  maxMB = MAX_IMAGE_MB,
  label = 'Photos',
}) {
  const inputRef = useRef(null);
  const [drag, setDrag] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [problems, setProblems] = useState([]);
  const itemsRef = useRef(items);
  itemsRef.current = items;

  // Release object URLs on unmount.
  useEffect(() => () => itemsRef.current.forEach((i) => URL.revokeObjectURL(i.url)), []);

  const addFiles = useCallback(
    (fileList) => {
      const files = [...fileList];
      const next = [...itemsRef.current];
      const errs = [];
      for (const file of files) {
        if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
          errs.push(`${file.name || 'That file'} — only JPG, PNG or WebP images.`);
        } else if (file.size > maxMB * 1024 * 1024) {
          errs.push(`${file.name} — ${formatFileSize(file.size)} is over the ${maxMB} MB limit.`);
        } else if (next.length >= max) {
          errs.push(`${file.name} — you can add up to ${max} photos.`);
        } else if (
          next.some(
            (i) => i.file.name === file.name && i.file.size === file.size && i.file.lastModified === file.lastModified
          )
        ) {
          errs.push(`${file.name} — already added.`);
        } else {
          next.push({ id: uid(), file, url: URL.createObjectURL(file) });
        }
      }
      setProblems(errs);
      if (next.length !== itemsRef.current.length) onChange(next);
    },
    [max, maxMB, onChange]
  );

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
  const remaining = Math.max(0, max - items.length);

  return (
    <div className="cc-up">
      <div className="cc-up-head">
        <div>
          <h2 className="cc-up-title">
            {label}
            <span className="cc-up-count">{items.length}/{max}</span>
          </h2>
          <p className="cc-up-sub">First photo is the cover buyers see.</p>
        </div>
        {items.length > 0 && !disabled && (
          <button
            type="button"
            className="cc-up-clear"
            onClick={() => {
              items.forEach((i) => URL.revokeObjectURL(i.url));
              setProblems([]);
              onChange([]);
            }}
          >
            Remove all
          </button>
        )}
      </div>

      <div
        className={`cc-up-grid${drag ? ' is-drag' : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled && !full) setDrag(true);
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDrag(false);
          if (!disabled && !full) addFiles(e.dataTransfer.files);
        }}
      >
        {items.map((it, idx) => (
          <figure className={`cc-up-tile${idx === 0 ? ' is-cover' : ''}`} key={it.id}>
            <img src={it.url} alt={`Photo ${idx + 1} of ${it.file.name}`} />
            {idx === 0 && (
              <span className="cc-up-tag">
                <StarIcon width={11} height={11} aria-hidden="true" /> Cover
              </span>
            )}
            <figcaption className="cc-up-actions">
              {idx !== 0 && (
                <button type="button" disabled={disabled} onClick={() => makeCover(it.id)} title="Use as cover" aria-label={`Use ${it.file.name} as the cover photo`}>
                  <StarIcon width={13} height={13} aria-hidden="true" />
                </button>
              )}
              {idx > 0 && (
                <button type="button" disabled={disabled} onClick={() => move(idx, -1)} title="Move earlier" aria-label={`Move ${it.file.name} earlier`}>
                  <ChevronLeftIcon width={13} height={13} aria-hidden="true" />
                </button>
              )}
              {idx < items.length - 1 && (
                <button type="button" disabled={disabled} onClick={() => move(idx, 1)} title="Move later" aria-label={`Move ${it.file.name} later`}>
                  <ChevronRightIcon width={13} height={13} aria-hidden="true" />
                </button>
              )}
              <button type="button" disabled={disabled} className="danger" onClick={() => remove(it.id)} title="Remove" aria-label={`Remove ${it.file.name}`}>
                <TrashIcon width={13} height={13} aria-hidden="true" />
              </button>
            </figcaption>
            <span className="cc-up-sr">{formatFileSize(it.file.size)}</span>
          </figure>
        ))}

        {/* Empty slots show the shape of the gallery instead of one grey box. */}
        {Array.from({ length: Math.max(0, max - items.length) }).map((_, i) => (
          <span className="cc-up-tile cc-up-empty" key={`empty-${i}`} aria-hidden="true">
            <ImageIcon width={18} height={18} />
          </span>
        ))}
      </div>

      {full ? (
        <p className="cc-up-full">All {max} photos added — remove one to swap it.</p>
      ) : (
        <div className="cc-up-cta">
          <button type="button" className="cc-up-cta-btn" disabled={disabled} onClick={() => inputRef.current?.click()}>
            <FolderIcon width={16} height={16} aria-hidden="true" />
            Choose from device
          </button>
          <button type="button" className="cc-up-cta-btn is-brand" disabled={disabled} onClick={() => setCameraOpen(true)}>
            <CameraIcon width={16} height={16} aria-hidden="true" />
            Take photo
          </button>
        </div>
      )}
      {drag && <p className="cc-up-drop-hint">Drop to add · {remaining} left</p>}

      <p className="cc-up-hint">JPG, PNG or WebP · up to {maxMB} MB each · {max} photos max</p>

      <div aria-live="polite">
        {problems.length > 0 && (
          <ul className="cc-up-problems">
            {problems.map((p) => (
              <li key={p}>
                <AlertTriangleIcon width={13} height={13} aria-hidden="true" />
                {p}
              </li>
            ))}
          </ul>
        )}
      </div>

      <input
        ref={inputRef}
        id="cc-file-input"
        type="file"
        accept={ALLOWED_IMAGE_TYPES.join(',')}
        multiple
        className="cc-sr-only"
        aria-label={`Choose ${label.toLowerCase()} from your device`}
        disabled={disabled || full}
        onChange={(e) => {
          addFiles(e.target.files);
          e.target.value = '';
        }}
      />

      <CameraCapture
        open={cameraOpen}
        disabled={disabled}
        remaining={remaining}
        onClose={() => setCameraOpen(false)}
        onCapture={(files) => addFiles(files)}
      />
    </div>
  );
}
