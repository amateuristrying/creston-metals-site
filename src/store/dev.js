/* Dev-only capture helpers; stripped from production builds.
   ?settle      plays every timeline 40x faster and completes reveals that
                wait for scroll, so captures show finished frames
   ?theme=dark  opens the page in the night theme */
export function devCapture(gsap, ScrollTrigger) {
  if (!import.meta.env.DEV) return;
  window.__gsap = gsap;
  window.__ScrollTrigger = ScrollTrigger;
  const params = new URLSearchParams(location.search);
  if (params.get('theme') === 'dark') delete document.documentElement.dataset.theme;
  if (!params.has('settle')) return;
  gsap.globalTimeline.timeScale(40);
  if (!ScrollTrigger) return;
  // once the page has built its triggers, fire every one-shot reveal now;
  // pinned and scrubbed sequences stay tied to scroll
  setTimeout(() => {
    ScrollTrigger.getAll().forEach((st) => {
      if (st.vars.pin || st.vars.scrub) return;
      if (st.animation) st.animation.progress(1);
      else st.vars.onEnter?.(st);
    });
  }, 1200);
}
