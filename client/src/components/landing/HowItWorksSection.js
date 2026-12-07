import { useCallback, useEffect, useRef, useState } from 'react';
import { Art, Icon } from './Icon';
import { prefersReducedMotion, wait } from './hooks';

const SEARCH_TEXT = 'Scientific Calculator';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
// scroll progress (0-1) at which each step card activates in the desktop story
const STEP_AT = [0.02, 0.22, 0.48, 0.72];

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
    return () => {
      alive.current = false;
    };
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
      await wait(65);
    }
    if (alive.current) setShowResults(true);
  }, []);

  // activate each step when it comes into view (mobile / tablet / reduced motion)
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
          if (en.target === cards[0]) startTyping();
        }),
      { threshold: 0.45 }
    );
    cards.forEach((c) => io.observe(c));
    return () => io.disconnect();
  }, [startTyping]);

  // desktop: vertical scroll drives a horizontal track
  useEffect(() => {
    const section = sectionRef.current;
    const track = trackRef.current;
    const bar = barRef.current;
    if (!section || !track || !bar) return undefined;
    const desk = window.matchMedia('(min-width:1000px) and (min-height:700px) and (prefers-reduced-motion:no-preference)');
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
      const dist = Math.max(0, track.scrollWidth - window.innerWidth);
      track.style.transform = `translate3d(${-hp * dist}px,0,0)`;
      bar.style.transform = `scaleX(${hp})`;
      if (hp > 0.04) startTyping();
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
  }, [startTyping]);

  const setCard = (i) => (el) => {
    cardRefs.current[i] = el;
  };

  return (
    <section className="hiw white" id="how" aria-labelledby="t-how" ref={sectionRef}>
      <div className="hiw-stick">
        <div className="wrap sh" style={{ marginBottom: 0 }}>
          <span className="eb" data-rv><Icon name="rocket" />How it works</span>
          <h2 className="h2" id="t-how" data-rv="mask">From need to access in four simple steps.</h2>
        </div>
        <div className="hiw-track" id="hiwTrack" ref={trackRef}>
          <article className="hw" ref={setCard(0)}>
            <div className={`hw-vis${showResults ? ' show' : ''}`} id="hw1">
              <div className="tbox">
                <Icon name="search" />
                <span id="typed">{typed}</span>
                <i className="caret" />
              </div>
              <div id="res1">
                <div className="rrow">
                  <span className="th"><Art name="calc" /></span>
                  <span><b>Scientific Calculator</b><small>ABC College · Like New</small></span>
                  <span className="p">₹600</span>
                </div>
                <div className="rrow" style={{ marginTop: 8 }}>
                  <span className="th"><Art name="calc" /></span>
                  <span><b>Scientific Calculator</b><small>ABC College · Good</small></span>
                  <span className="p">₹520</span>
                </div>
              </div>
            </div>
            <div><div className="hw-n">01</div><h3>Discover</h3><p>Search for what you need.</p></div>
          </article>
          <article className="hw" ref={setCard(1)}>
            <div className="hw-vis">
              <div className="prof">
                <span className="avatar">AM</span>
                <div><b>Aarav M.</b><div className="mute" style={{ fontSize: '.88rem' }}>B.Tech · ABC College</div></div>
              </div>
              <span className="vbig"><Icon name="check" />Verified Student</span>
              <div className="mc-row"><span className="rate"><Icon name="star" />4.8</span><span className="chip">Member of ABC College</span></div>
            </div>
            <div><div className="hw-n">02</div><h3>Verify</h3><p>See who you&apos;re dealing with.</p></div>
          </article>
          <article className="hw" ref={setCard(2)}>
            <div className="hw-vis">
              <div className="msgs">
                <div className="msg a" style={{ '--k': 0 }}>Is this still available?</div>
                <div className="msg b" style={{ '--k': 1 }}>Yes! Can we meet near the library?</div>
                <div className="msg a" style={{ '--k': 2 }}>Sure. Would you take ₹550?</div>
              </div>
            </div>
            <div><div className="hw-n">03</div><h3>Connect</h3><p>Chat, ask questions and make an offer.</p></div>
          </article>
          <article className="hw" ref={setCard(3)}>
            <div className="hw-vis" style={{ padding: 0 }}>
              <span className="loc-tag"><Icon name="pin" />Library Entrance</span>
              <div className="swap-vis">
                <svg className="st-art" viewBox="0 0 70 140" aria-hidden="true" preserveAspectRatio="xMaxYMax meet">
                  <use href="#stu" width="70" height="140" style={{ '--shirt': '#5B3DF5', '--skin': '#B7785A', '--hair': '#1A1420', '--pack': '#F6B04A' }} />
                </svg>
                <svg className="st-art" viewBox="0 0 70 140" aria-hidden="true" preserveAspectRatio="xMinYMax meet" style={{ transform: 'scaleX(-1)' }}>
                  <use href="#stu" width="70" height="140" style={{ '--shirt': '#fff', '--skin': '#8C593D', '--hair': '#120D10', '--pack': '#2D6BFF' }} />
                </svg>
                <svg className="item" viewBox="0 0 120 120" aria-hidden="true"><use href="#a-calc" width="120" height="120" /></svg>
              </div>
            </div>
            <div><div className="hw-n">04</div><h3>Exchange</h3><p>Meet at a convenient campus location.</p></div>
          </article>
          <div className="hw-end"><span>Simple.</span><span>Local.</span><span>Student-focused.</span></div>
        </div>
        <div className="hiw-bar" aria-hidden="true"><i id="hiwBar" ref={barRef} /></div>
      </div>
    </section>
  );
}
