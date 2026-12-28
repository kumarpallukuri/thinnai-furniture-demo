// Sample admin page: photos, prices, measurements and room sets, saved in this browser.
import { PIECES, SHOP } from './catalogue.js';
import { sets, baseSets, original, pic, edited, resized, save, reset, anyEdits } from './edits.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const money = n => new Intl.NumberFormat(SHOP.locale, { style: 'currency', currency: SHOP.currency, maximumFractionDigits: 0 }).format(n);
const byId = Object.fromEntries(PIECES.map(p => [p.id, p])), A = $('#admin');
const cm = z => `${z[0]} × ${z[1]} × ${z[2]} cm`;
let tt; const toast = t => { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('on'), 2600); };
const FULL = 'This browser has no space left for sample photos. Put back an original photo and try again.';
const keep = () => { const ok = save(); toast(ok ? 'Saved in this browser' : FULL); return ok; };
const total = S => S.items.reduce((t, [id, , n]) => t + byId[id].price * n, 0);
const thumb = S => S.photo || (S.room ? `img/room-${S.room}.webp` : S.items[0] ? pic(byId[S.items[0][0]], S.items[0][1]) : 'img/room-living.webp');

// Shrinks a photo so that several fit in browser storage.
async function shrink(file) {
  const b = await createImageBitmap(file), k = Math.min(1, 1100 / Math.max(b.width, b.height)), c = document.createElement('canvas');
  c.width = Math.round(b.width * k); c.height = Math.round(b.height * k);
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(b, 0, 0, c.width, c.height); b.close();
  return c.toDataURL('image/jpeg', .82);
}
async function take(input, put) {
  const f = input.files[0]; input.value = ''; if (!f) return;
  let url; try { url = await shrink(f); } catch { toast('This browser cannot open that photo. Try a JPG or PNG.'); return; }
  put(url);
}

const side = (kind, id) => kind === 'set'
  ? `<h1>Room sets</h1><button class="btn" type="button" id="new-set">New room set</button><ul>${sets.map(S => `<li><a href="#set/${esc(S.id)}" ${S.id === id ? 'aria-current="page"' : ''}><img src="${thumb(S)}" alt=""><span><b>${esc(S.title || 'Untitled set')}</b><small>${money(total(S))}</small></span></a></li>`).join('')}</ul>`
  : `<h1>Products</h1><ul>${PIECES.map(p => `<li><a href="#product/${p.id}" ${p.id === id ? 'aria-current="page"' : ''}><img src="${pic(p)}" alt=""><span><b>${esc(p.name)}</b><small>${money(p.price)}${edited(p) ? ', changed' : ''}</small></span></a></li>`).join('')}</ul>${anyEdits() ? '<button class="plain" type="button" id="reset">Put the whole demo back</button>' : ''}`;
const drawSide = (k, id) => { const y = $('.side'); y.innerHTML = side(k, id); };

/* ---------- one product ---------- */
const modelBox = p => resized(p)
  ? `<div class="model old"><b>3D model needs updating</b>It still shows ${cm(p.modelSize)}. New measurements do not reshape a model, so an artist has to update the file.</div>`
  : `<div class="model"><b>3D model ready</b>It matches ${cm(p.modelSize)}. Photos cannot become a 3D model by themselves. An artist makes one for each product.</div>`;
function product(p) {
  const E = $('.edit');
  E.innerHTML = `<a class="back" href="#products">All products</a>
  <header><h2>${esc(p.name)}</h2><a class="btn" href="index.html#${p.id}" target="thinnai-shop">See it in the shop</a></header>
  <section><h3>Name and price</h3><div class="fields"><label class="two">Name<input id="name" maxlength="60" value="${esc(p.name)}"></label><label class="one">Price, rupees<input id="price" type="number" inputmode="numeric" min="1" step="1" value="${p.price}"></label></div></section>
  <section><h3>Measurements</h3><p>The product page, the width filter and "Will it fit?" all use these.</p>
   <div class="fields">${['Width', 'Depth', 'Height'].map((n, i) => `<label>${n}, cm<input class="size" data-i="${i}" type="number" inputmode="decimal" min="5" max="500" value="${p.size[i]}"></label>`).join('')}</div><p class="err" id="err" role="alert"></p></section>
  <section><h3>Photos</h3><p>One photo for each finish. A new photo replaces the picture everywhere in the shop.</p><div class="photos">${p.finishes.map((f, i) => `<div><img src="${pic(p, i)}" alt="${esc(f.name)}"><b>${esc(f.name)}</b><label class="up">Upload photo<input type="file" accept="image/*" data-f="${i}" aria-label="Upload a photo for ${esc(f.name)}"></label>${p.photos[i] ? `<button class="plain" type="button" data-undo="${i}">Put back original</button>` : ''}</div>`).join('')}</div></section>
  <section><h3>Turn in 3D</h3><div id="model">${modelBox(p)}</div></section>
  ${edited(p) ? '<button class="plain" type="button" id="undo-all">Put this product back</button>' : ''}`;
  const check = () => {
    const name = $('#name').value.trim(), price = +$('#price').value, size = $$('.size').map(x => +x.value), bad = [];
    const mark = (el, ok, msg) => { el.setAttribute('aria-invalid', !ok); if (!ok) bad.push(msg); };
    mark($('#name'), name, 'Give the product a name.'); mark($('#price'), Number.isInteger(price) && price > 0, 'Enter the price as a whole number.');
    $$('.size').forEach((el, i) => mark(el, size[i] >= 5 && size[i] <= 500, 'Each measurement must be between 5 and 500 cm.'));
    $('#err').textContent = bad.length ? `Not saved. ${[...new Set(bad)].join(' ')}` : ''; if (bad.length) return;
    Object.assign(p, { name, price, size }); $('header h2', E).textContent = name; $('#model').innerHTML = modelBox(p); if (keep()) drawSide('product', p.id);
  };
  $$('.fields input', E).forEach(x => x.addEventListener('input', check));
  $$('[type=file]', E).forEach(x => x.onchange = () => take(x, url => { const was = p.photos[x.dataset.f]; p.photos[x.dataset.f] = url; if (!keep()) { if (was) p.photos[x.dataset.f] = was; else delete p.photos[x.dataset.f]; } show(); }));
  $$('[data-undo]', E).forEach(b => b.onclick = () => { delete p.photos[b.dataset.undo]; keep(); show(); });
  const u = $('#undo-all'); if (u) u.onclick = () => { Object.assign(p, structuredClone(original[p.id]), { photos: {} }); keep(); show(); };
}

/* ---------- one room set ---------- */
function roomSet(S) {
  const E = $('.edit'), base = baseSets.find(b => b.id === S.id), full = S.items.length === PIECES.length;
  E.innerHTML = `<a class="back" href="#sets">All room sets</a>
  <header><h2>${esc(S.title || 'Untitled set')}</h2><a class="btn" href="index.html#rooms" target="thinnai-shop">See it in the shop</a></header>
  <section><h3>Title</h3><div class="fields"><label class="two">Shown above the products<input id="title" maxlength="70" value="${esc(S.title)}"></label></div></section>
  <section><h3>Products in this room</h3><ul class="items">${S.items.map(([id, f, n], i) => `<li data-i="${i}"><img src="${pic(byId[id], f)}" alt="">
    <label>Product<select data-k="0">${PIECES.filter(p => p.id === id || !S.items.some(x => x[0] === p.id)).map(p => `<option value="${p.id}" ${p.id === id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select></label>
    <label>Finish<select data-k="1">${byId[id].finishes.map((x, j) => `<option value="${j}" ${j === f ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
    <label>Quantity<input data-k="2" type="number" inputmode="numeric" min="1" max="50" value="${n}"></label><button class="x" type="button" aria-label="Remove ${esc(byId[id].name)}">×</button></li>`).join('')}</ul>
   <p class="sum2"><span>Room total</span><span id="total">${money(total(S))}</span></p>${S.items.length ? '' : '<p>Add a product to show this set in the shop.</p>'}
   ${full ? '' : '<button class="btn line" type="button" id="more">Add a product</button>'}</section>
  <section><h3>Room photo</h3><p>${S.photo || S.room ? 'The photo does not change when you swap products. Upload a new one if it no longer matches.' : 'Until you upload a room photo, the shop shows the product photos side by side.'}</p>
   ${S.photo || S.room ? `<img class="setpic" src="${thumb(S)}" alt="">` : ''}<div class="row" style="margin-top:14px"><label class="up">Upload photo<input type="file" accept="image/*"></label>${S.photo ? `<button class="plain" type="button" id="no-photo">${S.room ? 'Put back original' : 'Remove photo'}</button>` : ''}</div></section>
  <button class="plain" type="button" id="drop-set">${base ? 'Put this set back' : 'Delete this set'}</button>`;
  $('#title').oninput = e => { S.title = e.target.value.trim(); $('header h2', E).textContent = S.title || 'Untitled set'; if (keep()) drawSide('set', S.id); };
  $$('.items li', E).forEach(li => {
    const it = S.items[+li.dataset.i];
    $('[data-k="0"]', li).onchange = e => { it[0] = e.target.value; it[1] = 0; keep(); show(); };
    $('[data-k="1"]', li).onchange = e => { it[1] = +e.target.value; $('img', li).src = pic(byId[it[0]], it[1]); keep(); };
    $('[data-k="2"]', li).oninput = e => { const n = +e.target.value, ok = Number.isInteger(n) && n > 0 && n <= 50; e.target.setAttribute('aria-invalid', !ok); if (!ok) return; it[2] = n; $('#total').textContent = money(total(S)); if (keep()) drawSide('set', S.id); };
    $('.x', li).onclick = () => { S.items.splice(+li.dataset.i, 1); keep(); show(); };
  });
  const more = $('#more'); if (more) more.onclick = () => { S.items.push([PIECES.find(p => !S.items.some(x => x[0] === p.id)).id, 0, 1]); keep(); show(); $$('.items li:last-child select')[0].focus(); };
  $('[type=file]', E).onchange = e => take(e.target, url => { const was = S.photo; S.photo = url; if (!keep()) { if (was) S.photo = was; else delete S.photo; } show(); });
  const np = $('#no-photo'); if (np) np.onclick = () => { delete S.photo; keep(); show(); };
  $('#drop-set').onclick = () => { const i = sets.indexOf(S); if (base) sets[i] = structuredClone(base); else sets.splice(i, 1); keep(); if (base) show(); else location.hash = 'sets'; };
}

/* ---------- pages ---------- */
function show() {
  const [k, id] = decodeURIComponent(location.hash.slice(1)).split('/'), isSet = k === 'set' || k === 'sets';
  const item = isSet ? sets.find(S => S.id === id) || sets[0] : byId[id] || PIECES[0];
  A.className = id ? 'open' : ''; if (!$('.side')) A.innerHTML = '<div class="side"></div><div class="edit"></div>';
  drawSide(isSet ? 'set' : 'product', item?.id); if (!item) $('.edit').innerHTML = ''; else isSet ? roomSet(item) : product(item);
  $$('.top nav a').forEach((a, i) => i === +isSet ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
}
A.addEventListener('click', e => {
  if (e.target.id === 'new-set') { const S = { id: 'set-' + Date.now().toString(36), title: 'New living room', items: [['thanjavur', 0, 1]] }; sets.unshift(S); keep(); location.hash = `set/${S.id}`; }
  if (e.target.id === 'reset' && confirm('Remove every sample change, including uploaded photos?')) { reset(); location.reload(); }
});
addEventListener('hashchange', () => { show(); scrollTo(0, 0); }); show();
