import { rand, clamp, mix, smooth, rgb, css, blend } from './paint.js';

// ── One instant, everywhere ────────────────────────────────────────────
// 14:00 UTC on 11 April 2027. `sun` is the sun's real height in degrees over each place at that moment.
export const TURN = 65, R = TURN / (Math.PI * 2);
export const places = [
  { x: 0, name: 'Brooklyn', time: '10:00 in the morning', sun: 39 },
  { x: 9.4, name: 'Brooklyn', time: '10:00 in the morning', sun: 40, mute: 1 },
  { x: 11.4, name: 'San Juan', time: '10:00 in the morning', sun: 53 },
  { x: 14.2, name: 'São Paulo', time: '11:00 in the morning', sun: 54 },
  { x: 16.5, name: 'Nuuk', time: '1:00 in the afternoon', sun: 32 },
  { x: 18.5, name: 'Praia', time: '1:00 in the afternoon', sun: 81 },
  { x: 20.6, name: 'London', time: '3:00 in the afternoon', sun: 40.5 },
  { x: 23.2, name: 'Lagos', time: '3:00 in the afternoon', sun: 57 },
  { x: 25.9, name: 'Cape Town', time: '4:00 in the afternoon', sun: 28 },
  { x: 28.0, name: 'Nairobi', time: '5:00 in the afternoon', sun: 23 },
  { x: 30.0, name: 'Istanbul', time: '5:00 in the afternoon', sun: 29 },
  { x: 31.9, name: 'Muscat', time: '6:00 in the evening', sun: 5 },
  { x: 34.0, name: 'Samarkand', time: '7:00 in the evening', sun: .5 },
  { x: 36.2, name: 'Chennai', time: '7:30 in the evening', sun: -17.3 },
  { x: 38.1, name: 'Kathmandu', time: '7:45 in the evening', sun: -17.6 },
  { x: 39.9, name: 'Jakarta', time: '9:00 at night', sun: -47 },
  { x: 41.7, name: 'Manila', time: '10:00 at night', sun: -53 },
  { x: 43.6, name: 'Tokyo', time: '11:00 at night', sun: -45 },
  { x: 46.0, name: 'Sydney', time: 'Midnight', sun: -64 },
  { x: 48.3, name: 'Auckland', time: '2:00 at night', sun: -54 },
  { x: 50.3, name: 'Honolulu', time: '4:00 at night', sun: -31 },
  { x: 52.3, name: 'Anchorage', time: '6:00 in the morning', sun: -6.4 },
  { x: 54.8, name: 'Los Angeles', time: '7:00 in the morning', sun: 5.9 },
  { x: 57.3, name: 'Mexico City', time: '8:00 in the morning', sun: 22 },
  { x: 59.6, name: 'Chicago', time: '9:00 in the morning', sun: 29 },
  { x: 62.2, name: 'Brooklyn', time: '10:00 in the morning', sun: 39 },
  { x: TURN, name: 'Brooklyn', time: '10:00 in the morning', sun: 39, mute: 1 },
];
export const wrap = x => ((x % TURN) + TURN) % TURN;
export const sunAt = x => { x = wrap(x); let i = 0; while (i < places.length - 2 && x >= places[i + 1].x) i++; const a = places[i], b = places[i + 1], t = (x - a.x) / (b.x - a.x); return mix(a.sun, b.sun, t * t * (3 - 2 * t)); };
export const placeAt = x => { x = wrap(x); let best = places[0], d = 1e9; for (const p of places) { const e = Math.abs(p.x - x); if (e < d) { d = e; best = p; } } return best; };

const DUSK = [[90, '#cfe5ee', '#fbfaf6'], [38, '#cfe5ee', '#fbfaf6'], [24, '#bddae8', '#fdf3df'], [14, '#a8c9de', '#ffe6b8'], [6, '#94a9d0', '#ffc67c'], [0, '#7a78b4', '#ff9d5e'], [-4, '#544f97', '#ef7359'], [-9, '#33347d', '#b04f80'], [-15, '#20245f', '#54408c'], [-24, '#141a47', '#29306f'], [-90, '#0f1438', '#212a63']];
const DAWN = [[90, '#cfe5ee', '#fbfaf6'], [30, '#cfe5ee', '#fbfaf6'], [20, '#c4dfeb', '#fdf4e4'], [10, '#b4d2e6', '#ffe5c4'], [4, '#9cbbdd', '#ffcfa6'], [-2, '#7d94c9', '#f9b2a4'], [-7, '#5566ad', '#cf8db4'], [-13, '#313c84', '#75629f'], [-22, '#182051', '#333a7c'], [-90, '#0f1438', '#212a63']];
const pick = (T, a, k) => { let i = 0; while (i < T.length - 2 && a < T[i + 1][0]) i++; const u = T[i], v = T[i + 1]; return blend(u[k], v[k], clamp((a - u[0]) / (v[0] - u[0]))); };
const N = 520, skyZ = [], skyH = [];
for (let i = 0; i < N; i++) { const x = i / N * TURN, T = x > 17.5 && x < 46 ? DUSK : DAWN, a = sunAt(x); skyZ.push(pick(T, a, 1)); skyH.push(pick(T, a, 2)); }
const look = (A, x) => { const f = wrap(x) / TURN * N, i = Math.floor(f), a = A[i % N], b = A[(i + 1) % N], t = f - i; return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]; };
export const skyColor = (x, h) => { const t = smooth(h, .1, 3.1), a = look(skyH, x), b = look(skyZ, x); return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]; };
export const luma = c => .2126 * Math.pow(c[0] / 255, 2.2) + .7152 * Math.pow(c[1] / 255, 2.2) + .0722 * Math.pow(c[2] / 255, 2.2);

// Paint seen in that light: warmer as the sun drops, blue once it has gone, paler with distance.
const LIGHT = [[40, [1, 1, 1], .2], [14, [1, .97, .9], .19], [4, [1, .86, .74], .18], [-3, [.82, .62, .66], .24], [-9, [.54, .46, .72], .27], [-16, [.42, .4, .72], .27], [-30, [.36, .37, .68], .28]];
export function lit(color, x, deep = 0) {
  const a = sunAt(x); let i = 0; while (i < LIGHT.length - 2 && a < LIGHT[i + 1][0]) i++;
  const u = LIGHT[i], v = LIGHT[i + 1], t = clamp((a - u[0]) / (v[0] - u[0])), m = u[1].map((q, k) => mix(q, v[1][k], t)), c = rgb(color).map((q, k) => q * m[k]);
  return '#' + blend(c, skyColor(x, 1.1), clamp(mix(u[2], v[2], t) + deep)).map(q => Math.round(clamp(q, 0, 255)).toString(16).padStart(2, '0')).join('');
}

// ── Streets ────────────────────────────────────────────────────────────
export const groups = [];
let G, X, rnd = rand(7);
const spot = (x, layer = 1, deep = 0) => { X = wrap(x); G = { x: X, layer, deep, items: [], w: 0 }; groups.push(G); rnd = rand(Math.round(x * 97) + layer * 13 + 5); };
const put = (c, kind, ax, ay, bx, by, w, raw) => { G.items.push([raw ? c : lit(c, X, G.deep), kind, ax, ay, bx, by, w, G.items.length]); G.w = Math.max(G.w, Math.abs(ax) + w, Math.abs(bx) + w); };
const dark = () => sunAt(X) < -1.5, dim = () => sunAt(X) < 8;
const lamp = ['#ffd888', '#ffc95e', '#ffe6ad'];
// A mass of upright strokes whose tops follow `f` (0–1 across the width).
const mass = (cx, w, f, c, n = Math.max(2, Math.round(w / .17)), base = -.05) => { const cs = [].concat(c); for (let i = 0; i < n; i++) { const t = (i + .5) / n, x = cx + (t - .5) * w; put(cs[i % cs.length], 'wall', x, base, x, f(t) + (rnd() - .5) * .018, w / n * 1.2); } };
const wall = (cx, w, h, c, n) => mass(cx, w, () => h, c, n);
const gable = (cx, w, h, rise, c, n) => mass(cx, w, t => h + rise * (1 - Math.abs(t - .5) * 2), c, n);
const flat = (c, x0, y, x1, w) => put(c, 'wall', x0, y, x1, y, w);
const roof = (cx, w, h, rise, c, th = .055, o = .05) => { put(c, 'limb', cx - w / 2 - o, h - .01, cx + .02, h + rise, th); put(c, 'limb', cx + w / 2 + o, h - .01, cx - .02, h + rise, th); };
const panes = (cx, w, y0, y1, cols, rows, { c = '#7d8ea3', ww = .045, hh = .085, on = .62 } = {}) => { for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const x = cx + ((i + .5) / cols - .5) * w, y = rows > 1 ? mix(y0, y1, j / (rows - 1)) : y0, glow = dark() && rnd() < on || dim() && rnd() < on * .4; put(glow ? lamp[Math.floor(rnd() * 3)] : c, 'block', x, y - hh / 2, x, y + hh / 2, ww, glow); } };
const door = (x, h, c, w = .085) => put(c, 'block', x, -.02, x, h, w);
const tuft = (x, y, r, c, n = 9, w = .07) => { const cs = [].concat(c); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + rnd() * .7; put(cs[i % cs.length], 'hair', x + Math.cos(a) * r * .1, y + Math.sin(a) * r * .1, x + Math.cos(a) * r * (.8 + rnd() * .35), y + Math.sin(a) * r * (.7 + rnd() * .3), w); } };
const tree = (x, h, r, c, trunk = '#6b4a35') => { put(trunk, 'thin', x, -.02, x + .02, h - r * .3, .032); tuft(x, h, r, c, 11, r * .42); tuft(x - r * .5, h - r * .25, r * .6, c, 6, r * .34); tuft(x + r * .55, h - r * .2, r * .6, c, 6, r * .34); };
const palm = (x, h, c = '#3c7a4c', s = .3) => { put('#8a6a4a', 'thin', x, -.02, x + .035, h * .52, .032); put('#8a6a4a', 'thin', x + .032, h * .5, x + .02, h, .027); for (const a of [.12, .62, 1.18, 1.75, 2.3, 2.85, 3.3, -.35]) put(c, 'hair', x + .02, h, x + .02 + Math.cos(a) * s, h + Math.sin(a) * s * .62 - .05, .05); };
const pole = (x, h = 1.18, side = 1) => { put('#3a4152', 'thin', x, -.02, x, h, .017); put('#3a4152', 'thin', x, h - .01, x + .15 * side, h + .02, .013); G.items.push(['lamp', 'lamp', x + .16 * side, h - .005, 0, 0, dark() ? 1 : 0]); };
const wire = (x0, y0, x1, y1, sag = .07, flags) => { G.items.push([flags ? '' : 'wire', 'wire', x0, y0, x1, y1, sag, 0]); G.w = Math.max(G.w, Math.abs(x0), Math.abs(x1)); if (flags) { const n = Math.round(Math.abs(x1 - x0) / .1); for (let i = 1; i < n; i++) { const t = i / n, x = mix(x0, x1, t), y = mix(y0, y1, t) - 4 * sag * t * (1 - t); if (flags === 'bulb') put(lamp[i % 3], 'block', x, y - .012, x, y - .042, .03, dark()); else put(flags[i % flags.length], 'block', x, y, x, y - .07, .05); } } };
const peak = (x, h, w, c, snow) => { const cs = [].concat(c), n = 6; for (const i of [0, 5, 1, 4, 2, 3]) { const t = (i + .5) / n * 2 - 1; put(cs[i % cs.length], 'fan', x + t * .015, h - Math.abs(t) * .02, x + t * w * .98, -.16, w * .52); } if (snow) for (const i of [0, 3, 1, 2]) { const t = (i + .5) / 4 * 2 - 1, k = .24 + rnd() * .12; put(snow, 'fan', x + t * .01, h + .005, x + t * w * k * 1.02, h * (1 - k) + .0, w * k * .62); } };
const mesa = (cx, w, h, c) => { mass(cx, w * .62, t => h + Math.sin(t * 9) * .012, c, Math.round(w * 3.2)); peak(cx - w * .3, h * .8, w * .24, c); peak(cx + w * .3, h * .8, w * .24, c); peak(cx - w * .14, h * .5, w * .2, [c[1], c[0]]); peak(cx + w * .16, h * .46, w * .2, [c[1], c[0]]); };
const shutter = (x, w, h, c, base = 0) => { const n = Math.round(h / .042), d = '#' + blend(c, '#4a5360', .22).map(q => Math.round(q).toString(16).padStart(2, '0')).join(''); for (let i = 0; i < n; i++) put(i % 2 ? c : d, 'thin', x - w / 2, base + (i + .5) * h / n, x + w / 2, base + (i + .5) * h / n, h / n * 1.12); };
const tank = (x, y) => { for (const o of [-.07, 0, .07]) put('#5c4a40', 'thin', x + o, y, x + o * .8, y + .17, .014); gable(x, .2, 0, 0, '#8d6a50', 1); G.items.pop(); for (let i = 0; i < 3; i++) put('#96694c', 'block', x - .07 + i * .07, y + .15, x - .07 + i * .07, y + .33, .078); put('#6d4b3a', 'block', x - .1, y + .345, x + .1, y + .345, .035); put('#6d4b3a', 'block', x - .05, y + .385, x + .05, y + .385, .045); };
const stairs = (x, y0, floors, w = .26) => { for (let i = 0; i < floors; i++) { const y = y0 + i * .27; put('#3d4350', 'thin', x - w / 2, y, x + w / 2, y, .014); put('#3d4350', 'thin', x - w / 2, y + .07, x + w / 2, y + .07, .008); if (i < floors - 1) put('#3d4350', 'thin', x - w * .36 * (i % 2 ? 1 : -1), y, x + w * .36 * (i % 2 ? 1 : -1), y + .27, .012); } };
const umbrella = (x, h, a, b) => { put('#5a4b42', 'thin', x, 0, x, h, .014); for (let i = -2; i <= 2; i++) put(i % 2 ? b : a, 'block', x, h + .07, x + i * .075, h - .02, .062); };
const car = (x, c, w = .62, h = .2, o = {}) => { put(c, 'body', x - w / 2, .08 + h * .42, x + w / 2, .08 + h * .42, h * .86); put(c, 'block', x - w * (o.van ? .47 : .3), .08 + h * 1.02, x + w * (o.van ? .44 : .26), .08 + h * 1.02, h * (o.van ? .95 : .62)); for (const t of o.van ? [-.34, -.12, .1, .32] : [-.14, .1]) put(dark() ? '#ffe6ad' : '#5d7288', 'block', x + t * w - .035, .085 + h * 1.04, x + t * w + .045, .085 + h * 1.04, h * .48, dark()); if (o.stripe) put(o.stripe, 'thin', x - w / 2, .08 + h * .55, x + w / 2, .08 + h * .55, .02); for (const t of [-.3, .3]) tuft(x + t * w, .055, .05, '#22252e', 7, .045); };

function brooklyn(o = 0) {
  spot(-3 + o, 0, .3); for (const [x, w, h] of [[-.7, .3, 1.9], [-.3, .22, 2.3], [.1, .3, 1.7], [.6, .2, 2.05]]) wall(x, w, h, '#a9b9c6', 2);
  spot(3.6 + o, 0, .34); for (const [x, w, h] of [[-.9, .26, 1.8], [-.5, .3, 2.2], [0, .16, 2.75], [.32, .34, 1.9], [.8, .26, 2.3]]) wall(x, w, h, '#a9b9c6', 2);
  spot(7.4 + o, 0, .34); for (const [x, w, h] of [[-.6, .3, 2.1], [-.2, .2, 1.7], [.2, .3, 2.4], [.7, .3, 1.8]]) wall(x, w, h, '#a9b9c6', 2);
  spot(-1.45 + o); wall(0, 1.5, 1.32, ['#8e9299', '#868b93']); shutter(-.3, .6, .78, '#c3c8cd'); shutter(.42, .56, .78, '#c3c8cd');
  spot(1.25 + o); wall(0, 1.35, 1.5, ['#b5694c', '#ad6146', '#bb7053']); panes(0, 1.15, .98, 1.26, 5, 2, { c: '#53606f' }); shutter(-.28, .5, .66, '#b9c0c6'); door(.38, .5, '#2f6f63', .14); stairs(.36, .74, 3); tank(-.2, 1.48);
  spot(2.85 + o); wall(0, 1.15, 1.06, ['#e3ddd0', '#d9d3c6']); panes(.05, .9, .74, .74, 5, 1, { c: '#6b7c8e', hh: .16, ww: .1 }); shutter(0, .74, .46, '#5f8f86');
  spot(4.35 + o); wall(0, 1.25, 1.66, ['#a9573f', '#a04f39', '#b0604a']); panes(0, 1.05, .8, 1.42, 5, 3, { c: '#4d5a69' }); shutter(.2, .58, .6, '#c9ced2'); door(-.4, .48, '#24344f', .13); stairs(-.36, .74, 4);
  spot(5.8 + o); wall(0, 1.1, 1.2, ['#7c838d', '#747b86']); panes(0, .9, .88, .88, 4, 1, { c: '#aebccb', hh: .18, ww: .13 }); shutter(-.1, .8, .62, '#dfb23c'); tank(.3, 1.18);
  spot(7.2 + o); wall(0, 1.3, 1.44, ['#c48363', '#bc7a5a', '#c88b6c']); panes(0, 1.1, .82, 1.22, 5, 2, { c: '#56657a' }); door(-.3, .52, '#7d2f2a', .14); shutter(.3, .5, .58, '#a9b1b8'); stairs(-.3, .74, 3);
  spot(8.65 + o); wall(0, 1.1, 1.0, ['#d8d0c1', '#cec6b7']); shutter(.1, .7, .6, '#8aa0b4'); panes(0, .8, .8, .8, 4, 1, { c: '#6b7c8e', hh: .1, ww: .1 });
  for (const x of [-.55, .62, 2.2, 3.55, 5.1, 6.5]) { spot(x + o, 2); put('#ffc21a', 'block', 0, -.02, 0, .26, .055); }
  spot(3.45 + o, 2); pole(0); spot(8.0 + o, 2); pole(0, 1.18, -1);
  spot(6.05 + o, 2, .06); mass(0, .9, () => .4, ['#4f7ea3', '#4a779b'], 8);
}
brooklyn(); 

// San Juan
spot(10.55); wall(0, .62, 1.12, ['#f2a7a0', '#efa098']); panes(0, .46, .34, .84, 2, 2, { c: '#fff4e6', hh: .22, ww: .1 }); flat('#fff4e6', -.3, .58, .3, .03); flat('#fff4e6', -.32, 1.12, .32, .05);
spot(11.2); wall(0, .6, 1.3, ['#5fb7c4', '#59b0be']); panes(0, .44, .36, .98, 2, 2, { c: '#f7fbf7', hh: .24, ww: .1 }); flat('#f7fbf7', -.3, .68, .3, .03); flat('#f7fbf7', -.32, 1.3, .32, .05);
spot(11.84); wall(0, .62, 1.02, ['#f6cf63', '#f2c958']); door(-.12, .42, '#2d6b5f', .13); panes(.12, .3, .74, .74, 2, 1, { c: '#fff7e3', hh: .2, ww: .09 }); flat('#fff7e3', -.33, 1.02, .33, .05);
spot(12.35, 2); palm(0, 1.26); spot(10.15, 2); palm(0, .98, '#4a8a55', .24);
// São Paulo
spot(13.1, 0, .22); wall(-.2, .4, 2.2, '#b8c3cc', 3); wall(.35, .34, 2.6, '#b8c3cc', 2); wall(1.0, .4, 2.0, '#b8c3cc', 3); wall(1.6, .36, 2.7, '#b8c3cc', 2);
spot(13.4); wall(0, .62, 1.86, ['#d9d6cd', '#cfccc3']); panes(0, .5, .4, 1.68, 4, 7, { c: '#6f8496', hh: .1, ww: .075 });
spot(14.15); wall(0, .56, 2.3, ['#c9b7a4', '#c2b09d']); for (let i = 0; i < 9; i++) flat(i % 2 ? '#f1ece2' : '#7f93a1', -.27, .36 + i * .215, .27, .07);
spot(14.85); wall(0, .6, 1.6, ['#8fa9a0', '#88a299']); panes(0, .48, .42, 1.44, 3, 6, { c: '#eef2ee', hh: .09, ww: .1 });
spot(15.4, 2); tree(0, .8, .24, ['#4c9a58', '#3f8a4c', '#66ab5e']); spot(12.8, 2); tree(0, .66, .2, ['#4c9a58', '#3f8a4c']);
// Nuuk
spot(16.5, 0, .06); peak(-.95, 1.5, .95, ['#9fb3c4', '#b1c2d0'], '#f6f9fb'); peak(.95, 1.62, 1.0, ['#a3b6c6', '#93a8ba'], '#f6f9fb'); peak(.05, 2.0, 1.05, ['#8fa5b8', '#a6b8c7'], '#f8fafc');
spot(15.98); gable(0, .5, .42, .22, ['#c8352b', '#bf3027'], 4); roof(0, .5, .42, .24, '#3c4350'); panes(0, .34, .26, .26, 2, 1, { c: '#fdfaf0', hh: .11, ww: .08 });
spot(16.56); gable(0, .46, .5, .2, ['#2f6fb2', '#2a67a8'], 4); roof(0, .46, .5, .22, '#3c4350'); panes(0, .3, .3, .3, 2, 1, { c: '#fdfaf0', hh: .11, ww: .08 });
spot(17.1); gable(0, .48, .38, .2, ['#e9b43a', '#e2ac31'], 4); roof(0, .48, .38, .22, '#3c4350'); panes(0, .32, .22, .22, 2, 1, { c: '#fdfaf0', hh: .11, ww: .08 });
spot(16.85, 2); tuft(0, .02, .15, '#8f9aa3', 7, .1);
// Praia
spot(18.0); wall(0, .64, .72, ['#f3e2c4', '#eedbb9']); door(-.14, .38, '#3f8fb5', .12); panes(.14, .2, .42, .42, 1, 1, { c: '#3f8fb5', hh: .15, ww: .11 }); flat('#ffffff', -.34, .73, .34, .05);
spot(18.62); wall(0, .54, .96, ['#e8876a', '#e27f62']); door(.1, .38, '#fff3dc', .12); panes(0, .36, .7, .7, 2, 1, { c: '#fff3dc', hh: .16, ww: .09 }); flat('#fff3dc', -.29, .97, .29, .05);
spot(19.18); wall(0, .5, .66, ['#8cc7b5', '#83bfad']); door(-.08, .38, '#d9573d', .12); flat('#ffffff', -.27, .67, .27, .05);
spot(17.66, 2); palm(0, 1.05); spot(19.5, 2); palm(0, 1.3, '#4c8f55');
// London
for (const [x, c, h] of [[20.02, ['#a9634a', '#a15b43'], .92], [20.5, ['#b8785b', '#b07053'], .96], [20.98, ['#9c5a48', '#945240'], .92], [21.46, ['#c79a78', '#bf9270'], .98]]) { spot(x); gable(0, .48, h, .2, c, 4); roof(0, .48, h, .22, '#5b616c', .05, .02); panes(0, .34, .5, .78, 2, 2, { c: '#f4f2ea', hh: .14, ww: .085 }); door(-.1, .32, ['#1f4e79', '#8a1f2c', '#1f5c48', '#2b2b33'][Math.round((x - 20) * 2) % 4], .095); put('#8d5a46', 'block', .16, h + .1, .16, h + .34, .085); put('#c98d62', 'thin', .14, h + .33, .14, h + .4, .022); put('#c98d62', 'thin', .18, h + .33, .18, h + .4, .022); }
spot(21.86, 2); pole(0, 1.05, -1);
// Lagos
spot(22.5); wall(0, .74, .98, ['#f0c257', '#ebbb4d']); panes(0, .56, .66, .66, 3, 1, { c: '#4c6b74', hh: .16, ww: .1 }); flat('#8a4b2d', -.38, .48, .38, .045); door(-.2, .36, '#3a6b58', .12); door(.14, .36, '#7b3f28', .2); flat('#a35a36', -.42, 1.0, .42, .07);
spot(23.35); wall(0, .7, 1.3, ['#7fb3a6', '#76aa9d']); panes(0, .54, .52, 1.06, 3, 3, { c: '#f5efe0', hh: .12, ww: .1 }); for (const y of [.42, .72, .96]) flat('#f5efe0', -.37, y, .37, .028); flat('#8d5638', -.4, 1.32, .4, .06);
spot(24.15); wall(0, .7, .86, ['#e58a63', '#de8159']); panes(0, .5, .58, .58, 3, 1, { c: '#4c6b74', hh: .14, ww: .1 }); door(0, .34, '#2e4a63', .22); flat('#8d5638', -.4, .88, .4, .06);
spot(23.86, 2); umbrella(0, .5, '#e5412c', '#ffffff'); spot(22.02, 2); umbrella(0, .46, '#2c7fb8', '#ffd23f'); spot(24.7, 2); car(0, '#ffc21a', .72, .23, { van: 1, stripe: '#20242e' });
spot(23, 3); wire(-1.0, 1.42, 0, 1.5, .1); wire(0, 1.5, 1.25, 1.4, .12);
// Cape Town
spot(25.95, 0, .06); peak(-1.35, 1.2, .8, ['#7f909f', '#8b9ba9']); mesa(.1, 3.1, 1.66, ['#7c8d9c', '#8a9aa8', '#74869a']);
for (const [x, c, d] of [[25.2, ['#ef6f8e', '#e96586'], '#ffffff'], [25.66, ['#58b7a6', '#50af9e'], '#fff6dc'], [26.12, ['#f7a83c', '#f1a032'], '#ffffff'], [26.58, ['#6f7fd0', '#6776c7'], '#fff6dc']]) { spot(x); wall(0, .47, .7, c, 3); flat('#ffffff', -.24, .71, .24, .045); door(-.09, .36, d, .1); panes(.11, .16, .42, .42, 1, 1, { c: d, hh: .15, ww: .1 }); }
spot(26.98, 2); tree(0, .56, .18, ['#5b8a4b', '#6f9b56']);
// Nairobi
spot(28.2, 0, .2); wall(-.5, .34, 1.7, '#b9b2a8', 2); mass(.05, .3, t => 2.1 + Math.sin(t * 3.14) * .1, '#c2a48b', 2); wall(.55, .4, 1.45, '#b9b2a8', 3);
spot(27.55, 2); put('#6b4a35', 'thin', 0, -.02, .03, .62, .036); put('#6b4a35', 'thin', .02, .5, -.2, .84, .02); put('#6b4a35', 'thin', .03, .55, .24, .86, .02); for (const [x, y, w] of [[-.42, .86, .5], [-.1, .95, .6], [.12, .84, .4]]) { put('#4f7f45', 'hair', x, y, x + w, y + .02, .1); put('#6d9a50', 'hair', x + w * .9, y + .05, x + w * .1, y + .07, .07); }
spot(28.35); wall(0, .54, .54, ['#2f9e6e', '#2a9566'], 4); flat('#c7cdd2', -.34, .57, .34, .05); put(dim() ? '#ffe3a3' : '#1f3d36', 'body', -.17, .34, .17, .34, .17, dim());
spot(28.95); wall(0, .5, .48, ['#3a86c8', '#347ebf'], 4); flat('#c7cdd2', -.31, .51, .31, .05); put(dim() ? '#ffe3a3' : '#1d3550', 'body', -.16, .3, .16, .3, .16, dim());
// Istanbul
spot(30.2, 0, .24); mass(.3, .9, t => .95 + Math.sqrt(Math.max(0, .25 - (t - .5) ** 2)) * .8, '#a7b0b8', 6); put('#a7b0b8', 'thin', -.32, 0, -.32, 1.9, .045); put('#a7b0b8', 'thin', .92, 0, .92, 1.9, .045);
for (const [x, c, h] of [[29.5, ['#d98f6b', '#d28662'], 1.2], [29.94, ['#7fa7b8', '#769eaf'], 1.42], [30.38, ['#e4c27a', '#ddba70'], 1.14], [30.82, ['#b8655a', '#b05d52'], 1.32]]) { spot(x); wall(0, .44, h, c, 3); for (let y = .5; y < h - .12; y += .27) { put('#f6eee0', 'block', -.13, y + .02, .13, y + .02, .17); panes(0, .26, y + .02, y + .02, 2, 1, { c: '#4a5b6d', hh: .12, ww: .06 }); } door(.08, .3, '#5d3626', .09); flat('#8d4a37', -.25, h + .02, .25, .055); }
spot(30.16, 3); wire(-.62, .98, .62, .92, .06, ['#ffffff', '#ef6f8e', '#f7d154', '#6db5d6']);
// Muscat
spot(31.9, 0, .06); peak(-.85, 1.2, .8, ['#b07d60', '#c08d6e']); peak(.9, 1.28, .85, ['#a87558', '#b98668']); peak(0, 1.52, .9, ['#b98566', '#a87356']);
spot(31.35); wall(0, .56, .74, ['#fbf3e4', '#f5ecdb'], 4); for (let i = 0; i < 5; i++) put('#fbf3e4', 'block', -.24 + i * .12, .72, -.24 + i * .12, .82, .06); panes(0, .4, .48, .48, 2, 1, { c: '#7a5138', hh: .18, ww: .08 }); door(0, .3, '#7a5138', .1);
spot(31.95); wall(0, .54, .98, ['#f8ecd8', '#f2e4ce'], 4); panes(0, .4, .46, .76, 3, 2, { c: '#8a6044', hh: .15, ww: .07 }); flat('#fffaf0', -.29, 1.0, .29, .05);
spot(32.5); wall(0, .48, .68, ['#fbf3e4', '#f5ecdb'], 3); door(-.05, .34, '#3f7f8f', .12); flat('#fffaf0', -.26, .7, .26, .05); spot(32.86, 2); palm(0, 1.2, '#4c7f4b'); spot(31.0, 2); palm(0, .95, '#4c7f4b', .24);
// Samarkand
const dome = (cx, w, y, h, c) => { const n = 9; for (let i = 0; i < n; i++) { const t = i / n, s = Math.sqrt(1 - Math.pow(t, 1.9)) * (1 + .16 * Math.sin(t * 3)); put(c[i % c.length], 'block', cx - w / 2 * s, y + t * h, cx + w / 2 * s, y + t * h, h / n * 1.5); } put('#e8b64a', 'thin', cx, y + h * .92, cx, y + h * 1.18, .02); };
const portal = (cx, w, h, c, tile) => { wall(cx, w, h, c, Math.max(3, Math.round(w / .16))); const iw = w * .52, ih = h * .72; for (const s of [-1, 1]) { put(tile, 'thin', cx + s * w * .4, .02, cx + s * w * .4, h * .93, .05); } put(tile, 'thin', cx - w * .42, h * .9, cx + w * .42, h * .9, .05); mass(cx, iw, t => ih * (.72 + .28 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(t - .5) * 2, 1.7)))), ['#23407e', '#2a4b90'], 4, -.02); mass(cx, iw * .5, t => ih * .5 * (.75 + .25 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(t - .5) * 2, 1.7)))), ['#16264f'], 2, -.02); };
spot(34.06, 0, .0); wall(0, .66, .84, ['#dcb585', '#d4ab79'], 4); for (let i = 0; i < 5; i++) put(i % 2 ? '#2596a8' : '#e9cda0', 'block', -.24 + i * .12, .74, -.24 + i * .12, .86, .1); dome(0, .74, .88, .7, ['#2ba3b4', '#2592a6', '#3cb3c0']);
spot(33.42); portal(0, .82, 1.16, ['#e2bb8a', '#d9b07d', '#e6c293'], '#1f7fa8'); for (const s of [-1, 1]) { put('#dcb380', 'block', s * .5, -.03, s * .48, 1.34, .115); for (const y of [.3, .62, .94]) put('#1f7fa8', 'thin', s * .5 - .05, y, s * .5 + .05, y + .02, .035); put('#2ba3b4', 'block', s * .48 - .05, 1.37, s * .48 + .05, 1.37, .06); }
spot(34.72); portal(0, .7, .98, ['#dcb381', '#e4be8e', '#d6ab78'], '#2596a8'); for (const s of [-1, 1]) { put('#d6ab78', 'block', s * .43, -.03, s * .42, 1.14, .1); for (const y of [.26, .54, .82]) put('#2596a8', 'thin', s * .43 - .045, y, s * .43 + .045, y + .02, .032); }
spot(35.22, 2); tree(0, .62, .19, ['#5c8a4d', '#6d9a57']); spot(32.72, 2); tree(0, .56, .17, ['#5c8a4d', '#6d9a57']);
// Chennai
spot(36.95, 0, .0); for (let i = 0; i < 6; i++) put(i % 2 ? '#f3ece2' : '#d2402f', 'body', -.13 + i * .008, .1 + i * .235, .13 - i * .008, .1 + i * .235, .25); put('#f3ece2', 'block', -.13, 1.44, .13, 1.44, .08); put('#ffe6ad', 'block', -.07, 1.54, .07, 1.54, .13, true); put('#d2402f', 'block', -.09, 1.64, .09, 1.64, .06); G.items.push(['lamp', 'lamp', 0, 1.54, 0, 0, 1]);
spot(35.72); wall(0, .5, .92, ['#4fb39b', '#48aa92'], 3); flat('#f6ead2', -.27, .5, .27, .035); flat('#f6ead2', -.28, .94, .28, .05); panes(0, .34, .72, .72, 2, 1, { c: '#2f4f57', hh: .17, ww: .1, on: 1 }); door(-.08, .36, '#a8432e', .13); panes(.13, .1, .28, .28, 1, 1, { c: '#2f4f57', hh: .16, ww: .1, on: 1 });
spot(36.26); wall(0, .54, .46, ['#f0a35e', '#e99a53'], 4); put('#9c4a30', 'limb', -.36, .44, .0, .68, .1); put('#9c4a30', 'limb', .36, .44, .0, .68, .1); gable(0, .56, .44, .2, ['#9c4a30', '#93432b'], 5); for (const q of [-.22, .22]) put('#6b3526', 'thin', q, 0, q, .44, .028); door(0, .34, '#6b3526', .12); panes(0, .4, .26, .26, 2, 1, { c: '#3a2a2a', hh: .13, ww: .07, on: 1 });
spot(36.78); wall(0, .46, 1.12, ['#e77f9c', '#df7793'], 3); flat('#f6ead2', -.25, .56, .25, .03); flat('#f6ead2', -.26, 1.13, .26, .05); panes(0, .32, .34, .86, 2, 2, { c: '#5a3348', hh: .17, ww: .09, on: .8 });
spot(35.42, 2); palm(0, 1.3, '#3f7f55', .3); spot(37.12, 2); put('#ffc21a', 'body', -.2, .33, .15, .33, .11); put('#ffc21a', 'body', -.24, .17, .2, .17, .17); put('#2f8f4e', 'thin', -.24, .115, .22, .115, .045); put('#ffe6ad', 'block', -.06, .285, .1, .285, .09, true); tuft(-.14, .055, .052, '#22252e', 7, .045); tuft(.17, .055, .052, '#22252e', 7, .045);
// Kathmandu
spot(38.2, 0, .0); peak(-1.0, 1.75, 1.0, ['#8f9ccc', '#a3aedb'], '#eef2ff'); peak(1.1, 1.9, 1.05, ['#8592c4', '#9aa6d4'], '#eef2ff'); peak(.1, 2.3, 1.15, ['#98a5d6', '#8390c0'], '#f4f7ff');
for (const [x, c, h, k] of [[37.8, ['#a8553c', '#a04e36'], .5, 2], [38.72, ['#b8694a', '#b06143'], .42, 3]]) { spot(x); wall(0, .46, h, c, 3); door(0, .3, '#5b2d20', .11); panes(0, .4, h - .1, h - .1, 2, 1, { c: '#5b2d20', hh: .12, ww: .08, on: 1 }); for (let i = 0; i < k; i++) { const y = h + i * .27, w = .82 - i * .2; put('#7d3a2b', 'limb', -w / 2, y - .03, .02, y + .11, .075); put('#7d3a2b', 'limb', w / 2, y - .03, -.02, y + .11, .075); if (i < k - 1) wall(0, .3 - i * .06, y + .24, c, 2); } put('#e8b64a', 'thin', 0, h + (k - 1) * .27 + .1, 0, h + (k - 1) * .27 + .24, .022); }
spot(38.26, 3); wire(-.55, 1.2, .55, 1.32, .16, ['#3f7fd0', '#ffffff', '#e0503f', '#4fae6a', '#f4c93f']);
// Jakarta
spot(40.1, 0, .2); wall(-.4, .3, 2.0, '#8b97b5', 2); wall(.1, .26, 2.4, '#8b97b5', 2); wall(.62, .34, 1.8, '#8b97b5', 2); panes(.1, .9, .9, 1.7, 5, 5, { hh: .05, ww: .035, on: .5, c: '#6a7596' });
spot(39.45); wall(0, .6, .58, ['#f0e2c6', '#e9dabd'], 4); put('#b8452f', 'limb', -.4, .54, .02, .86, .1); put('#b8452f', 'limb', .4, .54, -.02, .86, .1); gable(0, .62, .56, .24, '#a83d29', 5); door(-.12, .36, '#3f6b57', .12); panes(.14, .2, .36, .36, 1, 1, { c: '#54606b', hh: .15, ww: .12, on: 1 });
spot(40.28); put('#3c4352', 'thin', -.28, 0, -.28, .56, .018); put('#3c4352', 'thin', .28, 0, .28, .56, .018); for (let i = 0; i < 6; i++) put(i % 2 ? '#ffffff' : '#2f7fc2', 'block', -.3 + i * .12, .62, -.32 + i * .128, .48, .125); put('#ffe0a0', 'body', -.22, .3, .22, .3, .2, true); wall(0, .5, .18, '#7a4a33', 4);
spot(40.72, 2); tree(0, .9, .24, ['#3f7f55', '#4f9060']);
// Manila
spot(41.2); wall(0, .62, .5, ['#e5d9c5', '#ddd0bb'], 4); mass(0, .7, () => .96, ['#9a6a4c', '#926245'], 5, .5); panes(0, .58, .74, .74, 4, 1, { c: '#f4efe2', hh: .22, ww: .11, on: .9 }); put('#8d3f33', 'limb', -.46, .94, .02, 1.2, .08); put('#8d3f33', 'limb', .46, .94, -.02, 1.2, .08); door(0, .36, '#5d3a28', .16);
spot(42.05); wall(0, .6, 1.22, ['#e88fa6', '#e0859d']); panes(0, .46, .46, 1.02, 3, 3, { c: '#604a5a', hh: .13, ww: .09, on: .75 }); door(.1, .34, '#2f5f86', .13);
spot(41.68, 3); wire(-.8, 1.12, .7, 1.2, .14, 'bulb'); spot(42.62, 2); car(0, '#e5412c', .74, .24, { van: 1, stripe: '#ffd23f' }); spot(40.98 + .82, 2); palm(-.12, 1.35);
// Tokyo
for (const [x, w, h, c] of [[43.02, .46, 1.7, '#c5c9d6'], [43.5, .4, 2.15, '#a9afc4'], [43.94, .44, 1.5, '#d4cfd0'], [44.4, .4, 1.92, '#b4b9cc']]) { spot(x); wall(0, w, h, [c, c], 3); panes(.05, w * .6, .55, h - .2, 2, Math.round(h * 3.4), { c: '#59627a', hh: .08, ww: .07, on: .6 }); put(['#ff4f7e', '#46d3e6', '#ffd23f', '#ff7a3c'][Math.round((x - 43) * 2.2) % 4], 'block', -w * .4, .62, -w * .4, .62 + h * .4, .085, true); put('#ffe9b8', 'body', -w * .34, .24, w * .34, .24, .24, true); }
spot(43.7, 3); wire(-.85, 1.24, .9, 1.32, .09); wire(-.85, 1.17, .9, 1.25, .12); wire(-.85, 1.1, .9, 1.18, .1); spot(44.72, 2); pole(0, 1.34, -1); put('#e8f4ff', 'block', -.16, 0, -.16, .34, .15, true);
// Sydney
for (const [x, c] of [[45.3, ['#d9a38d', '#d19a84']], [45.76, ['#a9bfd0', '#a0b6c8']], [46.22, ['#e6d3ac', '#deca a2'.replace(' ', '')]], [46.68, ['#b9c9a8', '#b0c19f']]]) { spot(x); wall(0, .47, 1.12, c, 3); flat('#eef0f2', -.24, .6, .24, .035); for (let i = 0; i < 6; i++) put('#eef0f2', 'thin', -.2 + i * .08, .6, -.2 + i * .08, .74, .012); flat('#eef0f2', -.24, .75, .24, .018); flat('#eef0f2', -.24, .98, .24, .05); panes(0, .34, .84, .84, 2, 1, { c: '#4c5a70', hh: .16, ww: .09, on: .55 }); door(-.1, .36, '#2f4a66', .1); panes(.11, .16, .3, .3, 1, 1, { c: '#4c5a70', hh: .2, ww: .11, on: .7 }); put('#8b6a5a', 'block', .15, 1.1, .15, 1.3, .08); }
spot(47.05, 2); tree(0, .98, .26, ['#6f8f86', '#5f8078', '#86a298'], '#b9ada0');
// Auckland
spot(48.4, 0, .0); peak(-.9, .95, 1.0, ['#4f7c5f', '#5a8769']); peak(.35, 1.4, 1.35, ['#477355', '#54815f']);
for (const [x, c] of [[47.9, ['#f0efe8', '#e7e6de']], [48.6, ['#c9d9df', '#bfd0d7']]]) { spot(x); wall(0, .6, .56, c, 4); gable(0, .62, .54, .24, c, 5); roof(0, .62, .54, .28, '#a3483a', .06, .05); flat('#ffffff', -.36, .5, .36, .03); for (const q of [-.32, -.12, .12, .32]) put('#ffffff', 'thin', q, 0, q, .49, .018); door(0, .36, '#2f5f6b', .11); panes(0, .5, .28, .28, 2, 1, { c: '#56657a', hh: .17, ww: .1, on: .8 }); }
spot(49.12, 2); tree(0, .8, .27, ['#3e6b4c', '#4b7a58']);
// Honolulu
spot(50.4, 0, .0); peak(-.95, 1.35, .9, ['#3f7f62', '#4b8c6d']); peak(1.0, 1.25, .85, ['#377357', '#468568']); peak(.05, 1.75, 1.0, ['#4b8c6d', '#3a785b']);
spot(50.1); wall(0, .86, .84, ['#f3e6cf', '#ebddc5']); for (const y of [.42, .8]) flat('#7fb7b0', -.45, y, .45, .035); panes(0, .72, .24, .62, 4, 2, { c: '#6b8791', hh: .2, ww: .1, on: .35 });
spot(49.55, 2); palm(0, 1.4, '#3f8a5a', .34); spot(50.78, 2); palm(0, 1.16, '#4a9562'); spot(51.08, 2); palm(0, 1.5, '#3f8a5a', .32);
// Anchorage
spot(52.3, 0, .0); peak(-1.05, 1.6, .95, ['#8fa3cc', '#a2b4d8'], '#ffffff'); peak(1.05, 1.75, 1.0, ['#8599c4', '#9aadd2'], '#ffffff'); peak(0, 2.1, 1.1, ['#98abd2', '#8297c2'], '#ffffff');
spot(52.0); gable(0, .62, .44, .28, ['#7a4a35', '#724330'], 5); roof(0, .62, .44, .32, '#eef2f8', .07, .06); panes(-.1, .3, .28, .28, 2, 1, { c: '#ffe0a0', hh: .13, ww: .09, on: 1 }); door(.18, .34, '#2f5f4a', .1);
for (const [x, h] of [[51.55, .95], [52.58, 1.15], [52.86, .85], [53.1, 1.02]]) { spot(x, 2); put('#4a3a30', 'thin', 0, -.02, 0, .2, .03); for (let i = 0; i < 5; i++) { const y = .16 + i * h / 5.6, w = .24 * (1 - i / 5.4); put('#2f5d4c', 'hair', 0, y + .16, -w, y, .085); put('#386a57', 'hair', 0, y + .16, w, y, .085); } }
// Los Angeles
spot(54.7, 0, .1); peak(-1.0, .85, 1.1, ['#a98f7c', '#b39a86']); peak(1.05, .95, 1.15, ['#9f8573', '#ad937e']); peak(.1, 1.12, 1.2, ['#b39a86', '#a48a77']);
spot(54.1); wall(0, .78, .5, ['#f7e3c0', '#f1dab4']); put('#c4573a', 'limb', -.48, .5, .0, .66, .07); put('#c4573a', 'limb', .48, .5, .0, .66, .07); door(-.1, .34, '#3f7f8a', .11); panes(.18, .24, .28, .28, 2, 1, { c: '#6b7f90', hh: .15, ww: .1 });
spot(55.35); wall(0, .8, .46, ['#f2b8a2', '#ecae97']); flat('#ffffff', -.44, .49, .44, .05); door(.16, .34, '#2f4f6b', .11); panes(-.14, .3, .28, .28, 2, 1, { c: '#6b7f90', hh: .15, ww: .11 });
for (const [x, h] of [[53.6, 1.85], [54.68, 2.1], [54.9, 1.7], [56.0, 1.95]]) { spot(x, 2); palm(0, h, '#4f7f4a', .2); } spot(55.9, 2); car(0, '#7fc7c4', .6, .17);
// Mexico City
for (const [x, c, h] of [[56.65, ['#e8447a', '#e13b72'], .94], [57.2, ['#ffc21a', '#f9ba12'], 1.14], [57.76, ['#2f7fc2', '#2977b9'], .9], [58.3, ['#e86a3a', '#e16131'], 1.06]]) { spot(x); wall(0, .54, h, c, 3); flat('#ffffff', -.28, h + .02, .28, .05); flat('#ffffff', -.28, .5, .28, .022); panes(0, .38, .72, .72, 2, 1, { c: '#ffffff', hh: .2, ww: .1 }); door(-.1, .36, '#5a2e22', .12); panes(.13, .18, .28, .28, 1, 1, { c: '#ffffff', hh: .16, ww: .11 }); }
spot(57.45, 3); wire(-.9, 1.24, .95, 1.3, .12, ['#e8447a', '#ffc21a', '#38b5a6', '#7a4fc0', '#e86a3a']); spot(58.72, 2); tree(0, .92, .28, ['#9a7fd6', '#8a6ccc', '#b39be4'], '#5a4a44');
// Chicago
spot(59.5, 0, .3); wall(-.6, .3, 2.1, '#9fb0bf', 2); wall(-.2, .26, 2.75, '#9fb0bf', 2); wall(.25, .34, 2.3, '#9fb0bf', 2); wall(.75, .28, 1.9, '#9fb0bf', 2);
spot(59.2); wall(0, .7, 1.3, ['#b06f55', '#a8674d']); panes(0, .54, .4, 1.1, 3, 3, { c: '#e9e4d8', hh: .14, ww: .1 }); spot(60.35); wall(0, .74, 1.4, ['#c99a78', '#c19270']); panes(0, .56, .4, 1.2, 3, 3, { c: '#5d6d7d', hh: .15, ww: .11 }); tank(.1, 1.4);
spot(59.75, 2, .05); for (const q of [-1.05, -.35, .35, 1.05]) put('#4d5c68', 'thin', q, 0, q, .86, .045); flat('#4d5c68', -1.3, .88, 1.3, .06); for (const q of [-.55, .28]) { put('#d5dbe0', 'body', q - .39, 1.05, q + .39, 1.05, .24); for (let i = 0; i < 4; i++) put('#46566a', 'block', q - .33 + i * .19, 1.08, q - .2 + i * .19, 1.08, .1); put('#c8352b', 'thin', q - .38, .965, q + .38, .965, .022); }
for (const [x, s] of [[36.5, 1], [38.26, -1], [39.1, 1], [40.98, -1], [42.5, -1], [47.45, -1], [49.4, 1], [51.3, -1]]) { spot(x, 2); pole(0, 1.1, s); }
brooklyn(TURN);
for (const g of groups) g.x = wrap(g.x);
// The opening block and the closing block are the same block, so keep only one copy.
const seen = new Set(); for (let i = groups.length - 1; i >= 0; i--) { const k = groups[i].x.toFixed(3) + '/' + groups[i].layer + '/' + groups[i].items.length; if (seen.has(k)) groups.splice(i, 1); else seen.add(k); }
groups.sort((a, b) => a.layer - b.layer || a.x - b.x);

// ── Words on the walls ─────────────────────────────────────────────────
// One sentence, written along the whole street. It has no full stop until the end.
export const lines = [
  { x: 1.3, t: .22, s: 'She started dancing down a street in Brooklyn,' },
  { x: 5.1, t: .22, s: 'one shot, no cuts,' },
  { x: 6.7, t: .22, s: 'and people joined her,' },
  { x: 8.75, t: .24, s: 'and now imagine the street keeps going,' },
  { x: 12.95, t: .27, s: 'past morning in São Paulo,' },
  { x: 22.0, t: .27, s: 'past afternoon in Lagos,' },
  { x: 32.05, t: .27, s: 'past sunset in Samarkand,' },
  { x: 44.8, t: .27, s: 'past midnight in Sydney,' },
  { x: 53.4, t: .27, s: 'past sunrise in Los Angeles,' },
  { x: 56.7, t: .27, s: 'with someone dancing at every corner,' },
  { x: 60.95, t: .27, s: 'until it brings you back to Brooklyn,' },
];
export const cast = 'Danced with her by Leandro Alegria Silva, Janete Aide Silva, Valerie MsVee Ho, Marie Gumdrop Paldrup, Martina Android Heimann, Ebone Simone Johnson, LaShonna Holloway and Pierce Buttons Cady Penny.';
