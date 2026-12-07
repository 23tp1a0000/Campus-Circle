import Hero from '../../components/landing/Hero';
import AboutSection from '../../components/landing/AboutSection';
import BenefitsSection from '../../components/landing/BenefitsSection';
import HowItWorksSection from '../../components/landing/HowItWorksSection';
import SafetySection from '../../components/landing/SafetySection';
import FaqSection from '../../components/landing/FaqSection';
import FinalCtaSection from '../../components/landing/FinalCtaSection';
import MobileCta from '../../components/landing/MobileCta';

// Public landing page. The `.pub` theme wrapper, header and footer come from AuthLayout.
export default function Welcome() {
  return (
    <>
      <main id="main">
        <Hero />
        <AboutSection />
        <BenefitsSection />
        <HowItWorksSection />
        <SafetySection />
        <FaqSection />
        <FinalCtaSection />
      </main>
      <MobileCta />
    </>
  );
}
