/* Kolor site: reveals, theme, player, install, accessibility widget */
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

  /* reveal on scroll */
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } }), { threshold: .12 });
  $$('.reveal').forEach((el, i) => { el.style.transitionDelay = ((i % 4) * .06) + 's'; io.observe(el) });

  /* theme */
  const themeBtn = $('#themeBtn');
  function setThemeLabel() { const light = root.getAttribute('data-theme') === 'light'; themeBtn.setAttribute('aria-label', light ? 'מעבר למצב כהה' : 'מעבר למצב בהיר'); $('meta[name="theme-color"]').content = light ? '#F9EFE1' : '#0B1636' }
  themeBtn.addEventListener('click', () => { const n = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light'; root.setAttribute('data-theme', n); store.set('kolor_theme', n); setThemeLabel(); say(n === 'light' ? 'מצב בהיר' : 'מצב כהה') });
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
    store.set(KEY, JSON.stringify(prefs));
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
