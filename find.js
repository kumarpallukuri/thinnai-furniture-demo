// Photo to furniture information. The model runs in the browser, so the photo never leaves the device.
import { PIECES } from './catalogue.js';
import { card, esc, copy, byId } from './app.js';
const $ = s => document.querySelector(s);

const TYPES = {
  sofa: { a: 'a sofa', kinds: ['Sofa', 'Swing'], size: '180 to 230 wide, 80 to 100 deep, 70 to 90 high', check: 'Sit right back. Your feet should reach the floor. Lift one front corner: if the other leg stays down, the frame is weak.' },
  armchair: { a: 'an armchair', kinds: ['Armchair'], size: '70 to 95 wide, 75 to 95 deep, 70 to 100 high', check: 'Push on both arms as you stand up. Nothing should creak or spread.' },
  chair: { a: 'a dining chair', kinds: ['Dining chair', 'Stool'], size: '42 to 55 wide, 45 to 58 deep, 78 to 95 high', check: 'Rock it from corner to corner on a flat floor. Leave 28 to 30 cm between the seat and the table top.' },
  stool: { a: 'a stool', kinds: ['Stool', 'Dining chair'], size: '30 to 45 across, 42 to 48 high, or 65 to 75 at a counter', check: 'Measure your counter first. The seat should sit 25 to 30 cm below it.' },
  swing: { a: 'an indoor swing', kinds: ['Swing', 'Sofa'], size: '120 to 180 wide, 55 to 70 deep, hung 40 to 50 off the floor', check: 'The hooks must go into the concrete slab, not a false ceiling. Leave 60 cm clear in front and behind.' },
  coffee: { a: 'a coffee table', kinds: ['Coffee table', 'Stool'], size: '80 to 120 wide, 50 to 80 deep, 35 to 45 high', check: 'Leave 40 cm between the table and the sofa. The top should be level with the seat or a little lower.' },
  dining: { a: 'a dining table', kinds: ['Dining table', 'Dining chair'], size: '150 to 220 long, 85 to 100 wide, 74 to 77 high', check: 'Allow 60 cm of edge per person, and 90 cm behind each chair to get up.' },
  desk: { a: 'a desk', kinds: ['Dining table', 'Bookshelf'], size: '100 to 160 wide, 55 to 75 deep, 73 to 76 high', check: 'Check for a hole or gap for cables, and 60 cm of clear width for your knees.' },
  bed: { a: 'a bed', kinds: ['Bed'], size: '160 to 190 wide, 205 to 220 long, for a queen or king mattress', check: 'Measure your mattress first. Shake the headboard: it should not move apart from the frame.' },
  bookshelf: { a: 'a bookshelf', kinds: ['Bookshelf', 'Sideboard'], size: '70 to 120 wide, 28 to 40 deep, 160 to 210 high', check: 'Shelves longer than 90 cm sag under books unless they are at least 25 mm thick. Fix tall ones to the wall.' },
  sideboard: { a: 'a sideboard', kinds: ['Sideboard', 'Bookshelf'], size: '120 to 200 wide, 40 to 50 deep, 70 to 90 high', check: 'Open every door at once. They should clear each other and stay where you leave them.' },
  wardrobe: { a: 'a wardrobe', kinds: ['Sideboard', 'Bookshelf'], size: '90 to 240 wide, 55 to 65 deep, 200 to 240 high', check: 'Clothes on hangers need 55 cm of depth inside. Measure your lift and stairs as well as the wall.' },
  chest: { a: 'a chest of drawers', kinds: ['Sideboard', 'Stool'], size: '45 to 120 wide, 40 to 50 deep, 50 to 110 high', check: 'Pull each drawer right out. Look for joints at the corners, not staples. Fix tall chests to the wall.' },
  lamp: { a: 'a lamp', kinds: ['Lamp'], size: '140 to 170 high on the floor, 40 to 65 high on a table', check: 'When you are seated, the bottom of the shade should be at eye level so the bulb does not glare.' },
};
const MATS = {
  'solid wood': ['Mid-brown wood', 'Wipe with a damp cloth and dry it. Oil once or twice a year, and keep it out of direct sun.'],
  'dark wood': ['Dark wood', 'Dust shows on dark wood, so wipe it often with a dry cloth. Use coasters, as water marks turn pale.'],
  fabric: ['Fabric cover', 'Vacuum weekly. Blot spills, never rub. Look for a zip: a removable cover is far easier to live with.'],
  leather: ['Leather or leatherette', 'Wipe with a barely damp cloth. Condition real leather twice a year, and keep it away from windows and heaters.'],
  metal: ['Metal', 'Wipe dry after cleaning, since rust starts at the joints. Add felt pads to protect the floor.'],
  cane: ['Cane or rattan', 'Mist it with water in dry months so it stays tight. Do not kneel on it. A torn panel can be re-woven.'],
  glass: ['Glass', 'Use only toughened glass, and look for the stamp in a corner. Clean it with a dry microfibre cloth.'],
  stone: ['Stone or marble', 'Wipe up lemon, wine and turmeric at once. Reseal once a year.'],
  plastic: ['Moulded plastic', 'Wash with mild soap. Strong sun makes it fade and turn brittle.'],
  lacquer: ['Painted or laminated', 'Wipe with a soft damp cloth. Touch up chips early, before water gets underneath.'],
};
const STYLES = { 'mid-century': 'Mid-century', contemporary: 'Contemporary', traditional: 'Traditional', rustic: 'Rustic', industrial: 'Industrial', scandinavian: 'Scandinavian' };
const NAMES = [['white', 245, 243, 238], ['cream', 226, 211, 184], ['beige', 196, 176, 146], ['light grey', 190, 190, 190], ['grey', 128, 128, 128], ['charcoal', 62, 62, 66], ['black', 24, 22, 22], ['brown', 110, 72, 46], ['dark brown', 62, 38, 26], ['tan', 172, 122, 76], ['orange', 222, 124, 46], ['yellow', 228, 182, 58], ['red', 172, 42, 40], ['brick red', 142, 62, 48], ['pink', 222, 152, 156], ['green', 86, 124, 72], ['dark green', 42, 74, 56], ['teal', 52, 124, 126], ['sky blue', 134, 178, 206], ['blue', 52, 92, 156], ['navy', 32, 44, 78], ['purple', 112, 72, 132]];

/* ---------- model ---------- */
const unzip = b => new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
const floats = b64 => new Float32Array(Uint8Array.from(atob(b64), c => c.charCodeAt(0)).buffer);
let brain, progress = 0, onStep = () => {};
function load() {
  return brain ??= (async () => {
    const L = await fetch('model/labels.json').then(r => r.json()), sum = L.files.reduce((t, f) => t + f.bytes, 0); let got = 0;
    const pull = async f => { const r = await fetch('model/' + f.name); if (!r.ok) throw new Error(f.name + ' ' + r.status); const parts = [], rd = r.body.getReader(); for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; onStep(progress = Math.min(1, got / sum)); } return new Uint8Array(await new Blob(parts).arrayBuffer()); };
    const [ort, ...bin] = await Promise.all([import('./lib/ort.mjs'), ...L.files.map(pull)]);
    const wasm = await unzip(bin[0]), model = await unzip(new Uint8Array(await new Blob(bin.slice(1)).arrayBuffer()));
    ort.env.wasm.wasmBinary = wasm; ort.env.wasm.numThreads = 1; ort.env.wasm.proxy = false;
    const net = await ort.InferenceSession.create(new Uint8Array(model), { executionProviders: ['wasm'] });
    const vec = o => o.map(([k, v]) => [k, floats(v)]);
    return { ort, net, types: vec(L.types), mats: vec(L.mats), styles: vec(L.styles), pieces: vec(L.pieces) };
  })().catch(e => { brain = null; throw e; });
}
const norm = v => { let s = 0; for (const x of v) s += x * x; s = Math.sqrt(s); return Float32Array.from(v, x => x / s); };
const dot = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s; };
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; return [c, g]; }
async function embed({ ort, net }, src, sx, sy, sw, sh) {
  const N = 224, M = [.48145466, .4578275, .40821073], D = [.26862954, .26130258, .27577711], out = [];
  for (const whole of [false, true]) {                 // once cropped to the middle, once with the full frame
    const [, g] = canvas(N, N); g.fillStyle = '#fff'; g.fillRect(0, 0, N, N); const k = N / (whole ? Math.max(sw, sh) : Math.min(sw, sh)); g.drawImage(src, sx, sy, sw, sh, (N - sw * k) / 2, (N - sh * k) / 2, sw * k, sh * k);
    const d = g.getImageData(0, 0, N, N).data, t = new Float32Array(3 * N * N); for (let i = 0; i < N * N; i++) for (let c = 0; c < 3; c++) t[c * N * N + i] = (d[i * 4 + c] / 255 - M[c]) / D[c];
    out.push(norm((await net.run({ pixel_values: new ort.Tensor('float32', t, [1, 3, N, N]) })).image_embeds.data));
  }
  return norm(out[0].map((v, i) => v + out[1][i]));
}
function colours(src, sx, sy, sw, sh) {                // the middle of the frame counts most
  const n = 56, [, g] = canvas(n, n); g.drawImage(src, sx, sy, sw, sh, 0, 0, n, n); const d = g.getImageData(0, 0, n, n).data, tally = {};
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4, r = Math.hypot(x / n - .5, y / n - .55); if (r > .42) continue; let best, bd = 1e9; for (const c of NAMES) { const e = 2 * (d[i] - c[1]) ** 2 + 4 * (d[i + 1] - c[2]) ** 2 + 3 * (d[i + 2] - c[3]) ** 2; if (e < bd) bd = e, best = c[0]; } const t = tally[best] ??= [0, 0, 0, 0], w = 1 - r; t[0] += w; for (let c = 0; c < 3; c++) t[c + 1] += d[i + c] * w; }
  const all = Object.values(tally).reduce((s, t) => s + t[0], 0);
  return Object.entries(tally).sort((a, b) => b[1][0] - a[1][0]).filter(([, t]) => t[0] / all > .08).slice(0, 4).map(([k, t]) => [k, `rgb(${[1, 2, 3].map(i => Math.round(t[i] / t[0]))})`]);
}

/* ---------- screen ---------- */
const R = $('#result'), img = $('#shot-img'), frame = $('#frame'), box = $('#box');
const idle = () => { R.innerHTML = `<h2>What you will get</h2><ul class="preview"><li><b>What it is</b>Sofa, sideboard, stool and eleven other types, with its style and main colours.</li><li><b>What it seems to be made of</b>With how to look after that material.</li><li><b>How big they usually are</b>And what to check before you buy one.</li><li><b>The closest pieces we make</b>Compared by shape and look, not by name.</li><li><b>A catalogue entry, for shop owners</b>A first draft you can edit and copy.</li></ul>`; };
idle();
const samples = [['img/room-living.webp', [.79, .54, .2, .34], 'A cane-backed chair'], ['img/room-dining.webp', [.22, .4, .34, .3], 'A dining table'], ['img/room-bedroom.webp', [.18, .33, .42, .46], 'A bed'], ['img/room-bedroom.webp', [.7, .18, .23, .48], 'A bookshelf']];
for (const [src, [x, y, w, h], name] of samples) {
  const im = new Image(); im.src = src; await im.decode().catch(() => {}); if (!im.naturalWidth) continue;
  const W = im.naturalWidth, H = im.naturalHeight, k = Math.min(1, 700 / (w * W)), [c, g] = canvas(w * W * k, h * H * k); g.drawImage(im, x * W, y * H, w * W, h * H, 0, 0, c.width, c.height);
  const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', name); const url = c.toDataURL('image/jpeg', .9); b.innerHTML = `<img src="${url}" alt="">`; b.onclick = () => use(url); $('#samples').append(b);
}
let turn = 0, crop = null, url;
export function take(file) {
  if (!file) return; if (url) URL.revokeObjectURL(url);
  use(url = URL.createObjectURL(file));
}
async function use(src) {
  crop = null; box.hidden = true; $('#whole').hidden = true; img.src = src;
  try { await img.decode(); } catch { $('#shot').hidden = true; $('#drop-find').hidden = false; R.innerHTML = `<h2>This photo would not open</h2><p>Use a JPG, PNG or WebP. On an iPhone, a screenshot of the photo works too.</p>`; return; }
  $('#drop-find').hidden = true; $('#shot').hidden = false; look();
}
async function look() {
  const me = ++turn;
  onStep = p => { if (me !== turn) return; const i = R.querySelector('.bar i'); if (i) { i.style.width = p * 100 + '%'; R.querySelector('#pct').textContent = p < 1 ? `${Math.round(p * 100)}% of a one-time 35 MB download` : 'Nearly there'; } };
  R.innerHTML = `<h2>Looking at your photo</h2><div class="bar"><i></i></div><p id="pct" class="small">${progress ? 'Comparing shapes and materials' : 'Getting ready'}</p>`; onStep(progress);
  try {
    const B = await load(); if (me !== turn) return; await new Promise(r => setTimeout(r, 20));
    const [x, y, w, h] = crop || [0, 0, 1, 1], a = [x * img.naturalWidth, y * img.naturalHeight, w * img.naturalWidth, h * img.naturalHeight];
    const e = await embed(B, img, ...a); if (me !== turn) return;
    const s = B.types.map(([k, v]) => [k, dot(e, v) * 100]), top = Math.max(...s.map(q => q[1])), sum = {}; let z = 0; for (const [k, v] of s) { const q = Math.exp(v - top); sum[k] = (sum[k] || 0) + q; z += q; }
    const rank = Object.entries(sum).map(([k, v]) => [k, v / z]).sort((p, q) => q[1] - p[1]), best = L => L.map(([k, v]) => [k, dot(e, v)]).sort((p, q) => q[1] - p[1]);
    draw({ rank, mats: best(B.mats), styles: best(B.styles), cols: colours(img, ...a), like: B.pieces.map(([k, v]) => [k, dot(e, v)]) });
    if (matchMedia('(max-width:860px)').matches) R.scrollIntoView();
  } catch (err) { if (me !== turn) return; console.error(err); R.innerHTML = `<h2>The photo reader did not load</h2><p>Check your connection and try again. You can still browse every piece in the shop.</p><div class="row" style="margin-top:18px"><button class="btn" type="button" id="retry">Try again</button><a class="btn line" href="#shop">Shop all pieces</a></div>`; $('#retry').onclick = look; }
}
function draw(o, pick) {
  const none = o.rank.find(r => r[0] === 'none')?.[1] || 0, rank = o.rank.filter(r => r[0] !== 'none');
  if (!pick && none > .6) {
    R.innerHTML = `<h2>We can't see furniture in this photo</h2><p>Try one where the whole piece shows, in daylight, taken from the front or a little to one side. If you know what it is, choose it here.</p><div class="alt">${rank.slice(0, 5).map(([k]) => `<button class="chip" type="button" data-k="${k}">${cap(TYPES[k].a)}</button>`).join('')}</div>`;
  } else {
    const k = pick || rank[0][0], T = TYPES[k], p = rank.find(r => r[0] === k)[1] / (1 - none || 1), alt = rank.filter(r => r[0] !== k).slice(0, 3), m = o.mats[0][0], m2 = o.mats[1][0], st = STYLES[o.styles[0][0]];
    const like = o.like.map(([id, v]) => { const kd = T.kinds.indexOf(byId[id.split('/')[0]].kind); return [id, v + (kd === 0 ? .35 : kd > 0 ? .16 : 0)]; }).sort((a, b) => b[1] - a[1]), seen = new Set(), near = [];
    for (const [id] of like) { const [q, f] = id.split('/'); if (!seen.has(q)) { seen.add(q); near.push([byId[q], +f]); } if (near.length === 3) break; }
    const cols = o.cols.map(([n, c]) => `<span><i style="background:${c}"></i>${n}</span>`).join('');
    const title = pick || p > .75 ? `This is ${T.a}` : p > .45 ? `This looks like ${T.a}` : `This could be ${T.a}`;
    const noun = T.a.replace(/^an? /, ''), text = `${st} ${noun}\n\n${cap(noun)} in ${o.cols.slice(0, 2).map(c => c[0]).join(' and ')}, ${low(st)} in style.\n\nMaterial: ${MATS[m][0]} (please confirm)\nSize: ___ wide × ___ deep × ___ high, in cm\nPrice: ___\nMade in: ___ weeks\n\nCare: ${MATS[m][1]}\n\nBefore you buy: ${T.check}`;
    R.innerHTML = `<h2>${title}</h2><div class="alt"><span>Not right? It is</span>${alt.map(([a]) => `<button class="chip" type="button" data-k="${a}">${TYPES[a].a}</button>`).join('')}</div>
     <dl class="read"><div><dt>Style</dt><dd>${st}, with some ${low(STYLES[o.styles[1][0]])}</dd></div><div><dt>Seems to be</dt><dd>${MATS[m][0]}, or ${MATS[m2][0].toLowerCase()}. A photo can't prove a material, so ask the seller.</dd></div><div><dt>Main colours</dt><dd class="sw">${cols}</dd></div><div><dt>Usual size</dt><dd>${T.size}, in cm</dd></div><div><dt>Check first</dt><dd>${T.check}</dd></div><div><dt>Care</dt><dd>${MATS[m][1]}</dd></div></dl>
     <h2>${PIECES.some(q => q.kind === T.kinds[0]) && !['desk', 'wardrobe', 'chest'].includes(k) ? 'Closest pieces we make' : `We don't make ${T.a} yet. These are close in look`}</h2><div class="grid">${near.map(([q]) => card(q, q.kind)).join('')}</div>
     <details><summary>For shop owners: turn this photo into a catalogue entry</summary><p>A first draft from the photo. Fill in the blanks and correct anything the photo got wrong.</p><textarea id="draft" aria-label="Catalogue entry draft"></textarea><button class="btn line" type="button" id="copy-draft">Copy the entry</button></details>`;
    near.forEach(([q, f], i) => { R.querySelectorAll('.card .pic img')[i].src = `img/${q.id}-${f}.webp`; });
    $('#draft').value = text; $('#copy-draft').onclick = ev => copy($('#draft').value, ev.target, 'Entry copied');
  }
  R.querySelectorAll('[data-k]').forEach(b => b.onclick = () => draw(o, b.dataset.k));
}
const low = s => s === 'Scandinavian' ? s : s.toLowerCase();
const cap = s => s[0].toUpperCase() + s.slice(1);

/* ---------- choosing a photo, or part of one ---------- */
$('#file-find').addEventListener('change', e => { take(e.target.files[0]); e.target.value = ''; });
$('#again').onclick = () => { turn++; $('#shot').hidden = true; $('#drop-find').hidden = false; idle(); };
$('#whole').onclick = () => { crop = null; box.hidden = true; $('#whole').hidden = true; look(); };
addEventListener('paste', e => { if ($('#view-find').hidden) return; const f = [...e.clipboardData.files].find(x => x.type.startsWith('image/')); if (f) take(f); });
let from = null;
const at = e => { const r = img.getBoundingClientRect(); return [Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), Math.max(0, Math.min(1, (e.clientY - r.top) / r.height))]; };
const span = e => { const [a, b] = at(e); return [Math.min(a, from[0]), Math.min(b, from[1]), Math.abs(a - from[0]), Math.abs(b - from[1])]; };
frame.addEventListener('pointerdown', e => { from = at(e); frame.setPointerCapture(e.pointerId); });
frame.addEventListener('pointermove', e => { if (!from) return; const [x, y, w, h] = span(e); box.hidden = false; Object.assign(box.style, { left: img.offsetLeft + x * img.offsetWidth + 'px', top: img.offsetTop + y * img.offsetHeight + 'px', width: w * img.offsetWidth + 'px', height: h * img.offsetHeight + 'px' }); });
frame.addEventListener('pointerup', e => { if (!from) return; const c = span(e); from = null; if (c[2] * c[3] < .01) { if (!crop) box.hidden = true; return; } crop = c; $('#whole').hidden = false; look(); });
frame.addEventListener('pointercancel', () => { from = null; });
