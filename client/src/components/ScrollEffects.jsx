import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const REVEAL_SELECTOR = [
  '.section-head',
  '.cta-banner',
  '.feature-card',
  '.step-card',
  '.spec-item',
  '.panel',
  '.category-tile',
  '.upcoming-card',
  '.car-card',
].join(', ');

export default function ScrollEffects() {
  const { pathname } = useLocation();

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    const context = gsap.context(() => {
      const heroBits = gsap.utils.toArray('.page-hero .breadcrumb-icb, .page-hero .eyebrow, .page-hero h1, .page-hero p');
      if (heroBits.length) {
        gsap.from(heroBits, { y: 26, opacity: 0, duration: 0.75, stagger: 0.08, ease: 'power3.out' });
      }

      gsap.fromTo(
        'main',
        { opacity: 0, y: 14 },
        { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out', clearProps: 'transform,opacity' }
      );

      const targets = gsap.utils.toArray(REVEAL_SELECTOR).filter((element) => {
        if (element.closest('.reveal') || element.closest('.hero') || element.closest('.swiper')) return false;
        return true;
      });

      if (targets.length) {
        ScrollTrigger.batch(targets, {
          start: 'top 92%',
          once: true,
          onEnter: (batch) =>
            gsap.fromTo(
              batch,
              { y: 30, opacity: 0 },
              {
                y: 0,
                opacity: 1,
                duration: 0.7,
                stagger: 0.06,
                ease: 'power2.out',
                clearProps: 'transform',
                overwrite: true,
              }
            ),
        });
      }
    });

    const refresh = () => ScrollTrigger.refresh();
    window.addEventListener('load', refresh);
    const timer = window.setTimeout(refresh, 450);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('load', refresh);
      context.revert();
    };
  }, [pathname]);

  return null;
}
