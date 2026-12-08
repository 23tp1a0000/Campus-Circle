import { Icon } from './Icon';

const PILLARS = [
  ['Same campus', 'Every listing is scoped to your college, so buyers and sellers are always within walking distance.'],
  ['Verified people', 'Accounts are tied to a checked college ID before anyone can list or message.'],
  ['Fair prices', 'You talk directly with the student who owns the item — no platform markup, no middleman.'],
];

export default function AboutSection() {
  return (
    <section className="sec white about2" id="about" aria-labelledby="about-title">
      <div className="wrap about2-grid">
        <div className="about2-vis" data-rv="scale">
          <div className="about2-photo">
            <img
              src="/landing/cat-labkit.jpg"
              alt="Engineering drawing kit and drafting tools used by students"
              width="1200"
              height="900"
              loading="lazy"
              decoding="async"
            />
          </div>
          <div className="about2-quote">
            <Icon name="msg" />
            <p>&ldquo;I found my first-semester calculator and both textbooks on campus in one afternoon.&rdquo;</p>
            <small>First-year student · ABC College</small>
          </div>
          <div className="about2-stat">
            <strong>₹2,400</strong>
            <span>saved on average per semester</span>
          </div>
        </div>

        <div className="about2-copy">
          <span className="eb" data-rv><Icon name="users" />What CampusCircle is</span>
          <h2 className="h2" id="about-title" data-rv="mask">
            A marketplace that never leaves <span className="grad-text">the campus gates.</span>
          </h2>
          <p className="sub" data-rv style={{ '--i': 1 }}>
            CampusCircle is a student-only marketplace for the things a college
            degree quietly demands: calculators, drafters, lab kits, textbooks and
            project material. Instead of buying new every semester, students pass
            these items down to the next batch — cheaper for the buyer, useful
            money for the seller, and far less waste at the end of term.
          </p>

          <div className="about2-pillars">
            {PILLARS.map(([title, text], i) => (
              <div className="pillar" key={title} data-rv style={{ '--i': i + 1 }}>
                <span className="pillar-n">0{i + 1}</span>
                <div><b>{title}</b><p>{text}</p></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
