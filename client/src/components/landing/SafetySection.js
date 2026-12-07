import { useState } from 'react';
import { Icon } from './Icon';

const LOCATIONS = [
  { name: 'Library Entrance', x: 155, y: 172 },
  { name: 'Student Center', x: 430, y: 172 },
  { name: 'Cafeteria', x: 435, y: 222 },
  { name: 'Main Campus Area', x: 205, y: 222 },
];

const CHECKS = [
  'Review item descriptions and photos carefully.',
  'Communicate clearly before arranging an exchange.',
  'Meet in public campus locations and inspect items before completing a transaction.',
];

export default function SafetySection() {
  const [active, setActive] = useState(0);
  const loc = LOCATIONS[active];

  return (
    <section className="sec white" id="safety" aria-labelledby="safety-title">
      <div className="wrap safe-grid">
        <div>
          <span className="eb" data-rv><Icon name="shield" />Safety &amp; Trust</span>
          <h2 className="h2" id="safety-title" data-rv="mask">Your Campus Community, With Safety in Mind.</h2>
          <p className="sub" data-rv style={{ '--i': 1 }}>
            Campus Circle encourages responsible interactions between students and transparent item exchanges.
          </p>
          <ul className="checks" style={{ marginTop: 22 }}>
            {CHECKS.map((text, i) => (
              <li key={text} data-rv style={{ '--i': i }}><Icon name="check" />{text}</li>
            ))}
          </ul>
        </div>
        <div className="mapcard" data-rv="scale">
          <svg className="plan" viewBox="0 0 600 380" role="img" aria-label="Simplified campus map showing exchange points">
            <rect width="600" height="380" fill="#EAF6EE" />
            <path d="M0 200H600M300 0V380M120 200V380M480 200V0" stroke="#fff" strokeWidth="16" />
            <g fill="#CFE9D8"><circle cx="540" cy="330" r="34" /><circle cx="60" cy="50" r="30" /><circle cx="360" cy="340" r="22" /></g>
            <g fill="#fff" stroke="#D5DAEA">
              <rect x="80" y="60" width="150" height="90" rx="14" />
              <rect x="350" y="50" width="160" height="100" rx="14" />
              <rect x="350" y="240" width="170" height="90" rx="14" />
              <rect x="140" y="240" width="130" height="90" rx="14" />
            </g>
            <g fontFamily="Inter,sans-serif" fontSize="14" fontWeight="600" fill="#566086" textAnchor="middle">
              <text x="155" y="112">Library</text>
              <text x="430" y="105">Student Center</text>
              <text x="435" y="290">Cafeteria</text>
              <text x="205" y="290">Main Campus Area</text>
            </g>
            <g id="pin" style={{ transform: `translate(${loc.x}px,${loc.y}px)` }}>
              <circle className="pulse" r="30" fill="#5B3DF5" fillOpacity=".35" />
              <circle r="8" fill="#5B3DF5" stroke="#fff" strokeWidth="3" />
            </g>
          </svg>
          <div className="mp-b">
            <div className="rec">
              <span className="ico"><Icon name="pin" /></span>
              <div><small>Recommended campus exchange point</small><b id="locName" aria-live="polite">{loc.name}</b></div>
            </div>
            <div className="locs" id="locs" role="group" aria-label="Choose an exchange point">
              {LOCATIONS.map((l, i) => (
                <button
                  type="button"
                  key={l.name}
                  className="fchip"
                  aria-pressed={i === active}
                  onClick={() => setActive(i)}
                >
                  {l.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
