// Sample edits made on admin.html. They live in this browser only and are laid over catalogue.js.
import { PIECES } from './catalogue.js';
const KEY = 'thinnai-admin';
export const raw = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
let data = {}; try { data = JSON.parse(raw()) || {}; } catch { /* unreadable: show the original shop */ }
const byId = Object.fromEntries(PIECES.map(p => [p.id, p]));
const copy = x => JSON.parse(JSON.stringify(x));
export const original = Object.fromEntries(PIECES.map(p => [p.id, { name: p.name, price: p.price, size: [...p.size] }]));
export const baseSets = [
  { id: 'dining', room: 'dining', title: 'A table that takes six, then eight', alt: 'A dining room with ochre walls, an oval teak table, black chairs with yellow seat pads and a dark sideboard with cane doors.', items: [['kaveri', 0, 1], ['vaigai', 1, 6], ['madurai', 1, 1]] },
  { id: 'bedroom', room: 'bedroom', title: 'A bedroom with somewhere to sit', alt: 'A bedroom with pink walls and a green floor, a teak bed with a cane headboard, a tall bookshelf and a yellow tub chair.', items: [['kurinji', 0, 1], ['sangam', 0, 1], ['nilgiri', 1, 1], ['porunai', 1, 1]] },
];
const okItem = i => Array.isArray(i) && byId[i[0]]?.finishes[i[1]] && Number.isInteger(i[2]) && i[2] > 0;
export const sets = Array.isArray(data.sets) ? data.sets.filter(s => s && s.id && Array.isArray(s.items)).map(s => ({ ...s, title: String(s.title || ''), items: s.items.filter(okItem) })) : copy(baseSets);

for (const p of PIECES) {
  p.modelSize = original[p.id].size; p.photos = {};
  const e = data.pieces?.[p.id]; if (!e) continue;
  if (e.name) p.name = String(e.name);
  if (e.price > 0) p.price = +e.price;
  if (Array.isArray(e.size) && e.size.length === 3 && e.size.every(v => v > 0)) p.size = e.size.map(Number);
  p.photos = { ...e.photos };
}
export const resized = p => p.size.some((v, i) => v !== p.modelSize[i]);
export const pic = (p, f = 0) => p.photos[f] || `img/${p.id}-${f}.webp`;
export const edited = p => { const o = original[p.id]; return p.name !== o.name || p.price !== o.price || resized(p) || Object.keys(p.photos).length > 0; };
export const anyEdits = () => PIECES.some(edited) || JSON.stringify(sets) !== JSON.stringify(baseSets);

// Writes everything that differs from the original. False when the browser refuses, for example when it is full.
export function save() {
  const pieces = {};
  for (const p of PIECES) if (edited(p)) pieces[p.id] = { name: p.name, price: p.price, size: p.size, photos: p.photos };
  try {
    if (anyEdits()) localStorage.setItem(KEY, JSON.stringify({ pieces, sets })); else localStorage.removeItem(KEY);
    return true;
  } catch { return false; }
}
export function reset() { try { localStorage.removeItem(KEY); } catch { /* nothing stored */ } }
