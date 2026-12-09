/*
  Notification chimes, synthesised with the Web Audio API.

  There are no .mp3 assets to ship or cache: each tone is a short envelope over
  a couple of oscillators, which keeps the bundle tiny and lets a chime be
  retuned without touching a binary file.

  Two rules make the difference between a pleasant chime and a nuisance:
    • one AudioContext for the whole app, created lazily — browsers cap how many
      you may create, and constructing one before a user gesture leaves it
      suspended;
    • sounds only play when enabled AND the tab is hidden or the event is new.
      A sound on every poll would be unbearable.

  Preferences live in localStorage so they survive a reload without a round trip.
*/

const STORAGE_KEY = 'cc_notification_prefs';

export const SOUND_CHOICES = [
  { id: 'chime', label: 'Chime' },
  { id: 'pop', label: 'Pop' },
  { id: 'soft', label: 'Soft' },
  { id: 'none', label: 'Silent' },
];

const DEFAULTS = { soundEnabled: true, sound: 'chime', volume: 0.6, desktopEnabled: false };

// Presets: [frequency, start offset (s), duration (s), peak gain]
const PRESETS = {
  chime: [[880, 0, 0.16, 0.5], [1318.5, 0.09, 0.22, 0.42], [1760, 0.18, 0.3, 0.3]],
  pop: [[520, 0, 0.07, 0.55], [760, 0.05, 0.11, 0.32]],
  soft: [[659.3, 0, 0.22, 0.3], [987.8, 0.13, 0.34, 0.2]],
};

let ctx = null;
let masterGain = null;

function readPrefs() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? { ...DEFAULTS, ...JSON.parse(raw) } : { ...DEFAULTS };
  } catch {
    return { ...DEFAULTS };
  }
}

export function getSoundPrefs() {
  return readPrefs();
}

export function setSoundPrefs(patch) {
  const next = { ...readPrefs(), ...patch };
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch { /* private mode */ }
  if (masterGain && typeof next.volume === 'number') {
    masterGain.gain.value = Math.max(0, Math.min(1, next.volume));
  }
  window.dispatchEvent(new CustomEvent('cc:sound-prefs', { detail: next }));
  return next;
}

/** Lazily create the shared graph. Must be called from a user gesture. */
function ensureContext() {
  if (typeof window === 'undefined') return null;
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  if (!ctx) {
    try {
      ctx = new Ctor();
      masterGain = ctx.createGain();
      masterGain.gain.value = Math.max(0, Math.min(1, readPrefs().volume));
      masterGain.connect(ctx.destination);
    } catch {
      return null;
    }
  }
  // A context created before any gesture starts suspended.
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

/**
 * Play the configured chime.
 * Returns false when nothing was played (silent, unsupported, or muted) so
 * callers can decide whether to fall back to a visual cue.
 */
export function playNotificationSound({ force = false } = {}) {
  const prefs = readPrefs();
  if (!prefs.soundEnabled || prefs.sound === 'none') return false;
  if (!force && document.visibilityState === 'visible' && !prefs.alwaysPlay) {
    // Visible tab: the UI already shows the row; don't double-alert.
    return false;
  }
  const audio = ensureContext();
  if (!audio) return false;
  const notes = PRESETS[prefs.sound] || PRESETS.chime;

  notes.forEach(([freq, offset, duration, peak]) => {
    const start = audio.currentTime + offset;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, start);
    // Short exponential decay reads as a "ding" rather than a beep.
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(peak, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  });
  return true;
}

/** Play a specific preset, ignoring the enable/visibility gate — used by the
 *  settings preview so people can hear what they are choosing. */
export function previewSound(id = readPrefs().sound) {
  if (id === 'none') return false;
  const audio = ensureContext();
  if (!audio) return false;
  (PRESETS[id] || PRESETS.chime).forEach(([freq, offset, duration, peak]) => {
    const start = audio.currentTime + offset;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(peak, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(masterGain || audio.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  });
  return true;
}

/* ---------- desktop notifications ---------- */

export function desktopSupported() {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function desktopPermission() {
  return desktopSupported() ? window.Notification.permission : 'unsupported';
}

export async function requestDesktopPermission() {
  if (!desktopSupported()) return 'unsupported';
  try {
    return await window.Notification.requestPermission();
  } catch {
    return 'denied';
  }
}

/** Show an OS notification. Silently no-ops without permission. */
export function showDesktopNotification(title, body, onClick) {
  const prefs = readPrefs();
  if (!prefs.desktopEnabled || !desktopSupported() || window.Notification.permission !== 'granted') {
    return false;
  }
  if (document.visibilityState === 'visible') return false;
  try {
    const n = new window.Notification(title, { body, tag: 'campuscircle', silent: true });
    n.onclick = () => { window.focus(); onClick?.(); n.close(); };
    return true;
  } catch {
    return false;
  }
}
