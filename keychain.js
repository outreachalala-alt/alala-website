/* ALALA — Cinema Hero keychain. Three.js r128 + SVGLoader. Verlet physics, drag + throw. */
(function () {
  if (typeof THREE === 'undefined') return;
  const cv = document.getElementById('keys');
  if (!cv) return;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); } catch (e) { return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  cam.position.set(0, 0.2, 6.6);

  scene.add(new THREE.HemisphereLight(0xeaf6fb, 0xf5efe4, 0.85));
  const key = new THREE.DirectionalLight(0xffffff, 1.35);
  key.position.set(3, 5, 6); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 20 });
  key.shadow.radius = 6; key.shadow.bias = -0.0005;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x9ccbdb, 0.7); rim.position.set(-5, 2, -2); scene.add(rim);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.12 }));
  back.position.z = -1.4; back.receiveShadow = true; scene.add(back);

  const C = { deep: 0x0B2D4B, ocean: 0x2E6FBE, horizon: 0x6FB3C8, foam: 0xDDF1F7, sand: 0xF5EFE4, char: 0x161616, gold: 0xe8d3a6, cream: 0xefe3c8 };
  const gloss = (color, o = {}) => new THREE.MeshPhysicalMaterial(Object.assign({ color: new THREE.Color(color).convertSRGBToLinear(), roughness: 0.28, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.12 }, o));
  const metal = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(0xd9dce2).convertSRGBToLinear(), roughness: 0.22, metalness: 0.75, clearcoat: 0.6 });
  const ext = (shape, depth, bevel = 0.03) => {
    const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4, curveSegments: 24 });
    g.translate(0, 0, -depth / 2); return g;
  };
  const shadowAll = o => o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  const decal = (w, h, draw, px = 512) => {
    const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * h / w);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshPhysicalMaterial({ map: t, transparent: true, roughness: 0.4, clearcoat: 0.4 }));
    const paint = () => { const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); draw(x, c.width, c.height); t.needsUpdate = true; };
    paint(); fontsReady.then(paint);
    return m;
  };
  const fontsReady = document.fonts ? Promise.all(['150px Yellowtail', '60px "Bebas Neue"', '40px "Courier Prime"', '700 40px "Alala Display"'].map(f => document.fonts.load(f).catch(() => {}))) : Promise.resolve();

  /* ---------- charms (each built hanging from its attach point at 0,0,0) ---------- */
  function fob() {
    const g = new THREE.Group();
    const w = 0.62, h = 1.2, r = 0.31;
    const s = new THREE.Shape();
    s.moveTo(-w / 2, -h + r); s.lineTo(-w / 2, -r);
    s.absarc(0, -r, r, Math.PI, 0, true); s.lineTo(w / 2, -h + r);
    s.absarc(0, -h + r, r, 0, Math.PI, true);
    const hole = new THREE.Path(); hole.absarc(0, -0.17, 0.075, 0, Math.PI * 2, true); s.holes.push(hole);
    const body = new THREE.Mesh(ext(s, 0.14, 0.035), gloss(C.ocean));
    g.add(body);
    const word = decal(0.5, 0.9, (x, W, H) => {
      x.save(); x.translate(W / 2, H * 0.62); x.rotate(-Math.PI / 2);
      x.fillStyle = 'rgba(221,241,247,.9)'; x.font = `700 ${W * 0.22}px "Alala Display", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText('A L A L A', 0, 0); x.restore();
    });
    word.position.set(0, -0.78, 0.11); g.add(word);
    if (THREE.SVGLoader) {
      fetch('brand/wave-white.svg').then(r => r.text()).then(txt => {
        const data = new THREE.SVGLoader().parse(txt);
        const wave = new THREE.Group();
        data.paths.forEach(p => THREE.SVGLoader.createShapes(p).forEach(sh => {
          wave.add(new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 30, bevelEnabled: false, curveSegments: 6 }), gloss(C.sand)));
        }));
        const box = new THREE.Box3().setFromObject(wave), size = box.getSize(new THREE.Vector3()), ctr = box.getCenter(new THREE.Vector3());
        wave.children.forEach(m => m.geometry.translate(-ctr.x, -ctr.y, 0));
        const sc = 0.46 / size.x; wave.scale.set(sc, -sc, sc * 1.4);
        wave.position.set(0, -0.42, 0.1);
        wave.traverse(m => { if (m.isMesh) m.material.side = THREE.DoubleSide; });
        shadowAll(wave); g.add(wave);
      }).catch(() => {});
    }
    return { g, r: 0.38, label: 'ALALA · the wave' };
  }
  function ticket() {
    const g = new THREE.Group(), w = 1.15, h = 0.64, n = 0.085;
    const s = new THREE.Shape();
    s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, -h / 2 + n); s.absarc(w / 2, -h / 2, n, Math.PI / 2, -Math.PI / 2, false);
    s.lineTo(w / 2, -h); s.lineTo(-w / 2, -h); s.lineTo(-w / 2, -h / 2 - n); s.absarc(-w / 2, -h / 2, n, -Math.PI / 2, Math.PI / 2, false); s.lineTo(-w / 2, 0);
    const hole = new THREE.Path(); hole.absarc(0, -0.08, 0.04, 0, Math.PI * 2, true); s.holes.push(hole);
    g.add(new THREE.Mesh(ext(s, 0.035, 0.012), gloss(C.cream, { roughness: 0.55, clearcoat: 0.3 })));
    const d = decal(w, h, (x, W, H) => {
      x.strokeStyle = 'rgba(29,26,22,.5)'; x.setLineDash([8, 8]); x.lineWidth = 3; x.beginPath(); x.moveTo(W * 0.18, 20); x.lineTo(W * 0.18, H - 20); x.stroke(); x.setLineDash([]);
      x.fillStyle = '#1d1a16';
      x.save(); x.translate(W * 0.09, H / 2); x.rotate(-Math.PI / 2); x.font = `${H * 0.2}px "Bebas Neue", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('ADMIT ONE', 0, 0); x.restore();
      x.font = `700 ${H * 0.065}px "Alala Display", sans-serif`; x.textAlign = 'left'; x.fillText('ALALA · PRODUCTION 001', W * 0.24, H * 0.22);
      x.save(); x.translate(W * 0.24, H * 0.6); x.rotate(-0.07); x.font = `${H * 0.3}px Yellowtail, cursive`; x.fillText('Cinema Hero', 0, 0); x.restore();
      x.font = `${H * 0.07}px "Courier Prime", monospace`; x.fillText('Dec 4 · 12:00 AM', W * 0.24, H * 0.84);
    }, 768);
    d.position.set(0, -h / 2, 0.031); g.add(d);
    return { g, r: 0.45, label: 'Admit One · the world premiere' };
  }
  function clapper() {
    const g = new THREE.Group(), w = 0.82, h = 0.56;
    const board = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.07), gloss(C.char, { roughness: 0.45 }));
    board.position.y = -0.2 - h / 2; g.add(board);
    const stripes = n => {
      const c = document.createElement('canvas'); c.width = 512; c.height = 64; const x = c.getContext('2d');
      x.fillStyle = '#161616'; x.fillRect(0, 0, 512, 64); x.fillStyle = '#F5EFE4';
      for (let i = -1; i < 9; i++) { x.beginPath(); x.moveTo(i * 64 + n, 0); x.lineTo(i * 64 + 32 + n, 0); x.lineTo(i * 64 + n, 64); x.lineTo(i * 64 - 32 + n, 64); x.fill(); }
      const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
    };
    const barMat = () => [gloss(C.char), gloss(C.char), gloss(C.char), gloss(C.char), new THREE.MeshPhysicalMaterial({ map: stripes(0), roughness: 0.4, clearcoat: 0.8 }), gloss(C.char)];
    const base = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, 0.075), barMat()); base.position.y = -0.14; g.add(base);
    const arm = new THREE.Group(); arm.position.set(-w / 2, -0.06, 0);
    const top = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, 0.075), barMat()); top.position.x = w / 2; arm.add(top); arm.rotation.z = 0.28; g.add(arm);
    const d = decal(w * 0.92, h * 0.82, (x, W, H) => {
      x.strokeStyle = 'rgba(245,239,228,.55)'; x.lineWidth = 3; x.strokeRect(6, 6, W - 12, H - 12);
      x.beginPath(); x.moveTo(6, H * 0.42); x.lineTo(W - 6, H * 0.42); x.moveTo(W / 2, H * 0.42); x.lineTo(W / 2, H - 6); x.stroke();
      x.fillStyle = '#F5EFE4'; x.textAlign = 'center';
      x.font = `700 ${H * 0.17}px "Alala Display", sans-serif`; x.fillText('ALALA', W / 2, H * 0.3);
      x.font = `${H * 0.12}px "Courier Prime", monospace`; x.fillText('PROD 001', W / 4, H * 0.72); x.fillText('TAKE 1', W * 0.75, H * 0.72);
    });
    d.position.set(0, board.position.y, 0.037); g.add(d);
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.018, 12, 24), metal); loop.position.y = -0.06; g.add(loop);
    return { g, r: 0.45, label: 'The clapperboard · Production 001' };
  }
  function mic() {
    const g = new THREE.Group();
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 32, 24), gloss(0xc9ccd2, { metalness: 0.6, roughness: 0.3 }));
    head.scale.set(1, 1.25, 1); head.position.y = -0.34; g.add(head);
    for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(new THREE.TorusGeometry(0.2 * Math.cos((i - 2) * 0.32), 0.008, 8, 40), metal); b.rotation.x = Math.PI / 2; b.position.y = -0.34 + (i - 2) * 0.08; g.add(b); }
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.08, 32), gloss(C.gold, { metalness: 0.5 })); collar.position.y = -0.6; g.add(collar);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.07, 0.5, 32), gloss(C.deep)); body.position.y = -0.88; g.add(body);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.07, 20, 12), gloss(C.deep)); cap.position.y = -1.13; g.add(cap);
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.016, 12, 24), metal); loop.position.y = -0.1; g.add(loop);
    return { g, r: 0.3, label: 'The microphone · one voice' };
  }
  function reel() {
    const g = new THREE.Group(), R = 0.4;
    const s = new THREE.Shape(); s.absarc(0, 0, R, 0, Math.PI * 2, false);
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + Math.PI / 2, p = new THREE.Path(); p.absarc(Math.cos(a) * R * 0.55, Math.sin(a) * R * 0.55, R * 0.2, 0, Math.PI * 2, true); s.holes.push(p); }
    const hub = new THREE.Path(); hub.absarc(0, 0, 0.05, 0, Math.PI * 2, true); s.holes.push(hub);
    const disc = new THREE.Mesh(ext(s, 0.05, 0.015), gloss(C.horizon, { metalness: 0.35 })); disc.position.y = -R - 0.1; g.add(disc);
    const film = new THREE.Mesh(new THREE.TorusGeometry(R * 0.93, 0.03, 12, 64), gloss(C.char)); film.position.y = disc.position.y; g.add(film);
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.016, 12, 24), metal); loop.position.y = -0.06; g.add(loop);
    return { g, r: 0.42, label: 'The film reel · made like a film' };
  }
  function star() {
    const g = new THREE.Group(), s = new THREE.Shape(), R = 0.36, r = 0.15;
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, rr = i % 2 ? r : R; const x = Math.cos(a) * rr, y = Math.sin(a) * rr; i ? s.lineTo(x, y) : s.moveTo(x, y); }
    const m = new THREE.Mesh(ext(s, 0.08, 0.04), gloss(C.gold, { metalness: 0.45, roughness: 0.22 })); m.position.y = -R - 0.06; g.add(m);
    return { g, r: 0.36, label: 'The star · the lead' };
  }

  /* ---------- rig ---------- */
  const rig = new THREE.Group(); scene.add(rig);
  const RING_R = 0.5;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(RING_R, 0.04, 20, 80), metal); ring.castShadow = true; rig.add(ring);
  const REST = new THREE.Vector3(0, 1.3, 0);
  const anchor = { p: new THREE.Vector3(0, 7, 0), v: new THREE.Vector3(), rot: 0 };
  const builders = [mic, ticket, fob, clapper, reel, star];
  const angles = [-0.95, -0.55, -0.12, 0.3, 0.68, 1.02];
  const lens = [0.5, 0.3, 0.14, 0.38, 0.62, 0.26];
  const zs = [0.5, -0.42, 0.0, -0.22, -0.64, 0.28];
  const G = new THREE.Vector3(0, -16, 0);
  const linkGeo = new THREE.TorusGeometry(0.055, 0.014, 10, 24);
  const charms = builders.map((b, i) => {
    const c = b(); shadowAll(c.g); c.g.rotation.order = 'ZYX'; scene.add(c.g);
    c.g.traverse(m => { if (m.isMesh) m.userData.ci = i; });
    const segs = Math.max(1, Math.round(lens[i] / 0.13)), L = lens[i] / segs;
    c.L = L; c.pts = [];
    for (let k = 0; k <= segs; k++) { const p = new THREE.Vector3(Math.sin(angles[i]) * RING_R, 7 - RING_R - k * L, 0); c.pts.push({ p, o: p.clone() }); }
    c.links = []; for (let k = 0; k < segs; k++) { const l = new THREE.Mesh(linkGeo, metal); l.castShadow = true; scene.add(l); c.links.push(l); }
    c.a = angles[i]; c.z0 = zs[i]; c.tw = 0; c.tv = 0;
    return c;
  });

  /* ---------- interaction ---------- */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), hit = new THREE.Vector3();
  let drag = null; const target = new THREE.Vector3(); let prevAnchor = new THREE.Vector3();
  const label = document.getElementById('chlabel');
  const pickables = () => { const a = [ring]; charms.forEach(c => c.g.traverse(m => { if (m.isMesh) a.push(m); })); return a; };
  const toNdc = e => { const r = cv.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1); };
  const pick = e => { toNdc(e); ray.setFromCamera(ndc, cam); const h = ray.intersectObjects(pickables(), false)[0]; return h; };
  const project = z => { plane.constant = -z; ray.setFromCamera(ndc, cam); return ray.ray.intersectPlane(plane, hit) ? hit.clone() : null; };
  function down(e) {
    const h = pick(e); if (!h) return false;
    if (h.object === ring) { drag = { ring: true }; }
    else { const c = charms[h.object.userData.ci]; drag = { c, off: h.point.clone().sub(c.pts[c.pts.length - 1].p) }; c.tv += (Math.random() - .5) * 4; }
    const p = project(drag.ring ? anchor.p.z : drag.c.pts[drag.c.pts.length - 1].p.z); if (p) target.copy(drag.ring ? p : p.sub(drag.off));
    cv.style.cursor = 'grabbing'; cv.setPointerCapture && e.pointerId != null && cv.setPointerCapture(e.pointerId); return true;
  }
  cv.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') return; down(e); });
  cv.addEventListener('touchstart', e => { const t = e.touches[0]; if (down({ clientX: t.clientX, clientY: t.clientY })) e.preventDefault(); }, { passive: false });
  const move = (x, y) => {
    const e = { clientX: x, clientY: y };
    if (drag) { toNdc(e); const p = project(drag.ring ? anchor.p.z : drag.c.pts[drag.c.pts.length - 1].p.z); if (p) target.copy(drag.ring ? p : p.sub(drag.off)); return; }
    const h = pick(e); cv.style.cursor = h ? 'grab' : 'default';
    if (label) { const t = h ? (h.object === ring ? 'The ring · swing the whole set' : charms[h.object.userData.ci].label) : ''; if (label.textContent !== t) { label.textContent = t; label.classList.toggle('on', !!t); } }
  };
  cv.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') move(e.clientX, e.clientY); });
  cv.addEventListener('touchmove', e => { if (drag) { e.preventDefault(); move(e.touches[0].clientX, e.touches[0].clientY); } }, { passive: false });
  const up = () => { if (!drag) return; drag = null; cv.style.cursor = 'grab'; };
  addEventListener('pointerup', up); addEventListener('touchend', up); addEventListener('pointercancel', up);

  /* ---------- physics ---------- */
  const tmp = new THREE.Vector3(), d = new THREE.Vector3(), up3 = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), q2 = new THREE.Quaternion();
  let t = 0, dropped = false;
  function step(dt) {
    t += dt;
    prevAnchor.copy(anchor.p);
    if (drag && drag.ring) { anchor.p.lerp(target, 0.35); anchor.v.copy(anchor.p).sub(prevAnchor).divideScalar(dt); }
    else {
      const rest = tmp.copy(REST); if (!still) rest.x += Math.sin(t * 0.6) * 0.06;
      if (!dropped) rest.y = 7;
      anchor.v.addScaledVector(rest.sub(anchor.p), 30 * dt).multiplyScalar(1 - 10.5 * dt);
      anchor.p.addScaledVector(anchor.v, dt);
    }
    anchor.rot += ((-anchor.v.x * 0.06) - anchor.rot) * 0.15;
    rig.position.copy(anchor.p); ring.rotation.z = anchor.rot;
    const cr = Math.cos(anchor.rot), sr = Math.sin(anchor.rot);
    charms.forEach(c => {
      const P = c.pts, last = P.length - 1, held = drag && drag.c === c;
      const ax = Math.sin(c.a) * RING_R, ay = -Math.cos(c.a) * RING_R;
      P[0].p.set(anchor.p.x + ax * cr - ay * sr, anchor.p.y + ax * sr + ay * cr, anchor.p.z);
      for (let k = 1; k <= last; k++) {
        const o = P[k];
        if (held && k === last) { o.o.copy(o.p); o.p.lerp(target, 0.5); continue; }
        tmp.copy(o.p); o.p.addScaledVector(d.copy(o.p).sub(o.o), 0.985).addScaledVector(G, dt * dt); o.o.copy(tmp);
        o.p.z += (c.z0 * (k / last) - o.p.z) * 0.04;
      }
      for (let it = 0; it < 10; it++) for (let k = 0; k < last; k++) {
        const a = P[k], b = P[k + 1]; d.copy(b.p).sub(a.p); const len = d.length() || 1e-4, diff = (len - c.L) / len;
        const aFix = k === 0, bFix = held && k + 1 === last;
        if (aFix && bFix) continue;
        if (aFix) b.p.addScaledVector(d, -diff); else if (bFix) a.p.addScaledVector(d, diff);
        else { a.p.addScaledVector(d, diff * 0.5); b.p.addScaledVector(d, -diff * 0.5); }
      }
      const vx = P[last].p.x - P[last].o.x;
      c.tv += (-c.tw * 9 - c.tv * 2.2) * dt + vx * 3;
      c.tw = Math.max(-0.75, Math.min(0.75, c.tw + c.tv * dt));
    });
    // charm-to-charm bumping
    for (let i = 0; i < charms.length; i++) for (let j = i + 1; j < charms.length; j++) {
      const A = charms[i], B = charms[j], pa = A.pts[A.pts.length - 1].p, pb = B.pts[B.pts.length - 1].p;
      tmp.set(pa.x, pa.y - A.r, pa.z); d.set(pb.x, pb.y - B.r, pb.z).sub(tmp);
      d.z = 0; d.y = 0; const dist = d.length(), min = (A.r + B.r) * 0.5;
      if (Math.abs(pa.z - pb.z) > 0.18) continue;
      if (dist < min && dist > 1e-4) {
        d.multiplyScalar((min - dist) / dist * 0.25);
        if (!(drag && drag.c === A)) pa.sub(d);
        if (!(drag && drag.c === B)) pb.add(d);
      }
    }
  }
  function sync() {
    charms.forEach(c => {
      const P = c.pts, last = P.length - 1;
      d.copy(P[last].p).sub(P[last - 1].p).normalize();
      c.g.position.copy(P[last].p);
      c.g.rotation.set(Math.atan2(d.z, -d.y) * -0.25, c.tw, Math.atan2(d.x, -d.y));
      c.links.forEach((l, k) => {
        d.copy(P[k + 1].p).sub(P[k].p); const len = d.length();
        l.position.copy(P[k].p).addScaledVector(d, 0.5);
        q.setFromUnitVectors(up3, d.normalize()); q2.setFromAxisAngle(up3, k % 2 ? Math.PI / 2 : 0);
        l.quaternion.copy(q).multiply(q2); l.scale.set(1, Math.max(1, len / 0.11), 1);
      });
    });
  }

  /* ---------- loop ---------- */
  const fit = () => {
    const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); cam.aspect = w / h;
    cam.position.z = Math.max(6.6, 4.4 / cam.aspect); cam.updateProjectionMatrix();
  };
  const keysObs = new ResizeObserver(fit); keysObs.observe(cv);
  let vis = false;
  new IntersectionObserver(es => { vis = es[0].isIntersecting; if (vis && !dropped) setTimeout(() => { dropped = true; }, 150); }, { threshold: 0.25 }).observe(cv);
  const clock = new THREE.Clock();
  (function frame() {
    requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), 1 / 30);
    if (!vis) return;
    const n = 3; for (let i = 0; i < n; i++) step(dt / n);
    sync(); renderer.render(scene, cam);
  })();
})();
