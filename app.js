import { PIECES, SHOP, WOODS } from './catalogue.js';
import { sets, pic, resized, anyEdits, raw } from './edits.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
export const money = n => new Intl.NumberFormat(SHOP.locale, { style: 'currency', currency: SHOP.currency, maximumFractionDigits: 0 }).format(n);
export const byId = Object.fromEntries(PIECES.map(p => [p.id, p]));
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } } };
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const cm = p => `${p.size[0]} × ${p.size[1]} × ${p.size[2]} cm`;
let toastT; export function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2600); }

/* ---------- cards ---------- */
export const card = (p, note) => `<article class="card" data-id="${p.id}">
  <a class="pic" href="#${p.id}" tabindex="-1" aria-hidden="true" style="background:${p.bg}"><img src="${pic(p)}" width="760" height="760" loading="lazy" alt=""></a>
  <h3><a href="#${p.id}">${esc(p.name)}</a></h3>
  <p class="meta"><b>${money(p.price)}</b><span>${note ? esc(note) : `${p.size[0]} cm wide`}</span></p>
  ${note ? '' : `<div class="dots" role="group" aria-label="Finish of ${esc(p.name)}">${p.finishes.map((f, i) => `<button class="dot" type="button" data-f="${i}" style="--c:${f.dot}" aria-pressed="${!i}" aria-label="${esc(f.name)}" title="${esc(f.name)}"></button>`).join('')}</div>`}
</article>`;
const chosen = {};
document.addEventListener('click', e => {
  const d = e.target.closest('.dot'); if (!d) return;
  const c = d.closest('.card'), p = byId[c.dataset.id]; chosen[p.id] = +d.dataset.f;
  $$('.dot', c).forEach(x => x.setAttribute('aria-pressed', x === d)); $('.pic img', c).src = pic(p, d.dataset.f);
});

/* ---------- catalogue filters ---------- */
const F = { room: '', kind: '', wood: '', width: 220, sort: '' };
const uniq = a => [...new Set(a)];
$('#f-room').innerHTML = ['', ...uniq(PIECES.map(p => p.room))].map(r => `<button class="chip" type="button" data-r="${r}" aria-pressed="${!r}">${r || 'All'}</button>`).join('');
$('#f-kind').innerHTML = '<option value="">Any type</option>' + uniq(PIECES.map(p => p.kind)).map(k => `<option>${k}</option>`).join('');
$('#f-wood').innerHTML = '<option value="">Any wood</option>' + Object.entries(WOODS).map(([k, n]) => `<option value="${k}">${n}</option>`).join('');
function list() {
  let L = PIECES.filter(p => (!F.room || p.room === F.room) && (!F.kind || p.kind === F.kind) && (!F.wood || p.finishes.some(f => f.wood === F.wood)) && (F.width >= 220 || p.size[0] <= F.width));
  const S = { up: (a, b) => a.price - b.price, down: (a, b) => b.price - a.price, width: (a, b) => a.size[0] - b.size[0] }[F.sort]; if (S) L = [...L].sort(S);
  $('#count').textContent = `${L.length} of ${PIECES.length}`;
  $('#f-width-out').textContent = F.width >= 220 ? 'any width' : `${F.width} cm`;
  $('#grid').innerHTML = L.map(p => card(p)).join('') || `<div class="none"><p>Nothing we make fits all of those. Try a wider space or another wood.</p><button class="btn line" type="button" id="clear">Clear the filters</button></div>`;
  for (const p of L) { const w = F.wood ? p.finishes.findIndex(f => f.wood === F.wood) : chosen[p.id] ?? 0; if (w > 0) $(`#grid [data-id=${p.id}] .dot[data-f="${w}"]`)?.click(); }
}
$('#filters').addEventListener('submit', e => e.preventDefault());
$('#filters').addEventListener('input', () => { F.kind = $('#f-kind').value; F.wood = $('#f-wood').value; F.width = +$('#f-width').value; F.sort = $('#f-sort').value; list(); });
$('#f-room').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; F.room = b.dataset.r; $$('#f-room button').forEach(x => x.setAttribute('aria-pressed', x === b)); list(); });
$('#grid').addEventListener('click', e => { if (e.target.id !== 'clear') return; Object.assign(F, { room: '', kind: '', wood: '', width: 220, sort: '' }); $('#filters').reset(); $$('#f-room button').forEach((x, i) => x.setAttribute('aria-pressed', !i)); list(); });
list();

/* ---------- rooms you can shop from ---------- */
$('#rooms').innerHTML = sets.filter(S => S.items.length).map((S, i) => `<article class="room${i % 2 ? ' flip' : ''}" data-set="${esc(S.id)}">${S.photo ? `<div class="scene own"><img src="${S.photo}" loading="lazy" alt="${esc(S.title)}"></div>`
  : S.room ? `<div class="scene" data-room="${S.room}"><img src="img/room-${S.room}.webp" width="1500" height="1000" loading="lazy" alt="${esc(S.alt)}"></div>`
  : `<div class="scene collage">${S.items.slice(0, 4).map(([id, f]) => `<img src="${pic(byId[id], f)}" style="background:${byId[id].bg}" loading="lazy" alt="${esc(byId[id].name)}">`).join('')}</div>`}
  <div class="room-text"><h2>${esc(S.title)}</h2><ul data-list="${esc(S.id)}"></ul></div></article>`).join('');
const spots = await fetch('img/spots.json').then(r => r.json()).catch(() => ({}));
const narrow = matchMedia('(max-width:860px)');
function pins() {
  $$('.pin,.tip').forEach(x => x.remove());
  for (const s of $$('.scene')) {
    const key = 'room-' + s.dataset.room + (s.dataset.room === 'living' && narrow.matches ? '-tall' : ''), host = $('picture', s) || s, only = sets.find(S => S.room === s.dataset.room)?.items.map(i => i[0]);
    if (!s.dataset.room) continue;
    if (host !== s) host.style.display = 'block', host.style.position = narrow.matches ? '' : 'relative';
    for (const t of spots[key] || []) if (t.x > 3 && t.x < 97 && byId[t.id] && (!only || only.includes(t.id))) host.insertAdjacentHTML('beforeend', `<button class="pin" type="button" data-id="${t.id}" style="left:${t.x}%;top:${t.y}%" aria-expanded="false" aria-label="${esc(byId[t.id].name)}, ${money(byId[t.id].price)}"></button>`);
  }
}
pins(); narrow.addEventListener('change', pins);
document.addEventListener('click', e => {
  const b = e.target.closest('.pin'), open = $('.pin[aria-expanded=true]'); if (e.target.closest('.tip')) return;
  $$('.tip').forEach(x => x.remove()); open?.setAttribute('aria-expanded', false); if (!b || b === open) return;
  b.setAttribute('aria-expanded', true); const p = byId[b.dataset.id], x = parseFloat(b.style.left), y = parseFloat(b.style.top), h = b.parentElement, W = h.clientWidth;
  const left = Math.max(10, Math.min(W - 246, x / 100 * W - 118));
  b.insertAdjacentHTML('afterend', `<a class="tip" href="#${p.id}" style="left:${left}px;${y > 45 ? `bottom:calc(${100 - y}% + 26px)` : `top:calc(${y}% + 26px)`}"><img src="${pic(p)}" alt=""><span><b>${esc(p.name)}</b>${money(p.price)}<br><u>See this piece</u></span></a>`);
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') { $$('.tip').forEach(x => x.remove()); $('.pin[aria-expanded=true]')?.setAttribute('aria-expanded', false); } });
for (const ul of $$('[data-list]')) {
  const S = sets.find(x => x.id === ul.dataset.list).items;
  ul.innerHTML = S.map(([id, , n]) => `<li><a href="#${id}"><span>${esc(byId[id].name)}${n > 1 ? `, set of ${n}` : ''}</span><span>${money(byId[id].price * n)}</span></a></li>`).join('') + `<li class="total"><b>${money(S.reduce((t, [id, , n]) => t + byId[id].price * n, 0))}</b><button class="btn" type="button">Add the whole room</button></li>`;
  $('button', ul).onclick = () => { S.forEach(([id, f, n]) => add(id, f, n, true)); toast('Room added to your bag'); };
}

/* ---------- bag ---------- */
let bag = store.get('thinnai-bag', []).filter(l => byId[l.id]?.finishes[l.f] && l.n > 0);
const save = () => { store.set('thinnai-bag', bag); $('#bag-count').textContent = bag.reduce((t, l) => t + l.n, 0); };
function add(id, f, n = 1, quiet) { const l = bag.find(x => x.id === id && x.f === f); l ? l.n += n : bag.push({ id, f, n }); save(); if (!quiet) toast('Added to your bag'); }
const total = () => bag.reduce((t, l) => t + byId[l.id].price * l.n, 0);
const summary = () => bag.map(l => `${l.n} × ${byId[l.id].name}, ${byId[l.id].finishes[l.f].name}: ${money(byId[l.id].price * l.n)}`).join('\n') + `\nTotal: ${money(total())}`;
const D = $('#bag');
function drawBag() {
  D.innerHTML = `<div class="bag"><header><h2 id="bag-title">Your bag</h2><button type="button" data-x>Close</button></header>${bag.length ? `<ul>${bag.map((l, i) => { const p = byId[l.id]; return `<li><img src="${pic(p, l.f)}" alt=""><div><a href="#${p.id}" data-x>${esc(p.name)}</a><span>${esc(p.finishes[l.f].name)}</span><div class="qty"><button type="button" data-i="${i}" data-d="-1" aria-label="One fewer ${esc(p.name)}">−</button><b>${l.n}</b><button type="button" data-i="${i}" data-d="1" aria-label="One more ${esc(p.name)}">+</button></div></div><b>${money(p.price * l.n)}</b></li>`; }).join('')}</ul>
    <footer><p class="sum"><span>Total</span><span>${money(total())}</span></p><button class="btn" type="button" data-copy>Copy this order</button><p class="small">This demo does not take payment. Copy the order to send it to the shop by message or email.</p></footer>` : `<p>Nothing here yet. Add a piece and it will wait for you on this device.</p><p style="margin-top:18px"><a class="btn" href="#shop" data-x>Shop all pieces</a></p>`}</div>`;
}
$('#bag-open').onclick = () => { drawBag(); D.showModal(); };
D.addEventListener('click', async e => {
  if (e.target === D || e.target.closest('[data-x]')) return D.close();
  const q = e.target.closest('[data-d]'); if (q) { const { i, d } = q.dataset; bag[i].n += +d; if (bag[i].n < 1) bag.splice(i, 1); save(); drawBag(); $(`[data-i="${i}"][data-d="${d}"]`, D)?.focus(); }
  if (e.target.closest('[data-copy]')) copy(summary(), e.target, 'Order copied');
});
export async function copy(text, btn, said) { try { await navigator.clipboard.writeText(text); const t = btn.textContent; btn.textContent = said; setTimeout(() => btn.textContent = t, 2200); } catch { toast('Copying is blocked here. Select the text instead.'); } }
save();

/* ---------- one piece ---------- */
let viewer = null;
function showPiece(p) {
  const el = $('#view-piece'); let f = chosen[p.id] ?? 0, mode = 'photo';
  viewer?.dispose(); viewer = null;
  const fit = store.get('thinnai-fit', { door: 80, space: 240 });
  const others = PIECES.filter(o => o.id !== p.id && o.room === p.room && o.kind !== p.kind).slice(0, 4);
  el.innerHTML = `<div class="piece"><div class="stage" style="--bg:${p.bg}"><img id="shot-main" src="${pic(p, f)}" alt="${esc(p.name)} in ${esc(p.finishes[f].name)}" style="view-transition-name:hero-piece"><div class="tabs" role="group" aria-label="View"><button type="button" data-m="photo" aria-pressed="true">Photo</button><button type="button" data-m="turn" aria-pressed="false">Turn in 3D</button><button type="button" data-m="size" aria-pressed="false">Sizes</button></div></div>
   <div class="buy"><p class="crumb"><a href="#shop">Back to all pieces</a></p><h1>${esc(p.name)}</h1><p class="price">${money(p.price)}</p><p>${esc(p.line)}</p>
    <fieldset class="finish"><legend>Finish</legend>${p.finishes.map((x, i) => `<button type="button" data-f="${i}" style="--c:${x.dot}" aria-pressed="${i === f}">${esc(x.name)}</button>`).join('')}</fieldset>
    <button class="btn" type="button" id="add">Add to bag</button><p class="lead">${/stock/i.test(p.lead) ? `${esc(p.lead)} to deliver` : `Made to order in ${esc(p.lead)}`}</p></div></div>
   <div class="facts"><div><h2>About this piece</h2><p class="about" style="margin-top:14px">${esc(p.about)}</p><dl><div><dt>Size</dt><dd>${p.size[0]} wide, ${p.size[1]} deep, ${p.size[2]} high, in cm</dd></div>${p.seats ? `<div><dt>Seats</dt><dd>${p.seats}</dd></div>` : ''}<div><dt>Weight</dt><dd>${p.weight} kg</dd></div><div><dt>Made of</dt><dd>${esc(p.made)}</dd></div><div><dt>Care</dt><dd>${esc(p.care)}</dd></div></dl></div>
    <form class="fit" onsubmit="return false"><h2>Will it fit?</h2><div class="pair"><label for="fit-door">Narrowest door, cm<input id="fit-door" type="number" inputmode="numeric" min="40" max="300" value="${+fit.door || 80}"></label><label for="fit-space">Width of your space, cm<input id="fit-space" type="number" inputmode="numeric" min="20" max="1000" value="${+fit.space || 240}"></label></div><ul id="fit-out" role="status"></ul></form></div>
   <section class="with"><h2>From the same room</h2><div class="grid">${others.map(o => card(o)).join('')}</div></section>`;
  const check = () => {
    const door = +$('#fit-door').value, space = +$('#fit-space').value, least = Math.min(...p.size), gap = space - p.size[0]; store.set('thinnai-fit', { door, space });
    $('#fit-out').innerHTML = `<li class="${least + 3 <= door ? '' : 'no'}">${least + 3 <= door ? `Goes through the door. Its slimmest side is ${least} cm.` : `Too tight for the door. Its slimmest side is ${least} cm and we need 3 cm spare. Ask us about delivery in parts.`}</li><li class="${gap >= 0 ? '' : 'no'}">${gap >= 0 ? `Fits the space with ${gap} cm to spare.` : `${-gap} cm too wide for the space.`}</li>`;
  };
  $('.fit', el).addEventListener('input', check); check();
  const stage = $('.stage', el), img = $('#shot-main', el);
  async function setMode(m) {
    mode = m; $$('.tabs button', el).forEach(b => b.setAttribute('aria-pressed', b.dataset.m === m));
    if (m === 'photo') { $('.stale', stage)?.remove(); viewer?.show(false); img.hidden = false; return; }
    if (!viewer) {
      stage.insertAdjacentHTML('beforeend', '<p class="wait" role="status">Setting up the 3D view</p>');
      try { const { mount } = await import('./viewer.js'); await new Promise(r => setTimeout(r, 30)); if (!stage.isConnected) return; viewer = mount(stage, { ...p, size: p.modelSize }, f, calm); }
      catch (err) { console.error(err); $('.wait', stage).textContent = 'This browser cannot show 3D. The photos show every finish.'; return; }
      $('.wait', stage)?.remove();
    }
    if (mode === 'photo') return; img.hidden = true; viewer.show(true); viewer.sizes(mode === 'size'); $('.stale', stage)?.remove();
    if (resized(p)) stage.insertAdjacentHTML('beforeend', `<p class="stale">The size is now ${cm(p)}. This 3D model still shows ${cm({ size: p.modelSize })} until an artist updates it.</p>`);
  }
  $('.tabs', el).onclick = e => { const b = e.target.closest('button'); if (b) setMode(b.dataset.m); };
  $('.finish', el).onclick = e => { const b = e.target.closest('button'); if (!b) return; f = chosen[p.id] = +b.dataset.f; $$('.finish button', el).forEach(x => x.setAttribute('aria-pressed', x === b)); img.src = pic(p, f); img.alt = `${p.name} in ${p.finishes[f].name}`; viewer?.finish(f); };
  $('#add', el).onclick = () => add(p.id, f);
}

/* ---------- pages ---------- */
let findReady, last = null;
export const openFind = () => findReady ??= import('./find.js');
async function route() {
  const h = decodeURIComponent(location.hash.slice(1)) || 'home', p = Object.hasOwn(byId, h) ? byId[h] : null, view = p ? 'piece' : h === 'find' ? 'find' : 'home';
  const from = last; last = h;
  const swap = () => {
    if (h !== 'visit' || from === null) for (const v of ['home', 'piece', 'find']) $('#view-' + v).hidden = v !== view;
    if (p) showPiece(p); else if (h !== 'visit') { viewer?.dispose(); viewer = null; $('#view-piece').innerHTML = ''; }
    $$('.top nav a').forEach(a => a.getAttribute('href') === '#' + h ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    document.title = p ? `${p.name}, ${SHOP.name}` : 'Thinnai, demo furniture shop';
    if (view === 'home' && h !== 'home' || h === 'visit') document.getElementById(h)?.scrollIntoView({ behavior: 'instant' }); else scrollTo({ top: 0, behavior: 'instant' });
  };
  const same = from !== null && view === 'home' && !$('#view-home').hidden;
  if (same || h === 'visit') { if (h === 'home') scrollTo({ top: 0 }); else swap(); return; }
  if (view === 'find') openFind();
  const src = p && $(`.card[data-id="${p.id}"] .pic`);
  if (document.startViewTransition && !calm && from !== null) {
    if (src) src.style.viewTransitionName = 'hero-piece';
    const t = document.startViewTransition(() => { if (src) src.style.viewTransitionName = ''; swap(); }); t.finished.catch(() => {}); t.ready.catch(() => {});
  } else swap();
}
addEventListener('hashchange', route); route();

/* a photo dropped on the home page goes straight to the finder */
$('#file-home').addEventListener('change', async e => { const f = e.target.files[0]; if (!f) return; location.hash = 'find'; (await openFind()).take(f); e.target.value = ''; });
for (const d of $$('.drop')) { for (const t of ['dragenter', 'dragover']) d.addEventListener(t, () => d.classList.add('over')); for (const t of ['dragleave', 'drop']) d.addEventListener(t, () => d.classList.remove('over')); }

/* sample edits from admin.html: follow them live, and say when they are on */
$('#edits-on').hidden = !anyEdits();
const seen = raw(), fresh = () => { if (raw() !== seen) location.reload(); };
addEventListener('storage', fresh); addEventListener('pageshow', e => { if (e.persisted) fresh(); });
