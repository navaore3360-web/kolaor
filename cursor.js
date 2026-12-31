/* Kolor cursor: a regular arrow / hand in the brand colours.
   Gold over dark backgrounds, plum over light ones; the script only looks at what is under the mouse and sets html.cur-light. */
(function () {
  if (!matchMedia('(pointer: fine)').matches) return;
  const root = document.documentElement;
  const c = document.createElement('canvas'); c.width = c.height = 1;
  const g = c.getContext('2d', { willReadFrequently: true });
  const lin = v => (v /= 255) <= .04045 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4);
  const lum = p => .2126 * lin(p[0]) + .7152 * lin(p[1]) + .0722 * lin(p[2]);
  const parse = s => {
    const m = /rgba?\(([^)]+)\)/.exec(s || ''); if (m) { const n = m[1].split(/[\s,\/]+/).map(Number); return [n[0], n[1], n[2], n.length > 3 ? n[3] : 1] }
    const k = /color\(srgb ([^)]+)\)/.exec(s || ''); if (k) { const n = k[1].split(/[\s\/]+/).map(Number); return [n[0] * 255, n[1] * 255, n[2] * 255, n.length > 3 ? n[3] : 1] }
    return null;
  };
  /* average colour of the picture / video frame around the mouse */
  function media(el, x, y) {
    const w = el.naturalWidth || el.videoWidth, h = el.naturalHeight || el.videoHeight; if (!w || !h) return null;
    const r = el.getBoundingClientRect(), fit = getComputedStyle(el).objectFit; let sx = r.width / w, sy = r.height / h;
    if (fit === 'cover') sx = sy = Math.max(sx, sy); else if (fit === 'contain') sx = sy = Math.min(sx, sy);
    const px = (x - r.left - (r.width - w * sx) / 2) / sx, py = (y - r.top - (r.height - h * sy) / 2) / sy, a = 14 / sx, b = 14 / sy;
    if (px < 0 || py < 0 || px > w || py > h) return null;
    try {
      g.clearRect(0, 0, 1, 1); g.drawImage(el, Math.max(0, px - a), Math.max(0, py - b), Math.min(w, 2 * a), Math.min(h, 2 * b), 0, 0, 1, 1);
      const d = g.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255];
    } catch (e) { return null }
  }
  function layer(el, x, y) {
    if (el.tagName === 'IMG' || el.tagName === 'VIDEO') { const m = media(el, x, y); if (m) return m }
    const s = getComputedStyle(el);
    if (el.namespaceURI === 'http://www.w3.org/2000/svg') return el.tagName === 'svg' ? null : parse(s.fill);
    if (el.tagName === 'DIALOG') { const r = el.getBoundingClientRect(); if (x < r.left || x > r.right || y < r.top || y > r.bottom) return [8, 12, 32, 1] }
    const grad = s.backgroundImage.indexOf('gradient') > -1 && s.backgroundImage.match(/rgba?\([^)]+\)/g);
    if (grad) { const n = grad.map(parse), t = [0, 0, 0, 0]; n.forEach(p => p.forEach((v, i) => t[i] += v / n.length)); if (t[3] > .3) return t }
    return parse(s.backgroundColor);
  }
  function under(x, y) {
    let r = 0, gr = 0, b = 0, left = 1;
    for (const el of document.elementsFromPoint(x, y)) {
      const p = layer(el, x, y); if (!p || !(p[3] > 0)) continue;
      const a = left * p[3]; r += p[0] * a; gr += p[1] * a; b += p[2] * a; left -= a; if (left < .05) break;
    }
    return left > .98 ? null : [r / (1 - left), gr / (1 - left), b / (1 - left)];
  }
  let x = -1, y = -1, due = 0, last = 0;
  function check() {
    due = 0; last = performance.now(); if (x < 0) return;
    let L = .02;
    if (!root.classList.contains('intro')) { const p = under(x, y); L = p ? lum(p) : root.getAttribute('data-theme') === 'light' ? .85 : .02 }
    /* a small dead zone, so the colour does not flicker at the border */
    const was = root.classList.contains('cur-light'); root.classList.toggle('cur-light', was ? L > .2 : L > .27);
  }
  const ask = () => { if (!due) due = setTimeout(check, Math.max(0, 60 - (performance.now() - last))) };
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { x = e.clientX; y = e.clientY; ask() } }, { passive: true });
  addEventListener('scroll', ask, { passive: true, capture: true });
  addEventListener('click', () => setTimeout(ask, 350));
  setInterval(() => { if (x >= 0 && !document.hidden) ask() }, 700); /* videos change under a resting mouse */
})();
