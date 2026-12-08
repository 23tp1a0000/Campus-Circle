import { useCallback, useEffect, useRef, useState } from 'react';
import { Icon } from './Icon';
import { prefersReducedMotion, wait } from './hooks';

const SEARCH_TEXT = 'scientific calculator';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const STEP_AT = [0.02, 0.24, 0.5, 0.74];

const STEPS = [
  { n: '01', title: 'Search your campus', text: 'Filter by category, price and condition. Everything you see is from students at your own college.' },
  { n: '02', title: 'Check the student', text: 'Every profile shows their college, department and verification badge before you message.' },
  { n: '03', title: 'Chat and agree', text: 'Ask about condition, photos and history, then settle on a fair price in a private chat.' },
  { n: '04', title: 'Meet and exchange', text: 'Pick a public spot on campus, inspect the item in person, and hand it over.' },
];

export default function HowItWorksSection() {
  const sectionRef = useRef(null);
  const trackRef = useRef(null);
  const barRef = useRef(null);
  const cardRefs = useRef([]);
  const typedOnce = useRef(false);
  const alive = useRef(true);
  const [typed, setTyped] = useState('');
  const [showResults, setShowResults] = useState(false);

  useEffect(() => {
    alive.current = true;
    return () => { alive.current = false; };
  }, []);

  const startTyping = useCallback(async () => {
    if (typedOnce.current) return;
    typedOnce.current = true;
    if (prefersReducedMotion()) {
      setTyped(SEARCH_TEXT);
      setShowResults(true);
      return;
    }
    for (let i = 1; i <= SEARCH_TEXT.length; i += 1) {
      if (!alive.current) return;
      setTyped(SEARCH_TEXT.slice(0, i));
      await wait(62);
    }
    if (alive.current) setShowResults(true);
  }, []);

  // Mobile / reduced-motion: reveal each card on its own as it scrolls in.
  useEffect(() => {
    const cards = cardRefs.current.filter(Boolean);
    if (prefersReducedMotion()) {
      cards.forEach((c) => c.classList.add('on'));
      startTyping();
      return undefined;
    }
    if (typeof IntersectionObserver === 'undefined') return undefined;
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((en) => {
          if (!en.isIntersecting) return;
          io.unobserve(en.target);
          en.target.classList.add('on');
        }),
      { threshold: 0.4 }
    );
    cards.forEach((c) => io.observe(c));
    startTyping();
    return () => io.disconnect();
  }, [startTyping]);

  // Desktop: vertical scroll scrubs the horizontal track.
  useEffect(() => {
    const section = sectionRef.current;
    const track = trackRef.current;
    const bar = barRef.current;
    if (!section || !track || !bar) return undefined;
    const desk = window.matchMedia(
      '(min-width:1000px) and (min-height:700px) and (prefers-reduced-motion:no-preference)'
    );
    let ticking = false;

    const frame = () => {
      ticking = false;
      if (!desk.matches) {
        track.style.transform = '';
        bar.style.transform = '';
        return;
      }
      const vh = window.innerHeight;
      const r = section.getBoundingClientRect();
      const total = section.offsetHeight - vh;
      const hp = clamp(-r.top / total);
      const dist = Math.max(0, track.scrollWidth - window.innerWidth + 48);
      track.style.transform = `translate3d(${-hp * dist}px,0,0)`;
      bar.style.transform = `scaleX(${hp})`;
      cardRefs.current.forEach((c, i) => {
        if (c && hp > STEP_AT[i]) c.classList.add('on');
      });
    };
    const req = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(frame);
      }
    };
    frame();
    window.addEventListener('scroll', req, { passive: true });
    window.addEventListener('resize', req);
    desk.addEventListener('change', req);
    return () => {
      window.removeEventListener('scroll', req);
      window.removeEventListener('resize', req);
      desk.removeEventListener('change', req);
    };
  }, []);

  const setCard = (i) => (el) => { cardRefs.current[i] = el; };

  return (
    <section className="hiw2" id="how" aria-labelledby="t-how" ref={sectionRef}>
      <div className="hiw2-stick">
        <div className="wrap hiw2-head">
          <span className="eb" data-rv><Icon name="rocket" />How it works</span>
          <h2 className="h2" id="t-how" data-rv="mask">
            From &ldquo;I need one&rdquo; to <span className="grad-text">in your bag.</span>
          </h2>
          <p className="sub" data-rv style={{ '--i': 1 }}>
            Four steps, no shipping, no strangers — just students on your campus.
          </p>
        </div>

        <div className="hiw2-track" ref={trackRef}>
          {/* step 1 — live search mock */}
          <article className="hiw2-card" ref={setCard(0)}>
            <div className="hc-vis">
              <div className="searchbox">
                <Icon name="search" />
                <span>{typed || '\u00a0'}</span>
                <i className="caret" />
              </div>
              <div className={`searchres${showResults ? ' show' : ''}`}>
                <div className="srrow">
                  <img src="/landing/cat-calculator.jpg" alt="" width="64" height="64" loading="lazy" />
                  <span><b>Scientific Calculator</b><small>ABC College · Like new</small></span>
                  <span className="srp">₹600</span>
                </div>
                <div className="srrow">
                  <img src="/landing/cat-labkit.jpg" alt="" width="64" height="64" loading="lazy" />
                  <span><b>Drawing &amp; Lab Kit</b><small>ABC College · Good</small></span>
                  <span className="srp">₹450</span>
                </div>
              </div>
            </div>
            <StepText {...STEPS[0]} />
          </article>

          {/* step 2 — verified profile mock */}
          <article className="hiw2-card" ref={setCard(1)}>
            <div className="hc-vis">
              <div className="profcard">
                <span className="prof-av">AM</span>
                <div className="prof-body">
                  <b>Aarav Mehta</b>
                  <small>B.Tech · Computer Science</small>
                  <span className="prof-badge"><Icon name="check" />College ID verified</span>
                </div>
              </div>
              <div className="prof-stats">
                <span><b>12</b><small>exchanges</small></span>
                <span><b>4.8</b><small>rating</small></span>
                <span><b>3y</b><small>on campus</small></span>
              </div>
            </div>
            <StepText {...STEPS[1]} />
          </article>

          {/* step 3 — chat mock */}
          <article className="hiw2-card" ref={setCard(2)}>
            <div className="hc-vis">
              <div className="chatmock">
                <div className="bub in">Is the calculator still available?</div>
                <div className="bub out">Yes! Used it for one semester.</div>
                <div className="bub in">Would you take ₹550?</div>
                <div className="bub out">Deal — library at 4?</div>
              </div>
            </div>
            <StepText {...STEPS[2]} />
          </article>

          {/* step 4 — meetup photo */}
          <article className="hiw2-card" ref={setCard(3)}>
            <div className="hc-vis hc-vis-photo">
              <img
                src="/landing/hero-exchange.jpg"
                alt="Students meeting on campus to exchange academic items"
                width="800"
                height="600"
                loading="lazy"
                decoding="async"
              />
              <span className="meet-tag"><Icon name="pin" />Library steps · 4:00 PM</span>
            </div>
            <StepText {...STEPS[3]} />
          </article>
        </div>

        <div className="hiw2-bar" aria-hidden="true"><i ref={barRef} /></div>
      </div>
    </section>
  );
}

function StepText({ n, title, text }) {
  return (
    <div className="hc-copy">
      <span className="hc-n">{n}</span>
      <h3>{title}</h3>
      <p>{text}</p>
    </div>
  );
}
