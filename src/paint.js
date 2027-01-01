// Everything here is made from one thing: a loaded brush pulled in a straight line, as on the poster.
export const rand = seed => { let s = (seed * 9301 + 49297) % 233280 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (v, a = 0, b = 1) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const surface = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };

// One stroke, painted left to right. Solid where the brush is loaded, split into bristles where it lands and lifts.
function stroke(len, thick, color, seed, { dry = .16, head = .05, grain = .1, gaps = 6, taper = 1, round = 0 } = {}) {
  const P = 4, c = surface(len + P * 2, thick + P * 2), g = c.getContext('2d'), r = rand(seed), base = rgb(color), mid = P + thick / 2;
  const n = Math.max(9, Math.round(thick / 1.5)), Y = (v, u) => mid + (v - .5) * thick * mix(1, taper, u), tone = k => `rgb(${base.map(q => clamp(k > 1 ? q + (255 - q) * (k - 1) : q * k, 0, 255) | 0)})`, A = [], B = [];
  let wa = r(), wb = r();
  for (let i = 0; i <= n; i++) {              // bristles clump, so neighbours end near one another
    const v = (i + .5) / (n + 1), e = Math.abs(v - .5) * 2, bow = round ? 1 - Math.sqrt(Math.max(0, 1 - e * e)) : 0; wa = mix(wa, r(), .55); wb = mix(wb, r(), .5);
    A.push(P + len * Math.min(.5, head * (wa * .75 + r() * .5) * (.55 + e * .6) + bow * round));
    B.push(P + len * Math.max(.5, 1 - dry * Math.pow(wb * .7 + r() * .45, 1.7) * (.6 + e * .7) - bow * round));
  }
  g.fillStyle = tone(1);
  for (let i = 0; i <= n; i++) { const v0 = i / (n + 1), v1 = (i + 1) / (n + 1) + .014, a = A[i], b = B[i], u0 = (a - P) / len, u1 = (b - P) / len; g.beginPath(); g.moveTo(a, Y(v0, u0)); g.lineTo(b, Y(v0, u1)); g.lineTo(b + r() * 2, Y((v0 + v1) / 2, u1)); g.lineTo(b, Y(v1, u1)); g.lineTo(a, Y(v1, u0)); g.lineTo(a - r() * 2, Y((v0 + v1) / 2, u0)); g.fill(); }
  g.globalCompositeOperation = 'source-atop'; // streaks of thicker and thinner paint
  for (let i = 0; i < n * 1.4; i++) { const v = r(), a = P + len * r() * .55, b = a + len * (.25 + r() * .7); g.strokeStyle = tone(1 + (r() - .5) * 2 * grain); g.globalAlpha = .25 + r() * .45; g.lineWidth = .8 + r() * thick * .05; g.beginPath(); g.moveTo(a, Y(v, (a - P) / len)); g.lineTo(b, Y(v, clamp((b - P) / len))); g.stroke(); }
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < gaps; i++) { const v = .06 + r() * .88, tail = r() < .78, L = len * dry * (.5 + r() * 1.5); g.globalAlpha = .5 + r() * .5; g.lineWidth = Math.min(2.4, .5 + r() * thick * .03); const a = tail ? P + len - L : P - 2, b = tail ? P + len + 2 : P + L * .6; g.beginPath(); g.moveTo(a, Y(v, clamp((a - P) / len))); g.lineTo(b, Y(v + (r() - .5) * .02, clamp((b - P) / len))); g.stroke(); }
  c.pad = P; c.len = len; c.thick = thick; return c;
}

const KIND = {
  limb: [250, 70, { dry: .1, head: .04, gaps: 5, taper: .78 }],
  sleek: [250, 60, { dry: .1, head: .04, gaps: 4, taper: .62 }],
  bare: [240, 56, { dry: .05, head: .03, gaps: 2, taper: .68, grain: .07 }],
  hand: [110, 54, { dry: .06, head: .04, gaps: 1, taper: .8, round: .22, grain: .05 }],
  thin: [200, 28, { dry: .08, head: .05, gaps: 2 }],
  block: [150, 84, { dry: .12, head: .08, gaps: 5 }],
  cloth: [220, 92, { dry: .07, head: .05, gaps: 4, taper: 1.08 }],
  hem: [230, 84, { dry: .17, head: .04, gaps: 8, taper: 1.35 }],
  hair: [180, 50, { dry: .32, head: .15, gaps: 7 }],
  dab: [120, 92, { dry: .03, head: .03, gaps: 0, round: .34, grain: .05 }],
  mop: [130, 110, { dry: .1, head: .09, gaps: 4, round: .3, grain: .12 }],
  shoe: [160, 66, { dry: .1, head: .06, gaps: 4, taper: .76, round: .05 }],
  line: [900, 30, { dry: .006, head: .004, gaps: 3, grain: .12 }],
  tip: [700, 30, { dry: .16, head: .004, gaps: 7, grain: .1 }],
  wipe: [900, 150, { dry: .18, head: .03, gaps: 16, grain: .03 }],
}, LEVEL = [1.9, 1, .52, .29], shelf = new Map();
// A brush about the right size for the job: `px` is how thick the stroke will be on the screen.
export function brush(color, kind, v, px) {
  const K = KIND[kind]; let l = LEVEL.length - 1; while (l > 0 && K[1] * LEVEL[l] < px * .92) l--;
  const key = color + kind + v + l; let s = shelf.get(key); if (s) return s;
  const q = LEVEL[l]; s = stroke(K[0] * q, K[1] * q, color, 11 + v * 37 + kind.length * 101 + parseInt(color.slice(1, 5), 16) % 997, K[2]); shelf.set(key, s); return s;
}
// Lay a stroke from A to B, `w` wide. `over` lets the paint run past the joints.
export function lay(g, s, ax, ay, bx, by, w, over = 0) {
  const dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy), ux = d > .01 ? dx / d : 0, uy = d > .01 ? dy / d : 1, l = d + over * 2, kx = l / s.len, ky = w / s.thick;
  g.save(); g.transform(ux, uy, -uy, ux, ax - ux * over, ay - uy * over); g.drawImage(s, -s.pad * kx, -w / 2 - s.pad * ky, s.width * kx, s.height * ky); g.restore();
}

// The same, straight onto the screen's own pixels: for the thousands of strokes that make up people.
export function dab(g, s, D, X, Y, ax, ay, bx, by, w, over) {
  const dx = bx - ax, dy = by - ay, d = Math.sqrt(dx * dx + dy * dy), ux = d > .01 ? dx / d : 0, uy = d > .01 ? dy / d : 1, kx = (d + over * 2) / s.len * D, ky = w / s.thick * D, a = ux * kx, b = uy * kx, c = -uy * ky, e = ux * ky, u = -s.pad, v = -s.thick / 2 - s.pad;
  g.setTransform(a, b, c, e, X + (ax - ux * over) * D + a * u + c * v, Y + (ay - uy * over) * D + b * u + e * v); g.drawImage(s, 0, 0);
}

// The line itself is pulled in one stroke, however wide the page is.
const pulled = new Map();
export function oneLine(w, h, color = '#e5210f', v = 0) { const k = `${w | 0}/${h | 0}/${color}/${v}`; let s = pulled.get(k); if (!s) { if (pulled.size > 24) pulled.clear(); pulled.set(k, s = stroke(w | 0, Math.max(3, h), color, 91 + v * 7, { dry: .004, head: .002, gaps: 3, grain: .1 })); } return s; }
// A length of the line that joins onto itself, so it can run for ever.
const tiles = new Map();
export function lineTile(h, color = '#e5210f') {
  h = Math.max(4, Math.round(h)); let c = tiles.get(h); if (c) return c; const L = 1400, r = rand(77), base = rgb(color); c = surface(L, h + 6); const g = c.getContext('2d'), both = (x, l, y, w) => { for (const o of [0, -L]) { g.beginPath(); g.lineWidth = w; g.moveTo(x + o, y); g.lineTo(x + l + o, y); g.stroke(); } };
  g.fillStyle = color; g.fillRect(0, 3, L, h); for (let i = 0; i < h * 2; i++) { const k = 1 + (r() - .5) * .22; g.strokeStyle = `rgba(${base.map(q => clamp(k > 1 ? q + (255 - q) * (k - 1) : q * k, 0, 255) | 0)},${.3 + r() * .5})`; both(r() * L, 180 + r() * 900, 3 + r() * h, .7 + r() * h * .12); }
  g.globalCompositeOperation = 'destination-out'; g.strokeStyle = '#000'; for (let i = 0; i < 60; i++) both(r() * L, 60 + r() * 340, r() < .5 ? 3 : 3 + h, .3 + r() * .9); c.h = h; tiles.set(h, c); return c;
}
export const shelfSize = () => { let n = 0, px = 0; for (const c of shelf.values()) { n++; px += c.width * c.height; } return [n, Math.round(px * 4 / 1048576)]; };
