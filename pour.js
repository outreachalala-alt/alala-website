/* ALALA — water fill (preview): as you scroll toward the next section, its colour rises like water
   from the bottom of the screen, with a rolling surface and foam, until the screen is full. */
(function () {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // [section, its colour, foam colour]
  const FILLS = [['.manifesto', '#F5EFE4', '#6FB3C8'], ['#studio', '#F5EFE4', '#6FB3C8'], ['#work', '#061a2c', '#DDF1F7'], ['#contact', '#F5EFE4', '#6FB3C8']]
    .map(([sel, color, foam]) => ({ el: document.querySelector(sel), color, foam, p: 0, ph: Math.random() * 6 })).filter(f => f.el);
  const cv = document.createElement('canvas'); cv.className = 'fill'; cv.setAttribute('aria-hidden', 'true'); document.body.appendChild(cv);
  const x = cv.getContext('2d');
  const wave = (px, t, ph, a) => a * (Math.sin(px * 0.0045 + t * 0.8 + ph) * 0.6 + Math.sin(px * 0.011 - t * 1.3 + ph * 2) * 0.3 + Math.sin(px * 0.027 + t * 2.1) * 0.1);
  const surface = (W, yAt) => { x.beginPath(); x.moveTo(-10, yAt(-10)); for (let px = 0; px <= W + 10; px += 8) x.lineTo(px, yAt(px)); };
  let t = 0, W = 0, H = 0;
  const size = () => { const d = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; x.setTransform(d, 0, 0, d, 0, 0); };
  size(); addEventListener('resize', size);
  (function loop() {
    requestAnimationFrame(loop);
    t += still ? 0 : 0.016;
    x.clearRect(0, 0, W, H);
    FILLS.forEach(f => {
      const top = f.el.getBoundingClientRect().top;           // where the new section really begins
      if (top <= 0 || top > H) { f.p = top <= 0 ? 1 : 0; return; }
      const target = Math.max(0, Math.min(1, (H - top) / (H * 0.78)));
      f.p += (target - f.p) * (still ? 1 : 0.14);
      if (f.p < 0.005) return;
      const e = f.p, amp = 26 * Math.sin(Math.PI * Math.min(1, e)) + 6;    // big swell mid-fill, calm when full
      const level = H * (1 - e) - 30 * (1 - e);                // rises from below the screen to the top
      if (level >= top) return;                               // water hasn't reached above the real edge yet
      const y = px => Math.min(top, level + wave(px, t, f.ph, amp));
      // spray / lighter water running ahead of the surface
      x.globalAlpha = 0.35; x.fillStyle = f.foam;
      surface(W, px => Math.min(top, level - 14 + wave(px, t * 1.15, f.ph + 1.7, amp * 1.1))); x.lineTo(W + 10, top); x.lineTo(-10, top); x.closePath(); x.fill();
      x.globalAlpha = 1;
      // the water body, in the next section's colour, filling down to where that section begins
      x.fillStyle = f.color; surface(W, y); x.lineTo(W + 10, top + 1); x.lineTo(-10, top + 1); x.closePath(); x.fill();
      // foam line on the crest
      x.strokeStyle = f.foam; x.globalAlpha = 0.9; x.lineWidth = 2; surface(W, y); x.stroke();
      x.globalAlpha = 0.45; x.lineWidth = 1; surface(W, px => y(px) + 9 + Math.sin(px * 0.02 + t * 2) * 2); x.stroke();
      // bubbles rising in the fill
      x.globalAlpha = 0.5; x.fillStyle = f.foam;
      for (let i = 0; i < 18; i++) { const bx = ((i * 137 + t * 22 * (1 + i % 3)) % (W + 40)) - 20, by = level + 30 + ((i * 53 + t * 40) % Math.max(40, top - level)); if (by < top) { x.beginPath(); x.arc(bx, by, 1.5 + i % 3, 0, 6.29); x.fill(); } }
      x.globalAlpha = 1;
    });
  })();
})();
