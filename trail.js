/* ALALA — Cinema Hero photo trail: moving over the Cinema Hero section leaves a trail of frames
   from the music video that pop in at the cursor and fade away. */
(function () {
  const host = document.getElementById('now');
  if (!host || matchMedia('(prefers-reduced-motion: reduce)').matches || matchMedia('(hover: none)').matches) return;
  const STILLS = Array.from({ length: 9 }, (_, i) => `brand/stills/still-${String(i + 1).padStart(2, '0')}.jpg`);
  STILLS.forEach(src => { const i = new Image(); i.src = src; });
  const layer = document.createElement('div'); layer.className = 'trail'; layer.setAttribute('aria-hidden', 'true');
  host.insertBefore(layer, host.firstChild);
  let n = 0, lx = null, ly = null, z = 1;
  const GAP = 90, LIFE = 1100, MAX = 9;
  host.addEventListener('pointermove', e => {
    const col = host.querySelector('.now-grid > div:nth-child(2)');
    if (e.pointerType !== 'mouse' || e.buttons || !col) { lx = null; return; }
    const c = col.getBoundingClientRect(), pad = 60;
    if (e.clientX < c.left - pad || e.clientX > c.right + pad || e.clientY < c.top - pad || e.clientY > c.bottom + pad) { lx = null; return; }
    const r = host.getBoundingClientRect(), half = Math.min(130, innerWidth * 0.085);
    // keep every frame inside the ticket's column so nothing covers the words
    const x = Math.max(c.left - r.left + half, Math.min(c.right - r.left - half, e.clientX - r.left)), y = e.clientY - r.top;
    if (lx !== null && Math.hypot(x - lx, y - ly) < GAP) return;
    lx = x; ly = y;
    const img = document.createElement('img');
    img.src = STILLS[n++ % STILLS.length]; img.alt = '';
    const rot = (Math.random() - 0.5) * 10;
    img.style.cssText = `left:${x}px;top:${y}px;z-index:${z++};--r:${rot}deg`;
    layer.appendChild(img);
    requestAnimationFrame(() => img.classList.add('in'));
    setTimeout(() => { img.classList.add('out'); setTimeout(() => img.remove(), 600); }, LIFE);
    while (layer.children.length > MAX) layer.firstChild.remove();
  });
  host.addEventListener('pointerleave', () => { lx = null; });
})();
