import { Link } from 'react-router-dom';
import { ArrowRightIcon } from '../icons';
import './shell.css';

/*
  One section head for the whole app shell (dashboard + marketplace).

  Deliberately text-light: an optional eyebrow, a short title, an optional live
  count, and a single trailing action. Anything longer belongs in a tooltip or
  on the destination page — repeating it as prose is what made the old screens
  feel like documents instead of a product.
*/
export default function SectionHead({
  eyebrow,
  title,
  count,
  actionLabel = 'View all',
  actionTo,
  actionOnClick,
  actionHref,
  id,
}) {
  return (
    <div className="cc-sec-head">
      <div className="cc-sec-head-main">
        {eyebrow && <span className="cc-sec-head-eyebrow">{eyebrow}</span>}
        <h2 className="cc-sec-head-title" id={id}>
          {title}
          {count != null && count > 0 && <span className="cc-sec-head-count">{count}</span>}
        </h2>
      </div>
      {actionLabel && actionTo && (
        <Link to={actionTo} className="cc-sec-head-action">
          {actionLabel}
          <ArrowRightIcon width={14} height={14} aria-hidden="true" />
        </Link>
      )}
      {actionLabel && !actionTo && (actionOnClick || actionHref) && (
        <button type="button" className="cc-sec-head-action" onClick={actionOnClick}>
          {actionLabel}
          <ArrowRightIcon width={14} height={14} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
