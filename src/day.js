import { clamp, mix } from './paint.js';
import { castOf, her } from './people.js';
import { add, drop } from './stage.js';
import { sharp, red, person } from './row.js';
// ── A hundred streets, one moment ──────────────────────────────────────
// The list in the page is the source: hours, and the cities where it is that hour. Here it becomes one unbroken line of people.
const SKY = [[7, '#fbd3bd'], [7.6, '#fde8da'], [8.6, '#fafaf8'], [16, '#fafaf8'], [17, '#fdf3dc'], [18, '#ffdba4'], [18.5, '#ffb98a'], [18.75, '#ec9a94'], [19, '#a98bc2'], [20, '#4f5bb0'], [21, '#27327c'], [23, '#151c55']];
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), sky = h => { let i = 0; while (i < SKY.length - 2 && h >= SKY[i + 1][0]) i++; const [a, p] = SKY[i], [b, q] = SKY[i + 1], t = clamp((h - a) / (b - a)), P = rgb(p), Q = rgb(q); return P.map((v, k) => Math.round(mix(v, Q[k], t))); };
const luma = c => .2126 * (c[0] / 255) ** 2.2 + .7152 * (c[1] / 255) ** 2.2 + .0722 * (c[2] / 255) ** 2.2, css = c => `rgb(${c})`;
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
export function day(root, calm) {
  const list = root.querySelector('.hours'), wall = el('div', 'wall'), cells = []; wall.setAttribute('aria-hidden', 'true'); list.after(wall);
  for (const li of list.children) { const hour = +li.dataset.hour, [n, sup, rest] = [li.dataset.n, li.dataset.sup, li.dataset.part]; cells.push({ hour, n, sup, rest }); for (const c of li.querySelectorAll('li')) cells.push({ hour, city: c.firstChild.textContent.trim() }); }
  const people = cells.filter(c => c.city), cast = castOf(people.length, 2027, i => people[i].hour >= 19.5); people.forEach((c, i) => c.who = c.city === 'Brooklyn' ? { ...her, phase: 3 } : cast[i]);
  // Mix everyone's paint ahead of time, one person at a time, so nothing stutters when they come into view.
  let rows = [], width = 0, job = 0; const scratch = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d'), mixPaint = () => { const mine = ++job; let r = 0, j = 0; const go = () => { if (mine !== job || r >= rows.length) return; if (rows[r].warm(j)) j++; else { r++; j = 0; } setTimeout(go, 34); }; setTimeout(go, 1500); };
  const build = () => {
    const W = width = wall.clientWidth || root.clientWidth, m = clamp(W * .044, 16, 76), phone = W < 620, cols = Math.max(4, Math.floor((W - 2 * m) / (phone ? 86 : 112))), cw = (W - 2 * m) / cols, H = clamp(cw * 1.4, 112, 168), V = Math.round(H * 1.5), y = H * 1.42, head = Math.round(H * 1.21);
    for (const r of rows) drop(r.box); wall.replaceChildren(); rows = []; let i = 0; const lines = [];
    while (i < cells.length) { let part = cells.slice(i, i + cols); if (part.length > 1 && part.at(-1).n && i + part.length < cells.length) part = part.slice(0, -1); lines.push(part); i += part.length; }
    lines.forEach((part, k) => {
      const box = el('div', 'row'), c = el('canvas'), names = el('div', 'names'), full = k < lines.length - 1, w = full ? (W - 2 * m) / part.length : cw, a = sky(k ? mix(lines[k - 1].at(-1).hour, part[0].hour, .5) : part[0].hour), b = sky(k < lines.length - 1 ? mix(part.at(-1).hour, lines[k + 1][0].hour, .5) : 21.3), light = luma(b) < .2;
      box.style.background = k ? `linear-gradient(${css(a)},${css(b)})` : `linear-gradient(#fafaf8,${css(a)} 46%,${css(b)})`; if (light) box.classList.add('dark'); names.style.paddingInline = m + 'px'; box.style.paddingTop = head + Math.round(H * .085) + 'px'; c.style.cssText = `width:${W}px;height:${V}px;top:${Math.round(head - y)}px`;
      part.forEach((q, j) => { const d = el('div', q.n ? 'time' : 'who'); d.style.width = w + 'px'; if (q.n) { const t = el('b', '', q.n); t.append(el('sup', '', q.sup)); d.append(t, el('span', '', q.rest)); t.style.bottom = `calc(100% + ${Math.round(H * .1)}px)`; t.style.fontSize = Math.round(Math.min(w * .82, H * .62)) + 'px'; } else d.append(el('span', '', q.city)); names.append(d); q.x = m + (j + .5) * w; });
      box.append(c, names); wall.append(box); const g = c.getContext('2d'); let D = 0; const fit = () => { D = sharp(W, V * 3); c.width = W * D; c.height = V * D; }, mine = part.filter(q => q.who).sort((a, b) => (a.city === 'Brooklyn') - (b.city === 'Brooklyn'));
      const draw = beat => { if (!D) fit(); g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, V); red(g, D, -30, W + 30, y + H * .018, H * .05, k); for (const q of mine) person(g, D, q.who, q.x, y, H, beat); };
      const warm = j => { const q = mine[j]; if (!q) return false; person(scratch, sharp(W, V * 3), q.who, 0, 0, H, 3); return true; }; rows.push({ box, warm }); add(box, { draw: b => draw(calm ? 10.4 : b), soften: () => { D = 0; }, sleep: () => { D = 0; c.width = c.height = 0; } });
    }); root.classList.add('made'); mixPaint();
  };
  build(); addEventListener('resize', () => { if (wall.clientWidth !== width) build(); }); return { get rows() { return rows.length; } };
}
