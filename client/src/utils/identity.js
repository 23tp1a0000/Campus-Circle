// A stable visual identity per person.
//
// Every chat surface colours the same student the same way, so you can tell at a
// glance whose row you are looking at: the avatar keeps a brand-neutral tint, and
// the identity accent is applied to the rail down the left of the row and the name.
// Hues are picked from a curated palette and derived from the id, so a student's
// colour never changes between the header preview, the inbox and the thread.

// Twelve hues spaced far enough apart to stay distinguishable at 3px of rail.
const IDENTITY_PALETTE = [
  { name: 'violet', h: 262 },
  { name: 'indigo', h: 239 },
  { name: 'blue', h: 214 },
  { name: 'cyan', h: 190 },
  { name: 'teal', h: 168 },
  { name: 'green', h: 142 },
  { name: 'olive', h: 96 },
  { name: 'amber', h: 45 },
  { name: 'orange', h: 27 },
  { name: 'coral', h: 6 },
  { name: 'pink', h: 330 },
  { name: 'magenta', h: 302 },
];

// FNV-1a. The obvious `n * 31 + charCode` accumulator clusters badly on UUIDs —
// with real ids three of five students landed on the same hue. FNV-1a spreads
// them evenly, which is the whole point of the accent.
const hash = (id = '') => {
  const key = String(id || 'unknown');
  let h = 0x811c9dc5;
  for (let i = 0; i < key.length; i += 1) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
};

/** The palette slot for a person/user id — same id always yields the same slot. */
export const identitySlot = (id) => IDENTITY_PALETTE[hash(id) % IDENTITY_PALETTE.length];

/**
 * Resolve one unique slot per id for a *list* of people.
 *
 * The hash is only a preference: with a handful of students in one inbox a plain
 * hash hands the same hue to two of them often enough to defeat the point. So the
 * first id keeps its hash, and any later id that collides shifts to the next free
 * hue. A single view therefore never shows two identical rails, while an id seen
 * on its own always resolves to its natural colour.
 */
export function allocateIdentities(ids = []) {
  const slots = new Map();
  const taken = new Set();
  ids.forEach((id) => {
    const key = id || 'unknown';
    if (slots.has(key)) return;
    const preferred = hash(key) % IDENTITY_PALETTE.length;
    let slot = preferred;
    for (let step = 0; step < IDENTITY_PALETTE.length; step += 1) {
      const candidate = (preferred + step) % IDENTITY_PALETTE.length;
      if (!taken.has(candidate)) { slot = candidate; break; }
    }
    taken.add(slot);
    slots.set(key, slot);
  });
  return slots;
}

const varsForHue = (h) => ({
  '--id': `hsl(${h} 72% 46%)`,
  '--id-soft': `hsl(${h} 82% 96%)`,
  '--id-ink': `hsl(${h} 68% 34%)`,
  '--id-ring': `hsl(${h} 72% 46% / 0.32)`,
});

/**
 * CSS custom properties for a person's identity accent.
 *
 * `--id` is the saturated hue used for the rail and the name, `--id-soft` the
 * wash used behind a hovered/active row and `--id-ink` a darkened variant that
 * still clears AA contrast on white at 13px. Pass `slot` (from
 * `allocateIdentities`) to honour list-local de-duplication.
 */
export function identityVars(id, slot) {
  const resolved = Number.isInteger(slot) ? IDENTITY_PALETTE[slot] : identitySlot(id);
  return varsForHue(resolved.h);
}

/** Short label for the accent, used in tooltips/aria where a colour is referenced. */
export const identityName = (id) => identitySlot(id).name;
