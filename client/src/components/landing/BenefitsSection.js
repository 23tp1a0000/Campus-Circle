import { Icon } from './Icon';

/* Bento tiles. `span` controls the grid footprint on desktop. */
const TILES = [
  {
    key: 'save',
    span: 'wide',
    icon: 'wallet',
    title: 'Spend less on the same syllabus',
    text: 'Second-year students sell exactly what first-year students need. Same edition, same course, a fraction of the price.',
    stat: ['up to', '70%', 'cheaper than new'],
    tone: 'violet',
  },
  {
    key: 'earn',
    span: 'tall',
    icon: 'tag',
    title: 'Turn unused kit into money',
    text: 'That calculator, drafter and textbook set sitting in your hostel room still has value to someone two rows down.',
    stat: ['list in', '60s', 'photo, price, done'],
    tone: 'amber',
  },
  {
    key: 'circle',
    span: 'normal',
    icon: 'users',
    title: 'Only your campus',
    text: 'Listings are scoped to your college, so every buyer and seller is a student you could actually meet.',
    tone: 'mint',
  },
  {
    key: 'chat',
    span: 'normal',
    icon: 'msg',
    title: 'Talk before you commit',
    text: 'Ask about condition, negotiate the price and agree a meeting point in a private chat.',
    tone: 'sky',
  },
  {
    key: 'verified',
    span: 'normal',
    icon: 'shield',
    title: 'Verified students only',
    text: 'College ID is checked before an account can trade, which keeps the circle small and accountable.',
    tone: 'violet',
  },
  {
    key: 'reuse',
    span: 'full',
    icon: 'leaf',
    title: 'Fewer things thrown away',
    text: 'Every exchange keeps usable academic material in circulation instead of in a hostel bin at the end of term.',
    stat: ['est.', '3.1t', 'of material reused'],
    tone: 'mint',
  },
];

export default function BenefitsSection() {
  return (
    <section className="sec white benefits" id="benefits" aria-labelledby="benefits-title">
      <div className="wrap">
        <div className="sh center">
          <span className="eb" data-rv><Icon name="sparkle" />Why students use it</span>
          <h2 className="h2" id="benefits-title" data-rv="mask">
            Built around how campus <span className="grad-text">really works.</span>
          </h2>
        </div>

        <div className="bento">
          {TILES.map((t, i) => (
            <article
              className={`bento-tile tone-${t.tone} span-${t.span}`}
              key={t.key}
              data-rv
              style={{ '--i': Math.min(i, 4) }}
            >
              <span className="bt-ico"><Icon name={t.icon} /></span>
              <div className="bt-body">
                <h3>{t.title}</h3>
                <p>{t.text}</p>
              </div>
              {t.stat && (
                <p className="bt-stat">
                  <span>{t.stat[0]}</span>
                  <strong>{t.stat[1]}</strong>
                  <span>{t.stat[2]}</span>
                </p>
              )}
              <span className="bt-glow" aria-hidden="true" />
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
