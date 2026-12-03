/* ALALA — water pour (preview): a translucent wave washes over each section edge and pulls back as you scroll. */
(function () {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // [section, colour of the section above it]
  const PAIRS = [['.manifesto', '#0B2D4B'], ['#studio', '#0a2440'], ['#work', '#F5EFE4'], ['#contact', '#0B2D4B']];
  const H = 300;
  const edges = PAIRS.map(([sel, color]) => {
    const host = document.querySelector(sel); if (!host) return null;
    const c = document.createElement('canvas'); c.className = 'pour'; c.setAttribute('aria-hidden', 'true');
    host.insertBefore(c, host.firstChild);
    const bubbles = Array.from({ length: 26 }, () => ({ x: Math.random(), o: Math.random() * 40, r: 1 + Math.random() * 2.6, s: 0.4 + Math.random() }));
    return { host, c, color, bubbles, p: 0, ph: Math.random() * 6 };
  }).filter(Boolean);

  const wave = (px, t, ph, a1, a2, a3) => a1 * Math.sin(px * 0.0052 + t * 0.7 + ph) + a2 * Math.sin(px * 0.0137 - t * 1.15 + ph * 2) + a3 * Math.sin(px * 0.031 + t * 1.9);
  function fillTo(x, W, yAt) {
    x.beginPath(); x.moveTo(0, 0); x.lineTo(W, 0);
    for (let px = W; px >= -10; px -= 8) x.lineTo(px, yAt(px));
    x.closePath(); x.fill();
  }
  let t = 0;
  (function loop() {
    requestAnimationFrame(loop);
    t += still ? 0 : 0.016;
    edges.forEach(e => {
      const r = e.host.getBoundingClientRect();
      if (r.top > innerHeight + 20 || r.top < -H) { e.c.style.visibility = 'hidden'; return; }
      e.c.style.visibility = 'visible';
      const target = still ? 1 : Math.max(0, Math.min(1, (innerHeight - r.top) / (innerHeight * 0.95)));
      e.p += (target - e.p) * 0.08;
      const ease = 1 - Math.pow(1 - e.p, 2.4);
      const level = 18 + (H - 90) * (1 - ease);       // how far the water reaches into the section
      const swell = 0.45 + 0.55 * (1 - ease);          // big rolling wave while entering, calm once settled
      const W = e.host.clientWidth, d = Math.min(devicePixelRatio || 1, 2);
      if (e.c.width !== Math.round(W * d)) { e.c.width = Math.round(W * d); e.c.height = H * d; }
      const x = e.c.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, W, H);
      const y1 = px => level + wave(px, t, e.ph, 18 * swell, 9 * swell, 3);
      const y2 = px => level + 22 * swell + wave(px, t * 1.1, e.ph + 1.3, 20 * swell, 8 * swell, 2.5);
      const y3 = px => level + 44 * swell + wave(px, t * 0.9, e.ph + 2.6, 22 * swell, 10 * swell, 2);
      // light water layers first (furthest reach), then the section colour, then foam on the crest
      x.fillStyle = 'rgba(111,179,200,0.28)'; fillTo(x, W, y3);
      x.fillStyle = 'rgba(46,111,190,0.38)'; fillTo(x, W, y2);
      x.fillStyle = e.color; fillTo(x, W, y1);
      x.strokeStyle = 'rgba(221,241,247,0.85)'; x.lineWidth = 2;
      x.beginPath(); for (let px = 0; px <= W; px += 8) px ? x.lineTo(px, y1(px)) : x.moveTo(px, y1(px)); x.stroke();
      x.strokeStyle = 'rgba(221,241,247,0.35)'; x.lineWidth = 1;
      x.beginPath(); for (let px = 0; px <= W; px += 8) px ? x.lineTo(px, y2(px) - 2) : x.moveTo(px, y2(px) - 2); x.stroke();
      // foam bubbles riding the crest
      x.fillStyle = 'rgba(221,241,247,0.7)';
      e.bubbles.forEach(b => { const bx = ((b.x * W + t * 30 * b.s) % W), by = y1(bx) + 4 + ((b.o + t * 12 * b.s) % 26); x.globalAlpha = 0.7 * (1 - ((b.o + t * 12 * b.s) % 26) / 26); x.beginPath(); x.arc(bx, by, b.r, 0, 6.29); x.fill(); });
      x.globalAlpha = 1;
    });
  })();
})();
