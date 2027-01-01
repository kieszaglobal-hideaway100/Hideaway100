import { brush, dab, mix, clamp } from './paint.js';
// ── A painted person ───────────────────────────────────────────────────
// Joints come in as [x, y, z] in body heights, already turned the way the person faces. What is nearer is painted later.
const at = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2] || 0, b[2] || 0, t)];
// X and Y are where the feet go, in the screen's own pixels.
export function paintDancer(g, look, J, H, D, X, Y, r = 1, sway = 0) {
  let step = 0; const V = look.v || 0, B = look.big || 1, skin = look.skin, parts = look.parts || 9;
  // `r` is how much of the person has been painted so far; strokes land one after another.
  const on = n => { if (r >= 1) return 1; const t = clamp(r * (parts + 1.6) - step); step += n; return t * (2 - t); };
  const bar = (color, kind, a, b, w, over = .004, n = 1, v = V) => {
    const t = on(n); if (t <= 0) return; const W = w * H, ax = a[0] * H, ay = -a[1] * H, bx = mix(a[0], b[0], t) * H, by = -mix(a[1], b[1], t) * H;
    const sx = bx - ax, sy = by - ay; dab(g, brush(color, kind, v % 3, W * D), D, X, Y, ax, ay, bx, by, W, Math.max(over * H, (W * .84 - Math.sqrt(sx * sx + sy * sy)) / 2));
  };
  const zBody = (J.neck[2] + J.waist[2]) / 2, front = J.sl[0] >= J.sr[0];

  const arm = q => {
    const s = J['s' + q], e = J['e' + q], w = J['w' + q], t = J['t' + q], sl = look.sleeves ?? 1, c = look.sleeve || look.top, hand = look.hand || skin, fore = look.fore || skin;
    if (sl < 1) bar(skin, 'bare', at(s, e, .1), e, .05 * B, .006, .5);
    bar(sl > 1.6 ? c : fore, sl > 1.6 ? 'limb' : 'bare', e, w, (sl > 1.6 ? .056 : .046) * B, .008);
    bar(hand, 'hand', at(w, t, -.1), at(w, t, 1.08), .046 * B, .004, .5);
    if (look.thumb) { const ux = t[0] - w[0], uy = t[1] - w[1], k = front === (q === 'r') ? 1 : -1; bar(look.thumb, 'hand', at(w, t, .12), [w[0] + ux * .5 - uy * .6 * k, w[1] + uy * .5 + ux * .6 * k, 0], .021, .002, .1); }
    if (sl > 1 && sl <= 1.6) bar(c, 'limb', e, at(e, w, sl - 1), .058 * B, .01, .3);
    if (sl > 0) bar(c, sl > 1 ? 'limb' : 'block', at(s, e, look.crop ? -.3 : -.1), at(s, e, Math.min(1, sl)), (look.crop ? .082 : .071) * B, .006);
  };
  const leg = q => {
    const h = J['h' + q], k = J['k' + q], a = J['a' + q], b = J['b' + q], cut = look.cut ?? 2, c = look.legs, W = look.wide;
    const back = [a[0] - (b[0] - a[0]) * .16, a[1] - (b[1] - a[1]) * .1 - .02], toe = at(a, b, .98); toe[1] += .012;
    if (cut < 2) bar(skin, 'bare', k, a, .058 * B, .008);
    if (cut < 1) bar(skin, 'limb', h, k, .078 * B, .008);
    if (look.sock) bar(look.sock, 'block', at(k, a, .88), at(k, a, 1.03), .05 * B, 0, .3);
    bar(look.shoe, 'shoe', back, toe, .05 * B, .006, .6);
    if (cut > 1) bar(c, W ? 'limb' : 'sleek', k, at(k, a, Math.min(1, cut - 1) * .93), (W ? .108 : .078) * B, .012);
    if (cut > 0) bar(c, 'limb', at(h, k, -.08), at(h, k, Math.min(1, cut)), (W ? .116 : .102) * B, .01);
    if (look.patch) bar(look.patch, 'block', at(h, k, .8), at(k, a, .16), .072 * B, 0, .3);
    if (look.edge && q === (front ? 'r' : 'l')) { const o = [h[0] - .036, h[1] + .012, 0], n = [k[0] - .03, k[1], 0]; bar(look.edge, 'thin', o, at(o, n, .78), .03, 0, .2); }
  };

  // The trunk: across the hips, across the shoulders, and strokes from one to the other.
  const ux = J.neck[0] - J.hip[0], uy = J.neck[1] - J.hip[1], ul = Math.hypot(ux, uy) || 1, U = [ux / ul, uy / ul], cross = [U[1], -U[0]];
  const span = (a, b, k, min) => { let x = (a[0] - b[0]) / 2 * k, y = (a[1] - b[1]) / 2 * k; const l = Math.hypot(x, y), s = front ? 1 : -1; if (l < min) { const w = 1 - l / min; x += cross[0] * s * min * w; y += cross[1] * s * min * w; } return [x, y]; };
  const hs = span(J.sl, J.sr, .92, .056 * B), hh = span(J.hl, J.hr, 1.52, .052 * B), S = at(J.sl, J.sr, .5), P = J.hip;
  const on2 = (t, k) => { const a = [P[0] + hh[0] * k, P[1] + hh[1] * k], b = [S[0] + hs[0] * k + U[0] * .014, S[1] + hs[1] * k + U[1] * .014]; return at(a, b, t); };
  const wide = (Math.hypot(...hs) + Math.hypot(...hh)) * B, side = s => front ? s : -s;
  const trunk = () => {
    bar(skin, 'bare', at(J.neck, J.head, -.3), at(J.neck, J.head, 1.5), .05 * B, .004, .3);
    if (look.crop) { bar(skin, 'cloth', on2(.02, 0), on2(.6, 0), Math.hypot(...hh) * 1.72, 0, .5); for (const k of [-.56, .56, 0]) bar(look.top, 'cloth', on2(.5, k), on2(.97, k), wide * .46, 0, .3); }
    else for (const k of [-.6, .6, 0]) bar(look.top, 'cloth', on2(-.08, k), on2(.98, k), wide * .47, .002, .35, V + (k ? k > 0 ? 1 : 2 : 0));
    if (look.stripe) for (const t of [.2, .4, .6, .8]) bar(look.stripe, 'thin', on2(t, -.96), on2(t, .96), .019, 0, .1);
    if (look.band) bar(look.band, 'block', on2(.02, -1.02), on2(.02, 1.02), .046 * B, .003, .4);
    if (look.braces) for (const s of [-1, 1]) bar(look.braces, 'thin', on2(.03, s * .6), on2(.99, front ? s * .56 : -s * .5), .021, .003, .3);
    if (look.sash) bar(look.sash, 'thin', J.sl, [P[0] - hh[0], P[1] - hh[1]], .034, .01, .3);
  };
  // Cloth hangs from the knee. A knee that comes up carries its side of the skirt with it.
  const skirt = () => {
    const k = look.skirt - 1, sx = sway * .05, ends = [[J.kl, J.al], [J.kr, J.ar]].map(([n, a]) => [n[0] + clamp((a[0] - n[0]) * k, -.07, .07), Math.max(.045, n[1] - .255 * k), n]).sort((a, b) => a[0] - b[0]), [l, q] = ends, u = clamp((q[0] - l[0]) / .12), m = (l[1] + q[1]) / 2;
    const xa = Math.min(l[0] - .064, P[0] - .13) - sx, xb = Math.max(q[0] + .064, P[0] + .13) - sx, ya = mix(m, l[1], u), yb = mix(m, q[1], u), ink = i => i % 2 ? look.skirt2 || look.legs : look.legs;
    for (const [e, out, x, y] of [[l, -1, xa, ya], [q, 1, xb, yb]]) { const up = clamp((e[2][1] - .34) / .1) * u; if (up > 0) for (const f of [.95, .5]) bar(ink(f > .9 ? 0 : 1), 'hem', on2(.14, out * .7), [mix(x, e[2][0] + out * .035, f * up), mix(y, e[2][1] + .01, f * up)], .105, 0, .1, f > .9 ? 1 : 3); }
    for (const i of [0, 4, 1, 3, 2]) { const t = i / 4; bar(ink(i), 'hem', on2(.14, (t - .5) * 1.5), [mix(xa, xb, t), mix(ya, yb, t) - .015 + Math.abs(t - .5) * .07], (xb - xa) * .27, 0, .25, i); }
    if (look.belt) bar(look.belt, 'block', on2(.12, -.95), on2(.12, .95), .034, 0, .1);
  };

  // The head, which can face anywhere.
  const C = at(J.head, J.top, .5), vx = J.top[0] - J.head[0], vy = J.top[1] - J.head[1], vl = Math.hypot(vx, vy) || 1, hu = vl > .03 ? [vx / vl, vy / vl] : U, hx = [hu[1], -hu[0]], f = J.face, fs = f[0] * hx[0] + f[1] * hx[1], fz = f[2];
  const K = look.headSize || 1.08, q = (x, y) => [C[0] + (hx[0] * x + hu[0] * y) * K, C[1] + (hx[1] * x + hu[1] * y) * K], dot = (color, kind, x0, y0, x1, y1, w, n = .2, v = 0) => bar(color, kind, q(x0, y0), q(x1, y1), w * K, 0, n, v), style = look.style || 'crop', hair = look.hair;
  const fall = () => { if (style === 'long') for (let i = 0; i < 4; i++) dot(hair, 'hair', -.05 + i * .033 - fs * .02, .045, -.058 + i * .038 - fs * .04 - sway * .05, -.17, .05, .15, i); if (style === 'braids') for (let i = 0; i < 6; i++) dot(hair, 'thin', -.055 + i * .022 - fs * .02, .04, -.075 + i * .03 - fs * .04 - sway * .06, -.19, .021, .1, i); };
  const wrap = () => { if (style === 'scarf') { bar(hair, 'mop', at(J.neck, J.head, -.6), q(0, -.02), .14, .01, .4); } };
  const head = () => {
    const mass = (w, l = 1, y = 0) => dot(hair, 'mop', -fs * .02, .058 * l + y, -fs * .026, -.04 * l + y, w, .3, 1), faceOn = () => dot(skin, 'dab', fs * .013, .05, fs * .018 + 0, -.055, .09, .4), behind = fz < .12;
    const big = { afro: [.15, 1.25, .012], scarf: [.122, 1.25, -.006], curls: [.12, 1.1, .01], long: [.108, 1.06, .004], braids: [.106, 1.04, .004], bob: [.116, 1.12, -.004], bald: null }[style];
    const m = () => { if (style !== 'bald') mass(...(big || [.1, 1, .004])); };
    if (behind) { faceOn(); m(); } else { m(); faceOn(); }
    const open = clamp((fz + .35) / .5), k = -fs * .006;
    if (style === 'curls') {
      const d = clamp(fs * 1.9, -1, 1), a = Math.abs(d), e = d < 0 ? -1 : 1;
      const FR = [[-.078, -.005, -.012, .088, .05], [.078, -.005, .012, .09, .05], [-.088, -.04, -.05, .05, .044], [.088, -.04, .05, .05, .044], [-.056, .05, .056, .078, .058], [-.04, .088, .05, .104, .044], [-.06, .03, .058, .04, .04]];
      const SD = [[-.09, .035, .06, .1, .054], [-.1, -.004, .085, .078, .06], [-.088, -.06, -.02, .03, .044], [.0, .06, .122, .05, .042], [-.085, .066, .09, .118, .05], [-.03, .1, .112, .09, .044], [-.106, -.03, .04, .046, .054]];
      FR.forEach((F, i) => { const T = SD[i], x = (n, n2) => mix(F[n], T[n], a) * e - sway * (n2 ? .05 : .02); dot(hair, 'hair', x(0), mix(F[1], T[1], a), x(2, 1), mix(F[3], T[3], a), mix(F[4], T[4], a), .12, i); });
    } else if (style === 'afro') for (let i = 0; i < 9; i++) { const t = (-24 + i * 28.5) * Math.PI / 180, w = behind ? 1 : .96; dot(hair, 'hair', Math.cos(t) * .03 - fs * .014, Math.sin(t) * .03 + .03, Math.cos(t) * .1 * w - fs * .016, Math.sin(t) * .092 + .03, .05, .1, i); }
    else if (style === 'cap') { dot(hair, 'mop', -.052 + k, .044, .052 + k, .046, .058, .2); if (open > .2) dot(hair, 'thin', fs * .03 - .03 * (1 - Math.abs(fs)), .028, fs * .1 + .03 * (1 - Math.abs(fs)), .022, .022, .1); }
    else if (style === 'hat') { dot(hair, 'mop', -.046 + k, .07, .046 + k, .072, .056, .2); dot(hair, 'thin', -.1, .043, .1, .047, .026, .2); }
    else if (style === 'scarf') { if (open > .3) { dot(hair, 'hair', -.05, .046, .05, .054, .036, .2); } }
    else if (style !== 'bald') {
      if (open > .2) dot(hair, 'hair', -.05 + k, .038, .05 + k, .046, .044, .2);
      if (style === 'bun') dot(hair, 'mop', -fs * .05 - .02, .082, -fs * .05 + .026, .088, .05, .2, 2);
      if (style === 'bob' && open > .2) { dot(hair, 'hair', -.047 - fs * .012, .05, -.053 - fs * .014, -.05, .03, .1, 1); dot(hair, 'hair', .047 - fs * .012, .05, .053 - fs * .014, -.05, .03, .1, 2); }
    }
    if (look.beard && fz > 0) dot(look.beard, 'hair', fs * .02 - .03, -.05, fs * .02 + .03, -.048, .034, .1);
  };

  // Put it together from the back.
  const arms = ['l', 'r'].map(s => [s, (J['e' + s][2] + J['w' + s][2] * 1.4) / 2.4 - zBody]).sort((a, b) => a[1] - b[1]), legs = ['l', 'r'].map(s => [s, J['k' + s][2] * .6 + J['a' + s][2] * .4]).sort((a, b) => a[1] - b[1]);
  const up = s => J['k' + s][2] - P[2] > .1 && J['k' + s][1] > P[1] - .1;
  for (const [s, z] of arms) if (z < -.035) arm(s);
  if (fz > -.15) fall();
  if (look.wheels) { chairBack(look, J, bar); trunk(); chairFront(look, J, bar); }
  else { for (const [s] of legs) if (!up(s) || look.skirt) leg(s); if (look.skirt && look.crop) skirt(); trunk(); if (look.skirt && !look.crop) skirt(); for (const [s] of legs) if (up(s) && !look.skirt) leg(s); }
  if (fz <= -.15) { wrap(); head(); fall(); } else { wrap(); head(); }
  for (const [s, z] of arms) if (z >= -.035) arm(s);
  return step;
}

function chairBack(look, J, bar) { const [x, y] = J.hip, c = look.chair; bar(c, 'thin', [x - .1, y - .05], [x - .135, y + .2], .024, 0, .3); bar(c, 'thin', [x - .168, y + .19], [x - .11, y + .195], .02, 0, .2); }
function chairFront(look, J, bar) {
  const [x, y] = J.hip, c = look.chair, w = x - .035, R = .178;
  bar(look.legs, 'limb', [x - .02, y - .005], [x + .235, y + .005], .094, .01, .3); bar(look.legs, 'sleek', [x + .225, y + .02], [x + .275, .1], .076, .012, .3); bar(look.shoe, 'shoe', [x + .235, .075], [x + .37, .07], .05, .004, .3);
  bar(c, 'thin', [x - .13, y - .066], [x + .2, y - .062], .026, 0, .3); bar(c, 'thin', [x + .19, y - .06], [x + .29, .045], .02, 0, .2); bar(c, 'thin', [x + .25, .036], [x + .36, .034], .018, 0, .2);
  const n = 16; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, b = (i + 1.18) / n * Math.PI * 2; bar(c, 'thin', [w + Math.cos(a) * R, R + .008 + Math.sin(a) * R], [w + Math.cos(b) * R, R + .008 + Math.sin(b) * R], .022, 0, .03, i); }
  for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3 + .3; bar(c, 'thin', [w - Math.cos(a) * R, R + .008 - Math.sin(a) * R], [w + Math.cos(a) * R, R + .008 + Math.sin(a) * R], .008, 0, .03, i); }
}
