import { brush, lay, mix, clamp, rand } from './paint.js';

// ── Body ───────────────────────────────────────────────────────────────
// One unit is one body height. x runs along the street, y runs up from it.
const D = Math.PI / 180, THIGH = .268, SHIN = .252, ANKLE = .045, UPPER = .155, FORE = .15, HAND = .066;
const KEYS = ['hx', 'hy', 'lean', 'bend', 'head', 'la', 'lb', 'ra', 'rb', 'lx', 'ly', 'lp', 'rx', 'ry', 'rp', 'lk', 'rk', 'tw', 'ld', 'rd', 'lh', 'rh'];
const REST = { hx: 0, hy: .562, lean: 0, bend: 0, head: 0, la: -14, lb: 6, ra: 14, rb: -6, lx: -.085, ly: 0, lp: 0, rx: .085, ry: 0, rp: 0, lk: -.5, rk: .5, tw: 1, ld: -1, rd: 1, lh: 0, rh: 0 };
export const pose = o => KEYS.map(k => o[k] ?? REST[k]);
export const stand = pose({});
export const mixPose = (a, b, t, out = []) => { for (let i = 0; i < a.length; i++) out[i] = a[i] + (b[i] - a[i]) * t; return out; };
// Move, arrive a touch early, settle: how a body hits a beat.
export const hit = t => { t = clamp(t / .82); const s = 1.05, u = t - 1; return clamp(t) < 1 ? (u * u * ((s + 1) * u + s) + 1) * .35 + t * t * (3 - 2 * t) * .65 : 1; };

const knee = (hx, hy, ax, ay, dir) => {
  let dx = ax - hx, dy = ay - hy, d = Math.hypot(dx, dy) || .001; const max = THIGH + SHIN;
  if (d > max * .999) { const k = THIGH / max; return [hx + dx * k, hy + dy * k]; }
  const a = (THIGH * THIGH - SHIN * SHIN + d * d) / (2 * d), h = Math.sqrt(Math.max(0, THIGH * THIGH - a * a)) * dir;
  return [hx + dx * a / d - dy / d * h, hy + dy * a / d + dx / d * h];
};
const ankle = (x, y, p, dir) => { const c = Math.cos(p * D), s = Math.sin(p * D); return [x + dir * (-.07 * c + ANKLE * s), y + .07 * s + ANKLE * c]; };

export function joints(p) {
  const [hx, hy, lean, bend, head, la, lb, ra, rb, lx, ly, lp, rx, ry, rp, lk, rk, tw, ld, rd, lh, rh] = p;
  const a0 = lean * D, a1 = (lean + bend) * D, a2 = (lean + bend + head) * D;
  const cx = hx + Math.sin(a0) * .15, cy = hy + Math.cos(a0) * .15, nx = cx + Math.sin(a1) * .122, ny = cy + Math.cos(a1) * .122;
  const sx = Math.cos(a1), sy = -Math.sin(a1), dx = -Math.sin(a1) * .022, dy = -Math.cos(a1) * .022, sw = .084 * tw, hw = .046 * mix(.55, 1, Math.abs(tw)) * Math.sign(tw || 1);
  const arm = (x, y, a, b, h) => { const u = a * D, f = (a + b) * D, w = (a + b + h) * D, ex = x + Math.sin(u) * UPPER, ey = y - Math.cos(u) * UPPER, wx = ex + Math.sin(f) * FORE, wy = ey - Math.cos(f) * FORE; return [[x, y], [ex, ey], [wx, wy], [wx + Math.sin(w) * HAND, wy - Math.cos(w) * HAND]]; };
  const L = arm(nx - sx * sw + dx, ny - sy * sw + dy, la, lb, lh), R = arm(nx + sx * sw + dx, ny + sy * sw + dy, ra, rb, rh);
  const hl = [hx - Math.cos(a0) * hw, hy + Math.sin(a0) * hw], hr = [hx + Math.cos(a0) * hw, hy - Math.sin(a0) * hw];
  const al = ankle(lx, ly, lp, ld), ar = ankle(rx, ry, rp, rd);
  return { hip: [hx, hy], chest: [cx, cy], neck: [nx, ny], head: [nx + Math.sin(a2) * .098, ny + Math.cos(a2) * .098], ha: a2, sl: L[0], el: L[1], wl: L[2], tl: L[3], sr: R[0], er: R[1], wr: R[2], tr: R[3],
    hl, hr, kl: knee(hl[0], hl[1], al[0], al[1], lk), kr: knee(hr[0], hr[1], ar[0], ar[1], rk), al, ar, bl: [lx, ly], br: [rx, ry], lp, rp, ld, rd, tw };
}
export function mixJoints(a, b, t) {
  const o = {}; for (const k in b) o[k] = Array.isArray(b[k]) ? [mix(a[k][0], b[k][0], t), mix(a[k][1], b[k][1], t)] : mix(a[k], b[k], t); return o;
}

// ── Paint ──────────────────────────────────────────────────────────────
// `r` (0–1) is how much of the figure has been painted so far.
export function paintDancer(g, look, J, H, { r = 1, far = false, plain = false, sway = 0 } = {}) {
  let step = 0; const V = look.v || 0;
  const on = (n = 1) => { const t = r >= 1 ? 1 : clamp(r * 14.5 - step * .82); step += n; return t; };
  const bar = (color, kind, a, b, w, over = 0, n = 1, va = V) => {
    const t = on(n); if (t <= 0) return;
    if (plain) { g.strokeStyle = color; g.lineWidth = w * H; g.beginPath(); g.moveTo(a[0] * H, -a[1] * H); g.lineTo(b[0] * H, -b[1] * H); g.stroke(); return; }
    const s = brush(color, kind, va % 3);
    lay(g, s, a[0] * H, -a[1] * H, mix(a[0], b[0], t) * H, -mix(a[1], b[1], t) * H, w * H, over * H * t);
  };
  const at = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t)];
  const { skin, sleeve = skin, legs = skin, patch, shoe, sock, hair, top, band } = look, b = look.big || 1;

  const arm = (s, e, w, t, hand) => {
    const sl = look.sleeves ?? 1;
    bar(skin, 'sleek', e, w, .054 * b, .012);
    if (!far) { bar(hand, 'thin', at(w, t, -.12), t, .038 * b, .006); if (look.thumb) { const ux = t[0] - w[0], uy = t[1] - w[1]; bar(look.thumb, 'thin', at(w, t, .1), [w[0] + ux * .5 - uy * .55, w[1] + uy * .5 + ux * .55], .02, .004, .1); } } else step++;
    if (sl < 1) bar(skin, 'limb', s, e, .056 * b, .012);
    if (sl > 0) bar(sleeve, 'block', at(s, e, -.12), at(s, e, Math.min(sl, 1) * 1.06), .078 * b, .006);
    if (sl > 1) bar(sleeve, 'limb', e, at(e, w, sl - 1), .058 * b, .014);
  };
  const leg = (h, k, a, ball, pitch, dir, near) => {
    const cut = look.cut ?? 2;                          // how far the cloth reaches: 1 knee, 2 ankle
    if (cut < 2) bar(skin, 'sleek', k, a, .062 * b, .01);
    if (cut < 1) bar(skin, 'limb', h, k, .07 * b, .01);
    if (look.wheels) return;
    if (cut > 1) bar(legs, look.wide ? 'limb' : 'sleek', k, at(k, a, Math.min(1, cut - 1) * .9), (look.wide ? .106 : .078) * b, .018);
    if (cut > 0) bar(legs, 'limb', at(h, k, -.06), at(h, k, Math.min(1, cut)), (look.wide ? .108 : .1) * b, .012);
    if (patch && !far) bar(patch, 'block', at(h, k, .82), at(k, a, .2), .07 * b, .0, .5);
    if (sock && !far) bar(sock, 'block', at(k, a, .9), at(k, a, 1.04), .05 * b, 0, .4);
    const c = Math.cos(pitch * D), s = Math.sin(pitch * D), heel = [ball[0] - dir * .095 * c + dir * .0 * s, ball[1] + .095 * s + .024], toe = [ball[0] + dir * .042 * c, ball[1] - .036 * s + .024];
    bar(shoe, 'shoe', heel, toe, .056 * b, .008);
  };

  const L = J.tw >= 0, far1 = L ? 'l' : 'r', near = L ? 'r' : 'l';
  const A = q => arm(J['s' + q], J['e' + q], J['w' + q], J['t' + q], (q === 'l' ? look.handL : look.handR) || look.hand || skin);
  const G = q => leg(J['h' + q], J['k' + q], J['a' + q], J['b' + q], J[q + 'p'], J[q + 'd'], q === near);

  if (look.wheels) chairBack(g, look, J, H, bar);
  A(far1); G(far1); if (!look.skirt) G(near);
  torso(g, look, J, H, bar, at, far);
  if (look.skirt) { G(near); skirt(look, J, bar, at); }
  headOf(look, J, bar, at, far, sway);
  A(near);
  if (look.wheels) chairFront(g, look, J, H, bar);
}

function torso(g, look, J, H, bar, at, far) {
  const { skin, top, band, braces } = look, b = look.big || 1, w = (.15 + .02 * Math.abs(J.tw)) * b;
  const waist = at(J.hip, J.chest, .22), n = J.neck;
  bar(skin, 'thin', at(J.neck, J.head, -.1), at(J.neck, J.head, .7), .05 * b, .004, .5);
  if (look.crop) {
    bar(skin, 'block', at(J.hip, J.chest, .1), at(J.hip, J.chest, .84), .125 * b, 0, .6);
    bar(top, 'body', at(J.hip, J.chest, .7), at(J.chest, n, .93), w * .98, 0, .6);
  } else bar(top, 'body', at(J.hip, J.chest, -.12), at(J.chest, n, .95), w, .004, 1);
  if (look.stripe && !far) for (const q of [.15, .55, .95, 1.35]) { const m = q < 1 ? at(J.hip, J.chest, q) : at(J.chest, n, q - 1), u = [J.sr[0] - J.sl[0], J.sr[1] - J.sl[1]], l = Math.hypot(u[0], u[1]) || 1; bar(look.stripe, 'thin', [m[0] - u[0] / l * w * .46, m[1] - u[1] / l * w * .46], [m[0] + u[0] / l * w * .46, m[1] + u[1] / l * w * .46], .018, 0, .2); }
  if (band) { const u = [J.hr[0] - J.hl[0], J.hr[1] - J.hl[1]], l = Math.hypot(u[0], u[1]) || 1, m = at(J.hip, J.chest, .02); bar(band, 'block', [m[0] - u[0] / l * .076 * b, m[1] - u[1] / l * .076 * b], [m[0] + u[0] / l * .076 * b, m[1] + u[1] / l * .076 * b], .042 * b, .004, .5); }
  if (braces) {
    bar(braces, 'thin', at(at(J.sl, n, .42), J.chest, -.06), at(at(J.hl, J.hip, .35), J.chest, .1), .02, .002, .5);
    bar(braces, 'thin', at(at(J.sr, n, .42), J.chest, -.06), at(at(J.hr, J.hip, .35), J.chest, .1), .02, .002, .5);
  }
  if (look.sash && !far) bar(look.sash, 'thin', J.sl, at(J.hr, J.hip, .2), .034, .01, .5);
}

function skirt(look, J, bar, at) {
  const h = J.hip, reach = look.skirt, l = at(J.kl, J.al, reach - 1), r = at(J.kr, J.ar, reach - 1), a = l[0] < r[0] ? l : r, b = a === l ? r : l, n = 5;
  const lo = Math.max(.05, Math.min(a[1], b[1]) - .02), x0 = Math.min(a[0], h[0] - .1) - .05, x1 = Math.max(b[0], h[0] + .1) + .05;
  for (const i of [0, 4, 1, 3, 2]) { const t = i / (n - 1); bar(i % 2 ? look.skirt2 || look.legs : look.legs, 'limb', [h[0] + (t - .5) * .1, h[1] + .05], [mix(x0, x1, t), mix(lo, Math.max(a[1], b[1]) * .4 + lo * .6, Math.abs(t - .5))], .088, .004, .25, i); }
}

function headOf(look, J, bar, at, far, sway) {
  const { skin, hair, style = 'crop' } = look, c = J.head, a = J.ha, dir = look.face ?? (J.tw >= 0 ? 1 : -1);
  const q = (x, y) => [c[0] + (x * Math.cos(a) + y * Math.sin(a)), c[1] + (-x * Math.sin(a) + y * Math.cos(a))];
  const S = (color, x0, y0, x1, y1, w, n = .22, v = 0, kind = 'hair') => bar(color, kind, q(x0, y0), q(x1, y1), w, 0, n, v);
  if (style === 'long' || style === 'braids') for (let i = 0; i < 4; i++) S(hair, (-.055 + i * .03) * 1, .05, (-.075 + i * .034) - sway * .05, style === 'braids' ? -.2 : -.15, style === 'braids' ? .022 : .046, .15, i);
  if (style === 'scarf') { S(hair, -.02 * dir, .066, -.05 * dir, -.12, .125, .4, 1, 'block'); }
  S(skin, -.036 * dir, .036, .048 * dir, -.05, .078, .5, 0, 'block');
  const k = far ? .5 : 1;
  switch (style) {
    case 'curls': { const T = [[-.09, .02, .06, .085, .055], [-.1, -.012, .075, .066, .06], [-.085, .05, .085, .1, .05], [-.105, -.04, .05, .03, .055], [-.02, .075, .115, .072, .045], [-.09, -.066, .0, -.012, .045], [.0, .05, .12, .03, .04]];
      T.forEach(([x0, y0, x1, y1, w], i) => S(hair, x0 * dir - sway * .03, y0 + .022, x1 * dir - sway * .05, y1 + .03, w, .12, i)); break; }
    case 'afro': for (let i = 0; i < 9; i++) { const t = (-20 + i * 27.5) * D; S(hair, Math.cos(t) * .015 - .01 * dir, Math.sin(t) * .015 + .03, Math.cos(t) * .098 - .012 * dir, Math.sin(t) * .092 + .034, .058, .1, i); } break;
    case 'bun': S(hair, -.055 * dir, .02, .045 * dir, .068, .05); S(hair, -.06 * dir, -.01, .02 * dir, .055, .045, .2, 1); S(hair, -.05 * dir, .085, .01 * dir, .118, .05, .2, 2); break;
    case 'bob': S(hair, .05 * dir, .062, -.066 * dir, .04, .055); S(hair, -.03 * dir, .06, -.062 * dir, -.058, .052, .2, 1); S(hair, .05 * dir, .05, .06 * dir, -.02, .022, .2, 2); break;
    case 'long': S(hair, .052 * dir, .06, -.066 * dir, .045, .055); S(hair, -.02 * dir, .066, -.064 * dir, -.04, .05, .2, 1); break;
    case 'braids': S(hair, .05 * dir, .06, -.062 * dir, .05, .05); break;
    case 'crop': S(hair, .05 * dir, .058, -.062 * dir, .052, .04); S(hair, -.03 * dir, .06, -.058 * dir, -.012, .034, .2, 1); break;
    case 'cap': S(hair, -.06 * dir, .052, .058 * dir, .056, .05, .3, 0, 'block'); S(hair, .02 * dir, .035, .108 * dir, .03, .018, .3, 1, 'thin'); break;
    case 'scarf': S(hair, -.056 * dir, .05, .05 * dir, .062, .046, .3, 0, 'block'); S(hair, -.04 * dir, -.075, .055 * dir, -.075, .05, .3, 1, 'block'); break;
    case 'hat': S(hair, -.095 * dir, .042, .1 * dir, .05, .022, .3, 0, 'thin'); S(hair, -.05 * dir, .066, .05 * dir, .072, .052, .3, 1, 'block'); break;
    case 'bald': break;
  }
  if (look.beard && !far) S(look.beard, .0, -.05, .052 * dir, -.045, .036, .2, 0, 'thin');
}

function chairBack(g, look, J, H, bar) { const [x, y] = J.hip, c = look.chair; bar(c, 'thin', [x - .1, y - .05], [x - .135, y + .2], .024, 0, .3); bar(c, 'thin', [x - .165, y + .19], [x - .11, y + .195], .02, 0, .2); }
function chairFront(g, look, J, H, bar) {
  const [x, y] = J.hip, c = look.chair, w = x - .035, R = .178;
  bar(look.legs, 'limb', [x - .02, y - .005], [x + .235, y + .005], .094, .01, .3); bar(look.legs, 'sleek', [x + .225, y + .02], [x + .275, .1], .076, .012, .3);
  bar(look.shoe, 'shoe', [x + .235, .075], [x + .37, .07], .052, .004, .3);
  bar(c, 'thin', [x - .13, y - .066], [x + .2, y - .062], .026, 0, .3); bar(c, 'thin', [x + .19, y - .06], [x + .29, .045], .02, 0, .2); bar(c, 'thin', [x + .25, .036], [x + .36, .034], .018, 0, .2);
  const n = 16; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, b = (i + 1.18) / n * Math.PI * 2; bar(c, 'thin', [w + Math.cos(a) * R, R + .008 + Math.sin(a) * R], [w + Math.cos(b) * R, R + .008 + Math.sin(b) * R], .022, 0, .03, i); }
  for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3 + .3; bar(c, 'thin', [w - Math.cos(a) * R, R + .008 - Math.sin(a) * R], [w + Math.cos(a) * R, R + .008 + Math.sin(a) * R], .008, 0, .03, i); }
  bar(c, 'thin', [x + .24, .04], [x + .255, .1], .06, 0, .1);
}
