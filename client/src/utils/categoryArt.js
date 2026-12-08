/*
  Category artwork
  ----------------
  Shared photo set for category tiles (dashboard) and the marketplace rail.
  Each image is a single product on a soft studio background, generated for this
  project, so the whole catalogue looks like one consistent storefront.

  Categories that have no photograph fall back to a generated gradient + their
  icon — never to another category's photo, so a tile can never mislead.
*/

const MARKET = '/market';

/** Exact name → file. Keys are the seeded category names, lowercase. */
const ART_BY_NAME = {
  'academic equipment': `${MARKET}/lab-equipment.jpg`,
  calculators: `${MARKET}/calculators.jpg`,
  books: `${MARKET}/books.jpg`,
  'lab equipment': `${MARKET}/lab-equipment.jpg`,
  electronics: `${MARKET}/electronics.jpg`,
  laptops: `${MARKET}/laptops.jpg`,
  'mobile phones': `${MARKET}/mobile-phones.jpg`,
  furniture: `${MARKET}/furniture.jpg`,
  bicycles: `${MARKET}/bicycles.jpg`,
  'sports equipment': `${MARKET}/sports-equipment.jpg`,
  accessories: `${MARKET}/accessories.jpg`,
  stationery: `${MARKET}/stationery.jpg`,
};

/** Loose keyword fallback for categories added later (e.g. "Gaming Laptops"). */
const KEYWORD_ART = [
  [/laptop|notebook pc/i, `${MARKET}/laptops.jpg`],
  [/phone|mobile/i, `${MARKET}/mobile-phones.jpg`],
  [/book|novel|note/i, `${MARKET}/books.jpg`],
  [/calculat/i, `${MARKET}/calculators.jpg`],
  [/cycle|bike|bicycle/i, `${MARKET}/bicycles.jpg`],
  [/lab|beaker|microscope/i, `${MARKET}/lab-equipment.jpg`],
  [/chair|table|desk|furniture/i, `${MARKET}/furniture.jpg`],
  [/sport|racket|bat|ball|gym/i, `${MARKET}/sports-equipment.jpg`],
  [/stationery/i, `${MARKET}/stationery.jpg`],
  [/electronic|speaker|headphone|earbud|charger/i, `${MARKET}/electronics.jpg`],
  [/bag|backpack|bottle|accessor/i, `${MARKET}/accessories.jpg`],
  [/academic|equipment/i, `${MARKET}/lab-equipment.jpg`],
];

/** Photo for a category name, or null when we have no honest photograph. */
export function categoryArt(name) {
  if (!name) return null;
  const clean = String(name).trim();
  const exact = ART_BY_NAME[clean.toLowerCase()];
  if (exact) return exact;
  const hit = KEYWORD_ART.find(([pattern]) => pattern.test(clean));
  return hit ? hit[1] : null;
}

/** Tone index 0-5, so tiles without a photo still look deliberate. */
export function categoryTone(name = '') {
  let sum = 0;
  for (let i = 0; i < name.length; i += 1) sum += name.charCodeAt(i);
  return sum % 6;
}

/** Small, human label for a category tile (full name stays in aria/title). */
export function shortCategoryName(name = '') {
  const clean = String(name)
    .replace(/^Academic\s+/i, '')
    .replace(/\s+Equipment$/i, '')
    .replace(/^Mobile\s+Phones$/i, 'Phones')
    .replace(/^Sports$/i, 'Sports');
  return clean.length > 13 ? `${clean.slice(0, 12)}…` : clean;
}
