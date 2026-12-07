import { useState } from 'react';
import { mediaUrl } from '../../utils/media';

const Chevron = ({ dir }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={dir === 'left' ? 'm15 18-6-6 6-6' : 'm9 18 6-6-6-6'} />
  </svg>
);

export default function ImageGallery({ images = [], alt }) {
  const [index, setIndex] = useState(0);
  const count = images.length;
  const current = Math.min(index, Math.max(count - 1, 0));

  if (!count) {
    return <div className="mk-gallery-empty" role="img" aria-label="No photos provided">No photos provided</div>;
  }
  const go = (i) => setIndex((i + count) % count);
  const onKey = (e) => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(current + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(current - 1); }
    if (e.key === 'Home') { e.preventDefault(); go(0); }
    if (e.key === 'End') { e.preventDefault(); go(count - 1); }
  };
  return (
    <div className="mk-gallery" role="group" aria-roledescription="carousel" aria-label={`Photos of ${alt}`} onKeyDown={onKey}>
      <div className="mk-gallery-main">
        <img key={images[current].id} src={mediaUrl(images[current].url)} alt={`${alt} — photo ${current + 1} of ${count}`} />
        {count > 1 && (
          <>
            <button type="button" className="mk-gallery-nav left" onClick={() => go(current - 1)} aria-label="Previous photo"><Chevron dir="left" /></button>
            <button type="button" className="mk-gallery-nav right" onClick={() => go(current + 1)} aria-label="Next photo"><Chevron dir="right" /></button>
            <span className="mk-gallery-count" aria-live="polite">{current + 1} / {count}</span>
          </>
        )}
      </div>
      {count > 1 && (
        <div className="mk-thumbs" role="tablist" aria-label="Choose photo">
          {images.map((img, i) => (
            <button
              key={img.id}
              type="button"
              role="tab"
              aria-selected={i === current}
              aria-label={`Show photo ${i + 1}`}
              tabIndex={i === current ? 0 : -1}
              className={`mk-thumb${i === current ? ' is-active' : ''}`}
              onClick={() => setIndex(i)}
            >
              <img src={mediaUrl(img.url)} alt="" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
