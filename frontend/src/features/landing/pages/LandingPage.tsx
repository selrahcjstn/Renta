import { useEffect } from 'react';
import { AudienceSection } from '../components/Audience';
import { Faq, FinalCta, LandingFooter, Promises } from '../components/Closing';
import { CategoryMarquee, DiscoverDemo } from '../components/DiscoverDemo';
import { Hero } from '../components/Hero';
import { HowItWorks } from '../components/HowItWorks';
import { LandingNav } from '../components/LandingNav';
import { MeetPip } from '../components/MeetPip';

/**
 * Public marketing page at "/". Sections, top to bottom:
 * hero search → live discovery demo → how it works → renters/owners → Pip → promises → FAQ → CTA.
 */
export function LandingPage() {
  useEffect(() => {
    document.title = 'Renta — Rent anything, right around you';
    const root = document.documentElement;
    root.style.scrollBehavior = 'smooth';
    return () => {
      root.style.scrollBehavior = '';
    };
  }, []);

  return (
    <div className="overflow-x-clip bg-canvas">
      <a href="#discover" className="sr-only z-[60] rounded-md bg-surface px-4 py-2 focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
        Skip to content
      </a>
      <LandingNav />
      <main>
        <Hero />
        <CategoryMarquee />
        <DiscoverDemo />
        <HowItWorks />
        <AudienceSection />
        <MeetPip />
        <Promises />
        <Faq />
        <FinalCta />
      </main>
      <LandingFooter />
    </div>
  );
}
