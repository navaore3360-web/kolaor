/* Kolor FX: kinetic headings, drifting words, phones with live previews, tilt, confetti, sparkles, progress.
   Everything respects the "stop animations" toggle and prefers-reduced-motion. */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const reduced = () => root.classList.contains('a11y-motion') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;

  /* scroll progress */
  const prog = $('#prog');
  const onScroll = () => { const h = document.documentElement.scrollHeight - innerHeight; prog.style.transform = `scaleX(${h > 0 ? scrollY / h : 0})` };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* kinetic headings: split into words + drawn gold squiggle */
  $$('h2.h2').forEach(h => {
    const words = h.textContent.trim().split(/\s+/);
    h.setAttribute('aria-label', h.textContent.trim());
    h.innerHTML = words.map((w, i) => `<span class="kw" aria-hidden="true" style="--i:${i}">${w}</span>`).join(' ');
    h.insertAdjacentHTML('afterend', '<svg class="squig" viewBox="0 0 260 22" aria-hidden="true"><path d="M4 14 C 40 2, 70 22, 110 10 S 180 2, 210 14 S 245 18, 256 8"/></svg>');
  });
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); const s = e.target.nextElementSibling; if (s && s.classList.contains('squig')) s.classList.add('in'); io.unobserve(e.target) } }), { threshold: .4 });
  $$('h2.h2').forEach(h => io.observe(h));

  /* giant drifting words tied to scroll */
  const big = $$('.bigwords');
  big.forEach(b => { const w = b.dataset.words; b.innerHTML = [0, 1, 2].map(() => `<div>${(w + ' • ').repeat(3)}</div>`).join('') });
  function drift() {
    if (reduced()) return;
    big.forEach(b => { const r = b.getBoundingClientRect(); const k = (innerHeight - r.top) * .25; [...b.children].forEach((d, i) => d.style.transform = `translateX(${(i % 2 ? 1 : -1) * k - 200}px)`) });
  }
  addEventListener('scroll', () => requestAnimationFrame(drift), { passive: true }); drift();

  /* phones: live muted preview while in view + 3D tilt + shine */
  const PREV = { 'media/kolor-ep1.mp4': 'media/kolor-ep1-preview.mp4', 'media/podcastanya-ep1.mp4': 'media/podcastanya-ep1-preview.mp4', 'media/podcastanya-ep2.mp4': 'media/podcastanya-ep2-preview.mp4', 'media/chumash-ep1.mp4': 'media/chumash-ep1-preview.mp4', 'media/tanya-ep1.mp4': 'media/tanya-ep1-preview.mp4', 'media/tanya-ep2.mp4': 'media/tanya-ep2-preview.mp4' };
  const saveData = navigator.connection && navigator.connection.saveData;
  $$('.card-btn').forEach(btn => {
    btn.insertAdjacentHTML('beforeend', '<span class="shine" aria-hidden="true"></span>');
    const th = $('.thumb', btn);
    const src = PREV[btn.dataset.video];
    if (src && !saveData) {
      const v = document.createElement('video');
      Object.assign(v, { muted: true, loop: true, playsInline: true, preload: 'none' }); v.className = 'prev'; v.setAttribute('aria-hidden', 'true'); v.dataset.src = src;
      th.insertBefore(v, th.querySelector('.play'));
      th.insertAdjacentHTML('beforeend', '<span class="live-dot" aria-hidden="true">תצוגה</span>');
    }
    if (fine) {
      btn.addEventListener('pointermove', e => {
        if (reduced()) return; const r = btn.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        btn.style.setProperty('--ry', `${(x - .5) * 10}deg`); btn.style.setProperty('--rx', `${(.5 - y) * 8}deg`); btn.style.setProperty('--mx', x * 100 + '%'); btn.style.setProperty('--my', y * 100 + '%');
      });
      btn.addEventListener('pointerleave', () => { btn.style.setProperty('--ry', '0deg'); btn.style.setProperty('--rx', '0deg') });
    }
  });
  const vio = new IntersectionObserver(es => es.forEach(e => {
    const v = $('.prev', e.target); if (!v) return;
    if (e.isIntersecting && !reduced()) { if (!v.src) v.src = v.dataset.src; v.play().then(() => v.classList.add('on')).catch(() => {}) }
    else { v.pause(); v.classList.remove('on') }
  }), { threshold: .55 });
  $$('.thumb').forEach(t => vio.observe(t));
  new MutationObserver(() => { if (reduced()) $$('.prev').forEach(v => { v.pause(); v.classList.remove('on') }) }).observe(root, { attributes: true, attributeFilter: ['class'] });

  /* confetti (paper stars and strips in brand colors) */
  const cv = $('#confetti'), cx = cv.getContext('2d'); let parts = [], running = false;
  const COLS = ['#F2C35E', '#7A1E4A', '#2F6B3F', '#F9EFE1', '#4F6FE0'];
  function size() { const r = Math.min(devicePixelRatio || 1, 2); cv.width = innerWidth * r; cv.height = innerHeight * r; cx.setTransform(r, 0, 0, r, 0, 0) }
  addEventListener('resize', size); size();
  function burst(x, y, n = 70) {
    if (reduced()) return;
    for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, s = 4 + Math.random() * 9; parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 6, r: Math.random() * 6.28, vr: (Math.random() - .5) * .3, w: 6 + Math.random() * 8, h: 10 + Math.random() * 10, c: COLS[i % 5], star: Math.random() < .3, life: 0 }) }
    if (!running) { running = true; requestAnimationFrame(tick) }
  }
  function star(x, y, r) { cx.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, rr = i % 2 ? r * .45 : r; cx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr) } cx.closePath(); cx.fill() }
  function tick() {
    cx.clearRect(0, 0, innerWidth, innerHeight);
    parts = parts.filter(p => p.life < 120 && p.y < innerHeight + 40);
    for (const p of parts) {
      p.life++; p.vy += .28; p.vx *= .985; p.x += p.vx; p.y += p.vy; p.r += p.vr;
      cx.save(); cx.globalAlpha = Math.max(0, 1 - p.life / 120); cx.translate(p.x, p.y); cx.rotate(p.r); cx.fillStyle = p.c;
      p.star ? star(0, 0, p.w) : cx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.life * .15)));
      cx.restore();
    }
    if (parts.length) requestAnimationFrame(tick); else { running = false; cx.clearRect(0, 0, innerWidth, innerHeight) }
  }
  $$('.card-btn').forEach(b => b.addEventListener('click', e => burst(e.clientX || innerWidth / 2, e.clientY || innerHeight / 2, 60)));
  $$('[data-install]').forEach(b => b.addEventListener('click', e => burst(e.clientX || innerWidth / 2, e.clientY || innerHeight / 2, 50)));
  $$('.chip').forEach(b => b.addEventListener('click', e => burst(e.clientX, e.clientY, 18)));
  window.kolorBurst = burst;

  /* magnetic buttons + cursor sparkle trail (desktop only) */
  if (fine) {
    $$('.btn').forEach(b => {
      b.addEventListener('pointermove', e => { if (reduced()) return; const r = b.getBoundingClientRect(); b.style.translate = `${(e.clientX - r.left - r.width / 2) * .18}px ${(e.clientY - r.top - r.height / 2) * .25}px` });
      b.addEventListener('pointerleave', () => b.style.translate = '0 0');
    });
  }
})();
