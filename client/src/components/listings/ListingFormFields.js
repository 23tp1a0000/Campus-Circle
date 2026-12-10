import { CONDITIONS, CONDITION_LABELS } from '../marketplace/constants';
import Select from '../common/Select';

function Field({ id, label, error, hint, children, required }) {
  return (
    <div className="cc-ui-field">
      <label htmlFor={id}>{label}{required && <span aria-hidden="true"> *</span>}</label>
      {children}
      {hint && !error && <span className="cc-ui-hint" id={`${id}-hint`}>{hint}</span>}
      {error && <span className="cc-ui-error" id={`${id}-err`} role="alert">{error}</span>}
    </div>
  );
}

const aria = (id, error, hint) => ({
  'aria-invalid': error ? 'true' : undefined,
  'aria-describedby': error ? `${id}-err` : hint ? `${id}-hint` : undefined,
});

export default function ListingFormFields({ values, errors, categories, disabled, onChange }) {
  const set = (k) => (e) => onChange({ ...values, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  return (
    <>
      <Field id="lf-title" label="Title" required error={errors.title} hint="What are you selling? e.g. “Engineering Mathematics – Kreyszig”">
        <input id="lf-title" className="cc-ui-input" value={values.title} maxLength={120} disabled={disabled} onChange={set('title')} {...aria('lf-title', errors.title, true)} />
      </Field>
      <Field id="lf-desc" label="Description" error={errors.description} hint={`${values.description.length}/2000 — mention age, defects, what's included.`}>
        <textarea id="lf-desc" className="cc-ui-textarea" rows={5} value={values.description} maxLength={2000} disabled={disabled} onChange={set('description')} {...aria('lf-desc', errors.description, true)} />
      </Field>
      <div className="cc-ui-row">
        <Field id="lf-price" label="Price (₹)" required error={errors.price}>
          <input id="lf-price" className="cc-ui-input" type="number" min="0" max="1000000" step="1" inputMode="decimal" value={values.price} disabled={disabled} onChange={set('price')} {...aria('lf-price', errors.price)} />
        </Field>
        <div className="cc-ui-field">
          <span className="cc-ui-label">Pricing</span>
          <label className="mk-check" htmlFor="lf-neg">
            <input id="lf-neg" type="checkbox" checked={values.negotiable} disabled={disabled} onChange={set('negotiable')} />
            <span>Price is negotiable</span>
          </label>
        </div>
      </div>
      <div className="cc-ui-row">
        <Field id="lf-cat" label="Category" required error={errors.category}>
          <Select
            id="lf-cat"
            triggerClassName="cc-ui-select"
            value={values.category_id}
            options={[
              { value: '', label: categories.length ? 'Select a category' : 'Loading categories…' },
              ...categories.map((category) => ({ value: category.id, label: category.name })),
            ]}
            disabled={disabled || !categories.length}
            onChange={set('category_id')}
            {...aria('lf-cat', errors.category)}
          />
        </Field>
        <Field id="lf-cond" label="Condition" required error={errors.condition}>
          <Select
            id="lf-cond"
            triggerClassName="cc-ui-select"
            value={values.condition}
            options={[{ value: '', label: 'Select condition' }, ...CONDITIONS.map((condition) => ({ value: condition, label: CONDITION_LABELS[condition] }))]}
            disabled={disabled}
            onChange={set('condition')}
            {...aria('lf-cond', errors.condition)}
          />
        </Field>
      </div>
      <Field id="lf-loc" label="Pickup location" error={errors.location} hint="Optional — e.g. “Main gate, Block C hostel”. Meet in public campus areas.">
        <input id="lf-loc" className="cc-ui-input" value={values.location} maxLength={200} disabled={disabled} onChange={set('location')} {...aria('lf-loc', errors.location, true)} />
      </Field>
    </>
  );
}

export const EMPTY_LISTING = { title: '', description: '', price: '', negotiable: false, condition: '', category_id: '', location: '' };
