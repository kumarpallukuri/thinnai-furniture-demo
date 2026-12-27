// Every piece in the shop, modelled in metres. The same models make the
// catalogue pictures (tools/render.html) and the live 3D view on each product page.

const WOOD = {
  teak:     { base: [168, 112, 62],  dark: [112, 66, 32] },
  rosewood: { base: [88, 45, 32],    dark: [44, 20, 16] },
  mango:    { base: [198, 158, 108], dark: [150, 106, 62] },
  black:    { base: [38, 34, 32],    dark: [18, 16, 15] },
};
const CLOTH = {
  indigo:   '#2c4a7c', turmeric: '#e0a01c', oxide: '#9c3326', leaf: '#56743c',
  natural:  '#d9cfbd', rose: '#d98c93', charcoal: '#3d3f45', sky: '#86b4cd',
};

export function makeKit(THREE, res = 512) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  /* ---------- noise and textures ---------- */
  const seed = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
  function pnoise(x, y, px, py, s = 0) {           // value noise that tiles every px, py
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const h = (a, b) => seed((((a % px) + px) % px) * 13.7 + (((b % py) + py) % py) * 71.3 + s * 3.1);
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    return (h(xi, yi) * (1 - u) + h(xi + 1, yi) * u) * (1 - v) + (h(xi, yi + 1) * (1 - u) + h(xi + 1, yi + 1) * u) * v;
  }
  const fbm = (x, y, px, py, s) => pnoise(x, y, px, py, s) * .55 + pnoise(x * 2, y * 2, px * 2, py * 2, s + 1) * .3 + pnoise(x * 4, y * 4, px * 4, py * 4, s + 2) * .15;

  function texture(n, fn, colour = true) {
    const c = document.createElement('canvas'); c.width = c.height = n;
    const g = c.getContext('2d'), im = g.createImageData(n, n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const p = fn(x / n, y / n), i = (y * n + x) * 4;
      im.data[i] = p[0]; im.data[i + 1] = p[1]; im.data[i + 2] = p[2]; im.data[i + 3] = p[3] ?? 255;
    }
    g.putImageData(im, 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
    if (colour) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  function normalFrom(n, height, k) {
    const h = new Float32Array(n * n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) h[y * n + x] = height(x / n, y / n);
    return texture(n, (u, v) => {
      const x = Math.round(u * n), y = Math.round(v * n), at = (a, b) => h[((b + n) % n) * n + (a + n) % n];
      const dx = (at(x + 1, y) - at(x - 1, y)) * k, dy = (at(x, y + 1) - at(x, y - 1)) * k, l = Math.hypot(dx, dy, 1);
      return [(-dx / l * .5 + .5) * 255, (dy / l * .5 + .5) * 255, (1 / l * .5 + .5) * 255];
    }, false);
  }
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const cache = {};
  const memo = (k, f) => cache[k] ??= f();

  function wood(kind = 'teak') {
    return memo('wood-' + kind, () => {
      const { base, dark } = WOOD[kind];
      const map = texture(res * 2, (u, v) => {
        const warp = fbm(u * 3, v * 5, 3, 5, 4);
        const ring = .5 + .5 * Math.sin((v * 13 + warp * 2.6) * Math.PI * 2);
        const pore = pnoise(u * 14, v * 260, 14, 260, 9), tone = fbm(u * 2, v * 3, 2, 3, 20);
        const t = Math.pow(ring, 2.6) * .42 + (pore > .74 ? .26 : 0) + tone * .32;
        return mix(base, dark, Math.min(1, t));
      });
      const m = new THREE.MeshPhysicalMaterial({ map, roughness: .42 });
      m.userData = { tile: [1.3, .52], grain: true };
      return m;
    });
  }
  function cloth(kind = 'natural') {
    return memo('cloth-' + kind, () => {
      const c = new THREE.Color(CLOTH[kind]), rgb = [c.clone().convertLinearToSRGB()].map(o => [o.r * 255, o.g * 255, o.b * 255])[0];
      const T = 30;
      const weave = (u, v) => {
        const a = Math.sin(u * T * Math.PI * 2), b = Math.sin(v * T * Math.PI * 2);
        return Math.max(a * (b > 0 ? 1 : .35), b * (a > 0 ? .35 : 1)) * .5 + pnoise(u * 60, v * 60, 60, 60, 2) * .55 + pnoise(u * 9, v * 70, 9, 70, 5) * .25;
      };
      const map = texture(res, (u, v) => { const w = weave(u, v) * .2 + .82 + (fbm(u * 4, v * 4, 4, 4, 8) - .5) * .14; return rgb.map(q => Math.min(255, q * w)); });
      const m = new THREE.MeshPhysicalMaterial({ map, normalMap: memo('weave', () => normalFrom(res, weave, 1.1)), roughness: .95, sheen: .35, sheenRoughness: .6, sheenColor: c.clone().lerp(new THREE.Color('#fff'), .4) });
      m.normalScale.set(.55, .55);
      m.userData = { tile: [.1, .1] };
      return m;
    });
  }
  const brass = () => memo('brass', () => { const m = new THREE.MeshPhysicalMaterial({ color: '#c79a4b', metalness: 1, roughness: .27 }); m.userData = { tile: [1, 1] }; return m; });
  const plain = (color, roughness = .6) => memo('plain' + color + roughness, () => { const m = new THREE.MeshPhysicalMaterial({ color, roughness }); m.userData = { tile: [1, 1] }; return m; });
  const cane = () => memo('cane', () => {
    const n = 256, c = document.createElement('canvas'); c.width = c.height = n;
    const g = c.getContext('2d');
    const strand = (x1, y1, x2, y2, w) => { for (const [col, k] of [['#8a6231', 1], ['#d8b27a', .72], ['#ecd0a0', .25]]) { g.strokeStyle = col; g.lineWidth = w * k; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); } };
    for (const o of [-n, 0, n]) for (const s of [0, n / 2]) { strand(-n + o, -s + o * 0 + 0 + s * 2 - n, n * 2 + o, n * 2 + s * 2 - n, 20); strand(n * 2 + o, s * 2 - n, -n + o, n * 2 + s * 2 - n, 20); }
    for (const k of [0, n / 2]) for (const d of [40, 88]) { strand(k + d, -9, k + d, n + 9, 17); strand(-9, k + d, n + 9, k + d, 17); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const m = new THREE.MeshPhysicalMaterial({ map: t, alphaTest: .5, side: THREE.DoubleSide, roughness: .55 });
    m.userData = { tile: [.034, .034] };
    return m;
  });
  function stone(kind) {
    return memo('stone-' + kind, () => {
      const P = { white: [[236, 232, 226], [168, 160, 156]], green: [[52, 88, 72], [176, 200, 184]], black: [[36, 36, 38], [150, 146, 140]] }[kind];
      const map = texture(res * 2, (u, v) => {
        const w = fbm(u * 3, v * 3, 3, 3, 31), q = Math.abs(Math.sin((u * 2 + v + w * 1.9) * Math.PI)), f = fbm(u * 8, v * 8, 8, 8, 44);
        return mix(P[0], P[1], Math.min(1, Math.pow(1 - q, 9) * .75 + f * .16));
      });
      const m = new THREE.MeshPhysicalMaterial({ map, roughness: .22 });
      m.userData = { tile: [1.1, 1.1] };
      return m;
    });
  }

  /* ---------- solids ---------- */
  let part = 1;
  function smooth(geo) {                             // shared normals across box seams
    geo.computeVertexNormals();
    const p = geo.attributes.position, n = geo.attributes.normal, acc = new Map();
    const key = i => `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`;
    for (let i = 0; i < p.count; i++) { const k = key(i), a = acc.get(k) || [0, 0, 0]; a[0] += n.getX(i); a[1] += n.getY(i); a[2] += n.getZ(i); acc.set(k, a); }
    for (let i = 0; i < p.count; i++) { const a = acc.get(key(i)), l = Math.hypot(...a) || 1; n.setXYZ(i, a[0] / l, a[1] / l, a[2] / l); }
    return geo;
  }
  function solid(w, h, d, r, mat, pos, { puff = 0, seg = 0, rot, bend } = {}) {
    r = Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4);
    // non-uniform grid: dense in the rounded edges, sparse across flats
    const grid = L => { const R = [], k = 4; for (let i = 0; i <= k; i++) R.push(-L / 2 + r * (1 - Math.cos(i / k * Math.PI / 2))); const m = Math.max(1, seg); for (let i = 1; i < m; i++) R.push(-L / 2 + r + (L - 2 * r) * i / m); for (let i = k; i >= 0; i--) R.push(L / 2 - r * (1 - Math.cos(i / k * Math.PI / 2))); return R; };
    const gx = grid(w), gy = grid(h), gz = grid(d);
    const g = new THREE.BoxGeometry(1, 1, 1, gx.length - 1, gy.length - 1, gz.length - 1);
    const p = g.attributes.position, nn = g.attributes.normal, uv = g.attributes.uv;
    const [tu, tv] = mat.userData.tile, size = [w, h, d], long = size.indexOf(Math.max(...size)), ou = seed(++part) * 7, ov = seed(part * 1.7) * 7;
    const pick = (G, t) => G[Math.round((t + .5) * (G.length - 1))];
    for (let i = 0; i < p.count; i++) {
      const q = [pick(gx, p.getX(i)), pick(gy, p.getY(i)), pick(gz, p.getZ(i))];
      const face = [nn.getX(i), nn.getY(i), nn.getZ(i)].findIndex(v => Math.abs(v) > .5);
      const ax = [0, 1, 2].filter(a => a !== face); let [a, b] = ax;
      if (b === long || (a !== long && size[b] > size[a])) [a, b] = [b, a];
      uv.setXY(i, q[a] / tu + ou, q[b] / tv + ov + (face * .21));
      const inn = q.map((v, k) => Math.max(-(size[k] / 2 - r), Math.min(size[k] / 2 - r, v)));
      const dv = q.map((v, k) => v - inn[k]), l = Math.hypot(...dv);
      let o = l > 1e-7 ? inn.map((v, k) => v + dv[k] / l * r) : q;
      if (puff) {
        const fx = 1 - Math.pow(Math.abs(o[0]) / (w / 2), 2.6), fz = 1 - Math.pow(Math.abs(o[2]) / (d / 2), 2.6), fy = 1 - Math.pow(Math.abs(o[1]) / (h / 2), 2);
        o = [o[0] * (1 + puff * .06 * fy * fz), o[1] * (1 + puff * Math.max(0, fx) * Math.max(0, fz)), o[2] * (1 + puff * .06 * fy * fx)];
        o[1] += Math.sin(o[0] * 23 + part) * Math.sin(o[2] * 19 + part * 2) * .0025;
      }
      if (bend) o = bend(o);
      p.setXYZ(i, ...o);
    }
    smooth(g);
    return place(new THREE.Mesh(g, mat), pos, rot);
  }
  function place(m, pos = [0, 0, 0], rot) { m.position.set(...pos); if (rot) m.rotation.set(...rot); m.castShadow = m.receiveShadow = true; return m; }
  function rod(a, b, r0, r1, mat, n = 28) {          // tapered leg or rail between two points
    a = V(...a); b = V(...b); const L = a.distanceTo(b);
    const pr = [[0, 0], [r0 * .85, 0], [r0, r0 * .18]]; const S = 8;
    for (let i = 1; i < S; i++) pr.push([r0 + (r1 - r0) * i / S, L * i / S]);
    pr.push([r1, L - r1 * .18], [r1 * .85, L], [0, L]);
    const m = lathe(pr, mat, n); m.position.copy(a);
    m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize()); return m;
  }
  function lathe(pts, mat, n = 72) {
    const g = new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(...q)), n), p = g.attributes.position, uv = g.attributes.uv, [tu, tv] = mat.userData.tile, o = seed(++part) * 5;
    const R = Math.max(...pts.map(q => q[0])), H = Math.max(...pts.map(q => q[1])) - Math.min(...pts.map(q => q[1])), flat = H < R * .5;
    for (let i = 0; i < p.count; i++) flat ? uv.setXY(i, p.getX(i) / tu + o, p.getZ(i) / tv + o) : uv.setXY(i, p.getY(i) / tu + o, uv.getX(i) * Math.max(1, Math.round(2 * Math.PI * R / tv)));
    return place(new THREE.Mesh(g, mat));
  }
  function tube(pts, r, mat, n = 60, closed = false) {
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(q => V(...q)), closed), n, r, 14, closed), uv = g.attributes.uv, [tu, tv] = mat.userData.tile;
    let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(...pts[i].map((v, k) => v - pts[i - 1][k]));
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * L / tu, uv.getY(i) * .2);
    return place(new THREE.Mesh(g, mat));
  }
  function sheet(w, h, mat, pos, rot) {
    const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv, [tu, tv] = mat.userData.tile;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / tu, uv.getY(i) * h / tv);
    return place(new THREE.Mesh(g, mat), pos, rot);
  }
  function bolster(L, r, mat, pos, axis = 'x') {
    const pr = [[0, -L / 2 + .012], [r * .12, -L / 2]]; for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI / 2; pr.push([r * (.2 + .8 * Math.sin(a)), -L / 2 + r * .55 * (1 - Math.cos(a))]); }
    const all = [...pr, ...pr.slice().reverse().map(([x, y]) => [x, -y])];
    return place(lathe(all, mat, 56), pos, axis === 'x' ? [0, 0, Math.PI / 2] : [Math.PI / 2, 0, 0]);
  }
  function roundTop(w, d, h, mat, y, power = 2) {     // superellipse slab with a soft edge
    const N = 120, prof = [[0, 0], [.5, 0], [.93, 0], [.985, .12], [1, .5], [.985, .88], [.93, 1], [.5, 1], [0, 1]], pos = [], uv = [], ix = [], [tu, tv] = mat.userData.tile;
    for (const [k, t] of prof) for (let i = 0; i <= N; i++) {
      const a = i / N * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), e = 2 / power;
      const edge = k > .9 ? 1 - (1 - k) * .25 : k;
      const x = Math.sign(c) * Math.pow(Math.abs(c), e) * w / 2 * edge, z = Math.sign(s) * Math.pow(Math.abs(s), e) * d / 2 * edge;
      pos.push(x, t * h, z); uv.push(x / tu + .3, z / tv + .1);
    }
    for (let j = 0; j < prof.length - 1; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
    return place(new THREE.Mesh(g, mat), [0, y, 0]);
  }
  const G = (...kids) => { const g = new THREE.Group(); g.add(...kids.flat(3)); return g; };

  /* ---------- the pieces ---------- */
  const four = (x, z, f) => [[-x, z], [x, z], [-x, -z], [x, -z]].map(([a, b]) => f(a, b));
  const make = {
    swing({ wood: w = 'teak', cloth: c = 'indigo', links = 41 }) {
      const W = wood(w), C = cloth(c), B = brass(), y = .42, k = [];
      k.push(solid(1.6, .055, .66, .016, W, [0, y, 0]));
      k.push(solid(1.5, .085, .57, .035, C, [0, y + .068, .012], { puff: .22, seg: 14 }));
      k.push(solid(1.56, .05, .034, .014, W, [0, y + .5, -.3]), solid(1.56, .036, .03, .012, W, [0, y + .13, -.3]));
      for (let i = 0; i < 17; i++) { const x = -.72 + i * .09; k.push(lathe([[0, 0], [.009, 0], [.012, .06], [.007, .1], [.0135, .17], [.007, .24], [.012, .29], [.009, .35], [0, .35]], W, 18).translateX(x).translateY(y + .14).translateZ(-.3)); }
      four(.755, .3, (x, z) => { if (z < 0) k.push(rod([x, y + .02, z], [x, y + .56, z], .021, .017, W)); });
      for (const x of [-.755, .755]) k.push(solid(.036, .034, .6, .014, W, [x, y + .29, 0]), rod([x, y + .02, .285], [x, y + .28, .285], .017, .015, W));
      k.push(bolster(.5, .085, C, [-.62, y + .2, 0], 'z'), bolster(.5, .085, C, [.62, y + .2, 0], 'z'));
      const link = new THREE.TorusGeometry(.017, .0042, 8, 16); link.scale(1, 1.55, 1);
      four(.785, .315, (x, z) => {
        k.push(place(new THREE.Mesh(new THREE.SphereGeometry(.024, 24, 16), B), [x, y - .035, z]), rod([x, y - .03, z], [x, y + .1, z], .009, .009, B, 16));
        for (let i = 0; i < links; i++) { const m = new THREE.Mesh(link, B); place(m, [x, y + .125 + i * .043, z], [0, i % 2 ? Math.PI / 2 : 0, 0]); k.push(m); }
      });
      return G(k);
    },
    sofa({ wood: w = 'teak', cloth: c = 'natural', accent: a = 'turmeric' }) {
      const W = wood(w), C = cloth(c), A = cloth(a), k = [];
      k.push(solid(2.16, .06, .86, .02, W, [0, .24, 0]), solid(2.16, .1, .035, .014, W, [0, .2, .405]));
      four(.98, .35, (x, z) => k.push(rod([x * 1.02, 0, z * 1.04], [x, .22, z], .02, .032, W)));
      for (const x of [-.688, 0, .688]) {
        k.push(solid(.685, .17, .8, .055, C, [x, .355, .02], { puff: .2, seg: 16 }));
        k.push(solid(.68, .19, .43, .075, C, [x, .62, -.3], { puff: .28, seg: 14, rot: [Math.PI / 2 - .22, 0, 0] }));
      }
      k.push(solid(2.16, .05, .04, .018, W, [0, .69, -.44]), solid(2.16, .05, .04, .018, W, [0, .5, -.43]));
      for (const x of [-1.075, 1.075]) k.push(solid(.05, .045, .84, .02, W, [x, .6, 0]), rod([x, .24, .37], [x, .59, .37], .02, .018, W), rod([x, .24, -.4], [x, .71, -.44], .022, .018, W));
      k.push(bolster(.62, .1, A, [-.93, .535, .03], 'z'), solid(.46, .13, .46, .05, A, [.68, .63, -.1], { puff: .5, seg: 14, rot: [Math.PI / 2 - .36, 0, .12] }));
      return G(k);
    },
    lounge({ wood: w = 'teak', cloth: c = 'oxide' }) {
      const W = wood(w), C = cloth(c), k = [], tilt = .34;
      for (const x of [-.335, .335]) {
        k.push(rod([x, 0, .33], [x, .56, .29], .016, .021, W), rod([x, 0, -.4], [x, .54, -.24], .016, .022, W));
        k.push(solid(.062, .026, .74, .012, W, [x, .572, .0], { seg: 12, bend: o => [o[0] * (1 + .35 * Math.cos(o[2] * 3.6)), o[1] - o[2] * o[2] * .16, o[2]] }));
        k.push(rod([x * .93, .3, .32], [x * .93, .25, -.32], .017, .017, W));
        k.push(rod([x * .86, .24, -.2], [x * .86, .9, -.46], .02, .015, W));
      }
      k.push(rod([-.33, .3, .315], [.33, .3, .315], .017, .017, W), rod([-.31, .25, -.29], [.31, .25, -.29], .016, .016, W), rod([-.3, .885, -.452], [.3, .885, -.452], .019, .019, W), rod([-.3, .38, -.255], [.3, .38, -.255], .014, .014, W));
      k.push(sheet(.56, .53, cane(), [0, .635, -.353], [-.375, 0, 0]));
      k.push(solid(.6, .12, .6, .045, C, [0, .345, .02], { puff: .3, seg: 16, rot: [.075, 0, 0] }));
      k.push(solid(.44, .1, .24, .045, C, [0, .7, -.31], { puff: .5, seg: 14, rot: [Math.PI / 2 - .375, 0, 0] }));
      return G(k);
    },
    barrel({ cloth: c = 'rose', wood: w = 'teak' }) {
      const C = cloth(c), W = wood(w), k = [];
      const shell = solid(2.0, .5, .15, .07, C, [0, .47, 0], { seg: 40, bend: o => { const a = o[0] / 2.0 * Math.PI * 1.26, r = .37 - o[2], lean = 1 + (o[1] + .25) * .1, drop = -Math.pow(Math.abs(o[0]) / 1, 3) * .13 * (o[1] > 0 ? 1 : 0); return [Math.sin(a) * r * lean, o[1] + drop, -Math.cos(a) * r * lean]; } });
      k.push(shell, solid(.6, .2, .62, .07, C, [0, .39, .05], { puff: .24, seg: 18, bend: o => { const f = o[2] < 0 ? 1 - Math.pow(Math.abs(o[2]) / .31, 2) * .32 : 1; return [o[0] * f, o[1], o[2]]; } }));
      k.push(lathe([[0, .14], [.33, .14], [.36, .17], [.36, .24], [0, .24]], C));
      k.push(lathe([[0, 0], [.27, 0], [.28, .012], [.28, .13], [.27, .14], [0, .14]], W));
      return G(k);
    },
    dining({ wood: w = 'teak' }) {
      const W = wood(w), k = [roundTop(2.1, .98, .034, W, .716, 3.6)];
      k.push(solid(1.5, .07, .03, .01, W, [0, .68, .27]), solid(1.5, .07, .03, .01, W, [0, .68, -.27]));
      four(.78, .3, (x, z) => k.push(rod([x * 1.09, 0, z * 1.14], [x, .715, z], .019, .036, W)));
      for (const x of [-.78, .78]) k.push(solid(.03, .07, .56, .01, W, [x, .68, 0]));
      return G(k);
    },
    chair({ wood: w = 'teak', cloth: c = 'natural' }) {
      const W = wood(w), k = [];
      for (const x of [-.2, .2]) {
        k.push(rod([x * 1.08, 0, .21], [x, .445, .19], .013, .018, W), tube([[x * 1.05, 0, -.25], [x, .25, -.205], [x, .46, -.19], [x * 1.02, .66, -.222], [x * 1.04, .8, -.262]], .0155, W));
        k.push(rod([x, .4, .19], [x, .4, -.19], .012, .012, W));
      }
      k.push(rod([-.2, .4, .19], [.2, .4, .19], .012, .012, W), rod([-.2, .4, -.19], [.2, .4, -.19], .012, .012, W));
      k.push(solid(.46, .028, .44, .013, W, [0, .446, .005], { seg: 10, bend: o => [o[0] * (1 + o[2] * .18), o[1] - .012 * (1 - Math.pow(o[0] / .23, 2)), o[2]] }));
      k.push(solid(.41, .035, .39, .016, cloth(c), [0, .472, .008], { puff: .3, seg: 12, bend: o => [o[0] * (1 + o[2] * .18), o[1], o[2]] }));
      k.push(solid(.56, .13, .02, .009, W, [0, .755, -.262], { seg: 26, bend: o => [o[0] * .93, o[1] - Math.pow(Math.abs(o[0]) / .28, 3) * .022 * Math.sign(-o[1]) * -1, o[2] + Math.pow(o[0] / .28, 2) * .075 + o[1] * -.12] }));
      return G(k);
    },
    coffee({ stone: s = 'green', wood: w = 'teak' }) {
      const S = stone(s), W = wood(w), k = [roundTop(1.0, .82, .03, S, .33, 2.25)];
      const a = [[-.24, .16], [.25, .13], [.02, -.2]];
      for (const [x, z] of a) k.push(lathe([[0, 0], [.088, 0], [.095, .008], [.095, .322], [.088, .33], [0, .33]], W).translateX(x).translateZ(z));
      return G(k);
    },
    bed({ wood: w = 'teak', cloth: c = 'indigo' }) {
      const W = wood(w), L = cloth('natural'), C = cloth(c), k = [];
      k.push(solid(1.72, .13, 2.06, .02, W, [0, .235, 0])); four(.76, .9, (x, z) => k.push(rod([x * 1.02, 0, z * 1.02], [x, .19, z], .026, .038, W)));
      k.push(solid(1.62, .22, 1.96, .07, L, [0, .4, .02], { puff: .05, seg: 10 }));
      k.push(solid(1.70, .07, 1.22, .034, C, [0, .492, .42], { seg: 34, bend: o => { const e = Math.max(0, Math.abs(o[0]) - .78); return [o[0] - Math.sign(o[0]) * e * .3, o[1] + Math.sin(o[0] * 9 + o[2] * 5) * .005 - e * 1.9, o[2]]; } }));
      k.push(solid(1.69, .035, .2, .017, L, [0, .53, -.12], { seg: 24, bend: o => [o[0], o[1] + Math.sin(o[0] * 7) * .003, o[2]] }));
      for (const x of [-.4, .4]) k.push(solid(.68, .15, .44, .06, L, [x, .62, -.7], { puff: .55, seg: 18, rot: [.62, 0, 0] }), solid(.44, .13, .4, .055, C, [x * .98, .655, -.5], { puff: .55, seg: 14, rot: [.85, 0, 0] }));
      for (const x of [-.86, 0, .86]) k.push(rod([x, 0, -1.03], [x, 1.04, -1.06], .026, .02, W));
      k.push(solid(1.8, .055, .045, .02, W, [0, 1.03, -1.06]), solid(1.74, .04, .035, .014, W, [0, .53, -1.045]));
      for (const x of [-.43, .43]) k.push(sheet(.83, .47, cane(), [x, .775, -1.052]));
      return G(k);
    },
    shelf({ wood: w = 'teak' }) {
      const W = wood(w), k = [], H = 1.82, wd = 1.02, ys = [.16, .53, .9, 1.27, 1.64];
      for (const y of ys) k.push(solid(wd, .026, .32, .008, W, [0, y, 0]));
      four(wd / 2 - .02, .145, (x, z) => k.push(rod([x, 0, z], [x, H, z], .014, .014, W)));
      k.push(solid(.5, .335, .3, .008, W, [-.235, .345, 0]), solid(.236, .3, .014, .005, W, [-.357, .345, .152]), solid(.236, .3, .014, .005, W, [-.113, .345, .152]));
      for (const x of [-.255, -.215]) k.push(place(new THREE.Mesh(new THREE.SphereGeometry(.0095, 20, 14), brass()), [x, .36, .168]));
      const cols = ['#9c3326', '#2c4a7c', '#e8dfcf', '#e0a01c', '#56743c', '#d98c93', '#3d3f45', '#86b4cd'];
      const books = (x0, y, n, s) => { let x = x0; for (let i = 0; i < n; i++) { const t = .018 + seed(s + i) * .024, h = .19 + seed(s * 2 + i) * .08, d = .15 + seed(s * 3 + i) * .05; k.push(solid(t, h, d, .003, plain(cols[Math.floor(seed(s * 5 + i) * 8)], .7), [x + t / 2, y + .013 + h / 2, .02])); x += t + .002; } };
      books(-.45, .9, 11, 3); books(.02, 1.27, 12, 17); books(.1, .53, 8, 29); books(-.44, 1.64, 6, 43);
      const pot = lathe([[0, 0], [.05, 0], [.08, .05], [.085, .1], [.05, .155], [.034, .18], [.045, .2], [.038, .2], [.028, .18], [0, .17]], plain('#e9e4da', .5)); pot.position.set(-.3, 1.283, .0);
      const pot2 = lathe([[0, 0], [.075, 0], [.1, .035], [.1, .07], [.094, .07], [.09, .04], [0, .03]], brass()); pot2.position.set(.3, .913, .02);
      const pot3 = lathe([[0, 0], [.04, 0], [.062, .08], [.05, .15], [.022, .19], [.026, .22], [.02, .22], [0, .19]], plain('#2c4a7c', .3)); pot3.position.set(.28, 1.653, 0);
      k.push(pot, pot2, pot3);
      return G(k);
    },
    sideboard({ wood: w = 'teak' }) {
      const W = wood(w), B = brass(), k = [], y = .45, H = .5, L = 1.6, D = .42;
      k.push(solid(L, .026, D, .008, W, [0, y + H / 2, 0]), solid(L, .026, D, .008, W, [0, y - H / 2, 0]), solid(L - .02, H, .014, .004, W, [0, y, -D / 2 + .01]));
      for (const x of [-L / 2 + .013, -L / 6, L / 6, L / 2 - .013]) k.push(solid(.026, H, D - .012, .006, W, [x, y, 0]));
      for (const i of [-1, 0, 1]) {
        const cx = i * L / 3, dw = L / 3 - .035, dh = H - .045, z = D / 2 - .012;
        for (const s of [-1, 1]) k.push(solid(.042, dh, .02, .006, W, [cx + s * (dw / 2 - .021), y, z]), solid(dw, .042, .02, .006, W, [cx, y + s * (dh / 2 - .021), z]));
        k.push(sheet(dw - .07, dh - .07, cane(), [cx, y, z + .001]), sheet(dw - .06, dh - .06, plain('#2a1a12', .9), [cx, y, z - .018]));
        k.push(rod([cx + dw / 2 - .021, y - .045, z + .024], [cx + dw / 2 - .021, y + .045, z + .024], .0055, .0055, B, 16));
      }
      four(.66, .15, (x, z) => k.push(rod([x * 1.06, 0, z * 1.1], [x, .2, z], .013, .02, W)));
      return G(k);
    },
    lamp({ shade: s = 'natural', wood: w = 'teak' }) {
      const B = brass(), W = wood(w), k = [];
      k.push(lathe([[0, 0], [.15, 0], [.155, .006], [.155, .03], [.148, .038], [0, .038]], W), tube([[0, .035, 0], [0, .6, 0], [0, 1.15, 0], [.03, 1.42, 0], [.14, 1.58, 0], [.3, 1.6, 0], [.4, 1.54, 0]], .009, B, 90));
      const col = new THREE.Color(CLOTH[s]);
      const mat = memo('shade' + s, () => { const m = new THREE.MeshPhysicalMaterial({ color: col, roughness: .9, side: THREE.DoubleSide, emissive: col.clone().lerp(new THREE.Color('#ffb869'), .35), emissiveIntensity: .75 }); m.userData = { tile: [1, 1] }; return m; });
      const g = new THREE.CylinderGeometry(.1, .23, .25, 192, 12, true), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), f = 1 + .028 * Math.sin(a * 48); p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f); }
      g.computeVertexNormals(); k.push(place(new THREE.Mesh(g, mat), [.4, 1.41, 0]));
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(.035, 24, 16), memo('bulb', () => { const m = new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#ffd9a0', emissiveIntensity: 6 }); m.userData = { tile: [1, 1] }; return m; })); bulb.position.set(.4, 1.42, 0); k.push(bulb);
      const g2 = G(k); g2.children.forEach(m => m.position.x -= .14); return g2;
    },
    stool({ wood: w = 'teak' }) {
      return G(lathe([[0, 0], [.13, 0], [.142, .01], [.145, .035], [.128, .055], [.09, .085], [.082, .11], [.1, .135], [.118, .165], [.122, .195], [.108, .23], [.084, .262], [.08, .285], [.1, .315], [.15, .35], [.178, .378], [.182, .395], [.18, .428], [.168, .44], [.1, .434], [0, .43]], wood(w), 96));
    },
  };

  /* ---------- surfaces for rooms ---------- */
  const limewash = hex => memo('lime' + hex, () => {
    const c = new THREE.Color(hex).convertLinearToSRGB(), rgb = [c.r * 255, c.g * 255, c.b * 255];
    const m = new THREE.MeshPhysicalMaterial({ roughness: 1, map: texture(res * 2, (u, v) => { const f = .95 + (fbm(u * 5, v * 5, 5, 5, 61) - .5) * .17 + (pnoise(u * 60, v * 8, 60, 8, 70) - .5) * .05; return rgb.map(q => Math.min(255, q * f + 8)); }) });
    m.userData = { tile: [2.6, 2.6] }; return m;
  });
  const oxide = hex => memo('ox' + hex, () => {
    const c = new THREE.Color(hex).convertLinearToSRGB(), rgb = [c.r * 255, c.g * 255, c.b * 255];
    const m = new THREE.MeshPhysicalMaterial({ roughness: .3, map: texture(res * 2, (u, v) => { const f = .86 + (fbm(u * 4, v * 4, 4, 4, 81) - .5) * .5 + (pnoise(u * 90, v * 90, 90, 90, 5) - .5) * .06; return rgb.map(q => Math.min(255, q * f + 6)); }) });
    m.userData = { tile: [3, 3] }; return m;
  });

  const build = (model, finish = {}) => make[model](finish);
  return { build, solid, rod, lathe, tube, sheet, bolster, roundTop, place, G, wood, cloth, brass, cane, stone, plain, limewash, oxide, seed };
}
