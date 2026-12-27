// Live 3D view of one piece, built from the same models as the pictures.
import * as THREE from 'three';
import { OrbitControls } from './lib/OrbitControls.js';
import { RoomEnvironment } from './lib/RoomEnvironment.js';
import { makeKit } from './furniture.js';
let kit;
export function mount(stage, piece, finish, calm) {
  kit ??= makeKit(THREE, 512);
  const R = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.toneMapping = THREE.AgXToneMapping; R.toneMappingExposure = 1.25; R.shadowMap.enabled = true; R.shadowMap.type = THREE.VSMShadowMap;
  const cv = R.domElement; cv.tabIndex = 0; cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', `${piece.name} in 3D. Drag or use the left and right arrow keys to turn it.`); stage.prepend(cv);
  const S = new THREE.Scene(), pm = new THREE.PMREMGenerator(R); S.environment = pm.fromScene(new RoomEnvironment(), .04).texture; S.environmentIntensity = .62;
  const [w, d, h] = piece.size.map(v => v / 100), big = Math.max(w, d, h);
  const sun = new THREE.DirectionalLight('#ffe9cc', 2.6); sun.position.set(-big * 1.1, big * 1.9, big * 1.3); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 7; sun.shadow.blurSamples = 16; sun.shadow.bias = -.0004; sun.shadow.normalBias = .01;
  Object.assign(sun.shadow.camera, { left: -big * 1.5, right: big * 1.5, top: big * 1.5, bottom: -big * 1.5, near: .1, far: big * 6 }); S.add(sun);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: .32 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; S.add(floor);
  let model; const set = i => { if (model) S.remove(model); model = kit.build(piece.model, piece.finishes[i]); S.add(model); draw(); };
  const cam = new THREE.PerspectiveCamera(26, 1, .05, 60), C = new OrbitControls(cam, cv);
  C.enablePan = false; C.enableDamping = !calm; C.minPolarAngle = .5; C.maxPolarAngle = Math.PI / 2 - .02; C.enableZoom = false;
  const top = piece.model === 'swing' ? 1.35 : h; C.target.set(0, top * .47, 0);

  // measuring lines: width in front, depth at the right, height at the left
  const lines = new THREE.Group(), mat = new THREE.LineBasicMaterial({ color: '#1f1613' }), g = .1 + big * .03, X = w / 2, Z = d / 2;
  const seg = (a, b, t) => { const v = n => new THREE.Vector3(...n), k = v(t).multiplyScalar(.035), P = [v(a), v(b), v(a).add(k), v(a).sub(k), v(b).add(k), v(b).sub(k)]; lines.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(P), mat)); };
  const y0 = piece.model === 'swing' ? .38 : 0, yh = y0 + h;
  seg([-X, y0 + .004, Z + g], [X, y0 + .004, Z + g], [0, 0, 1]); seg([X + g, y0 + .004, -Z], [X + g, y0 + .004, Z], [1, 0, 0]); seg([-X - g, y0, Z], [-X - g, yh, Z], [1, 0, 0]);
  const tags = [[piece.size[0], [0, y0, Z + g], 'wide'], [piece.size[1], [X + g, y0, 0], 'deep'], [piece.size[2], [-X - g, (y0 + yh) / 2, Z], 'high']].map(([v, p, n]) => { const el = document.createElement('span'); el.className = 'dim'; el.textContent = `${v} cm ${n}`; el.hidden = true; stage.append(el); return { el, p: new THREE.Vector3(...p) }; });
  lines.visible = false; S.add(lines);

  let on = false, raf = 0, W = 0, H = 0;
  function draw() { if (!on) return; R.render(S, cam); for (const t of tags) if (!t.el.hidden) { const q = t.p.clone().project(cam), half = t.el.offsetWidth / 2 + 6; t.el.style.left = Math.max(half, Math.min(W - half, (q.x + 1) / 2 * W)) + 'px'; t.el.style.top = Math.min(H - 84, (1 - q.y) / 2 * H) + 'px'; } }
  const tick = () => { if (!on) return; raf = requestAnimationFrame(tick); if (C.update()) draw(); };
  function frame(a = .55, e = .24) {
    const t = Math.tan(13 * Math.PI / 180), wide = Math.cos(a) * w + Math.sin(a) * d + (lines.visible ? g * 3 : 0), asp = W / H, dist = Math.max(wide / 2 / (t * asp) / .84, (top + wide * .2) / 2 / t / .78) + d / 2;
    cam.position.set(Math.sin(a) * Math.cos(e) * dist, C.target.y + Math.sin(e) * dist, Math.cos(a) * Math.cos(e) * dist); C.update();
  }
  const ro = new ResizeObserver(() => { W = stage.clientWidth; H = stage.clientHeight; if (!W) return; const first = !cam.position.lengthSq(); R.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); if (first) frame(); draw(); });
  W = stage.clientWidth; H = stage.clientHeight; R.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); frame(); ro.observe(stage);
  C.addEventListener('change', draw);
  cv.addEventListener('keydown', e => { const s = { ArrowLeft: -.2, ArrowRight: .2 }[e.key]; if (!s) return; e.preventDefault(); cam.position.sub(C.target).applyAxisAngle(new THREE.Vector3(0, 1, 0), s).add(C.target); C.update(); draw(); });
  set(finish);
  return {
    show(v) { on = v; cv.hidden = !v; if (!v) tags.forEach(t => t.el.hidden = true); cancelAnimationFrame(raf); if (v) { draw(); tick(); } },
    sizes(v) { lines.visible = v; tags.forEach(t => t.el.hidden = !v); frame(v ? .5 : .55, v ? .3 : .24); draw(); },
    finish: set,
    dispose() { on = false; cancelAnimationFrame(raf); ro.disconnect(); C.dispose(); tags.forEach(t => t.el.remove()); cv.remove(); pm.dispose(); R.dispose(); R.forceContextLoss(); },
  };
}
