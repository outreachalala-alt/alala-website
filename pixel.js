/* ALALA — Cinema Hero 8-bit boardwalk + pixel scroll runner. Plain canvas, no libraries. */
(function () {
  const PAL = { k:'#1a1410', s:'#9a6440', S:'#7b4d30', e:'#1d1a16', r:'#c8282e', R:'#8e1b20', w:'#f5efe4', m:'#c9ccd2',
    c:'#d8c3a0', C:'#b39d77', b:'#1d1a16', g:'#e8d3a6', t:'#7a1f24' };
  const F_TOP = ['...kkkk...','..kkkkkk..','..kkssskk.','..kkssek..','..kkssss..','...kSSs...','..wwrrww..','.wwrrrrww.','.s.rrrr.sm','.s.rrrr.s.','...rrrr...','...rrRr...','..rrrRrr..','..rrrRrr..','.rrrrRrrr.','.rrrrRrrr.'];
  const F_LEG = [['...s..s...','..bb..bb..'], ['....ss....','...bbbb...']];
  const M_TOP = ['...kkkk...','..kkkkkk..','..kkssss..','..kssses..','..ksssss..','...sSSs...','..ccwtcc..','.cccwtccc.','.ccCwtCcc.','.c.CccC.c.','.s.cccc.s.','...cccc...'];
  const M_LEG = [['...cc.cc..','...cc.cc..','...cc.cc..','..ccc.ccc.','..ccc.ccc.','..bbb.bbb.'], ['....cccc..','....cccc..','...cc..cc.','...cc..cc.','..ccc..ccc','..bbb..bbb']];
  const TICKET = ['wwwwwww','wrrrrrw','.wwwww.','wrrrrrw','wwwwwww'];
  const FONT = {A:'010101111101101',B:'110101110101110',C:'011100100100011',D:'110101101101110',E:'111100110100111',F:'111100110100100',G:'011100101101011',H:'101101111101101',I:'111010010010111',J:'001001001101010',K:'101101110101101',L:'100100100100111',M:'101111111101101',N:'110101101101101',O:'010101101101010',P:'110101110100100',Q:'010101101110011',R:'110101110101101',S:'011100010001110',T:'111010010010010',U:'101101101101111',V:'101101101101010',W:'101101111111101',X:'101101010101101',Y:'101101010010010',Z:'111001010100111',
    '0':'111101101101111','1':'010110010010111','2':'110001010100111','3':'110001010001110','4':'101101111001001','5':'111100110001110','6':'011100111101111','7':'111001010010010','8':'111101111101111','9':'111101111001110',
    '/':'001001010100100','.':'000000000000010',':':'000010000010000',"'":'010010000000000','!':'010010010000010','·':'000000010000000',' ':'000000000000000'};
  const sprite = (x, rows, X, Y, flip) => { rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const ch = row[flip ? row.length - 1 - i : i]; if (ch !== '.') { x.fillStyle = PAL[ch]; x.fillRect(X + i, Y + j, 1, 1); } } }); };
  const text = (x, str, X, Y, col) => { x.fillStyle = col; let cx = X; for (const ch of str.toUpperCase()) { const f = FONT[ch] || FONT[' ']; for (let k = 0; k < 15; k++) if (f[k] === '1') x.fillRect(cx + k % 3, Y + (k / 3 | 0), 1, 1); cx += 4; } };
  const tw = s => s.length * 4 - 1;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- scroll runner ---------- */
  const run = document.getElementById('runner');
  if (run) {
    const rc = run.querySelector('canvas'), rx = rc.getContext('2d');
    let last = scrollY, frame = 0, tick = 0, face = false;
    const draw = () => { rx.clearRect(0, 0, 10, 18); sprite(rx, F_TOP, 0, 0, face); sprite(rx, F_LEG[frame], 0, 16, face); };
    draw();
    addEventListener('scroll', () => {
      const max = document.documentElement.scrollHeight - innerHeight, p = max > 0 ? scrollY / max : 0;
      run.style.setProperty('--p', p); run.classList.toggle('on', scrollY > innerHeight * 0.6);
      face = scrollY < last; last = scrollY;
      if (++tick % 4 === 0) frame ^= 1; draw();
    }, { passive: true });
  }

  /* ---------- game ---------- */
  const cv = document.getElementById('game');
  if (!cv) return;
  const W = 256, H = 128, GROUND = 104;
  const buf = document.createElement('canvas'); buf.width = W; buf.height = H;
  const x = buf.getContext('2d'), out = cv.getContext('2d');
  const stars = Array.from({ length: 46 }, (_, i) => ({ x: (i * 53 + 17) % W, y: (i * 29 + 7) % 64, p: i % 5 }));
  const fem = { x: 70, y: GROUND - 18, vy: 0, face: false, top: F_TOP, leg: F_LEG, ground: true, f: 0, name: 'FEMALE LEAD' };
  const mal = { x: 50, y: GROUND - 18, vy: 0, face: false, top: M_TOP, leg: M_LEG, ground: true, f: 0, name: 'MALE LEAD' };
  let me = fem, other = mal;
  const spots = [[30, 74], [92, 66], [160, 70], [204, 78], [236, 68]];
  let tickets = spots.map(([a, b]) => ({ x: a, y: b, got: false }));
  let got = 0, won = 0, t = 0, flash = 0, started = false;
  const keys = { L: false, R: false };
  const confetti = [];

  function jump(c) { if (c.ground) { c.vy = -4.3; c.ground = false; } }
  function swap() { [me, other] = [other, me]; flash = 40; }
  function reset() { tickets = spots.map(([a, b]) => ({ x: a, y: b, got: false })); got = 0; won = 0; }

  function physics(c, dir) {
    if (dir) { c.x += dir * 1.25; c.face = dir < 0; c.f = (t >> 3) & 1; } else c.f = 0;
    c.x = Math.max(2, Math.min(W - 12, c.x));
    c.vy += 0.26; c.y += c.vy;
    if (c.y >= GROUND - 18) { c.y = GROUND - 18; c.vy = 0; c.ground = true; }
  }
  function update() {
    t++;
    const dir = (keys.R ? 1 : 0) - (keys.L ? 1 : 0);
    if (dir) started = true;
    physics(me, dir);
    const gap = other.x - (me.x + (me.face ? 16 : -16));
    physics(other, Math.abs(gap) > 4 && Math.abs(other.x - me.x) > 14 ? -Math.sign(gap) * 0.8 : 0);
    if (!me.ground && other.ground && Math.random() < 0.02) jump(other);
    tickets.forEach(k => {
      if (k.got) return;
      [me, other].forEach(c => { if (!k.got && c.x + 9 > k.x && c.x < k.x + 7 && c.y < k.y + 5 && c.y + 18 > k.y) { k.got = true; got++; for (let i = 0; i < 10; i++) confetti.push({ x: k.x + 3, y: k.y + 2, vx: (Math.random() - .5) * 2, vy: -Math.random() * 2, l: 30, c: ['#e8d3a6', '#6FB3C8', '#c8282e', '#f5efe4'][i % 4] }); } });
    });
    if (got === 5 && !won) { won = 1; for (let i = 0; i < 80; i++) confetti.push({ x: 136, y: 52, vx: (Math.random() - .5) * 4, vy: -Math.random() * 3, l: 70, c: ['#e8d3a6', '#6FB3C8', '#c8282e', '#f5efe4'][i % 4] }); }
    for (let i = confetti.length - 1; i >= 0; i--) { const p = confetti[i]; p.x += p.vx; p.y += p.vy; p.vy += 0.08; if (--p.l <= 0) confetti.splice(i, 1); }
    if (flash) flash--;
  }

  function render() {
    // sky bands with dither
    const bands = ['#061a2c', '#0B2D4B', '#123d63', '#1c4f80', '#2b6694'];
    for (let y = 0; y < 80; y++) {
      const f = y / 80 * (bands.length - 1), i = Math.floor(f), fr = f - i;
      for (let xx = 0; xx < W; xx += 1) { const use = ((xx + y) & 1) && fr > 0.5 ? bands[i + 1] : bands[i]; if (xx === 0 || use !== x.fillStyle) x.fillStyle = use; x.fillRect(xx, y, 1, 1); }
    }
    stars.forEach(s => { if (((t >> 4) + s.p) % 7) { x.fillStyle = s.p ? '#DDF1F7' : '#e8d3a6'; x.fillRect(s.x, s.y, 1, 1); } });
    sprite(x, ['..www...','.ww.....','ww......','ww......','ww......','.ww.....','..www...'].map(r => r.replace(/w/g, 'g')), 220, 9, false);
    // sea
    for (let y = 80; y < 98; y++) { x.fillStyle = y < 84 ? '#6FB3C8' : y < 90 ? '#2E6FBE' : '#0B2D4B'; x.fillRect(0, y, W, 1); }
    x.fillStyle = '#DDF1F7';
    for (let i = 0; i < 18; i++) { const wx = ((i * 37 + (still ? 0 : t * 0.25)) % (W + 20)) - 10, wy = 86 + (i * 7 % 10); x.fillRect(wx, wy, 4, 1); x.fillRect(wx + 1, wy - 1, 2, 1); }
    // boardwalk
    for (let y = 98; y < H; y++) { x.fillStyle = y === 98 ? '#b39d77' : (y % 6 === 0 ? '#d9d1c6' : '#F5EFE4'); x.fillRect(0, y, W, 1); }
    x.fillStyle = '#d9d1c6'; for (let i = 0; i < W; i += 16) x.fillRect(i + ((Math.floor(i / 16) % 2) * 8), 104, 1, 24);
    // cinema
    x.fillStyle = '#13264f'; x.fillRect(96, 34, 80, 64);
    x.fillStyle = '#0B2D4B'; x.fillRect(96, 34, 80, 3); x.fillRect(92, 62, 88, 3);
    x.fillStyle = '#1d1a16'; x.fillRect(100, 40, 72, 20);
    for (let i = 0; i < 18; i++) { const on = ((i + (t >> 3)) % 3) !== 0; x.fillStyle = on ? '#e8d3a6' : '#6b5d3f'; x.fillRect(101 + i * 4, 40, 2, 1); x.fillRect(101 + i * 4, 59, 2, 1); }
    const msg = won ? ((t >> 6) & 1 ? "YOU'RE ON" : 'THE LIST!') : 'CINEMA HERO';
    text(x, msg, 136 - (tw(msg) >> 1), 44, '#f5efe4');
    const sub = won ? '5/5' : 'DEC 4';
    text(x, sub, 136 - (tw(sub) >> 1), 52, '#e8d3a6');
    x.fillStyle = '#c8282e'; x.fillRect(126, 74, 20, 24); x.fillStyle = '#8e1b20'; for (let i = 0; i < 20; i += 3) x.fillRect(126 + i, 74, 1, 24);
    x.fillStyle = '#e8d3a6'; x.fillRect(125, 73, 22, 1);
    [[104, 70], [154, 70]].forEach(([px, py]) => { x.fillStyle = '#e8d3a6'; x.fillRect(px, py, 14, 20); x.fillStyle = '#0B2D4B'; x.fillRect(px + 1, py + 1, 12, 18); x.fillStyle = '#f5efe4'; x.fillRect(px + 4, py + 5, 6, 1); x.fillRect(px + 3, py + 6, 8, 1); x.fillRect(px + 5, py + 4, 2, 1); });
    // tickets
    tickets.forEach((k, i) => { if (!k.got) sprite(x, TICKET, k.x, k.y + Math.round(Math.sin((t + i * 20) / 14) * 1.5), false); });
    // characters (back one first)
    [other, me].forEach(c => {
      const bob = c.f && c.ground ? 1 : 0;
      x.fillStyle = 'rgba(11,45,75,.25)'; x.fillRect(c.x + 1, GROUND - 1, 8, 1);
      sprite(x, c.top, Math.round(c.x), Math.round(c.y) + bob, c.face);
      sprite(x, c.leg[c.ground ? c.f : 1], Math.round(c.x), Math.round(c.y) + c.top.length + bob, c.face);
    });
    // selector arrow
    if ((t >> 4) & 1 || flash) { x.fillStyle = '#e8d3a6'; const ax = Math.round(me.x) + 3, ay = Math.round(me.y) - 6; x.fillRect(ax, ay, 4, 1); x.fillRect(ax + 1, ay + 1, 2, 1); }
    if (flash) text(x, me.name, Math.max(2, Math.min(W - tw(me.name) - 2, Math.round(me.x) + 5 - (tw(me.name) >> 1))), Math.round(me.y) - 13, '#f5efe4');
    // door speech
    if (!won && Math.abs(me.x + 5 - 136) < 14) {
      const s = 'MIDNIGHT. ALL PLATFORMS.', w = tw(s) + 6, bx = Math.max(2, Math.min(W - w - 2, 136 - (w >> 1)));
      x.fillStyle = '#f5efe4'; x.fillRect(bx, 24, w, 9); x.fillRect(134, 33, 3, 2); text(x, s, bx + 3, 26, '#0B2D4B');
    }
    confetti.forEach(p => { x.fillStyle = p.c; x.fillRect(Math.round(p.x), Math.round(p.y), 1, 1); });
    // HUD
    x.fillStyle = 'rgba(6,26,44,.7)'; x.fillRect(3, 3, 58, 9); sprite(x, TICKET, 5, 5, false); text(x, 'X ' + got + '/5', 15, 5, '#f5efe4');
    if (!started) { const s = (t >> 5) & 1 ? 'PRESS START' : ''; text(x, s, 128 - (tw('PRESS START') >> 1), 112, '#0B2D4B'); }
    // blit
    const cw = cv.clientWidth, ch = cv.clientHeight, d = Math.min(devicePixelRatio || 1, 2);
    if (cv.width !== Math.round(cw * d)) { cv.width = Math.round(cw * d); cv.height = Math.round(ch * d); }
    out.imageSmoothingEnabled = false; out.drawImage(buf, 0, 0, cv.width, cv.height);
  }

  let vis = false;
  new IntersectionObserver(es => { vis = es[0].isIntersecting; }).observe(cv);
  let acc = 0, lastT = performance.now();
  (function loop(now) {
    requestAnimationFrame(loop);
    if (!vis) { lastT = now; return; }
    acc += Math.min(now - lastT, 100); lastT = now;
    while (acc >= 1000 / 60) { update(); acc -= 1000 / 60; }
    render();
  })(performance.now());

  /* ---------- controls ---------- */
  const map = { ArrowLeft: 'L', a: 'L', A: 'L', ArrowRight: 'R', d: 'R', D: 'R' };
  cv.addEventListener('keydown', e => {
    if (map[e.key]) { keys[map[e.key]] = true; e.preventDefault(); }
    else if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') { jump(me); started = true; e.preventDefault(); }
    else if (e.key === 'Tab' && e.shiftKey === false && false) {}
    else if (e.key === 's' || e.key === 'S' || e.key === 'ArrowDown') { swap(); e.preventDefault(); }
    else if (e.key === 'r' || e.key === 'R') reset();
  });
  cv.addEventListener('keyup', e => { if (map[e.key]) keys[map[e.key]] = false; });
  cv.addEventListener('blur', () => { keys.L = keys.R = false; });
  cv.addEventListener('pointerdown', e => {
    cv.focus({ preventScroll: true }); started = true;
    const r = cv.getBoundingClientRect(), px = (e.clientX - r.left) / r.width * W, py = (e.clientY - r.top) / r.height * H;
    if (px > other.x - 2 && px < other.x + 12 && py > other.y - 2 && py < other.y + 20) swap();
    else jump(me);
  });
  document.querySelectorAll('.pad [data-k]').forEach(btn => {
    const k = btn.dataset.k;
    const on = e => { e.preventDefault(); started = true; if (k === 'L' || k === 'R') keys[k] = true; else if (k === 'J') jump(me); else if (k === 'S') swap(); btn.classList.add('down'); };
    const off = () => { if (k === 'L' || k === 'R') keys[k] = false; btn.classList.remove('down'); };
    btn.addEventListener('pointerdown', on); btn.addEventListener('pointerup', off); btn.addEventListener('pointerleave', off); btn.addEventListener('pointercancel', off);
    btn.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') on(e); });
    btn.addEventListener('keyup', off);
  });
})();
