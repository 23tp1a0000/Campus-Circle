import { getErrorMessage, getFieldErrors } from '../../utils/apiError';

const FIELD_NAMES = ['title', 'description', 'price', 'category', 'condition', 'location', 'negotiable', 'status'];

// Turns an API error into { fields, form }. Handles 422 arrays ({field,message}) and
// structured {code,message} errors whose message starts with "Title: …".
export function parseListingError(error) {
  const fields = { ...getFieldErrors(error) };
  if (fields.category_id) { fields.category = fields.category_id; delete fields.category_id; }
  let form = '';
  if (!Object.keys(fields).length) {
    const message = getErrorMessage(error, 'Could not save the listing. Please try again.');
    const m = /^([A-Za-z ]+):\s*(.+)$/.exec(message);
    const key = m && m[1].trim().toLowerCase().replace(/ /g, '_').replace(/^category_id$/, 'category');
    if (m && FIELD_NAMES.includes(key)) fields[key] = m[2]; else form = message;
  }
  return { fields, form };
}

export function validateListing(v) {
  const e = {};
  const title = v.title.trim().replace(/\s+/g, ' ');
  if (title.length < 3) e.title = 'Title must be at least 3 characters.';
  else if (title.length > 120) e.title = 'Title can be at most 120 characters.';
  if (v.description.length > 2000) e.description = 'Description can be at most 2000 characters.';
  if (v.price === '' || Number.isNaN(Number(v.price))) e.price = 'Enter a price (use 0 for free).';
  else if (Number(v.price) < 0) e.price = 'Price cannot be negative.';
  else if (Number(v.price) > 1000000) e.price = 'Price cannot exceed ₹10,00,000.';
  if (!v.category_id) e.category = 'Choose a category.';
  if (!v.condition) e.condition = 'Choose the item condition.';
  if (v.location.length > 200) e.location = 'Location can be at most 200 characters.';
  return e;
}
