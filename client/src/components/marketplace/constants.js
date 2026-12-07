export const CONDITION_LABELS = {
  NEW: 'New',
  LIKE_NEW: 'Like new',
  GOOD: 'Good',
  FAIR: 'Fair',
  POOR: 'Poor',
};
export const CONDITIONS = Object.keys(CONDITION_LABELS);

export const STATUS_LABELS = { ACTIVE: 'Active', RESERVED: 'Reserved', SOLD: 'Sold', DRAFT: 'Draft', EXPIRED: 'Expired', REMOVED: 'Removed' };
export const STATUS_TONE = { ACTIVE: 'ok', RESERVED: 'warn', SOLD: 'bad', DRAFT: '', EXPIRED: '', REMOVED: 'bad' };

export const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
];

export const MAX_IMAGES = 6;
export const MAX_IMAGE_MB = 5;
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export const REPORT_REASONS = [
  { value: 'SCAM', label: 'Scam or suspicious payment request' },
  { value: 'FRAUD', label: 'Fraud' },
  { value: 'FAKE_LISTING', label: 'Fake listing' },
  { value: 'PROHIBITED_ITEM', label: 'Prohibited item' },
  { value: 'SPAM', label: 'Spam' },
  { value: 'HARASSMENT', label: 'Harassment' },
  { value: 'INCORRECT_INFORMATION', label: 'Incorrect information' },
  { value: 'OTHER', label: 'Something else' },
];
export const REPORT_STATUS_LABELS = { PENDING: 'Pending', UNDER_REVIEW: 'Under review', RESOLVED: 'Resolved', DISMISSED: 'Dismissed' };
export const REPORT_STATUS_TONE = { PENDING: 'warn', UNDER_REVIEW: '', RESOLVED: 'ok', DISMISSED: '' };

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
