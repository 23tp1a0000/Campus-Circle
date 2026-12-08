import { useState } from 'react';
import { Icon } from './Icon';

const LOCATIONS = [
  { name: 'Library steps', x: 26, y: 46, note: 'Busy till late, cameras at the entrance' },
  { name: 'Student centre', x: 68, y: 38, note: 'Open seating, staffed help desk' },
  { name: 'Cafeteria forecourt', x: 71, y: 61, note: 'Well-lit, always someone around' },
  { name: 'Main academic block', x: 38, y: 62, note: 'Class-time footfall, security post' },
];

const RULES = [
  ['Inspect before you pay.', 'Check the item works and matches the photos before any money changes hands.'],
  ['Meet in daylight, on campus.', 'Pick a public spot from the map — never a hostel room or off-campus address.'],
  ['Keep it in chat.', 'Every conversation stays inside CampusCircle, so there is a record if anything goes wrong.'],
];

export default function SafetySection() {
  const [active, setActive] = useState(0);
  const loc = LOCATIONS[active];

  return (
    <section className="sec safety2" id="safety" aria-labelledby="safety-title">
      <div className="wrap safety2-grid">
        <div className="safety2-copy">
          <span className="eb" data-rv><Icon name="shield" />Safety &amp; trust</span>
          <h2 className="h2" id="safety-title" data-rv="mask">
            A small circle is a <span className="grad-text">safer circle.</span>
          </h2>
          <p className="sub" data-rv style={{ '--i': 1 }}>
            Because every account is tied to a verified college ID and every listing
            is scoped to your campus, the person on the other side is a classmate —
            not an anonymous stranger.
          </p>

          <ul className="safety2-rules">
            {RULES.map(([title, text], i) => (
              <li key={title} data-rv style={{ '--i': i + 1 }}>
                <span className="rule-ic"><Icon name="check" /></span>
                <span><b>{title}</b>{text}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="safety2-card" data-rv="scale">
          <div className="mapwrap">
            <img
              src="/landing/campus-aerial.jpg"
              alt="Aerial view of a university campus"
              width="1400"
              height="800"
              loading="lazy"
              decoding="async"
            />
            <div className="mapwrap-scrim" aria-hidden="true" />
            {LOCATIONS.map((l, i) => (
              <button
                key={l.name}
                type="button"
                className={`map-pin${i === active ? ' on' : ''}`}
                style={{ left: `${l.x}%`, top: `${l.y}%` }}
                aria-pressed={i === active}
                aria-label={l.name}
                onClick={() => setActive(i)}
              >
                <span className="pin-ring" aria-hidden="true" />
                <Icon name="pin" />
              </button>
            ))}
            <div className="map-legend" aria-live="polite">
              <small>Suggested exchange point</small>
              <b>{loc.name}</b>
              <span>{loc.note}</span>
            </div>
          </div>
          <div className="map-chips" role="group" aria-label="Choose a campus exchange point">
            {LOCATIONS.map((l, i) => (
              <button
                key={l.name}
                type="button"
                className="map-chip"
                aria-pressed={i === active}
                onClick={() => setActive(i)}
              >
                {l.name}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
