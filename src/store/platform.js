import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/archivo/wdth-italic.css';
import '@fontsource-variable/jetbrains-mono/index.css';
import '../styles/tokens.css';
import '../styles/base.css';
import './tokens.css';
import './chrome.css';
import './platform.css';

import gsap from 'gsap';
import { devCapture } from './dev.js';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { initTheme, initButtons } from '../js/ui.js';
import { initPageLinks } from '../js/page-motion.js';
import { initStoreChrome } from './chrome.js';

gsap.registerPlugin(ScrollTrigger, SplitText, DrawSVGPlugin);
devCapture(gsap, ScrollTrigger);

const $ = (s, scope = document) => scope.querySelector(s);
const $$ = (s, scope = document) => [...scope.querySelectorAll(s)];
// ?still (dev only) renders what reduced-motion visitors see: every element in its final state
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches || (import.meta.env.DEV && new URLSearchParams(location.search).has('still'));

initTheme();
initButtons();
initPageLinks();
initStoreChrome();

/* contents: the current section is marked, and a gold rule fills as you read */
function initToc() {
  const links = $$('.pf-toc a');
  const sections = links.map((a) => $(a.getAttribute('href')));
  sections.forEach((sec, i) => {
    ScrollTrigger.create({
      trigger: sec,
      start: 'top 40%',
      end: 'bottom 40%',
      onToggle: (self) => {
        if (self.isActive) links.forEach((l, j) => l.setAttribute('aria-current', String(i === j)));
      },
    });
  });
  gsap.to('.pf-toc__progress span', {
    scaleY: 1,
    ease: 'none',
    scrollTrigger: { trigger: '.pf-body', start: 'top 40%', end: 'bottom 60%', scrub: 0.3 },
  });
}

async function start() {
  await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 2500))]);
  initToc();
  if (reduced) return;

  SplitText.create('.pf-title', {
    type: 'lines,words,chars',
    mask: 'lines',
    autoSplit: true,
    onSplit(self) {
      const tl = gsap.timeline();
      tl.from(self.lines, { yPercent: 118, rotate: 2, transformOrigin: '0% 100%', duration: 1.2, ease: 'expo.out', stagger: 0.09 });
      tl.from(self.chars.filter((c) => c.closest('em')), { yPercent: -40, skewX: -24, opacity: 0, duration: 0.7, ease: 'back.out(2.2)', stagger: 0.02 }, 0.4);
      return tl;
    },
  });
  gsap.from('[data-fade]', { opacity: 0, y: 20, duration: 1, ease: 'expo.out', delay: 0.5 });

  // section heads rise as they arrive
  $$('.pf-h2').forEach((h) => {
    SplitText.create(h, {
      type: 'lines',
      mask: 'lines',
      autoSplit: true,
      onSplit: (self) => gsap.from(self.lines, { yPercent: 110, duration: 1, ease: 'expo.out', stagger: 0.08, scrollTrigger: { trigger: h, start: 'top 88%', once: true } }),
    });
  });

  // records and tables: rows land one after another
  $$('[data-rows]').forEach((block) => {
    const rows = $$(':scope > div, tbody tr', block);
    gsap.from(rows, { opacity: 0, y: 14, duration: 0.7, ease: 'expo.out', stagger: 0.05, scrollTrigger: { trigger: block, start: 'top 85%', once: true } });
  });

  // the diagram: boxes settle, then each connection draws in the direction the data flows
  const diagram = $('[data-diagram]');
  gsap
    .timeline({ scrollTrigger: { trigger: diagram, start: 'top 75%', once: true } })
    .from($$('[data-node]', diagram), { opacity: 0, y: 12, duration: 0.6, ease: 'expo.out', stagger: 0.06 })
    .from($$('[data-link]', diagram), { drawSVG: 0, duration: 0.6, ease: 'power2.inOut', stagger: 0.08 }, 0.4);

  gsap.from('[data-phase]', { opacity: 0, x: -20, duration: 0.9, ease: 'expo.out', stagger: 0.12, scrollTrigger: { trigger: '.pf-phases', start: 'top 85%', once: true } });
}

start();
