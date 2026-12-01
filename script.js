/* Shared script for all three pages. Needs GSAP + ScrollTrigger (loaded before this file). */
(() => {
  if (innerWidth > 520) return;                       // desktop: CSS shows "Please open this on your phone"
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const card = $('.card'), env = $('#env');
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.defaults({ scroller: card });         // scroll effects happen inside the card

  /* ---------- Progress dots ---------- */
  const n = +document.body.dataset.p;
  const dotsEl = $('.dots');
  dotsEl.setAttribute('aria-label', `Page ${n} of 3`);
  dotsEl.innerHTML = [1, 2, 3].map(i => `<i class="${i === n ? 'on' : ''}"></i>`).join('');

  /* ---------- Typewriter ---------- */
  $$('.tw').forEach(el => { el.dataset.t = el.textContent; if (!RM) el.textContent = ''; });
  const type = el => new Promise(done => {
    const t = el.dataset.t; let i = 0;
    if (RM) { el.textContent = t; return done(); }
    el.classList.add('cur');
    (function step() {
      el.textContent = t.slice(0, ++i);
      if (i < t.length) setTimeout(step, 34);
      else { el.classList.remove('cur'); done(); }
    })();
  });
  async function typeAll() {
    for (const el of $$('.tw')) {
      await type(el);
      const r = el.nextElementSibling;                // rest of the paragraph fades in after the typed line
      if (r && r.classList.contains('rest')) RM ? (r.style.opacity = 1) : gsap.to(r, { opacity: 1, duration: 1.2 });
    }
    ScrollTrigger.refresh();
  }

  /* ---------- Scroll fade-ins (GSAP + ScrollTrigger) ---------- */
  function fades() {
    if (RM) { $$('.rest').forEach(r => r.style.opacity = 1); return; }
    $$('.card p').forEach(p => gsap.from(p, { opacity: 0, y: 26, duration: .9, ease: 'power2.out',
      scrollTrigger: { trigger: p, start: 'top 94%' } }));
    const bye = $('.bye');                            // Page 3 ending: slow fade, glow (CSS) and calmer particles
    if (bye) gsap.from(bye, { opacity: 0, scale: .92, duration: 3.5, ease: 'power1.out',
      scrollTrigger: { trigger: bye, start: 'top 90%', onEnter: () => gsap.to(P, { speed: .15, duration: 4 }) } });
  }

  /* ---------- Particles (canvas, 36 soft glows) ---------- */
  const cv = $('#fx'), cx = cv.getContext('2d'), P = { speed: 1 };
  let W, H;
  const spr = document.createElement('canvas'); spr.width = spr.height = 32;   // pre-rendered glow sprite
  { const g = spr.getContext('2d'), r = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    r.addColorStop(0, 'rgba(255,236,214,1)'); r.addColorStop(.4, 'rgba(232,180,160,.45)'); r.addColorStop(1, 'rgba(232,180,160,0)');
    g.fillStyle = r; g.fillRect(0, 0, 32, 32); }
  const size = () => { W = cv.width = innerWidth; H = cv.height = innerHeight; };
  size(); addEventListener('resize', size);
  const dots = Array.from({ length: 36 }, () => ({ x: Math.random() * W, y: Math.random() * H, s: 8 + Math.random() * 16,
    v: .15 + Math.random() * .45, d: .3 + Math.random() * .7, a: .3 + Math.random() * .6, ph: Math.random() * 6.28 }));

  /* ---------- Parallax (scroll, touch, tilt) ---------- */
  const T = { x: 0, ty: 0, sy: 0 }, C = { x: 0, y: 0 }, g1 = $('.g1'), g2 = $('.g2');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  if (!RM) {
    addEventListener('deviceorientation', e => { T.x = clamp((e.gamma || 0) * .8, -30, 30); T.ty = clamp(((e.beta || 0) - 45) * .5, -30, 30); });
    addEventListener('touchmove', e => { T.x = (e.touches[0].clientX / innerWidth - .5) * 40; }, { passive: true });
    card.addEventListener('scroll', () => { T.sy = card.scrollTop * .08; }, { passive: true });
  }

  function tick(_, dt) {
    const k = Math.min(dt, 50) / 16.7 * P.speed;
    C.x += (T.x - C.x) * .06; C.y += (T.ty - T.sy - C.y) * .06;
    g1.style.transform = `translate3d(${C.x * .6}px,${C.y * .6}px,0)`;        // background layers: different speeds
    g2.style.transform = `translate3d(${-C.x * 1.2}px,${-C.y * 1.2}px,0)`;
    cx.clearRect(0, 0, W, H);
    for (const o of dots) {
      o.y -= o.v * k; o.ph += .02 * k;
      if (o.y < -20) { o.y = H + 20; o.x = Math.random() * W; }
      cx.globalAlpha = o.a * (.7 + .3 * Math.sin(o.ph * 2));
      cx.drawImage(spr, o.x + Math.sin(o.ph) * 14 + C.x * o.d - o.s / 2, o.y + C.y * o.d - o.s / 2, o.s, o.s);
    }
  }
  RM ? tick(0, 16) : gsap.ticker.add(tick);

  /* ---------- Page entrance ---------- */
  function enter() {
    document.body.classList.remove('intro');
    if (!RM) gsap.from('.app', { opacity: 0, duration: .8, clearProps: 'opacity' });
    fades(); typeAll();
  }

  /* ---------- Envelope intro (Page 1) ---------- */
  if (env) {
    const S = gsap.utils.selector(env), box = $('.e-box');
    env.addEventListener('click', () => {
      try { DeviceOrientationEvent.requestPermission && DeviceOrientationEvent.requestPermission(); } catch (e) {}
      $('.e-hint').style.visibility = 'hidden';
      if (RM) { env.style.display = 'none'; return enter(); }
      box.style.animationPlayState = 'paused';
      gsap.timeline({ onComplete: () => { env.style.display = 'none'; } })
        .to(S('.e-seal'), { scale: 1.2, duration: .2, yoyo: true, repeat: 1 })                    // seal pulses…
        .to(S('.sa'), { x: -18, y: 14, rotate: -25, opacity: 0, duration: .6, ease: 'power2.in' }, '<.2')   // …and cracks
        .to(S('.sb'), { x: 18, y: 14, rotate: 25, opacity: 0, duration: .6, ease: 'power2.in' }, '<')
        .to(S('.e-flap'), { rotateX: 180, duration: .9, ease: 'power2.inOut' }, '-=.2')             // 3D flap
        .set(S('.e-flap'), { zIndex: 0 }, '<.45')
        .to(S('.e-letter'), { y: -150, duration: .9, ease: 'power2.out' })                          // letter slides out
        .to(S('.e-letter'), { scale: 1.25, opacity: 0, duration: .5 })
        .to(env, { opacity: 0, duration: .6 }, '<')                                                 // envelope fades away
        .add(enter, '-=.3');
    }, { once: true });
  } else enter();

  /* ---------- Page transitions ---------- */
  $$('[data-go]').forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    if (RM) return (location.href = a.href);
    gsap.to('.app', { opacity: 0, duration: .45, ease: 'power1.in', onComplete: () => (location.href = a.href) });
  }));
  addEventListener('pageshow', e => { if (e.persisted) gsap.set('.app', { opacity: 1 }); });
})();
