import { useEffect, useState } from 'react';
import Hero from '../../components/landing/Hero';
import AboutSection from '../../components/landing/AboutSection';
import MarketplaceSection from '../../components/landing/MarketplaceSection';
import BenefitsSection from '../../components/landing/BenefitsSection';
import HowItWorksSection from '../../components/landing/HowItWorksSection';
import SafetySection from '../../components/landing/SafetySection';
import FaqSection from '../../components/landing/FaqSection';
import FinalCtaSection from '../../components/landing/FinalCtaSection';
import MobileCta from '../../components/landing/MobileCta';
import { prefersReducedMotion } from '../../components/landing/hooks';

// Thin reading-progress bar tied to the landing page scroll position.
function ScrollProgress() {
  const [p, setP] = useState(0);
  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    let ticking = false;
    const frame = () => {
      ticking = false;
      const h = document.documentElement.scrollHeight - window.innerHeight;
      setP(h > 0 ? Math.min(1, window.scrollY / h) : 0);
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(frame);
      }
    };
    frame();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);
  return <div className="land-progress" aria-hidden="true"><i style={{ transform: `scaleX(${p})` }} /></div>;
}

// Public landing page. The `.pub` theme wrapper, header and footer come from AuthLayout.
export default function Welcome() {
  return (
    <>
      <ScrollProgress />
      <main id="main">
        <Hero />
        <AboutSection />
        <MarketplaceSection />
        <HowItWorksSection />
        <BenefitsSection />
        <SafetySection />
        <FaqSection />
        <FinalCtaSection />
      </main>
      <MobileCta />
    </>
  );
}
