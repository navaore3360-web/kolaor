/* Kolor site: sky animation, reveals, theme, player, install, accessibility widget */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const store = { get(k) { try { return localStorage.getItem(k) } catch (e) { return null } }, set(k, v) { try { localStorage.setItem(k, v) } catch (e) {} } };
  const live = $('#live');
  const say = (m) => { live.textContent = ''; setTimeout(() => (live.textContent = m), 30) };
  const reduced = () => root.classList.contains('a11y-motion') || matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* header shadow on scroll */
  const top = $('#top');
  const onScroll = () => top.classList.toggle('scrolled', scrollY > 30);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* sky: stars + drifting gold dust */
  const cv = $('#sky') || document.createElement('canvas'), cx = cv.getContext('2d');
  let W = 0, H = 0, stars = [], dust = [], raf = 0;
  function size() {
    const r = Math.min(devicePixelRatio || 1, 2);
    W = cv.clientWidth; H = cv.clientHeight; cv.width = W * r; cv.height = H * r; cx.setTransform(r, 0, 0, r, 0, 0);
    stars = Array.from({ length: Math.round(W * H / 5200) }, () => ({ x: Math.random() * W, y: Math.random() * H * .78, r: Math.random() * 1.6 + .4, p: Math.random() * 6, s: .6 + Math.random() * 1.6 }));
    dust = Array.from({ length: 34 }, () => ({ x: Math.random() * W, y: Math.random() * H, r: 1.5 + Math.random() * 3.5, v: 8 + Math.random() * 20, p: Math.random() * 6, sw: 10 + Math.random() * 30 }));
  }
  function draw(t) {
    t /= 1000; cx.clearRect(0, 0, W, H);
    const light = root.getAttribute('data-theme') === 'light';
    for (const s of stars) {
      const a = .35 + .65 * (.5 + .5 * Math.sin(t * s.s + s.p));
      cx.fillStyle = light ? `rgba(184,134,46,${a * .55})` : `rgba(255,240,200,${a})`;
      cx.beginPath(); cx.arc(s.x, s.y, s.r, 0, 7); cx.fill();
    }
    cx.globalCompositeOperation = light ? 'source-over' : 'lighter';
    for (const d of dust) {
      const y = ((d.y - t * d.v) % H + H) % H, x = d.x + Math.sin(t * .5 + d.p) * d.sw;
      const g = cx.createRadialGradient(x, y, 0, x, y, d.r * 4);
      g.addColorStop(0, `rgba(242,195,94,${.55 + .35 * Math.sin(t * 2 + d.p)})`); g.addColorStop(1, 'rgba(242,195,94,0)');
      cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, d.r * 4, 0, 7); cx.fill();
    }
    cx.globalCompositeOperation = 'source-over';
    if (!reduced()) raf = requestAnimationFrame(draw);
  }
  function startSky() { cancelAnimationFrame(raf); size(); reduced() ? draw(0) : (raf = requestAnimationFrame(draw)) }
  addEventListener('resize', startSky); startSky();

  /* parallax hills + logo on pointer/scroll */
  const hills = $$('.hills path'), stage = $('.logo-stage');
  function parallax(px, py) {
    if (reduced()) return;
    hills.forEach((h, i) => h.style.transform = `translate(${px * (i + 1) * 6}px, ${py * (i + 1) * 3}px)`);
    if (stage) stage.style.translate = `${px * -10}px ${py * -8}px`;
  }
  addEventListener('pointermove', e => parallax(e.clientX / innerWidth - .5, e.clientY / innerHeight - .5), { passive: true });

  /* reveal on scroll */
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } }), { threshold: .12 });
  $$('.reveal').forEach((el, i) => { el.style.transitionDelay = (el.closest('.hero') ? .9 + (i % 4) * .18 : (i % 4) * .08) + 's'; io.observe(el) });

  /* theme */
  const themeBtn = $('#themeBtn');
  function setThemeLabel() { const light = root.getAttribute('data-theme') === 'light'; themeBtn.setAttribute('aria-label', light ? 'מעבר למצב כהה' : 'מעבר למצב בהיר'); $('meta[name="theme-color"]').content = light ? '#F9EFE1' : '#0B1636' }
  themeBtn.addEventListener('click', () => { const n = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light'; root.setAttribute('data-theme', n); store.set('kolor_theme', n); setThemeLabel(); say(n === 'light' ? 'מצב בהיר' : 'מצב כהה'); if (reduced()) draw(0) });
  setThemeLabel();

  /* filters */
  function filter(series) {
    $$('.chip').forEach(c => { const on = c.dataset.filter === series; c.classList.toggle('on', on); c.setAttribute('aria-pressed', on) });
    $$('#grid .card').forEach(c => c.hidden = !(series === 'all' || c.dataset.series === series));
  }
  $$('.chip').forEach(c => c.addEventListener('click', () => filter(c.dataset.filter)));
  $$('[data-goto]').forEach(b => b.addEventListener('click', () => { filter(b.dataset.goto); $('#episodes').scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth' }); $('#epTitle').focus?.() }));

  /* durations from real video metadata */
  $$('[data-dur]').forEach(el => { const v = document.createElement('video'); v.preload = 'metadata'; v.src = 'media/' + el.dataset.dur + '.mp4'; v.onloadedmetadata = () => { const s = Math.round(v.duration); el.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') } });

  /* dialogs with focus trap */
  let lastFocus = null, openDlg = null;
  function openDialog(d) {
    lastFocus = document.activeElement; d.hidden = false; openDlg = d; document.body.style.overflow = 'hidden';
    const f = $$('button,[href],video,[tabindex]:not([tabindex="-1"])', d).filter(x => !x.hidden); (f.find(x => x.matches('.close-btn,.btn')) || f[0])?.focus();
  }
  function closeDialog() {
    if (!openDlg) return; const v = $('video', openDlg); if (v) { v.pause(); v.removeAttribute('src'); v.load() }
    openDlg.hidden = true; openDlg = null; document.body.style.overflow = ''; lastFocus?.focus();
  }
  document.addEventListener('keydown', e => {
    if (!openDlg) return;
    if (e.key === 'Escape') { e.preventDefault(); closeDialog() }
    if (e.key === 'Tab') { const f = $$('button,[href],video', openDlg).filter(x => !x.hidden && x.offsetParent !== null); if (!f.length) return; const a = f[0], z = f[f.length - 1]; if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus() } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus() } }
  });
  $$('[data-close]').forEach(b => b.addEventListener('click', closeDialog));

  /* player */
  const player = $('#player'), pv = $('#pv');
  $$('.card-btn').forEach(b => b.addEventListener('click', () => {
    $('#playerTitle').textContent = b.dataset.title; pv.poster = b.dataset.poster; pv.src = b.dataset.video; const pm = $('#playerMore'); if (pm) { pm.hidden = !b.dataset.page; pm.href = b.dataset.page || '#' }
    openDialog(player); pv.play().catch(() => {});
  }));

  /* install (PWA) */
  let deferred = null;
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const showInstall = (on) => $$('[data-install]').forEach(b => b.hidden = !on);
  if (!standalone && isIOS) showInstall(true);
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; if (!standalone) showInstall(true) });
  addEventListener('appinstalled', () => { showInstall(false); say('קולאור הותקן') });
  $$('[data-install]').forEach(b => b.addEventListener('click', async () => {
    if (deferred) { deferred.prompt(); const r = await deferred.userChoice; deferred = null; if (r.outcome === 'accepted') showInstall(false) }
    else if (isIOS) openDialog($('#iosHelp'));
  }));
  if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));

  /* accessibility widget: CSS classes on <html> only */
  const KEY = 'kolor_a11y_v1';
  let prefs = {}; try { prefs = JSON.parse(store.get(KEY) || '{}') } catch (e) { prefs = {} }
  const TEXT = [100, 115, 130, 150];
  const NAMES = { contrast: 'ניגודיות גבוהה', links: 'הדגשת קישורים', font: 'גופן קריא', lines: 'ריווח שורות', cursor: 'סמן גדול', motion: 'עצירת אנימציות' };
  function apply() {
    const c = root.classList;
    ['links', 'contrast', 'font', 'motion', 'cursor', 'lines'].forEach(k => c.toggle('a11y-' + k, !!prefs[k]));
    [115, 130, 150].forEach(n => c.toggle('a11y-text-' + n, prefs.text === n));
    $$('[data-a11y]').forEach(b => { const k = b.dataset.a11y; if (NAMES[k]) b.setAttribute('aria-pressed', !!prefs[k]) });
    const tb = $('[data-a11y="text"] b'); if (tb) tb.textContent = (prefs.text || 100) + '%';
    $('[data-a11y="text"]').setAttribute('aria-label', 'גודל טקסט: ' + (prefs.text || 100) + ' אחוז');
    store.set(KEY, JSON.stringify(prefs)); startSky();
  }
  $$('[data-a11y]').forEach(b => b.addEventListener('click', () => {
    const k = b.dataset.a11y;
    if (k === 'reset') { prefs = {}; apply(); say('הגדרות הנגישות אופסו'); return }
    if (k === 'text') { const i = TEXT.indexOf(prefs.text || 100); prefs.text = TEXT[(i + 1) % TEXT.length]; apply(); say('גודל טקסט ' + prefs.text + ' אחוז'); return }
    prefs[k] = !prefs[k]; apply(); say(NAMES[k] + (prefs[k] ? ' פעיל' : ' כבוי'));
  }));
  const aBtn = $('#a11yBtn'), aPanel = $('#a11yPanel');
  function togglePanel(open) { open = open ?? aPanel.hidden; aPanel.hidden = !open; aBtn.setAttribute('aria-expanded', open); if (open) $('button', aPanel).focus(); else aBtn.focus() }
  aBtn.addEventListener('click', () => togglePanel());
  $('#a11yClose').addEventListener('click', () => togglePanel(false));
  document.addEventListener('keydown', e => {
    if (e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey && e.code === 'KeyA') { e.preventDefault(); togglePanel() }
    if (e.key === 'Escape' && !aPanel.hidden && !openDlg) togglePanel(false);
  });
  apply();
})();
