/* Liv_Sim 2 – figuren i 3D i förhandsvisningen (skapa familj, garderoben).
   Samma 3D-figur som i spelet (fp3sim.js) i en egen liten scen. Dra för att snurra (upp och ner lutar),
   två fingrar eller högerklick för att flytta, nyp eller hjulet för att zooma, dubbeltryck för att börja om.
   Tills three.js har laddats (eller om 3D inte fungerar) visas den vanliga 2D-bilden. */
'use strict';

const FV = { R: null, sc: null, cam: null, cv: null, host: null, s: null, sims: new Map(), raf: 0, t: 0, last: 0,
  yaw: .5, yawM: .5, pitch: .1, zoom: 1, px: 0, py: 0, auto: true, rot: null, hint: null };

// visa figuren s (en sim med look, stage och g) i host; bild2d() ger 2D-bilden som visas tills 3D är klar
function figVisa(host, s, bild2d) {
  // _fit: klädsatsen som visas (LOOKV.fit i skapa familj och garderoben, null = det figuren har på sig nu)
  const fake = { ...s, _fit: s._fit !== undefined ? s._fit : LOOKV.fit, id: 9e6, x: 0, y: 0, gx: 0, gy: 0, lv: 0, dir: [0, 1], pose: 'stand', anim: null, carry: null, bub: null, path: null, cur: null, _ror: 1, _ui: 1, emo: s.emo || 'glad' };
  // vridknapparna i utseendet (LOOKV.dir) vrider figuren ett kvarts varv
  if (FV.rot !== LOOKV.dir) { if (FV.rot != null) { FV.yaw = .5 + LOOKV.dir * Math.PI / 2; FV.auto = false; } FV.rot = LOOKV.dir; }
  // samma figur som förut: behåll objektet (rörelsens tillstånd hör till det) så att den inte hoppar
  const nyckel = JSON.stringify([s.look, s.stage, s.g, fake._fit, s.wear]);
  if (FV.host === host && FV.cv && host.contains(FV.cv)) { if (FV.nyckel !== nyckel) { FV.s = fake; FV.nyckel = nyckel; } if (!FV.raf) { FV.last = performance.now(); FV.raf = requestAnimationFrame(figVisSlinga); } return; }
  FV.nyckel = nyckel;
  // en ny förhandsvisning (skapa familj eller garderoben) börjar om med figuren snett framifrån
  if (!FV.host || FV.host.id !== host.id) Object.assign(FV, { yaw: .5, yawM: .5, pitch: .1, zoom: 1, px: 0, py: 0, auto: true });
  FV.host = host; FV.s = fake; host.innerHTML = ''; host.classList.add('fv');
  if (bild2d && !(F3.ready && FV.R)) { const b = bild2d(); b.classList.add('fv2d'); host.appendChild(b); }
  if (typeof f3Load !== 'function') return;
  const start = () => { if (FV.host !== host || !document.body.contains(host)) return; if (!figVisInit()) return; figVisFast(host); };
  if (F3.ready) start();
  else { f3Load(); const vanta = () => F3.ready ? start() : F3.failed ? null : setTimeout(vanta, 150); vanta(); }
}

function figVisInit() {
  if (FV.R) return true;
  try {
    const cv = document.createElement('canvas'); cv.className = 'fv3d';
    const R3 = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); R3.outputEncoding = THREE.sRGBEncoding; R3.setClearColor(0x000000, 0);
    const sc = new THREE.Scene();
    sc.add(new THREE.HemisphereLight(0xffffff, 0xcfc4b4, .9));
    const sun = new THREE.DirectionalLight(0xfff4e0, .55); sun.position.set(-4, 8, 6); sc.add(sun);
    // golvet: en mjuk rund skiva
    const gc = document.createElement('canvas'); gc.width = gc.height = 128; const g2 = gc.getContext('2d'), gr = g2.createRadialGradient(64, 64, 10, 64, 64, 64);
    gr.addColorStop(0, 'rgba(120,100,160,.22)'); gr.addColorStop(.7, 'rgba(120,100,160,.08)'); gr.addColorStop(1, 'rgba(120,100,160,0)'); g2.fillStyle = gr; g2.fillRect(0, 0, 128, 128);
    const tx = new THREE.CanvasTexture(gc), golv = new THREE.Mesh(new THREE.CircleGeometry(1.1, 40), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false }));
    golv.rotation.x = -Math.PI / 2; golv.position.y = .002; sc.add(golv);
    Object.assign(FV, { R: R3, sc, cv, cam: new THREE.PerspectiveCamera(28, 1, .05, 40) });
    figVisStyr(cv);
    return true;
  } catch (e) { console.warn('figurvisning', e); FV.R = null; return false; }
}

// lägg 3D-duken i host och starta slingan (den stannar när host tas bort)
function figVisFast(host) {
  const cv = FV.cv; host.appendChild(cv);
  const b2 = host.querySelector('.fv2d'); if (b2) b2.remove();
  if (!FV.hint) { FV.hint = document.createElement('div'); FV.hint.className = 'fvhint'; FV.hint.textContent = '↻ Dra för att snurra · nyp för att zooma'; }
  if (FV.auto) host.appendChild(FV.hint);
  FV.last = performance.now();
  if (!FV.raf) FV.raf = requestAnimationFrame(figVisSlinga);
}

function figVisSlinga(now) {
  FV.raf = 0;
  const host = FV.host, cv = FV.cv;
  if (!host || !document.body.contains(cv) || !FV.s) return;
  const dt = Math.min(.1, (now - FV.last) / 1000); FV.last = now; FV.t += dt;
  if (FV.auto) FV.yaw += dt * .35;
  FV.yawM += (FV.yaw - FV.yawM) * Math.min(1, dt * 10);
  const w = host.clientWidth, h = host.clientHeight;
  if (!(w > 0 && h > 0)) return;      // dold (t.ex. en annan flik): slingan startar igen med nästa figVisa
  {
    const pr = Math.min(2, window.devicePixelRatio || 1);
    if (cv.width !== Math.round(w * pr) || cv.height !== Math.round(h * pr)) { FV.R.setPixelRatio(pr); FV.R.setSize(w, h, false); }
    // figuren: samma bygge och pose som i spelet, i den här scenen
    const s = FV.s, keepSc = F3.scene, keepSims = F3.sims, keepT = R.time;
    F3.scene = FV.sc; F3.sims = FV.sims; R.time = FV.t;
    try { f3Sim(s, 0, 0); } finally { F3.scene = keepSc; F3.sims = keepSims; R.time = keepT; }
    // kameran: kretsar runt figuren, siktar på mitten av kroppen
    const St = (STAGES[s.stage] || {}).s || 1, hoj = (s.stage === 'bebis' ? .7 : 1.75) * St, mitt = hoj * .5;
    const cam = FV.cam; cam.aspect = w / h;
    const fit = Math.max(hoj * 1.12, hoj * 1.12 * .62 / cam.aspect), d = fit / 2 / Math.tan(cam.fov * Math.PI / 360) / FV.zoom;
    const cp = Math.cos(FV.pitch), tx = Math.cos(FV.yawM) * FV.px, tz = -Math.sin(FV.yawM) * FV.px, ty = mitt + FV.py;
    cam.position.set(tx + Math.sin(FV.yawM) * cp * d, ty + Math.sin(FV.pitch) * d, tz + Math.cos(FV.yawM) * cp * d);
    cam.updateProjectionMatrix(); cam.lookAt(tx, ty, tz);
    FV.R.render(FV.sc, cam);
  }
  FV.raf = requestAnimationFrame(figVisSlinga);
}

// styrningen: pekare (mus och finger), hjulet och dubbeltryck
function figVisStyr(cv) {
  const P = new Map(); let start = null, senast = 0;
  const lage = () => { const a = [...P.values()]; if (a.length < 2) return null; return { x: (a[0].x + a[1].x) / 2, y: (a[0].y + a[1].y) / 2, d: Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) }; };
  const rorde = () => { if (FV.auto) { FV.auto = false; FV.yaw = FV.yawM; } if (FV.hint) FV.hint.remove(); };
  const klamp = () => { FV.zoom = Math.max(.6, Math.min(4, FV.zoom)); FV.pitch = Math.max(-.35, Math.min(1.1, FV.pitch)); const m = 1.2 / FV.zoom + .4; FV.px = Math.max(-m, Math.min(m, FV.px)); FV.py = Math.max(-1, Math.min(1, FV.py)); };
  const skala = () => (FV.cv.clientHeight || 200) / (1.9 / FV.zoom);     // bildpunkter per meter (ungefär)
  cv.addEventListener('pointerdown', e => {
    cv.setPointerCapture(e.pointerId); P.set(e.pointerId, { x: e.clientX, y: e.clientY }); rorde();
    start = { knapp: e.button, two: lage() };
    const nu = performance.now(); if (P.size === 1 && nu - senast < 300) { Object.assign(FV, { yaw: .5, pitch: .1, zoom: 1, px: 0, py: 0 }); } senast = nu;
    e.preventDefault();
  });
  cv.addEventListener('pointermove', e => {
    const p = P.get(e.pointerId); if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (P.size >= 2) {
      const L = lage(), F = start.two; if (!L || !F) return;
      FV.zoom *= L.d / (F.d || L.d); FV.px -= (L.x - F.x) / skala(); FV.py += (L.y - F.y) / skala(); start.two = L;
    } else if (start && (start.knapp === 2 || e.shiftKey)) { FV.px -= dx / skala(); FV.py += dy / skala(); }
    else { FV.yaw -= dx * .012; FV.pitch += dy * .008; }
    klamp(); e.preventDefault();
  });
  const upp = e => { P.delete(e.pointerId); start = P.size ? { knapp: 0, two: lage() } : null; };
  cv.addEventListener('pointerup', upp); cv.addEventListener('pointercancel', upp);
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('wheel', e => { rorde(); FV.zoom *= Math.exp(-e.deltaY * .0015); klamp(); e.preventDefault(); }, { passive: false });
}
