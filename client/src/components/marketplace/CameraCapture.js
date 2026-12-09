import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CameraIcon, XIcon, CheckIcon, ArrowLeftIcon, SwapIcon, AlertTriangleIcon, LockIcon } from '../icons';

/*
  Camera capture sheet.

  Two paths, because browsers differ:

  1. Live preview — getUserMedia() when the page is a secure context (https, or
     localhost in development). The student sees a real viewfinder, switches
     between the rear and front camera, and releases the shutter as many times
     as they like without leaving the sheet.

  2. Native capture — when getUserMedia is unavailable (plain http on a LAN IP,
     an unsupported browser, or a denied permission the student does not want to
     re-grant), we fall back to a hidden `<input type="file" capture>` so the
     phone still opens its own camera app. Capture never becomes a dead end.

  Every frame is drawn through a max-dimension clamp and re-encoded as JPEG so a
  12 MP phone photo is not posted to the API at full size.
*/

const MAX_EDGE = 1920;
const JPEG_QUALITY = 0.9;

/** Draw a video frame onto a canvas, clamped, and hand back a JPEG File. */
function frameToFile(video, index) {
  const vw = video.videoWidth;
  const vh = video.videoHeight;
  if (!vw || !vh) return null;
  const scale = Math.min(1, MAX_EDGE / Math.max(vw, vh));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(vw * scale);
  canvas.height = Math.round(vh * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
  const stamp = new Date().toISOString().replace(/[-:.TZ]/g, '').slice(0, 14);
  return new Promise((resolve) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) return resolve(null);
        resolve(
          new File([blob], `camera-${stamp}-${index}.jpg`, {
            type: 'image/jpeg',
            lastModified: Date.now(),
          })
        );
      },
      'image/jpeg',
      JPEG_QUALITY
    );
  });
}

/** getUserMedia is only defined in a secure context (https or localhost). */
function cameraSupported() {
  return Boolean(
    typeof navigator !== 'undefined' &&
      navigator.mediaDevices &&
      typeof navigator.mediaDevices.getUserMedia === 'function' &&
      (typeof window === 'undefined' || window.isSecureContext)
  );
}

export default function CameraCapture({ open, onClose, onCapture, remaining = 6, disabled = false }) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const nativeRef = useRef(null);
  const shotsRef = useRef(0);

  const [mode, setMode] = useState('starting'); // starting | live | native | denied | error
  const [facing, setFacing] = useState('environment');
  const [shots, setShots] = useState([]);
  const [flash, setFlash] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  const stopStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  const startStream = useCallback(
    async (facingMode) => {
      if (!cameraSupported()) {
        setMode('native');
        return;
      }
      stopStream();
      setMode('starting');
      setNotice('');
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 1920 },
            height: { ideal: 1440 },
          },
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setMode('live');
      } catch (error) {
        const name = error?.name || '';
        if (name === 'NotAllowedError' || name === 'SecurityError') {
          setMode('denied');
          setNotice('Camera permission was blocked.');
        } else if (name === 'NotFoundError' || name === 'OverconstrainedError') {
          setMode('native');
        } else {
          setMode('error');
          setNotice('The camera could not be started.');
        }
      }
    },
    [stopStream]
  );

  // Lifecycle: open starts the camera, close always releases it.
  useEffect(() => {
    if (!open) return undefined;
    setShots((prev) => {
      prev.forEach((shot) => URL.revokeObjectURL(shot.url));
      return [];
    });
    shotsRef.current = 0;
    setFacing('environment');
    startStream('environment');
    return () => stopStream();
  }, [open, startStream, stopStream]);

  // Escape closes; body scroll is locked while the sheet is open.
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [open, onClose]);

  const takeShot = async () => {
    if (!videoRef.current || busy) return;
    setBusy(true);
    setFlash(true);
    setTimeout(() => setFlash(false), 170);
    const file = await frameToFile(videoRef.current, shotsRef.current + 1);
    setBusy(false);
    if (!file) {
      setNotice('That frame could not be captured — try again.');
      return;
    }
    shotsRef.current += 1;
    setShots((prev) => [...prev, { file, url: URL.createObjectURL(file) }]);
    if (shotsRef.current >= remaining) setNotice(`That is all ${remaining} photos.`);
  };

  const switchCamera = () => {
    const next = facing === 'environment' ? 'user' : 'environment';
    setFacing(next);
    startStream(next);
  };

  const done = () => {
    if (shots.length) onCapture(shots.map((shot) => shot.file));
    onClose();
  };

  const useNative = () => {
    stopStream();
    setMode('native');
    nativeRef.current?.click();
  };

  if (!open) return null;

  return createPortal(
    <div className="cc-cam-scrim" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="cc-cam" role="dialog" aria-modal="true" aria-labelledby="cc-cam-title">
        <header className="cc-cam-head">
          <div>
            <h2 id="cc-cam-title">Take photos</h2>
            <p className="cc-cam-sub">
              {shots.length > 0
                ? `${shots.length} captured · ${Math.max(0, remaining - shots.length)} left`
                : `Up to ${remaining} photos`}
            </p>
          </div>
          <button type="button" className="cc-cam-close" onClick={onClose} aria-label="Close camera">
            <XIcon width={18} height={18} aria-hidden="true" />
          </button>
        </header>

        <div className={`cc-cam-stage${flash ? ' is-flashing' : ''}`}>
          <video
            ref={videoRef}
            className={`cc-cam-video${mode === 'live' ? ' is-live' : ''}`}
            playsInline
            muted
            autoPlay
            aria-label="Camera preview"
          />

          {mode === 'starting' && (
            <div className="cc-cam-overlay">
              <span className="cc-cam-spinner" aria-hidden="true" />
              <p>Starting camera…</p>
            </div>
          )}

          {mode === 'native' && (
            <div className="cc-cam-overlay">
              <span className="cc-cam-badge"><CameraIcon width={26} height={26} aria-hidden="true" /></span>
              <p>The in-page camera is not available here.</p>
              <button type="button" className="cc-cam-btn primary" onClick={useNative} disabled={disabled}>
                <CameraIcon width={16} height={16} aria-hidden="true" />
                Open device camera
              </button>
              <p className="cc-cam-hint">
                <LockIcon width={12} height={12} aria-hidden="true" /> In-page capture needs HTTPS or localhost.
              </p>
            </div>
          )}

          {mode === 'denied' && (
            <div className="cc-cam-overlay">
              <span className="cc-cam-badge warn"><AlertTriangleIcon width={24} height={24} aria-hidden="true" /></span>
              <p>{notice}</p>
              <div className="cc-cam-overlay-actions">
                <button type="button" className="cc-cam-btn primary" onClick={() => startStream(facing)}>
                  Allow again
                </button>
                <button type="button" className="cc-cam-btn" onClick={useNative}>Use device camera</button>
              </div>
              <p className="cc-cam-hint">Check the padlock icon in the address bar to re-enable camera access.</p>
            </div>
          )}

          {mode === 'error' && (
            <div className="cc-cam-overlay">
              <span className="cc-cam-badge warn"><AlertTriangleIcon width={24} height={24} aria-hidden="true" /></span>
              <p>{notice}</p>
              <div className="cc-cam-overlay-actions">
                <button type="button" className="cc-cam-btn primary" onClick={() => startStream(facing)}>Try again</button>
                <button type="button" className="cc-cam-btn" onClick={useNative}>Use device camera</button>
              </div>
            </div>
          )}

          {mode === 'live' && (
            <span className="cc-cam-frame" aria-hidden="true" />
          )}
        </div>

        {notice && mode === 'live' && (
          <p className="cc-cam-notice" role="status">{notice}</p>
        )}

        <footer className="cc-cam-foot">
          <button type="button" className="cc-cam-ghost" onClick={useNative} disabled={disabled}>
            <ArrowLeftIcon width={15} height={15} aria-hidden="true" />
            Device camera
          </button>

          <div className="cc-cam-shutter-wrap">
            <button
              type="button"
              className="cc-cam-shutter"
              onClick={takeShot}
              disabled={mode !== 'live' || disabled || shots.length >= remaining}
              aria-label="Capture photo"
            >
              <span aria-hidden="true" />
            </button>
            {mode === 'live' && (
              <button type="button" className="cc-cam-switch" onClick={switchCamera} aria-label="Switch camera">
                <SwapIcon width={16} height={16} aria-hidden="true" />
              </button>
            )}
          </div>

          <span className="cc-cam-foot-spacer" aria-hidden="true" />
        </footer>

        {shots.length > 0 && (
          <ul className="cc-cam-strip" aria-label="Captured photos">
            {shots.map((shot, i) => (
              <li key={shot.url}>
                <img src={shot.url} alt={`Capture ${i + 1}`} />
                <button
                  type="button"
                  onClick={() => {
                    shotsRef.current -= 1;
                    URL.revokeObjectURL(shot.url);
                    setShots((prev) => prev.filter((_, idx) => idx !== i));
                  }}
                  aria-label={`Discard capture ${i + 1}`}
                >
                  <XIcon width={12} height={12} aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="cc-cam-actions">
          <button type="button" className="cc-cam-btn" onClick={onClose}>Cancel</button>
          <button type="button" className="cc-cam-btn primary" onClick={done} disabled={!shots.length}>
            <CheckIcon width={16} height={16} aria-hidden="true" />
            {shots.length === 0
              ? 'Take a photo'
              : `Use ${shots.length} ${shots.length === 1 ? 'photo' : 'photos'}`}
          </button>
        </div>

        <input
          ref={nativeRef}
          type="file"
          accept="image/*"
          capture={facing}
          className="cc-sr-only"
          tabIndex={-1}
          onChange={(e) => {
            const files = [...(e.target.files || [])];
            e.target.value = '';
            if (!files.length) return;
            onCapture(files);
            onClose();
          }}
        />
      </div>
    </div>,
    document.body
  );
}
