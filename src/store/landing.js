import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/archivo/wdth-italic.css';
import '@fontsource-variable/jetbrains-mono/index.css';
import '../styles/tokens.css';
import '../styles/base.css';
import './tokens.css';
import './chrome.css';
import './landing.css';

import gsap from 'gsap';
import { devCapture } from './dev.js';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { ScrambleTextPlugin } from 'gsap/ScrambleTextPlugin';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import { initTheme, initButtons, initMagnetic } from '../js/ui.js';
import { initPageLinks } from '../js/page-motion.js';
import { createReadout } from './readout.js';
import { initStoreChrome } from './chrome.js';

gsap.registerPlugin(ScrollTrigger, SplitText, ScrambleTextPlugin, DrawSVGPlugin, MotionPathPlugin);
devCapture(gsap, ScrollTrigger);

const $ = (s, scope = document) => scope.querySelector(s);
const $$ = (s, scope = document) => [...scope.querySelectorAll(s)];
// ?still (dev only) renders what reduced-motion visitors see: every element in its final state
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches || (import.meta.env.DEV && new URLSearchParams(location.search).has('still'));
const DIGITS = '0123456789';

initTheme();
initButtons();
initMagnetic();
initPageLinks();
initStoreChrome();

/* ---------- headings: lines rise out of a mask, the gold phrase snaps upright last ---------- */
function riseTitle(el, scrollTrigger, delay = 0) {
  if (!el || reduced) return;
  SplitText.create(el, {
    type: 'lines,words,chars',
    mask: 'lines',
    linesClass: 'line',
    autoSplit: true,
    onSplit(self) {
      const tl = gsap.timeline({ delay, scrollTrigger });
      tl.from(self.lines, { yPercent: 118, rotate: 2, transformOrigin: '0% 100%', duration: 1.2, ease: 'expo.out', stagger: 0.09 });
      const em = self.chars.filter((c) => c.closest('em'));
      if (em.length) tl.from(em, { yPercent: -40, skewX: -24, opacity: 0, duration: 0.7, ease: 'back.out(2.2)', stagger: 0.02 }, 0.4);
      return tl;
    },
  });
}

/* ---------- hero: the scale settles ---------- */
function initHero() {
  const box = $('[data-readout]');
  const readout = createReadout($('[data-readout-figure]', box));
  const state = $('[data-readout-state]', box);
  const word = $('[data-readout-word]', box);
  const lamp = $('.readout__lamp', state);
  const target = Number(box.dataset.value);

  const stable = () => {
    state.classList.remove('is-weighing');
    state.classList.add('is-stable');
    word.textContent = 'Stable';
  };

  if (reduced) {
    readout.set(target);
    stable();
    return;
  }

  readout.set(0);
  state.classList.add('is-weighing');
  const load = { v: 0 };
  const show = () => readout.set(load.v);
  // a loaded truck: the reading runs past, swings back, then holds
  gsap
    .timeline({ delay: 0.25 })
    .to(load, { v: target * 1.0188, duration: 1.7, ease: 'power3.out', onUpdate: show })
    .to(load, { v: target * 0.9957, duration: 0.55, ease: 'sine.inOut', onUpdate: show })
    .to(load, { v: target, duration: 0.7, ease: 'power2.out', onUpdate: show })
    .add(stable)
    .fromTo(lamp, { scale: 2.4 }, { scale: 1, duration: 0.9, ease: 'expo.out' })
    .fromTo(box, { y: 2 }, { y: 0, duration: 0.5, ease: 'power2.out' }, '<');

  gsap.from(box, { opacity: 0, y: 30, duration: 1.2, ease: 'expo.out' });
  riseTitle($('.sx-hero [data-title]'), undefined, 0.5);
  gsap.from('.sx-hero [data-fade]', { opacity: 0, y: 24, duration: 1.1, ease: 'expo.out', stagger: 0.1, delay: 1 });

  // leaving the hero, the scale sinks back as the page takes over
  const out = { trigger: '.sx-hero', start: 'top top', end: 'bottom top', scrub: true };
  gsap.to(box, { scale: 0.94, yPercent: -8, ease: 'none', scrollTrigger: out });
  gsap.to('.sx-hero__glow', { yPercent: 40, opacity: 0, ease: 'none', scrollTrigger: out });
}

/* ---------- received, moved, sold: the stock re-weighs as you scroll ---------- */
function initWeigh() {
  const section = $('[data-weigh]');
  const box = $('[data-weigh-readout]', section);
  const readout = createReadout($('[data-readout-figure]', box));
  const yards = { a: $('[data-yard="a"]', box), b: $('[data-yard="b"]', box) };
  const stages = $$('[data-stage]', section);
  const slips = $$('[data-slip]', section);
  const stock = { v: 100, a: 100, b: 0 };
  const render = () => {
    readout.set(stock.v);
    yards.a.textContent = stock.a.toFixed(3);
    yards.b.textContent = stock.b.toFixed(3);
  };

  if (reduced) {
    section.classList.add('is-static');
    Object.assign(stock, { v: 112.5, a: 104.3, b: 8.2 });
    render();
    return;
  }
  render();

  const parts = stages.map((stage) => ({
    chars: SplitText.create($('.sx-stage__title', stage), { type: 'chars', mask: 'chars', charsClass: 'char' }).chars,
    body: $('p', stage),
  }));
  gsap.set(stages, { visibility: 'visible' });
  parts.slice(1).forEach((p) => {
    gsap.set(p.chars, { yPercent: 110 });
    gsap.set(p.body, { opacity: 0, y: 16 });
  });
  gsap.set(slips, { yPercent: -102 });

  const gap = 16;
  const below = (...list) => () => list.reduce((sum, s) => sum + s.offsetHeight + gap, 0);
  const scramble = (slip, at) => {
    $$('[data-scramble]', slip).forEach((dd) => {
      tl.to(dd, { duration: 0.35, scrambleText: { text: dd.textContent, chars: DIGITS, revealDelay: 0.15 } }, at);
    });
  };
  const swap = (from, to, at) => {
    tl.to(parts[from].chars, { yPercent: -110, duration: 0.22, stagger: 0.012, ease: 'power2.in' }, at)
      .to(parts[from].body, { opacity: 0, y: -12, duration: 0.18 }, at)
      .to(parts[to].chars, { yPercent: 0, duration: 0.32, stagger: 0.014, ease: 'power3.out' }, at + 0.16)
      .to(parts[to].body, { opacity: 1, y: 0, duration: 0.25, ease: 'power2.out' }, at + 0.24);
  };

  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: section,
      pin: '.sx-weigh__pin',
      start: 'top top',
      end: () => `+=${window.innerHeight * 3.2}`,
      scrub: 0.6,
      anticipatePin: 1,
      invalidateOnRefresh: true,
    },
  });

  // received: the slip prints, then 24.5 t joins Yard A
  tl.to(slips[0], { yPercent: 0, duration: 0.6, ease: 'power1.out' }, 0.1);
  scramble(slips[0], 0.3);
  tl.to(stock, { v: 124.5, a: 124.5, duration: 0.5, ease: 'power2.out', onUpdate: render }, 0.5);

  // moved: the total holds, the yards rebalance
  swap(0, 1, 1.2);
  tl.to(slips[0], { y: below(slips[1]), opacity: 0.4, duration: 0.6 }, 1.3)
    .to(slips[1], { yPercent: 0, duration: 0.6, ease: 'power1.out' }, 1.3);
  scramble(slips[1], 1.5);
  tl.to(stock, { a: 116.3, b: 8.2, duration: 0.5, ease: 'power2.out', onUpdate: render }, 1.65);

  // sold: 12 t leaves Yard A on a tax invoice
  swap(1, 2, 2.4);
  tl.to(slips[0], { y: below(slips[1], slips[2]), opacity: 0.15, duration: 0.6 }, 2.5)
    .to(slips[1], { y: below(slips[2]), opacity: 0.4, duration: 0.6 }, 2.5)
    .to(slips[2], { yPercent: 0, duration: 0.6, ease: 'power1.out' }, 2.5);
  scramble(slips[2], 2.7);
  tl.to(stock, { v: 112.5, a: 104.3, duration: 0.5, ease: 'power2.out', onUpdate: render }, 2.85).to({}, { duration: 0.4 }, 3.4);
}

/* ---------- Indian trade: codes resolve, rates count up ---------- */
function initTrade() {
  riseTitle($('.sx-trade [data-title]'), { trigger: '.sx-trade', start: 'top 80%', once: true });
  if (reduced) return;
  const rows = $$('[data-hsn] tbody tr');
  gsap.set(rows, { opacity: 0, y: 18 });
  ScrollTrigger.create({
    trigger: '[data-hsn]',
    start: 'top 85%',
    once: true,
    onEnter() {
      gsap.to(rows, { opacity: 1, y: 0, duration: 0.9, ease: 'expo.out', stagger: 0.08 });
      rows.forEach((row, i) => {
        const code = $('[data-code]', row);
        gsap.to(code, { duration: 1.1, delay: i * 0.08, scrambleText: { text: code.textContent, chars: DIGITS, revealDelay: 0.4, speed: 0.5 } });
        const rate = $('[data-rate]', row);
        const n = { v: 0 };
        gsap.to(n, { v: Number(rate.dataset.rate), duration: 1.2, delay: 0.2 + i * 0.08, ease: 'power3.out', onUpdate: () => (rate.textContent = `${Math.round(n.v)}%`) });
      });
    },
  });
  gsap.from('[data-fact]', { opacity: 0, y: 28, duration: 1, ease: 'expo.out', stagger: 0.12, scrollTrigger: { trigger: '.sx-facts', start: 'top 85%', once: true } });
}

/* ---------- every screen: devices draw in, a receipt syncs phone → tablet → web ---------- */
function initDevices() {
  const section = $('[data-devices]');
  riseTitle($('[data-title]', section), { trigger: section, start: 'top 80%', once: true });
  gsap.from($('.sx-body', section), { opacity: 0, y: 20, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: section, start: 'top 75%', once: true } });

  const firstRow = (name) => $(`[data-rows="${name}"] .dev__row`, section);
  const rows = { phone: firstRow('phone'), tab: firstRow('tab'), web: firstRow('web') };
  const dot = $('.sync__dot', section);
  if (reduced) {
    Object.values(rows).forEach((r) => r.classList.add('is-synced'));
    gsap.set(dot, { opacity: 0 });
    return;
  }

  const mark = (p) => {
    rows.phone.classList.toggle('is-new', p > 0.42);
    rows.tab.classList.toggle('is-synced', p > 0.7);
    rows.web.classList.toggle('is-synced', p > 0.96);
  };
  gsap
    .timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: section, start: 'top 70%', end: 'bottom 75%', scrub: 0.6, onUpdate: (self) => mark(self.progress) },
    })
    .from($$('[data-draw]', section), { drawSVG: 0, duration: 0.4, stagger: 0.03 }, 0)
    .from($$('.dev__row', section), { opacity: 0, x: -12, duration: 0.15, stagger: 0.012 }, 0.2)
    .from('.sync__path', { opacity: 0, duration: 0.1 }, 0.4)
    .fromTo(dot, { opacity: 0 }, { opacity: 1, duration: 0.03 }, 0.42)
    .to(dot, { motionPath: { path: '#sync-path', align: '#sync-path', alignOrigin: [0.5, 0.5] }, duration: 0.55 }, 0.42);
}

function initClose() {
  riseTitle($('.sx-close [data-title]'), { trigger: '.sx-close', start: 'top 80%', once: true });
}

async function start() {
  await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 2500))]);
  initHero();
  initWeigh();
  initTrade();
  initDevices();
  initClose();
  ScrollTrigger.refresh();
}

start();
