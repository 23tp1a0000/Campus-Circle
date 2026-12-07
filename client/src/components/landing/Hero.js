import { useEffect, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Art, Icon, LogoMark } from './Icon';
import { prefersReducedMotion } from './hooks';

const PARTICLE_TYPES = ['ptc-p', 'ptc-c', 'ptc-a', 'ptc-v'];

function Particles() {
  const items = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => {
        const size = 3 + (i % 3);
        const dur = 7 + (i % 6) * 2;
        const del = -(i * 0.8).toFixed(1);
        const twDur = 2.4 + (i % 4) * 1.1;
        return {
          key: i,
          className: `ptc ${PARTICLE_TYPES[i % PARTICLE_TYPES.length]}`,
          style: {
            left: `${(i * 31 + 7) % 100}%`,
            top: `${(i * 47 + 11) % 100}%`,
            '--t': `${dur}s`,
            '--dl': `${del}s`,
            width: size,
            height: size,
            animation: `bob var(--t) ease-in-out var(--dl) infinite alternate,twinkle ${twDur}s ease-in-out ${del}s infinite alternate`,
          },
        };
      }),
    []
  );
  return (
    <div id="ptc">
      {items.map((p) => (
        <span key={p.key} className={p.className} style={p.style} />
      ))}
    </div>
  );
}

export default function Hero() {
  const { isAuthenticated } = useAuth();
  const heroRef = useRef(null);
  const visRef = useRef(null);
  const imgRef = useRef(null);

  // cursor parallax + depth tilt: only for hover-capable fine pointers
  useEffect(() => {
    const hero = heroRef.current;
    const vis = visRef.current;
    const img = imgRef.current;
    if (!hero || !vis || !img) return undefined;
    if (!window.matchMedia('(hover:hover) and (pointer:fine)').matches) return undefined;
    const layers = Array.from(vis.querySelectorAll('[data-depth]'));
    let tx = 0, ty = 0, cx = 0, cy = 0, running = false, raf = 0;

    const loop = () => {
      cx += (tx - cx) * 0.08;
      cy += (ty - cy) * 0.08;
      layers.forEach((l) => {
        const d = Number(l.dataset.depth);
        l.style.transform = `translate3d(${cx * d * 22}px,${cy * d * 18}px,0)`;
      });
      img.style.setProperty('--ry', `${(cx * 5).toFixed(2)}deg`);
      img.style.setProperty('--rx', `${(-cy * 4).toFixed(2)}deg`);
      if (Math.abs(tx - cx) > 0.001 || Math.abs(ty - cy) > 0.001) raf = requestAnimationFrame(loop);
      else running = false;
    };
    const start = () => {
      if (!running) {
        running = true;
        raf = requestAnimationFrame(loop);
      }
    };
    const onMove = (e) => {
      if (prefersReducedMotion()) return;
      const rect = hero.getBoundingClientRect();
      hero.style.setProperty('--mx', `${e.clientX - rect.left}px`);
      hero.style.setProperty('--my', `${e.clientY - rect.top}px`);
      tx = e.clientX / window.innerWidth - 0.5;
      ty = e.clientY / window.innerHeight - 0.5;
      start();
    };
    const onLeave = () => {
      tx = 0;
      ty = 0;
      start();
    };
    hero.addEventListener('mousemove', onMove);
    hero.addEventListener('mouseleave', onLeave);
    return () => {
      cancelAnimationFrame(raf);
      hero.removeEventListener('mousemove', onMove);
      hero.removeEventListener('mouseleave', onLeave);
    };
  }, []);

  return (
    <section className="hero" id="top" aria-labelledby="h1" ref={heroRef}>
      <div className="bg" aria-hidden="true">
        <div className="ai-spotlight" />
        <div className="blob b1" />
        <div className="blob b2" />
        <div className="blob b3" />
        <div className="blob b4" />
        <div className="blob b5" />
        <div className="gridfx" />
        <div className="grid-beams">
          <span className="beam-h beam-h1" />
          <span className="beam-h beam-h2" />
          <span className="beam-v beam-v1" />
          <span className="beam-v beam-v2" />
        </div>
        <div className="ring r1" />
        <div className="ring r2" />
        <div className="ring r3" />
        <Particles />
      </div>
      <div className="wrap hero-grid">
        <div className="hero-copy">
          <p className="pill e" style={{ '--d': '.45s' }}><span className="dot" />BUILT FOR STUDENTS. POWERED BY COMMUNITY.</p>
          <h1 id="h1">
            <span className="ln"><span style={{ '--d': '.6s' }}>Your Campus.</span></span>
            <span className="ln"><span style={{ '--d': '.75s' }}>Your Community.</span></span>
            <span className="ln"><span style={{ '--d': '.9s' }}>Your Circle.</span></span>
          </h1>
          <p className="lead e" style={{ '--d': '1.15s' }}>
            Discover a smarter way to buy and sell college essentials. Connect with fellow students, find affordable
            academic supplies, and give unused items a second life with Campus Circle.
          </p>
          <div className="ctas e" style={{ '--d': '1.3s' }}>
            {isAuthenticated ? (
              <Link className="btn btn-p" to="/dashboard">
                Go to dashboard <Icon name="arrow" className="go" />
              </Link>
            ) : (
              <Link className="btn btn-p" to="/signup">
                Get Started — It&apos;s Free <Icon name="arrow" className="go" />
              </Link>
            )}
            <Link className="btn btn-g" to="/#how">Discover How It Works</Link>
          </div>
          <p className="helper e" style={{ '--d': '1.45s' }}>Made for everyday campus life.</p>
        </div>
        <div className="hero-vis" id="heroVis" ref={visRef}>
          <div className="fl base" data-depth=".5">
            <div className="stage-img e" style={{ '--d': '1s' }} id="stageImg" ref={imgRef}>
              <svg viewBox="150 60 520 650" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Friendly student exchange illustration">
                <use href="#scene" width="800" height="600" />
              </svg>
              <div className="shine" />
            </div>
          </div>
          <div className="fl f1" data-depth=".9">
            <div className="e" style={{ '--d': '1.6s' }}>
              <article className="mcard card-f" style={{ '--ft': '7s', '--rot': '-3deg' }} aria-label="Student essentials card">
                <div className="mc-top">
                  <span className="mc-brand"><LogoMark />CampusCircle</span>
                  <span className="vbadge"><Icon name="check" />Student Hub</span>
                </div>
                <div className="mc-img"><Art name="calc" /></div>
                <p className="mc-title">Academic essentials</p>
                <div className="mc-row"><span className="chip">Calculator</span><span className="chip">Books</span><span className="chip">Stationery</span></div>
              </article>
            </div>
          </div>
          <div className="fl f2" data-depth="1.1">
            <div className="e" style={{ '--d': '1.8s' }}>
              <div className="mini card-f" style={{ '--ft': '5.5s', '--rot': '2deg' }}>
                <span className="ico"><Icon name="wallet" /></span>
                <span>Smart savings<small>Campus essentials</small></span>
              </div>
            </div>
          </div>
          <div className="fl f3" data-depth="1.2">
            <div className="e" style={{ '--d': '2s' }}>
              <div className="mini card-f" style={{ '--ft': '6.5s', '--rot': '-2deg' }}>
                <span className="ico g"><Icon name="shield" /></span>
                <span>Student-safe<small>Campus trusted</small></span>
              </div>
            </div>
          </div>
          <div className="fl f4" data-depth="1">
            <div className="e" style={{ '--d': '2.2s' }}>
              <div className="mini card-f" style={{ '--ft': '8s', '--rot': '2deg' }}>
                <span className="live" aria-hidden="true" />
                <span>New campus finds</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
