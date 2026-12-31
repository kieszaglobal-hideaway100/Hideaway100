// Everything in the street is made from one thing: a loaded brush pulled in a straight line.
export const rand = seed => { let s = (seed * 9301 + 49297) % 233280 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (v, a = 0, b = 1) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const rgb = h => typeof h === 'string' ? [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) : h;
export const css = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
export const blend = (a, b, t) => { a = rgb(a); b = rgb(b); return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]; };

const surface = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; };

// A single stroke, painted left to right. Solid where the brush is loaded, split into bristles where it lands and lifts.
export function stroke(len, thick, color, seed, { dry = .16, head = .05, grain = .1, gaps = 6, taper = 1, from = 1, skew = 0 } = {}) {
  const P = 6, c = surface(len + P * 2, thick + P * 2), g = c.getContext('2d'), r = rand(seed), base = rgb(color);
  const n = Math.max(8, Math.round(thick / 1.7)), mid = P + thick / 2, Y = (v, u) => mid + (v - .5) * thick * mix(from, taper, u);
  const tone = k => css(base.map(q => clamp(k > 1 ? q + (255 - q) * (k - 1) : q * k, 0, 255)));
  const A = [], B = []; let wa = r(), wb = r();
  for (let i = 0; i <= n; i++) {              // bristles clump, so neighbours end near one another
    const v = i / n, e = Math.abs(v - .5) * 2; wa = mix(wa, r(), .55); wb = mix(wb, r(), .5);
    A.push(P + len * (head * (wa * .75 + r() * .5) * (.55 + e * .6) + Math.max(0, skew) * v));
    B.push(P + len * (1 - dry * Math.pow(wb * .7 + r() * .45, 1.7) * (.6 + e * .7)));
  }
  g.fillStyle = tone(1);                      // the loaded body
  for (let i = 0; i < n; i++) { const v0 = i / n, v1 = (i + 1) / n + .012, a = A[i], b = B[i], u0 = (a - P) / len, u1 = (b - P) / len; g.beginPath(); g.moveTo(a, Y(v0, u0)); g.lineTo(b, Y(v0, u1)); g.lineTo(b + r() * 3, Y((v0 + v1) / 2, u1)); g.lineTo(b, Y(v1, u1)); g.lineTo(a, Y(v1, u0)); g.lineTo(a - r() * 3, Y((v0 + v1) / 2, u0)); g.fill(); }
  g.globalCompositeOperation = 'source-atop'; // streaks of thicker and thinner paint
  for (let i = 0; i < n * 1.5; i++) { const v = r(), a = P + len * r() * .55, b = a + len * (.25 + r() * .7); g.strokeStyle = tone(1 + (r() - .5) * 2 * grain); g.globalAlpha = .25 + r() * .45; g.lineWidth = .8 + r() * thick * .05; g.beginPath(); g.moveTo(a, Y(v, (a - P) / len)); g.lineTo(b, Y(v, clamp((b - P) / len))); g.stroke(); }
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < gaps; i++) {            // bristles that ran out before the end
    const v = .04 + r() * .92, tail = r() < .78, L = len * dry * (.5 + r() * 1.5); g.globalAlpha = .5 + r() * .5; g.lineWidth = .8 + r() * 1.7;
    const a = tail ? P + len - L : P - 2, b = tail ? P + len + 2 : P + L * .6; g.beginPath(); g.moveTo(a, Y(v, clamp((a - P) / len))); g.lineTo(b, Y(v + (r() - .5) * .02, clamp((b - P) / len))); g.stroke();
  }
  c.pad = P; c.len = len; c.thick = thick;
  return c;
}

// People's paint is kept. The streets' paint is used, then washed out of the brush.
const shelf = new Map(), wash = new Map();
export function brush(color, kind = 'limb', variant = 0, once = 0) {
  const box = once ? wash : shelf, key = color + kind + variant; let s = box.get(key); if (s) return s;
  const seed = 11 + variant * 37 + kind.length * 101 + parseInt(String(color).slice(1, 5), 16) % 997;
  const K = {
    limb: [250, 70, { dry: .1, head: .04, gaps: 6, taper: .8 }],
    sleek: [250, 60, { dry: .1, head: .04, gaps: 5, taper: .66 }],
    thin: [200, 28, { dry: .1, head: .05, gaps: 3 }],
    block: [150, 84, { dry: .13, head: .09, gaps: 6 }],
    body: [180, 150, { dry: .08, head: .05, gaps: 6, taper: 1.12 }],
    hair: [180, 46, { dry: .36, head: .16, gaps: 9 }],
    shoe: [160, 66, { dry: .12, head: .07, gaps: 6, taper: .74 }],
    wall: [560, 132, { dry: .06, head: .03, gaps: 9, grain: .07 }],
    fan: [460, 170, { dry: .05, head: .02, gaps: 5, grain: .08, from: .07 }],
    cloud: [420, 60, { dry: .4, head: .22, gaps: 14, grain: .03 }],
    line: [640, 26, { dry: .012, head: .008, gaps: 4, grain: .12 }],
    tip: [420, 26, { dry: .2, head: .008, gaps: 6, grain: .1 }],
    wipe: [900, 150, { dry: .18, head: .03, gaps: 16, grain: .03 }],
  }[kind];
  box.set(key, s = stroke(K[0], K[1], color, seed, K[2])); return s;
}
export const trim = () => { let n = wash.size - 260; for (const k of wash.keys()) { if (n-- <= 0) break; wash.delete(k); } };

// Lay a stroke from A to B, `w` wide. `over` lets the paint run past the joints.
export function lay(g, s, ax, ay, bx, by, w, over = 0) {
  const dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || .001, ux = dx / d, uy = dy / d, l = d + over * 2;
  const kx = l / s.len, ky = w / s.thick;
  g.save(); g.transform(ux, uy, -uy, ux, ax - ux * over, ay - uy * over);
  g.drawImage(s, -s.pad * kx, -w / 2 - s.pad * ky, s.width * kx, s.height * ky); g.restore();
}
