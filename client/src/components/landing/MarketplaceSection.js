import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from './Icon';

/* Real item categories this marketplace actually trades, each with the photo
   shot for it. Prices are illustrative preview data, not live API data. */
const LISTINGS = [
  {
    id: 'calc',
    img: '/landing/cat-calculator.jpg',
    alt: 'Scientific calculator on a desk next to a stack of engineering textbooks',
    title: 'Scientific Calculator',
    meta: 'ABC College · Year 1',
    price: '₹600',
    was: '₹1,450',
    cond: 'Like new',
    cat: 'Academics',
    seller: 'Aarav M.',
    verified: true,
  },
  {
    id: 'books',
    img: '/landing/cat-books.jpg',
    alt: 'A stack of used engineering textbooks with notebooks and pens',
    title: '1st Year Textbook Set',
    meta: 'ABC College · Year 2',
    price: '₹850',
    was: '₹2,600',
    cond: 'Good',
    cat: 'Books',
    seller: 'Meera R.',
    verified: true,
  },
  {
    id: 'kit',
    img: '/landing/cat-labkit.jpg',
    alt: 'Engineering drawing kit with drafting board, compasses and set squares',
    title: 'Drawing & Lab Kit',
    meta: 'ABC College · Year 1',
    price: '₹450',
    was: '₹1,100',
    cond: 'Like new',
    cat: 'Lab kits',
    seller: 'Sana P.',
    verified: true,
  },
  {
    id: 'cycle',
    img: '/landing/cat-cycle.jpg',
    alt: 'A used campus bicycle with a front basket',
    title: 'Campus Bicycle',
    meta: 'ABC College · Hostel',
    price: '₹3,200',
    was: '₹7,900',
    cond: 'Good',
    cat: 'Transport',
    seller: 'Rohit K.',
    verified: false,
  },
];

const FILTERS = ['All items', 'Academics', 'Books', 'Lab kits', 'Transport'];

export default function MarketplaceSection() {
  const [filter, setFilter] = useState('All items');
  const [saved, setSaved] = useState(() => new Set(['books']));

  const shown = filter === 'All items' ? LISTINGS : LISTINGS.filter((l) => l.cat === filter);

  const toggleSave = (id) =>
    setSaved((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <section className="sec mk" id="marketplace" aria-labelledby="mk-title">
      <div className="mk-bg" aria-hidden="true" />
      <div className="wrap">
        <div className="sh center">
          <span className="eb" data-rv><Icon name="grid" />The marketplace</span>
          <h2 className="h2" id="mk-title" data-rv="mask">
            What students <span className="grad-text">actually trade.</span>
          </h2>
          <p className="sub" data-rv style={{ '--i': 1 }}>
            Every listing is from a real student on your campus — with photos,
            condition and a price you can talk about in chat.
          </p>
        </div>

        <div className="mk-filters" role="group" aria-label="Filter items by category" data-rv>
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              className="mk-chip"
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
            >
              {f}
            </button>
          ))}
          <span className="mk-count" aria-live="polite">{shown.length} of {LISTINGS.length} items</span>
        </div>

        <div className="mk-grid">
          {shown.map((l, i) => {
            const isSaved = saved.has(l.id);
            return (
              <article className="mk-card" key={l.id} data-rv="scale" style={{ '--i': Math.min(i, 3) }}>
                <div className="mk-media">
                  <img src={l.img} alt={l.alt} width="800" height="600" loading="lazy" decoding="async" />
                  <span className="mk-cond">{l.cond}</span>
                  <button
                    type="button"
                    className={`mk-save${isSaved ? ' on' : ''}`}
                    aria-pressed={isSaved}
                    aria-label={`${isSaved ? 'Remove' : 'Save'} ${l.title}`}
                    onClick={() => toggleSave(l.id)}
                  >
                    <Icon name="heart" />
                  </button>
                </div>
                <div className="mk-body">
                  <div className="mk-title-row">
                    <h3>{l.title}</h3>
                    <span className="mk-price">{l.price}</span>
                  </div>
                  <p className="mk-meta">
                    <Icon name="pin" />{l.meta}
                    <s>{l.was}</s>
                  </p>
                  <div className="mk-foot">
                    <span className="mk-seller">
                      <span className="mk-av" aria-hidden="true">{l.seller.slice(0, 2).toUpperCase()}</span>
                      {l.seller}
                      {l.verified && <span className="mk-vtick" title="College ID verified"><Icon name="check" /></span>}
                    </span>
                    <span className="mk-cta" aria-hidden="true">View <Icon name="arrow" className="go" /></span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        <p className="mk-note" data-rv>
          <Icon name="lock" />
          Prices are set by students. CampusCircle never takes a cut and has no online payments —
          you meet, inspect and settle in person.
        </p>

        <div className="mk-actions" data-rv style={{ '--i': 1 }}>
          <Link className="btn btn-p" to="/marketplace">
            Browse all listings <Icon name="arrow" className="go" />
          </Link>
          <Link className="btn btn-g" to="/signup">Sell something you don&apos;t use</Link>
        </div>
      </div>
    </section>
  );
}
