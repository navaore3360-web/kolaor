/* Kolor FX: scroll progress and live muted previews. Both respect the "stop animations" toggle and prefers-reduced-motion. */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const reduced = () => root.classList.contains('a11y-motion') || matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* scroll progress */
  const prog = $('#prog');
  const onScroll = () => { const h = document.documentElement.scrollHeight - innerHeight; prog.style.transform = `scaleX(${h > 0 ? scrollY / h : 0})` };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* covers: live muted preview while in view */
  const PREV = { 'media/kolor-ep1.mp4': 'media/kolor-ep1-preview.mp4', 'media/podcastanya-ep1.mp4': 'media/podcastanya-ep1-preview.mp4', 'media/podcastanya-ep2.mp4': 'media/podcastanya-ep2-preview.mp4', 'media/chumash-ep1.mp4': 'media/chumash-ep1-preview.mp4', 'media/tanya-ep1.mp4': 'media/tanya-ep1-preview.mp4', 'media/tanya-ep2.mp4': 'media/tanya-ep2-preview.mp4', 'media/chumash-ep2.mp4': 'media/chumash-ep2-preview.mp4', 'media/chumash-ep3.mp4': 'media/chumash-ep3-preview.mp4', 'media/tanya-ep3.mp4': 'media/tanya-ep3-preview.mp4' };
  const saveData = navigator.connection && navigator.connection.saveData;
  $$('.card-btn').forEach(btn => {
    const th = $('.thumb', btn), src = PREV[btn.dataset.video]; if (!src || saveData) return;
    const v = document.createElement('video');
    Object.assign(v, { muted: true, loop: true, playsInline: true, preload: 'none' }); v.className = 'prev'; v.setAttribute('aria-hidden', 'true'); v.dataset.src = src;
    th.insertBefore(v, th.querySelector('.play'));
  });
  const vio = new IntersectionObserver(es => es.forEach(e => {
    const v = $('.prev', e.target); if (!v) return;
    if (e.isIntersecting && !reduced()) { if (!v.src) v.src = v.dataset.src; v.play().then(() => v.classList.add('on')).catch(() => {}) }
    else { v.pause(); v.classList.remove('on') }
  }), { threshold: .55 });
  $$('.thumb').forEach(t => vio.observe(t));
  new MutationObserver(() => { if (reduced()) $$('.prev').forEach(v => { v.pause(); v.classList.remove('on') }) }).observe(root, { attributes: true, attributeFilter: ['class'] });
})();
