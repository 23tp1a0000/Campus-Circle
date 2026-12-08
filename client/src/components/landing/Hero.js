import { useEffect, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Icon, LogoMark } from './Icon';
import useCountUp from '../common/useCountUp';
import { prefersReducedMotion } from './hooks';

const PARTICLE_TYPES = ['ptc-p', 'ptc-c', 'ptc-a', 'ptc-v'];

/** Soft floating dots that sit above the video, below the copy. */
function Particles() {
  const items = useMemo(
    () =>
      Array.from({ length: 18 }, (_, i) => {
        const size = 3 + (i % 3);
        const dur = 8 + (i % 5) * 2;
        return {
          key: i,
          className: `ptc ${PARTICLE_TYPES[i % PARTICLE_TYPES.length]}`,
          style: {
            left: `${(i * 37 + 9) % 100}%`,
            top: `${(i * 53 + 13) % 100}%`,
            '--t': `${dur}s`,
            '--dl': `${-(i * 0.7).toFixed(1)}s`,
            width: size,
            height: size,
          },
        };
      }),
    []
  );
  return (
    <div className="hero-particles" aria-hidden="true">
      {items.map((p) => (
        <span key={p.key} className={p.className} style={p.style} />
      ))}
    </div>
  );
}

const TRUST = [
  ['shield', 'College-ID verified students'],
  ['pin', 'Same-campus exchanges'],
  ['msg', 'Chat before you commit'],
];

const MARKET_MINI = [
  { art: 'a-calc', title: 'Scientific Calculator', price: '₹600', tag: 'Like new' },
  { art: 'a-kit', title: 'Engineering Drawing Kit', price: '₹450', tag: 'Good' },
];

export default function Hero() {
  const { isAuthenticated } = useAuth();
  const heroRef = useRef(null);
  const videoRef = useRef(null);

  // Respect reduced-motion and Save-Data: pause the ambient film entirely.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return undefined;
    const conn = navigator.connection || {};
    const saveData = conn.saveData === true;
    if (prefersReducedMotion() || saveData) {
      video.pause();
      video.removeAttribute('autoplay');
      return undefined;
    }
    // Some browsers reject autoplay until muted playback is retried.
    const tryPlay = () => video.play().catch(() => {});
    tryPlay();
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) video.pause();
      else tryPlay();
    });
    return undefined;
  }, []);

  // Cursor-tracked spotlight (fine pointers only).
  useEffect(() => {
    const hero = heroRef.current;
    if (!hero) return undefined;
    if (!window.matchMedia('(hover:hover) and (pointer:fine)').matches) return undefined;
    const onMove = (e) => {
      if (prefersReducedMotion()) return;
      const r = hero.getBoundingClientRect();
      hero.style.setProperty('--mx', `${((e.clientX - r.left) / r.width) * 100}%`);
      hero.style.setProperty('--my', `${((e.clientY - r.top) / r.height) * 100}%`);
    };
    hero.addEventListener('mousemove', onMove);
    return () => hero.removeEventListener('mousemove', onMove);
  }, []);

  return (
    <section className="hero hero-pro" id="top" aria-labelledby="h1" ref={heroRef}>
      {/* ---------- ambient film background ---------- */}
      <div className="hero-film" aria-hidden="true">
        <video
          ref={videoRef}
          className="hero-video"
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          poster="/landing/campus-ambient-poster.jpg"
        >
          <source src="/landing/campus-ambient.webm" type="video/webm" />
          <source src="/landing/campus-ambient.mp4" type="video/mp4" />
        </video>
        <div className="hero-film-wash" />
        <div className="hero-gridfx" />
        <div className="hero-spotlight" />
        <Particles />
      </div>

      <div className="wrap hero-pro-grid">
        {/* ---------- copy ---------- */}
        <div className="hero-copy">
          <p className="hero-eyebrow e" style={{ '--d': '.15s' }}>
            <span className="live-dot" />
            Student-only marketplace
          </p>

          <h1 id="h1" className="hero-title">
            <span className="ln"><span style={{ '--d': '.25s' }}>Your campus.</span></span>
            <span className="ln"><span style={{ '--d': '.38s' }}>Your community.</span></span>
            <span className="ln"><span className="accent" style={{ '--d': '.51s' }}>Your circle.</span></span>
          </h1>

          <p className="hero-lead e" style={{ '--d': '.8s' }}>
            A student-only marketplace for calculators, textbooks, lab kits and
            campus essentials. Buy, sell and exchange with verified people from
            your own college — no strangers, no shipping, no wasted money.
          </p>

          <div className="hero-actions e" style={{ '--d': '.95s' }}>
            {isAuthenticated ? (
              <Link className="btn btn-p btn-lg" to="/dashboard">
                Go to dashboard <Icon name="arrow" className="go" />
              </Link>
            ) : (
              <Link className="btn btn-p btn-lg" to="/signup">
                Get started free <Icon name="arrow" className="go" />
              </Link>
            )}
            <Link className="btn btn-glass btn-lg" to="/marketplace">
              Browse the marketplace
            </Link>
          </div>

          <ul className="hero-trust e" style={{ '--d': '1.1s' }}>
            {TRUST.map(([icon, label]) => (
              <li key={label}><Icon name={icon} />{label}</li>
            ))}
          </ul>
        </div>

        {/* ---------- visual ---------- */}
        <div className="hero-vis-pro">
          <figure className="hero-photo e" style={{ '--d': '.5s' }}>
            <img
              src="/landing/hero-exchange.jpg"
              alt="Two students exchanging a scientific calculator and engineering textbooks on campus"
              width="1400"
              height="800"
              decoding="async"
            />
            <div className="hero-photo-gloss" />
          </figure>

          <div className="hero-social card-f" style={{ '--ft': '8s' }}>
            <span className="av-stack" aria-hidden="true">
              <i>AK</i><i>MR</i><i>SP</i>
            </span>
            <span><b>1,200+</b> trading weekly</span>
          </div>

          <div className="hero-float hero-float-a card-f" style={{ '--ft': '7s', '--rot': '-2deg' }}>
            <div className="hf-head">
              <span className="hf-brand"><LogoMark />CampusCircle</span>
              <span className="hf-verified"><Icon name="check" />Verified</span>
            </div>
            {MARKET_MINI.map((m) => (
              <div className="hf-row" key={m.title}>
                <span className="hf-thumb"><div className="hf-art"><ArtSlot name={m.art} /></div></span>
                <span className="hf-meta"><b>{m.title}</b><small>{m.tag}</small></span>
                <span className="hf-price">{m.price}</span>
              </div>
            ))}
          </div>

          <div className="hero-float hero-float-b card-f" style={{ '--ft': '5.5s', '--rot': '2deg' }}>
            <span className="hf-ico"><Icon name="wallet" /></span>
            <span><b>Save up to 70%</b><small>vs. buying new</small></span>
          </div>
        </div>
      </div>

      {/* ---------- stat band ---------- */}
      <div className="wrap">
        <div className="hero-stats e" style={{ '--d': '1.25s' }}>
          <Stat value={12400} suffix="+" label="Items exchanged" />
          <Stat value={180} suffix="+" label="Partner colleges" />
          <Stat value={70} suffix="%" label="Average saving" />
          <Stat value={48} suffix="h" label="Median time to sell" />
        </div>
      </div>
    </section>
  );
}

function Stat({ value, suffix, label }) {
  const n = useCountUp(value, 1400);
  return (
    <div className="hstat">
      <strong>{n.toLocaleString('en-IN')}{suffix}</strong>
      <span>{label}</span>
    </div>
  );
}

/** Renders one sprite item illustration inside the mini listing card. */
function ArtSlot({ name }) {
  return (
    <svg className="art" viewBox="0 0 120 120" aria-hidden="true">
      <use href={`#${name}`} width="120" height="120" />
    </svg>
  );
}
