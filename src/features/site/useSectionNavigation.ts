'use client';

import { useCallback, useEffect } from 'react';
import { SITE_CONTENT } from '@/data/site-content';

const VALID_SECTION_IDS = new Set(SITE_CONTENT.navLinks.map((item) => item.id));

function resolveSectionId(rawId: string): string | null {
  if (VALID_SECTION_IDS.has(rawId)) return rawId;
  return null;
}

export function useSectionNavigation() {
  const scrollToSection = useCallback((sectionId: string, updateHash = true) => {
    const validId = resolveSectionId(sectionId);
    if (!validId) return;

    const target = document.getElementById(validId);
    if (!target) return;

    const headerHeight = document.querySelector('.site-header')?.getBoundingClientRect().height ?? 76;
    const top = validId === 'home'
      ? 0
      : Math.max(0, target.getBoundingClientRect().top + window.scrollY - headerHeight);

    window.scrollTo({ top, behavior: 'smooth' });

    if (updateHash) {
      const hash = `#${validId}`;
      if (window.location.hash !== hash) window.history.pushState(null, '', hash);
    }
  }, []);

  useEffect(() => {
    const syncInitialSection = () => {
      const id = window.location.hash.replace('#', '');
      if (id && resolveSectionId(id)) {
        window.setTimeout(() => scrollToSection(id, false), 80);
      }
    };

    const handleHashNavigation = () => {
      const id = window.location.hash.replace('#', '');
      if (!resolveSectionId(id)) return;
      window.setTimeout(() => scrollToSection(id, false), 80);
    };

    const sections = SITE_CONTENT.navLinks
      .map((item) => document.getElementById(item.id))
      .filter((section): section is HTMLElement => section !== null);
    let scrollFrame = 0;

    const handleScroll = () => {
      if (scrollFrame) return;
      scrollFrame = window.requestAnimationFrame(() => {
        scrollFrame = 0;
        if (!sections.length) return;

        const headerHeight = document.querySelector('.site-header')?.getBoundingClientRect().height ?? 76;
        const activationLine = Math.max(headerHeight, window.innerHeight * 0.45);
        let currentSection = sections[0];

        for (const section of sections) {
          if (section.getBoundingClientRect().top > activationLine) break;
          currentSection = section;
        }

        const hash = `#${currentSection.id}`;
        if (window.location.hash !== hash && !(currentSection.id === 'home' && !window.location.hash)) {
          window.history.replaceState(window.history.state, '', hash);
        }
      });
    };

    syncInitialSection();
    window.addEventListener('hashchange', handleHashNavigation);
    window.addEventListener('popstate', handleHashNavigation);
    window.addEventListener('scroll', handleScroll, { passive: true });

    const handleAnchorClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = (event.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="#"]');
      if (!anchor) return;
      const id = anchor.getAttribute('href')?.replace('#', '');
      if (!id || !resolveSectionId(id)) return;
      event.preventDefault();
      scrollToSection(id);
    };

    document.addEventListener('click', handleAnchorClick);
    return () => {
      window.removeEventListener('hashchange', handleHashNavigation);
      window.removeEventListener('popstate', handleHashNavigation);
      window.removeEventListener('scroll', handleScroll);
      if (scrollFrame) window.cancelAnimationFrame(scrollFrame);
      document.removeEventListener('click', handleAnchorClick);
    };
  }, [scrollToSection]);

  return scrollToSection;
}
