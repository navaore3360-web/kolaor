/* Kolor intro + interactive logo + cursor effects.
   - Intro: thousands of light particles spiral out of a single point, assemble into the logo, flash + shockwave, real logo lands.
   - Logo: hover makes it dissolve into particles that flee the cursor; click/tap explodes it, then it rebuilds itself.
   - Cursor: gold dot + lagging ring (grows on buttons, says "צפו" on episodes), glowing ribbon trail, click ripples, hero spotlight.
   All of it is skipped with the "stop animations" toggle or prefers-reduced-motion. */
(function () {
  const root = document.documentElement;
  const reduced = () => root.classList.contains('a11y-motion') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const img = document.querySelector('.logo-img'), stage = document.querySelector('.logo-stage'), hero = document.querySelector('.hero');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const eo = t => 1 - Math.pow(1 - t, 3);
  const loaded = () => new Promise(r => { if (!img || (img.complete && img.naturalWidth)) r(); else { img.addEventListener('load', r, { once: true }); img.addEventListener('error', r, { once: true }) } });

  /* read the logo's pixels into particles (colors quantized so drawing is fast) */
  function sample(w, h, step) {
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
    const g = c.getContext('2d'); g.drawImage(img, 0, 0, c.width, c.height);
    let d; try { d = g.getImageData(0, 0, c.width, c.height).data } catch (e) { return [] }
    const out = [], q = v => Math.min(255, Math.round(v / 24) * 24);
    for (let y = 0; y < c.height; y += step) for (let x = 0; x < c.width; x += step) {
      const i = (y * c.width + x) * 4; if (d[i + 3] > 140) out.push({ x, y, c: `rgb(${q(d[i])},${q(d[i + 1])},${q(d[i + 2])})` });
    }
    return out.sort((a, b) => a.c < b.c ? -1 : 1);
  }

  /* ================= INTRO ================= */
  function handoff() { root.classList.remove('intro'); root.classList.add('introdone', 'introfade'); setTimeout(() => root.classList.remove('introfade'), 900) }
  if (root.classList.contains('intro')) {
    if (reduced() || !img || scrollY > innerHeight * .5) handoff();
    else startIntro();
  }
  function startIntro() {
    const ov = document.createElement('div'); ov.id = 'intro'; ov.setAttribute('aria-hidden', 'true'); ov.innerHTML = '<canvas></canvas>';
    const skip = document.createElement('button'); skip.type = 'button'; skip.className = 'intro-skip'; skip.textContent = 'דלג על הפתיח';
    document.body.append(ov, skip);
    let done = false, handed = false;
    const end = () => { if (done) return; done = true; if (!handed) { handed = true; handoff() } ov.classList.add('out'); skip.remove(); setTimeout(() => ov.remove(), 700) };
    skip.addEventListener('click', end);
    addEventListener('keydown', e => { if (e.key === 'Escape') end() });
    addEventListener('wheel', end, { once: true, passive: true });
    setTimeout(end, 6500);
    loaded().then(() => { if (!done) requestAnimationFrame(run) });

    function run() {
      const cv = ov.querySelector('canvas'), g = cv.getContext('2d'), dpr = Math.min(devicePixelRatio || 1, 2);
      const W = innerWidth, H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const r = img.getBoundingClientRect();
      const want = W < 700 ? 1500 : 2800, step = Math.max(2, Math.round(Math.sqrt(r.width * r.height * .42 / want)));
      const pts = sample(r.width, r.height, step); if (!pts.length) { end(); return }
      const cx = W / 2, cy = H * .45, lx = r.left + r.width / 2, ly = r.top + r.height / 2, big = Math.max(W, H);
      const P = pts.map(p => ({ tx: r.left + p.x, ty: r.top + p.y, c: p.c, a: Math.random() * 6.283, R: big * (.12 + Math.random() * .42), spin: (Math.random() < .5 ? -1 : 1) * (2.2 + Math.random() * 2.5), d: Math.random() * .3, x: cx, y: cy, vx: 0, vy: 0 }));
      const sz = Math.max(1.8, step * .95), T0 = performance.now();
      const A = 750, B = 2000, FL = 2150, OUT = 3150;
      function frame(now) {
        const t = now - T0;
        g.globalCompositeOperation = 'source-over';
        if (t < FL) { g.fillStyle = 'rgba(7,12,36,.26)'; g.fillRect(0, 0, W, H) } else g.clearRect(0, 0, W, H);
        /* seed star at the start */
        if (t < A) { const k = 1 - t / A; const gr = g.createRadialGradient(cx, cy, 0, cx, cy, 140 * (1 - k * .6)); gr.addColorStop(0, `rgba(255,240,190,${.9 * k + .1})`); gr.addColorStop(1, 'rgba(242,195,94,0)'); g.fillStyle = gr; g.fillRect(cx - 160, cy - 160, 320, 320) }
        /* rotating light rays behind the forming logo */
        if (t > B - 500 && t < FL + 700) {
          const a = t < FL ? (t - (B - 500)) / 500 : 1 - (t - FL) / 700; g.save(); g.translate(lx, ly); g.rotate(t / 1400); g.globalCompositeOperation = 'lighter';
          for (let i = 0; i < 16; i++) { g.rotate(Math.PI / 8); g.beginPath(); g.moveTo(0, 0); g.lineTo(big, -38); g.lineTo(big, 38); g.closePath(); g.fillStyle = `rgba(242,195,94,${.07 * clamp(a, 0, 1)})`; g.fill() }
          g.restore();
        }
        g.globalCompositeOperation = 'lighter';
        if (t >= FL && !handed) {
          handed = true; handoff(); ov.classList.add('lit');
          P.forEach(p => { const dx = p.tx - lx, dy = p.ty - ly, m = Math.hypot(dx, dy) || 1, s = 2 + Math.random() * 9; p.vx = dx / m * s; p.vy = dy / m * s - 1.5 });
        }
        const fade = t < FL ? 1 : clamp(1 - (t - FL) / 950, 0, 1);
        g.globalAlpha = fade; let last = '';
        for (const p of P) {
          if (t < A) {
            const k = eo(t / A), an = p.a + k * p.spin; p.x = cx + Math.cos(an) * p.R * k; p.y = cy + Math.sin(an) * p.R * k * .72; p.ox = p.x; p.oy = p.y; p.oa = an;
          } else if (t < FL) {
            const u = clamp(((t - A) / (B - A) - p.d * .5) / (1 - p.d * .5) * 1.12, 0, 1), k = ease(u), sw = Math.sin(k * Math.PI) * 140 * Math.sign(p.spin);
            p.x = p.ox + (p.tx - p.ox) * k + Math.cos(p.oa + 1.57) * sw; p.y = p.oy + (p.ty - p.oy) * k + Math.sin(p.oa + 1.57) * sw;
            if (u >= 1) { p.x += Math.sin(t / 90 + p.tx) * .6 }
          } else { p.vy += .12; p.vx *= .97; p.x += p.vx; p.y += p.vy }
          if (p.c !== last) { g.fillStyle = p.c; last = p.c }
          g.fillRect(p.x, p.y, sz, sz);
        }
        g.globalAlpha = 1;
        /* flash + double shockwave */
        if (t >= FL - 120 && t < FL + 900) {
          const q = clamp((t - FL + 120) / 1020, 0, 1);
          const fr = g.createRadialGradient(lx, ly, 0, lx, ly, r.width * .62); fr.addColorStop(0, `rgba(255,244,210,${.6 * Math.pow(1 - q, 2.6)})`); fr.addColorStop(1, 'rgba(255,230,160,0)');
          g.fillStyle = fr; g.fillRect(0, 0, W, H);
          [[0, 'rgba(242,195,94,'], [.18, 'rgba(255,120,190,']].forEach(([off, col]) => {
            const k = clamp((q - off) / (1 - off), 0, 1); if (!k) return;
            g.beginPath(); g.ellipse(lx, ly, eo(k) * big * .75, eo(k) * big * .5, 0, 0, 6.283); g.lineWidth = 22 * (1 - k) + 1; g.strokeStyle = col + (1 - k) + ')'; g.stroke();
          });
        }
        if (t < OUT) requestAnimationFrame(frame); else end();
      }
      requestAnimationFrame(frame);
    }
  }

  /* ================= LIVING LOGO (hover = dissolve, click = explode) ================= */
  if (stage && img) {
    const cv = document.createElement('canvas'); cv.className = 'logo-px'; cv.setAttribute('aria-hidden', 'true'); stage.appendChild(cv);
    const g = cv.getContext('2d'); let P = [], w = 0, sz = 3, raf = 0, mx = -1e4, my = -1e4, inside = false, calm = 0;
    function build() {
      w = img.offsetWidth; const h = img.offsetHeight; if (!w || !h) return false;
      const dpr = Math.min(devicePixelRatio || 1, 2); cv.width = w * dpr; cv.height = h * dpr; cv.style.width = w + 'px'; cv.style.height = h + 'px'; g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const step = w < 520 ? 2 : 3; sz = step + 1;
      P = sample(w, h, step).map(p => ({ hx: p.x, hy: p.y, x: p.x, y: p.y, vx: 0, vy: 0, c: p.c }));
      return P.length > 0;
    }
    addEventListener('resize', () => { P = [] });
    function wake() { if (reduced()) return false; if (!P.length && !build()) return false; stage.classList.add('px-on'); if (!raf) raf = requestAnimationFrame(tick); return true }
    function tick() {
      const R = Math.max(70, w * .11), R2 = R * R; let moving = 0; const h = cv.height;
      g.clearRect(0, 0, w, h); let last = '';
      for (const p of P) {
        if (inside) { const dx = p.x - mx, dy = p.y - my, d2 = dx * dx + dy * dy; if (d2 < R2) { const d = Math.sqrt(d2) || 1, f = (1 - d / R) * 5.5; p.vx += dx / d * f + (Math.random() - .5); p.vy += dy / d * f + (Math.random() - .5) } }
        p.vx += (p.hx - p.x) * .055; p.vy += (p.hy - p.y) * .055; p.vx *= .84; p.vy *= .84; p.x += p.vx; p.y += p.vy;
        if (Math.abs(p.vx) + Math.abs(p.vy) > .08 || Math.abs(p.hx - p.x) + Math.abs(p.hy - p.y) > .6) moving++;
        if (p.c !== last) { g.fillStyle = p.c; last = p.c }
        g.fillRect(p.x, p.y, sz, sz);
      }
      calm = moving ? 0 : calm + 1;
      if (!inside && calm > 8) { stage.classList.remove("px-on"); raf = 0; return }
      raf = requestAnimationFrame(tick);
    }
    const local = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * (w / (r.width || 1)), (e.clientY - r.top) * (w / (r.width || 1))] };
    if (fine) addEventListener('pointermove', e => {
      if (root.classList.contains('intro')) return;
      const r = img.getBoundingClientRect(), pad = 30;
      const now = e.clientX > r.left - pad && e.clientX < r.right + pad && e.clientY > r.top - pad && e.clientY < r.bottom + pad;
      if (now) { [mx, my] = local(e); inside = true; wake() } else if (inside) { inside = false; mx = my = -1e4 }
    }, { passive: true });
    stage.addEventListener('pointerdown', e => {
      if (!wake()) return; const [x, y] = local(e);
      P.forEach(p => { const dx = p.x - x, dy = p.y - y, d = Math.hypot(dx, dy) || 1, s = 14 + Math.random() * 26; p.vx += dx / d * s; p.vy += dy / d * s - 4 });
      if (window.kolorBurst) window.kolorBurst(e.clientX, e.clientY, 40);
      if (e.pointerType !== 'mouse') { inside = false }
    });
    stage.style.cursor = 'pointer';
  }

  /* ================= CURSOR, TRAIL, RIPPLES, SPOTLIGHT (mouse only) ================= */
  if (!fine) return;
  const cur = document.createElement('div'); cur.className = 'cur'; cur.setAttribute('aria-hidden', 'true');
  cur.innerHTML = '<i class="cur-dot"></i><i class="cur-ring"><b></b></i>'; document.body.appendChild(cur);
  const dot = cur.querySelector('.cur-dot'), ring = cur.querySelector('.cur-ring'), label = ring.querySelector('b');
  const tr = document.createElement('canvas'); tr.className = 'trail'; tr.setAttribute('aria-hidden', 'true'); document.body.appendChild(tr);
  const tg = tr.getContext('2d'); let pts = [], trRaf = 0;
  const sizeTr = () => { const d = Math.min(devicePixelRatio || 1, 2); tr.width = innerWidth * d; tr.height = innerHeight * d; tg.setTransform(d, 0, 0, d, 0, 0) };
  addEventListener('resize', sizeTr); sizeTr();
  let x = innerWidth / 2, y = innerHeight / 2, rx = x, ry = y, shown = false, loop = 0;
  root.classList.add('has-cur');
  function follow() {
    rx += (x - rx) * .2; ry += (y - ry) * .2;
    dot.style.transform = `translate(${x}px,${y}px)`; ring.style.transform = `translate(${rx}px,${ry}px)`;
    loop = Math.abs(x - rx) + Math.abs(y - ry) > .3 ? requestAnimationFrame(follow) : 0;
  }
  function drawTrail() {
    const now = performance.now(); pts = pts.filter(p => now - p.t < 380);
    tg.clearRect(0, 0, innerWidth, innerHeight);
    const light = root.getAttribute('data-theme') === 'light';
    tg.globalCompositeOperation = light ? 'source-over' : 'lighter'; tg.lineCap = 'round';
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], k = 1 - (now - b.t) / 380;
      tg.strokeStyle = light ? `rgba(122,30,74,${k * .55})` : `rgba(242,195,94,${k * .8})`; tg.lineWidth = 1 + k * 9;
      tg.beginPath(); tg.moveTo(a.x, a.y); tg.lineTo(b.x, b.y); tg.stroke();
      if (!light && k > .5) { tg.strokeStyle = `rgba(255,250,230,${(k - .5) * .9})`; tg.lineWidth = k * 3; tg.stroke() }
    }
    trRaf = pts.length > 1 ? requestAnimationFrame(drawTrail) : (tg.clearRect(0, 0, innerWidth, innerHeight), 0);
  }
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    x = e.clientX; y = e.clientY; if (!shown) { shown = true; rx = x; ry = y; cur.classList.add('on') }
    if (!loop) loop = requestAnimationFrame(follow);
    if (!reduced()) { pts.push({ x, y, t: performance.now() }); if (!trRaf) trRaf = requestAnimationFrame(drawTrail) }
    const el = e.target.closest ? e.target.closest('a,button,.card-btn,[role="button"],.logo-stage') : null;
    cur.classList.toggle('hot', !!el);
    const card = e.target.closest ? e.target.closest('.card-btn') : null;
    cur.classList.toggle('watch', !!card); label.textContent = card ? 'צפו ▶' : '';
    if (hero) { const r = hero.getBoundingClientRect(); if (y < r.bottom) { hero.style.setProperty('--sx', x - r.left + 'px'); hero.style.setProperty('--sy', y - r.top + 'px') } }
  }, { passive: true });
  document.addEventListener('pointerleave', () => { cur.classList.remove('on'); shown = false });
  addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse') return;
    cur.classList.add('press'); setTimeout(() => cur.classList.remove('press'), 160);
    if (reduced()) return;
    const s = document.createElement('span'); s.className = 'ripple'; s.setAttribute('aria-hidden', 'true'); s.style.left = e.clientX + 'px'; s.style.top = e.clientY + 'px';
    document.body.appendChild(s); setTimeout(() => s.remove(), 700);
  });
})();
