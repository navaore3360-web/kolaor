/* Series page: episode list, on-page player, comments & requests (Netlify Forms, moderated) */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const D = JSON.parse($('#sd').textContent);
  const eps = D.eps;
  const sv = $('#sv'), list = $('#epList'), live = $('#live');
  const say = m => { live.textContent = ''; setTimeout(() => (live.textContent = m), 30) };
  const reduced = () => document.documentElement.classList.contains('a11y-motion') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  let approved = {};
  let cur = null;

  /* episode list */
  list.innerHTML = eps.map(e => `
    <li class="ep reveal in" id="row-${e.id}">
      <button type="button" class="ep-btn" data-ep="${e.id}" aria-describedby="d-${e.id}">
        <span class="ep-n" aria-hidden="true">${e.n}</span>
        <span class="ep-thumb"><img src="${e.poster}" alt="" loading="lazy" width="180" height="320"><span class="play" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></span><span class="dur">${e.dur}</span></span>
        <span class="ep-txt">
          <span class="badge ${D.badge}">פרק ${e.n}</span><span class="ep-now" hidden>מתנגן עכשיו</span>
          <span class="ep-t">${e.title}</span>
          <span class="ep-d" id="d-${e.id}">${e.desc}</span>
        </span>
      </button>
    </li>`).join('');

  function select(id, play) {
    const i = Math.max(0, eps.findIndex(e => e.id === id)); const e = eps[i]; cur = i;
    sv.poster = e.poster; if (sv.getAttribute('src') !== e.video) sv.src = e.video;
    $('#wTitle').textContent = `פרק ${e.n}: ${e.title}`; $('#wDesc').textContent = e.desc; $('#wSrc').textContent = e.src;
    
    document.querySelectorAll('.ep').forEach(r => { const on = r.id === 'row-' + e.id; r.classList.toggle('on', on); r.querySelector('.ep-now').hidden = !on; r.querySelector('.ep-btn').setAttribute('aria-current', on ? 'true' : 'false') });
    $('#prevEp').hidden = i === 0; $('#nextEp').hidden = i === eps.length - 1;
    renderComments(e.id);
    if (location.hash !== '#' + e.id) history.replaceState(null, '', '#' + e.id);
    if (play) {
      $('#watch').scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'start' });
      sv.play().catch(() => {}); say(`מתנגן: פרק ${e.n}, ${e.title}`);
    }
  }
  list.addEventListener('click', ev => { const b = ev.target.closest('.ep-btn'); if (b) select(b.dataset.ep, true) });
  document.querySelectorAll('[data-play]').forEach(a => a.addEventListener('click', ev => { ev.preventDefault(); select(a.dataset.play, true) }));
  $('#prevEp').addEventListener('click', () => select(eps[cur - 1].id, true));
  $('#nextEp').addEventListener('click', () => select(eps[cur + 1].id, true));
  sv.addEventListener('ended', () => { if (cur < eps.length - 1) { $('#nextEp').focus(); say('הפרק הסתיים. אפשר לעבור לפרק הבא.') } });

  /* approved comments (moderated, from data/comments.json) */
  function renderComments(id) {
    const arr = approved[id] || [];
    const ul = $('#cmList');
    if (!arr.length) { ul.innerHTML = ''; return }
    ul.innerHTML = '';
    arr.forEach(c => {
      const li = document.createElement('li'); li.className = 'cm-item';
      const h = document.createElement('p'); h.className = 'cm-who';
      const b = document.createElement('b'); b.textContent = c.name || 'צופה'; h.append(b);
      if (c.kind) { const k = document.createElement('span'); k.className = 'cm-kind-tag'; k.textContent = c.kind; h.append(k) }
      const p = document.createElement('p'); p.textContent = c.text;
      li.append(h, p);
      if (c.reply) { const r = document.createElement('p'); r.className = 'cm-reply'; r.textContent = 'קולאור: ' + c.reply; li.append(r) }
      ul.append(li);
    });
  }
  fetch('data/comments.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : {}).then(j => { approved = j || {}; if (cur !== null) renderComments(eps[cur].id) }).catch(() => {});

  const start = (location.hash || '').slice(1);
  select(eps.some(e => e.id === start) ? start : eps[eps.length - 1].id, false);
  if (eps.some(e => e.id === start)) setTimeout(() => $('#watch').scrollIntoView({ block: 'start' }), 50);
})();
