import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { mediaUrl } from '../../utils/media';
import { ImageIcon, ChevronLeftIcon, ChevronRightIcon, XIcon } from '../../components/icons';

/*
  PDP gallery.

  Three interactions layered on one image set:
    • pointer-tracked zoom  — hovering the main image magnifies around the
      cursor, which is what "look at the material" actually means.
    • keyboard + button nav — arrows, Home/End, and a thumbnail rail.
    • lightbox              — full-screen sheet with its own nav and zoom.

  The main image crossfades between photos instead of snapping, using a keyed
  element so the browser restarts the animation on every change.
*/
export default function PdpGallery({ images = [], alt = 'Item', status = 'ACTIVE' }) {
  const [index, setIndex] = useState(0);
  const [lightbox, setLightbox] = useState(false);
  const [zoom, setZoom] = useState({ on: false, x: 50, y: 50 });
  const stageRef = useRef(null);

  const count = images.length;
  const current = Math.min(index, Math.max(count - 1, 0));
  const go = useCallback((i) => setIndex((i + count) % count), [count]);

  const onKey = (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(current + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(current - 1); }
    if (e.key === 'Home') { e.preventDefault(); setIndex(0); }
    if (e.key === 'End') { e.preventDefault(); setIndex(count - 1); }
  };

  // Lightbox owns Escape + arrow keys while it is open.
  useEffect(() => {
    if (!lightbox) return undefined;
    const onDown = (e) => {
      if (e.key === 'Escape') setLightbox(false);
      if (e.key === 'ArrowRight') { setIndex((i) => (i + 1) % count); }
      if (e.key === 'ArrowLeft') { setIndex((i) => (i - 1 + count) % count); }
    };
    document.addEventListener('keydown', onDown);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onDown);
      document.body.style.overflow = prev;
    };
  }, [lightbox, count]);

  const onMove = (e) => {
    const box = stageRef.current?.getBoundingClientRect();
    if (!box) return;
    const x = ((e.clientX - box.left) / box.width) * 100;
    const y = ((e.clientY - box.top) / box.height) * 100;
    setZoom({ on: true, x, y });
  };

  if (!count) {
    return (
      <div className="pdp-gallery">
        <div className="pdp-stage pdp-stage-empty" role="img" aria-label="No photos provided">
          <ImageIcon width={34} height={34} aria-hidden="true" />
          <p>No photos provided</p>
        </div>
      </div>
    );
  }

  const shot = images[current];

  return (
    <div className="pdp-gallery">
      <div
        className="pdp-stage"
        ref={stageRef}
        role="group"
        aria-roledescription="carousel"
        aria-label={`Photos of ${alt}`}
        tabIndex={0}
        onKeyDown={onKey}
        onMouseMove={onMove}
        onMouseLeave={() => setZoom((z) => ({ ...z, on: false }))}
        onClick={() => setLightbox(true)}
      >
        <img
          key={shot.id}
          src={mediaUrl(shot.url)}
          alt={`${alt} — photo ${current + 1} of ${count}`}
          className={`pdp-shot${zoom.on ? ' is-zoomed' : ''}`}
          style={zoom.on ? { transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined}
        />

        {status !== 'ACTIVE' && (
          <span className={`pdp-stage-badge ${status.toLowerCase()}`}>
            {status === 'SOLD' ? 'Sold' : 'Reserved'}
          </span>
        )}

        <span className="pdp-zoom-hint" aria-hidden="true">Click to expand</span>

        {count > 1 && (
          <>
            <button
              type="button"
              className="pdp-nav left"
              onClick={(e) => { e.stopPropagation(); go(current - 1); }}
              aria-label="Previous photo"
            >
              <ChevronLeftIcon width={18} height={18} aria-hidden="true" />
            </button>
            <button
              type="button"
              className="pdp-nav right"
              onClick={(e) => { e.stopPropagation(); go(current + 1); }}
              aria-label="Next photo"
            >
              <ChevronRightIcon width={18} height={18} aria-hidden="true" />
            </button>
            <span className="pdp-count" aria-live="polite">{current + 1} / {count}</span>
          </>
        )}
      </div>

      {count > 1 && (
        <div className="pdp-thumbs" role="tablist" aria-label="Choose photo">
          {images.map((img, i) => (
            <button
              key={img.id}
              type="button"
              role="tab"
              aria-selected={i === current}
              aria-label={`Show photo ${i + 1}`}
              tabIndex={i === current ? 0 : -1}
              className={`pdp-thumb${i === current ? ' is-active' : ''}`}
              onClick={() => setIndex(i)}
            >
              <img src={mediaUrl(img.url)} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      )}

      {lightbox && createPortal(
        <div
          className="pdp-lb"
          role="dialog"
          aria-modal="true"
          aria-label={`${alt} — enlarged photo`}
          onClick={(e) => { if (e.target === e.currentTarget) setLightbox(false); }}
        >
          <button type="button" className="pdp-lb-close" onClick={() => setLightbox(false)} aria-label="Close">
            <XIcon width={20} height={20} aria-hidden="true" />
          </button>
          <img key={`lb-${shot.id}`} src={mediaUrl(shot.url)} alt={`${alt} — photo ${current + 1} of ${count}`} />
          {count > 1 && (
            <>
              <button type="button" className="pdp-lb-nav left" onClick={() => go(current - 1)} aria-label="Previous photo">
                <ChevronLeftIcon width={22} height={22} aria-hidden="true" />
              </button>
              <button type="button" className="pdp-lb-nav right" onClick={() => go(current + 1)} aria-label="Next photo">
                <ChevronRightIcon width={22} height={22} aria-hidden="true" />
              </button>
              <div className="pdp-lb-thumbs">
                {images.map((img, i) => (
                  <button
                    key={`lb-${img.id}`}
                    type="button"
                    className={i === current ? 'is-active' : ''}
                    onClick={() => setIndex(i)}
                    aria-label={`Show photo ${i + 1}`}
                  >
                    <img src={mediaUrl(img.url)} alt="" />
                  </button>
                ))}
              </div>
            </>
          )}
        </div>,
        document.body
      )}
    </div>
  );
}
