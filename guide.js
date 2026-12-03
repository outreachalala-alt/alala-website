/* ALALA — Cinema Hero pixel guides: the leads walk the page with you, talk about each section, and take you places. */
(function () {
  const root = document.getElementById('guides');
  if (!root) return;
  /* ===== CAST — swap this block for each new production =====
     Each lead: name, top (body rows), legs (two walking frames), optional wave (greeting pose).
     Sprites are 10 px wide; each letter is a colour from pal, '.' is transparent. */
  const CAST = {
    project: 'Cinema Hero',
    pal: { k:'#1a1410', s:'#9a6440', S:'#7b4d30', e:'#1d1a16', r:'#c8282e', R:'#8e1b20', w:'#f5efe4', m:'#c9ccd2', c:'#d8c3a0', C:'#b39d77', b:'#1d1a16', t:'#7a1f24' },
    lead: {
      name: 'Female Lead',
      top: ['...kkkk...','..kkkkkk..','..kkssskk.','..kkssek..','..kkssss..','...kSSs...','..wwrrww..','.wwrrrrww.','.s.rrrr.sm','.s.rrrr.s.','...rrrr...','...rrRr...','..rrrRrr..','..rrrRrr..','.rrrrRrrr.','.rrrrRrrr.'],
      wave: ['...kkkk...','..kkkkkk..','..kkssskk.','..kkssek.s','..kkssss.s','...kSSs..s','..wwrrwws.','.wwrrrrww.','.s.rrrr...','.s.rrrr...','...rrrr...','...rrRr...','..rrrRrr..','..rrrRrr..','.rrrrRrrr.','.rrrrRrrr.'],
      legs: [['...s..s...','..bb..bb..'], ['....ss....','...bbbb...']]
    },
    partner: {
      name: 'Male Lead',
      top: ['...kkkk...','..kkkkkk..','..kkssss..','..kssses..','..ksssss..','...sSSs...','..ccwtcc..','.cccwtccc.','.ccCwtCcc.','.c.CccC.c.','.s.cccc.s.','...cccc...'],
      legs: [['...cc.cc..','...cc.cc..','...cc.cc..','..ccc.ccc.','..ccc.ccc.','..bbb.bbb.'], ['....cccc..','....cccc..','...cc..cc.','...cc..cc.','..ccc..ccc','..bbb..bbb']]
    }
  };
  const PAL = CAST.pal;
  const F_TOP = CAST.lead.top, F_WAVE = CAST.lead.wave || CAST.lead.top, F_LEG = CAST.lead.legs;
  const M_TOP = CAST.partner.top, M_LEG = CAST.partner.legs;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const release = new Date('2026-12-04T00:00:00-05:00').getTime();

  const LINES = {
    top: ['Welcome to the ALALA verse!', 'Scroll and we’ll show you around.'],
    'studio-intro': ['Film. Music. Stories.', 'This is who we are.'],
    now: [() => Date.now() < release ? 'Cinema Hero drops Dec 4 at midnight!' : 'Cinema Hero is out now!', 'Grab your Admit One. Drag the ticket!'],
    studio: ['Every original gets a full production.', 'Four looks. One voice.'],
    work: ['Tap a card to see the work.', 'Production 001, start to finish.'],
    network: ['Creatives! Join the waitlist.', 'Filmmakers, musicians, stylists…'],
    contact: ['Say hi. We read everything.', 'Let’s make waves.']
  };
  const DEST = [['Top', 'top'], ['Cinema Hero', 'now'], ['Originals', 'studio'], ['The work', 'work'], ['Network', 'network'], ['Contact', 'contact']];

  const draw = (cv, rows, legs, flip) => {
    const x = cv.getContext('2d'); x.clearRect(0, 0, cv.width, cv.height);
    [...rows, ...legs].forEach((row, j) => { for (let i = 0; i < 10; i++) { const ch = row[flip ? 9 - i : i]; if (ch !== '.') { x.fillStyle = PAL[ch]; x.fillRect(i, j, 1, 1); } } });
  };
  const fem = root.querySelector('.g-f'), mal = root.querySelector('.g-m');
  const fc = fem.querySelector('canvas'), mc = mal.querySelector('canvas');
  const bubble = document.getElementById('bubble'), menu = document.getElementById('gmenu');
  menu.innerHTML = '<p>Where to?</p>' + DEST.map(([l, id]) => `<button data-go="${id}">${l}</button>`).join('');

  let fx = 24, mx = 0, target = 24, face = false, frame = 0, dist = 0, lastY = scrollY, moving = 0, waving = false;
  const W = () => innerWidth, CH = () => fem.offsetWidth || 30;
  const place = () => {
    const p = Math.max(0, Math.min(1, scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)));
    target = 20 + p * (W() - CH() * 2 - 60) + CH() + 20;
  };
  const render = () => {
    draw(fc, waving ? F_WAVE : F_TOP, F_LEG[moving ? frame : 0], face);
    draw(mc, M_TOP, M_LEG[moving ? frame : 0], face);
    fem.style.transform = `translateX(${fx}px)`;
    mal.style.transform = `translateX(${mx}px)`;
    if (!bubble.hidden) positionBubble();
  };
  const positionBubble = () => {
    const bw = bubble.offsetWidth, left = Math.max(10, Math.min(W() - bw - 10, fx + CH() / 2 - bw / 2));
    bubble.style.left = left + 'px'; bubble.style.setProperty('--tail', (fx + CH() / 2 - left) + 'px');
  };

  /* follow scroll */
  addEventListener('scroll', () => {
    const dy = scrollY - lastY; lastY = scrollY;
    if (Math.abs(dy) < 1) return;
    face = dy < 0; dist += Math.abs(dy); if (dist > 60) { frame ^= 1; dist = 0; }
    moving = 8; hide(); place(); clearTimeout(talkT); talkT = setTimeout(talk, 700);
  }, { passive: true });
  addEventListener('resize', place);
  (function loop() {
    requestAnimationFrame(loop);
    const k = still ? 1 : 0.12;
    fx += (target - fx) * k;
    const behind = fx + (face ? CH() + 12 : -(CH() + 12));
    mx += (behind - mx) * (still ? 1 : 0.08);
    if (moving) moving--;
    render();
  })();

  /* talking */
  let section = 'top', talkT = 0, hideT = 0, said = {};
  const ids = Object.keys(LINES);
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) section = e.target.id; }), { rootMargin: '-45% 0px -45% 0px' });
  ids.forEach(id => { const el = document.getElementById(id); if (el) io.observe(el); });
  function say(text, ms = 4200) {
    bubble.textContent = text; bubble.hidden = false; positionBubble();
    waving = true; setTimeout(() => { waving = false; }, 900);
    clearTimeout(hideT); hideT = setTimeout(hide, ms);
  }
  function hide() { bubble.hidden = true; }
  function talk() {
    if (!menu.hidden) return;
    const n = said[section] = ((said[section] ?? -1) + 1) % LINES[section].length;
    const line = LINES[section][n]; say(typeof line === 'function' ? line() : line);
  }
  setTimeout(() => { place(); talk(); }, 2200);

  /* menu */
  const jump = el => { el.classList.remove('jump'); void el.offsetWidth; el.classList.add('jump'); };
  fem.addEventListener('click', () => {
    jump(fem); setTimeout(() => jump(mal), 120);
    hide(); menu.hidden = !menu.hidden; fem.setAttribute('aria-expanded', !menu.hidden);
    if (!menu.hidden) { const mw = menu.offsetWidth; menu.style.left = Math.max(10, Math.min(W() - mw - 10, fx + CH() / 2 - mw / 2)) + 'px'; menu.querySelector('button').focus({ preventScroll: true }); }
  });
  mal.addEventListener('click', () => { jump(mal); say('After you.', 1600); });
  menu.addEventListener('click', e => {
    const b = e.target.closest('[data-go]'); if (!b) return;
    menu.hidden = true; fem.setAttribute('aria-expanded', false);
    jump(fem); setTimeout(() => jump(mal), 120);
    const el = document.getElementById(b.dataset.go);
    if (el) setTimeout(() => el.scrollIntoView({ behavior: still ? 'auto' : 'smooth' }), 250);
  });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { menu.hidden = true; fem.setAttribute('aria-expanded', false); fem.focus(); } });
  document.addEventListener('pointerdown', e => { if (!menu.hidden && !menu.contains(e.target) && !fem.contains(e.target)) { menu.hidden = true; fem.setAttribute('aria-expanded', false); } });

  place(); fx = target; mx = fx - CH() - 12; render();
  window.alalaGuide = {
    say: (t, ms) => { menu.hidden = true; say(t, ms || 3200); },
    celebrate: t => { menu.hidden = true; say(t, 6000); [0, 500, 1000, 1500].forEach(d => setTimeout(() => { jump(fem); setTimeout(() => jump(mal), 120); }, d)); }
  };
})();
