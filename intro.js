/* Kolor intro.
   - Intro: thousands of light particles spiral out of a single point, assemble into the logo, flash + shockwave, real logo lands.
   All of it is skipped with the "stop animations" toggle or prefers-reduced-motion. */
(function () {
  const root = document.documentElement;
  const reduced = () => root.classList.contains('a11y-motion') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const img = document.querySelector('.logo-img');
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
})();
