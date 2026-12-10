export const INCIDENT_CATEGORIES = [
  { value: 'SCAM_FAKE_LISTING', label: 'Scam / Fake listing', reason: 'SCAM_FAKE_LISTING' },
  { value: 'HARASSMENT', label: 'Harassment', reason: 'HARASSMENT' },
  { value: 'NO_SHOW_UNSAFE_MEETUP', label: 'No-show / Unsafe meetup', reason: 'NO_SHOW_UNSAFE_MEETUP' },
  { value: 'PROHIBITED_ITEM', label: 'Prohibited item', reason: 'PROHIBITED_ITEM' },
];

export const CHECKLIST_ITEMS = [
  { id: 'verified', label: 'Confirmed student verification badge' },
  { id: 'public', label: 'Picked a public campus spot' },
  { id: 'friend', label: 'Shared the meetup with a friend' },
  { id: 'inspect', label: 'Inspect the item before paying' },
];

export const SAFETY_FAQS = [
  {
    question: 'How does CampusCircle verify .edu student accounts?',
    answer: 'Students can submit both sides of a current campus ID for a private review. The images are not shown on public profiles. A verified badge appears only after the campus team approves the submission.',
  },
  {
    question: 'What happens after I submit a safety report?',
    answer: 'Your report is saved to a private moderation queue. You can follow its status in My reports. Include a listing or student reference and clear details so the team can review the right context. If anyone is in immediate danger, call local emergency services first.',
  },
  {
    question: 'How do I block a buyer or seller?',
    answer: 'Open Settings, choose Blocked Users, and review or unblock people there. You can also block someone from the conversation or their profile. Blocking prevents them from messaging you and seeing your active listings.',
  },
  {
    question: 'What items are prohibited on CampusCircle?',
    answer: 'Do not list weapons, illegal drugs, stolen goods, counterfeit items, live animals, or any item prohibited by campus rules or local law. If you are unsure whether an item is allowed, do not list it and contact the campus team.',
  },
];

export const SAFE_ZONES = [
  { name: 'Main Library Lobby', type: 'Public indoor foyer · check staffed access', lighting: 'Prefer bright daytime hours', cctv: 'Ask staff to confirm camera coverage', hours: 'Confirm today’s library hours' },
  { name: 'Student Union Atrium', type: 'Indoor · typically a high-foot-traffic area', lighting: 'Prefer bright, busy periods', cctv: 'Ask staff to confirm camera coverage', hours: 'Confirm access with the student union' },
  { name: 'Campus Security Post', type: 'Official help point · locate it on campus', lighting: 'Use the staffed, visible entrance', cctv: 'Ask campus security about coverage', hours: 'Check the official campus directory' },
  { name: 'Main Cafeteria Entrance', type: 'Public area · choose service hours', lighting: 'Prefer busy, well-lit periods', cctv: 'Coverage varies by campus', hours: 'Confirm cafeteria service hours' },
  { name: 'Engineering Block Reception', type: 'Public reception · request staff visibility', lighting: 'Use the staffed lobby', cctv: 'Ask reception to confirm coverage', hours: 'Confirm the building’s access hours' },
];

export const REPORT_STATUS = {
  PENDING: { label: 'Submitted', tone: 'submitted', step: 0 },
  UNDER_REVIEW: { label: 'Under review', tone: 'review', step: 1 },
  RESOLVED: { label: 'Resolved', tone: 'resolved', step: 2 },
  DISMISSED: { label: 'Closed', tone: 'closed', step: 2 },
};

export const CATEGORY_LABELS = {
  SCAM: 'Scam / Fraud',
  SCAM_FAKE_LISTING: 'Scam / Fake listing',
  FAKE_LISTING: 'Fake listing',
  HARASSMENT: 'Harassment',
  PROHIBITED_ITEM: 'Prohibited item',
  NO_SHOW_UNSAFE_MEETUP: 'No-show / Unsafe meetup',
  BUG: 'Product issue',
  OTHER: 'Other safety concern',
};
