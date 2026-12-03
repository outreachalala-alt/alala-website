/* ALALA — 8-bit layer: hidden Admit One ticket hunt + pixel section wipes. */
(function () {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = {
    get() { try { return JSON.parse(localStorage.getItem('alala-tickets') || '[]'); } catch (e) { return []; } },
    set(v) { try { localStorage.setItem('alala-tickets', JSON.stringify(v)); } catch (e) {} }
  };
  const guide = () => window.alalaGuide || { say() {}, celebrate() {} };
  const TICKET = ['wwwwwww', 'wrrrrrw', '.wwwww.', 'wrrrrrw', 'wwwwwww'];
  const COL = { w: '#F5EFE4', r: '#c8282e' };
  const ticketCanvas = () => {
    const c = document.createElement('canvas'); c.width = 7; c.height = 5; const x = c.getContext('2d');
    TICKET.forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== '.') { x.fillStyle = COL[ch]; x.fillRect(i, j, 1, 1); } }));
    return c;
  };

  /* ---------- ticket hunt ---------- */
  const SPOTS = [
    { id: 't1', host: '.manifesto', css: 'right:7%;bottom:16%' },
    { id: 't2', host: '#now', css: 'left:47%;top:9%' },
    { id: 't3', host: '#ptrack .pc:nth-child(3)', css: 'right:22px;bottom:22px' },
    { id: 't4', host: '#work', css: 'right:6%;top:15%' },
    { id: 't5', host: '#contact', css: 'left:9%;bottom:16%' }
  ];
  let found = store.get().filter(id => SPOTS.some(s => s.id === id));
  const hud = document.createElement('button');
  hud.className = 'hud'; hud.type = 'button';
  hud.setAttribute('aria-label', 'Ticket hunt progress');
  hud.appendChild(ticketCanvas());
  const hudTxt = document.createElement('span'); hud.appendChild(hudTxt);
  document.body.appendChild(hud);
  const paint = () => { hudTxt.textContent = (found.length >= 5 ? '★ ' : 'x ') + found.length + '/5'; hud.classList.toggle('won', found.length >= 5); };
  paint();
  hud.addEventListener('click', () => guide().say(found.length >= 5 ? 'All five found. You’re on the list!' : `Five Admit One tickets are hidden on this page. ${5 - found.length} to go!`));
  const hudShow = () => hud.classList.toggle('on', scrollY > innerHeight * 0.7);
  addEventListener('scroll', hudShow, { passive: true }); addEventListener('load', hudShow); setTimeout(hudShow, 600);

  function place() {
    SPOTS.forEach(s => {
      if (found.includes(s.id) || document.getElementById(s.id)) return;
      const host = document.querySelector(s.host); if (!host) return;
      const b = document.createElement('button');
      b.className = 'tix'; b.id = s.id; b.type = 'button'; b.style.cssText = s.css;
      b.setAttribute('aria-label', 'Hidden Admit One ticket. Collect it.');
      b.appendChild(ticketCanvas());
      b.addEventListener('click', e => { e.stopPropagation(); collect(s.id, b); });
      host.appendChild(b);
    });
  }
  function collect(id, el) {
    if (found.includes(id)) return;
    found.push(id); store.set(found); paint();
    const r = el.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2, 26);
    el.classList.add('got'); setTimeout(() => el.remove(), 500);
    hud.classList.add('on', 'ping'); setTimeout(() => hud.classList.remove('ping'), 600);
    if (found.length >= 5) { guide().celebrate('You found all five tickets! You’re on the list.'); burst(innerWidth / 2, innerHeight * 0.4, 160); }
    else guide().say(`Ticket ${found.length} of 5!` + (found.length === 1 ? ' There are more hidden around.' : ''));
  }
  // the ticket in the studio track is rendered by the main script: retry briefly
  place(); setTimeout(place, 800); setTimeout(place, 2500);

  /* ---------- pixel confetti ---------- */
  const fx = document.createElement('canvas'); fx.className = 'fx'; document.body.appendChild(fx);
  const g = fx.getContext('2d'); let parts = [], running = false;
  const colors = ['#F5EFE4', '#6FB3C8', '#c8282e', '#e8d3a6', '#2E6FBE'];
  function burst(x, y, n) {
    if (still) return;
    for (let i = 0; i < n; i++) parts.push({ x, y, vx: (Math.random() - .5) * 9, vy: -Math.random() * 9 - 2, s: 4 + (Math.random() * 3 | 0) * 2, c: colors[i % colors.length], l: 60 + Math.random() * 50 });
    if (!running) { running = true; requestAnimationFrame(tick); }
  }
  function tick() {
    fx.width = innerWidth; fx.height = innerHeight; g.clearRect(0, 0, fx.width, fx.height);
    parts = parts.filter(p => (p.l -= 1) > 0 && p.y < innerHeight + 20);
    parts.forEach(p => { p.x += p.vx; p.y += p.vy; p.vy += 0.35; p.vx *= .99; g.fillStyle = p.c; g.fillRect(Math.round(p.x / 2) * 2, Math.round(p.y / 2) * 2, p.s, p.s); });
    if (parts.length) requestAnimationFrame(tick); else { running = false; g.clearRect(0, 0, fx.width, fx.height); }
  }

  /* ---------- pixel wipes between sections ---------- */
  const EDGES = [['.manifesto', '#0B2D4B'], ['#studio', '#061a2c'], ['#work', '#F5EFE4'], ['#contact', '#0B2D4B']];
  const CELL = innerWidth < 600 ? 12 : 16, ROWS = 4;
  const edges = EDGES.map(([sel, color]) => {
    const host = document.querySelector(sel); if (!host) return null;
    const c = document.createElement('canvas'); c.className = 'pxedge'; c.setAttribute('aria-hidden', 'true');
    host.insertBefore(c, host.firstChild);
    return { host, c, color, seed: Math.random() * 1000, last: -1 };
  }).filter(Boolean);
  const noise = (i, j, s) => { const v = Math.sin(i * 127.1 + j * 311.7 + s) * 43758.5453; return v - Math.floor(v); };
  function drawEdges() {
    edges.forEach(e => {
      const r = e.host.getBoundingClientRect();
      let p = still ? 1 : Math.max(0, Math.min(1, (innerHeight - r.top) / (innerHeight * 0.7)));
      p = Math.round(p * 40) / 40;
      const w = e.host.clientWidth;
      if (p === e.last && e.c.width === w) return; e.last = p;
      e.c.width = w; e.c.height = CELL * ROWS;
      const x = e.c.getContext('2d'); x.clearRect(0, 0, w, e.c.height); x.fillStyle = e.color;
      const cols = Math.ceil(w / CELL);
      for (let j = 0; j < ROWS; j++) for (let i = 0; i < cols; i++) {
        const keep = (1 - j / ROWS) * 0.85 + noise(i, j, e.seed) * 0.5 - p * 1.3;
        if (keep > 0.35) x.fillRect(i * CELL, j * CELL, CELL, CELL);
      }
    });
  }
  let pend = false;
  addEventListener('scroll', () => { if (!pend) { pend = true; requestAnimationFrame(() => { pend = false; drawEdges(); }); } }, { passive: true });
  addEventListener('resize', drawEdges);
  drawEdges();
})();
