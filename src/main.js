import { brush, lay, css, clamp, mix, smooth, blend, rand, rgb, trim } from './paint.js';
import { paintDancer, joints } from './rig.js';
import { PHOTO, leadPose, leadJoints, crowdPose, seated, waiting } from './moves.js';
import { HER, person } from './looks.js';
import { TURN, R, groups, lines, cast, places, skyColor, luma, placeAt, sunAt, wrap } from './world.js';

const $ = s => document.querySelector(s), root = document.documentElement;
const walk = $('.walk'), canvas = $('.walk canvas'), g = canvas.getContext('2d', { alpha: false });
const PAPER = [250, 250, 248], BPM = 123, FONT = 'Hideaway Display';
const ui = { title: $('.title'), by: $('.by'), place: $('.place'), name: $('.place b'), time: $('.place span'), dial: $('.dial'), arc: $('.dial .arc'), cue: $('.dial span'), end: $('.end'), top: $('.top') };
const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };

// ── The timeline, in screens of scroll ─────────────────────────────────
const T = { go: .74, walk: 12.4, out: 1.75, hold: .95, into: 1.35 };
T.back = T.go + T.walk; T.ring = T.back + T.out; T.enter = T.ring + T.hold; T.all = T.enter + T.into;
const EASE = .7, travel = u => { const v = clamp((u - T.go) / T.walk); return TURN * (EASE * v + (1 - EASE) * v * v); };
const reach = x => T.go + T.walk * (-EASE + Math.sqrt(EASE * EASE + 4 * (1 - EASE) * clamp(x / TURN))) / (2 * (1 - EASE));

// ── Measurements ───────────────────────────────────────────────────────
let W = 0, V = 0, S = 0, D = 1, cam = {}, photo = null, layer = null, top = 0, dock = 0, quality = 1;
const probe = document.createElement('div'); probe.style.cssText = 'position:fixed;top:0;left:0;width:0;visibility:hidden;pointer-events:none';
const measure = u => { probe.style.height = u; return probe.offsetHeight; };
export function layout() {
  document.body.append(probe); const lv = measure('100lvh') || innerHeight, sv = measure('100svh') || innerHeight; probe.remove();
  W = root.clientWidth; V = lv; S = Math.max(300, sv - dock);
  const tall = W < 760 || W / S < .9;
  D = Math.min(devicePixelRatio || 1, 2, Math.sqrt(4.6e6 / (W * V))) * quality;
  canvas.width = Math.round(W * D); canvas.height = Math.round(V * D); canvas.style.height = V + 'px';
  const k = (tall ? Math.min(.56 * S, W * 1.05) : Math.min(.68 * S, W * .42)) / PHOTO.H;
  const foot = tall ? 74 : 84, H1 = Math.min(tall ? W * .84 : W * .34, tall ? .46 * S : .465 * S, (.8 * S - 60) / 1.6, (S - foot - 72) / 1.77), gy = Math.min(S * (tall ? .8 : .815), S - foot - .17 * H1 - 8);
  cam = {
    tall, k, H0: PHOTO.H * k, x0: tall ? W * .55 : W * .655, y0: S * (tall ? .855 : .9),
    H1, H2: H1 * (tall ? .76 : .84), gx: W * .42, gy,
    HR: Math.min(W * (tall ? .985 : .94), S * (tall ? .78 : .87)) / (2 * (R + 1.75)), cy: S * (tall ? .5 : .52),
  };
  cam.HB = Math.hypot(W, V) * .72 / R; cam.big = tall ? 1.62 : 1.5;
  walk.style.height = Math.round(T.all * S + V) + 'px'; top = walk.getBoundingClientRect().top + scrollY;
  root.style.setProperty('--safe', S + 'px'); root.style.setProperty('--cy', cam.cy + 'px');
  layer = null; for (const G of groups) G.mini = G.wip = null; for (const p of crowd) p.spr = null;
}
const again = () => { layout(); frame(cur < 0 ? want() : cur, prev / 1000, beat); };

// ── Streets, painted a little ahead of her ─────────────────────────────
for (const G of groups) {                       // paint bounds, and lamps kept apart so they can glow
  G.lamps = G.items.filter(i => i[1] === 'lamp'); G.items = G.items.filter(i => i[1] !== 'lamp'); let a = 9, b = -9, c = 9, d = -9;
  for (const [, kind, ax, ay, bx, by, w] of G.items) { const e = kind === 'wire' ? .02 : w * .62, s = kind === 'wire' ? w * 1.1 : 0; a = Math.min(a, ax - e, bx - e); b = Math.max(b, ax + e, bx + e); c = Math.min(c, ay - e - s, by - e - s); d = Math.max(d, ay + e, by + e); }
  G.box = [a, b, Math.max(-.08, c), d]; G.w = Math.max(-a, b);
}
function drawItems(q, G, H, plain, from = 0, to = G.items.length) {
  for (let n = from; n < to; n++) {
    const [col, kind, ax, ay, bx, by, w, v] = G.items[n];
    if (kind === 'wire') { q.strokeStyle = sunAt(G.x) < -2 ? 'rgba(10,12,34,.7)' : 'rgba(44,50,64,.5)'; q.lineWidth = Math.max(.6, .0065 * H); q.beginPath(); q.moveTo(ax * H, -ay * H); q.quadraticCurveTo((ax + bx) / 2 * H, -((ay + by) / 2 - 2 * w) * H, bx * H, -by * H); q.stroke(); }
    else if (plain) { q.strokeStyle = col; q.lineWidth = Math.max(.7, w * H * (kind === 'fan' ? .55 : .95)); q.beginPath(); q.moveTo(ax * H, -ay * H); q.lineTo(bx * H, -by * H + .01); q.stroke(); }
    else lay(q, brush(col, kind, v % 3, 1), ax * H, -ay * H, bx * H, -by * H, w * H);
  }
}
const mini = G => { if (G.mini) return G.mini; const h = Math.min(96, cam.HR * 2.3 * D), [a, b, y0, y1] = G.box, im = sheet((b - a) * h + 4, (y1 - y0) * h + 4), q = im.getContext('2d'); q.translate(2 - a * h, 2 + y1 * h); drawItems(q, G, h, true); im.h = h; return G.mini = im; };
const grain0 = G => G.layer === 0 ? .62 : 1;     // the far layer is softer, as distance is
const fresh = (G, H) => G.img && G.img.h > H * D * grain0(G) * .8;
const show = (im, G, H) => { const k = H / im.h, [a, , , d] = G.box; g.drawImage(im, a * H - 2 * k, -d * H - 2 * k, im.width * k, im.height * k); };
let flush = false;
function prepare(c, now) {                       // spend a few spare milliseconds on what is about to appear
  const t0 = performance.now(), left = () => flush || performance.now() - t0 < 4.5, ahead = c.z > 0 ? 3 : Math.max(1.6, c.view * .9);
  if (c.w >= 1) return;
  const need = []; for (const G of groups) { let d = wrap(G.x) - wrap(c.x); if (d > TURN / 2) d -= TURN; if (d < -TURN / 2) d += TURN; const e = Math.max(0, Math.abs(d) - G.w - c.view); if (e > ahead + 2.5 && (G.img || G.wip)) G.img = G.wip = null; else if (e < ahead && !fresh(G, Math.min(c.H, cam.H1)) && c.H > 46) need.push([d < 0 ? e + .8 : e, G]); }
  need.sort((a, b) => a[0] - b[0]);
  for (const [, G] of need) {
    if (!G.wip) { const h = Math.min(c.H, cam.H1 * 1.04) * D * grain0(G) * 1.04, [a, b, y0, y1] = G.box, im = sheet((b - a) * h + 4, (y1 - y0) * h + 4), q = im.getContext('2d'); q.translate(2 - a * h, 2 + y1 * h); im.h = h; G.wip = { im, q, i: 0 }; }
    const p = G.wip; while (p.i < G.items.length) { if (!left()) return; drawItems(p.q, G, p.im.h, false, p.i, ++p.i); }
    p.im.born = G.img || flush ? -9 : now; G.img = p.im; G.wip = null;
  }
  if (c.z < .3) for (const w of words) { if (!left()) return; const x = near(c, w.x, w.w + ahead); if (x !== null) sprite(w, w.t * c.H * D, inkAt(w.x, w.h + .06)); }
  trim(); for (const G of groups) if (!G.mini) { if (!left()) return; mini(G); }
}

// ── Crowd ──────────────────────────────────────────────────────────────
const rc = rand(2014), crowd = [];
for (let i = 1; i < 100; i++) {                  // evenly round the world, but gathered into corners as she passes
  const slot = i * TURN / 100, who = person(i < 5 ? 15 + i : i - 5, rc); let p = null, d = 9; for (const q of places) if (!q.mute && q.x > 1 && Math.abs(q.x - slot) < d) { d = Math.abs(q.x - slot); p = q; }
  const at = slot < 10.2 ? slot + .2 * Math.sin(slot * 3.1 + .4) : mix(slot, p.x, d < 1.6 ? .46 : 0);
  crowd.push({ slot, at: at + (rc() - .5) * .1, who, size: (who.size || 1) * mix(.92, 1.02, rc()), wait: waiting[Math.floor(rc() * waiting.length)], off: rc() < .3 ? 1 : 0, late: i < 5 });
}

// ── Words along the wall ───────────────────────────────────────────────
let words = [], small = [], edgeFade = 1;
function setWords() {
  const m = document.createElement('canvas').getContext('2d'), U = 100, TR = -.026;
  const run = (str, x, t, weight, out, h) => { m.font = `${weight} ${U}px "${FONT}"`; const gap = m.measureText(' ').width / U + TR, arc = R / (R + h); for (const s of str.split(' ')) { const at = [...s].map((c, i) => m.measureText(s.slice(0, i)).width / U + TR * i), w = m.measureText(s).width / U + TR * s.length; out.push({ s, at, w: w * t, x: x + w * t / 2 * arc, t, h, weight }); x += (w + gap) * t * arc; } };
  words = []; small = []; for (const l of lines) run(l.s, l.x, l.t * 1.1, 600, words, 1.4); run(cast, 2.2, .088, 500, small, -.155);
}
const inkAt = (x, h) => luma(skyColor(x, h)) > .2 ? '#141413' : '#fdfbf4';
function sprite(w, px, color) {                  // the letters are laid with the same dry brush
  if (w.img && w.px >= px * .8 && w.px <= px * 2.2 && w.color === color) return w.img;
  const f = px * 1.1, pad = f * .2, c = sheet(w.w / w.t * f + pad * 2, f * 1.5), q = c.getContext('2d');
  q.font = `${w.weight} ${f}px "${FONT}"`; q.fillStyle = color; q.textBaseline = 'alphabetic'; [...w.s].forEach((ch, i) => q.fillText(ch, pad + w.at[i] * f, f * 1.05));
  if (w.weight === 600) { const r = rand(w.s.length * 31 + Math.round(w.x * 10)); q.globalCompositeOperation = 'destination-out'; q.lineCap = 'round'; for (let i = 0; i < c.width / 9; i++) { const y = r() * c.height, x = r() * c.width; q.strokeStyle = `rgba(0,0,0,${.08 + r() * .26})`; q.lineWidth = .5 + r() * f * .012; q.beginPath(); q.moveTo(x, y); q.lineTo(x + f * (.15 + r() * .7), y + (r() - .5) * f * .02); q.stroke(); } }
  w.img = c; w.px = px; w.color = color; w.f = f; w.pad = pad; return c;
}
const write = (c, w, h, color, edge = 0) => { const x = near(c, w.x, w.w); if (x === null) return; if (edge) { const X = c.cx + (x - c.x - w.w / 2) * c.H, t = smooth(X, edge, edge + 70); if (t <= 0) return; g.globalAlpha = t * edgeFade; } const im = sprite(w, w.t * c.H * D, color), k = w.t * c.H / w.f; g.save(); place(c, x, h); g.drawImage(im, -w.w * c.H / 2 - w.pad * k, -w.f * 1.05 * k, im.width * k, im.height * k); g.restore(); };

// ── Sky ────────────────────────────────────────────────────────────────
const skyC = document.createElement('canvas'), skyG = skyC.getContext('2d'); let skyData = null;
const GN = 512, GR = 32, grain = (() => {   // long, soft, sideways strokes of slightly thicker paint
  const r = rand(5), a = new Float32Array(GN * GR); for (let j = 0; j < GR; j++) for (let n = 0; n < 34; n++) { const x = r() * GN, l = 14 + r() * 46, v = (r() - .5) * .9; for (let i = -l; i <= l; i++) a[j * GN + ((Math.round(x + i) % GN) + GN) % GN] += v * (1 - Math.abs(i) / l); }
  return a;
})();
const HX = 520, zen = new Float32Array(HX * 3), hor = new Float32Array(HX * 3);
for (let i = 0; i < HX; i++) { const x = i / HX * TURN; zen.set(skyColor(x, 9), i * 3); hor.set(skyColor(x, 0), i * 3); }
function paintSky(c) {
  const gw = 60, gh = Math.max(20, Math.round(60 * V / W * .8)); if (skyC.width !== gw || skyC.height !== gh || !skyData) { skyC.width = gw; skyC.height = gh; skyData = skyG.createImageData(gw, gh); }
  const d = skyData.data, pf = c.paper, inner = R - 2 / c.H; let n = 0;
  for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++, n += 4) {
    const dx = (i + .5) / gw * W - c.cx, dy = c.cy - (j + .5) / gh * V, r = Math.sqrt(dx * dx + dy * dy) / c.H; d[n + 3] = 255; if (r < inner - .6 && c.H > 60) { d[n] = d[n + 1] = 250; d[n + 2] = 248; continue; }
    const h = Math.max(0, r - R); let f = (Math.atan2(dx, dy) * R + c.x) / TURN; f -= Math.floor(f); const q = f * HX, a = (q | 0) % HX, b = (a + 1) % HX, u = q - (q | 0); let t = clamp((h - .1) / 3); t = t * t * (3 - 2 * t);
    const gx = f * GN * 2, gi = gx | 0, gu = gx - gi, gy = h * 4.6, gj = gy | 0, gv = gy - gj, r0 = (gj % GR) * GN, r1 = ((gj + 1) % GR) * GN, i0 = gi % GN, i1 = (gi + 1) % GN, s = mix(mix(grain[r0 + i0], grain[r0 + i1], gu), mix(grain[r1 + i0], grain[r1 + i1], gu), gv * gv * (3 - 2 * gv)) * 7;
    for (let k = 0; k < 3; k++) { const v = mix(mix(hor[a * 3 + k], hor[b * 3 + k], u), mix(zen[a * 3 + k], zen[b * 3 + k], u), t) + s; d[n + k] = pf ? mix(v, PAPER[k], pf) : v; }
  }
  skyG.putImageData(skyData, 0, 0); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'medium'; g.drawImage(skyC, 0, 0, W, V);
}
const stars = (() => { const r = rand(77), a = []; for (let i = 0; i < 420; i++) { const x = mix(34.6, 53.2, r()), h = 1.1 + Math.pow(r(), 1.25) * 7.5; a.push({ x, h, s: .8 + Math.pow(r(), 3) * 2.2, p: r() * 6.3, v: clamp((-sunAt(x) - 7) / 9) }); } return a.filter(s => s.v > 0); })();
const hex = c => '#' + rgb(c).map(q => Math.round(clamp(q, 0, 255)).toString(16).padStart(2, '0')).join('');
const clouds = (() => { const r = rand(31), a = []; for (const x of [2.2, 5.9, 10.4, 13.3, 17.1, 19.6, 22.1, 24.6, 27.0, 29.2, 31.0, 32.9, 53.7, 55.7, 57.8, 60.6, 63.4]) { const h = 1.85 + r() * .85, n = 2 + Math.floor(r() * 3), hue = hex(blend(skyColor(x, .3), '#ffffff', sunAt(x) > 12 ? .74 : .28)); for (let i = 0; i < n; i++) a.push({ x: x + (r() - .5) * .5, h: h + i * .07, l: .5 + r() * .7, w: .05 + r() * .06, c: hue, v: i }); } return a; })();
const lampLight = (() => { const c = sheet(128, 128), q = c.getContext('2d'), G = q.createRadialGradient(64, 64, 0, 64, 64, 64); G.addColorStop(0, 'rgba(255,232,176,.82)'); G.addColorStop(.16, 'rgba(255,212,136,.34)'); G.addColorStop(.5, 'rgba(255,204,120,.09)'); G.addColorStop(1, 'rgba(255,200,110,0)'); q.fillStyle = G; q.fillRect(0, 0, 128, 128); return c; })();
function sunDisc(c, x0, h, r, col, al) {
  const x = near(c, x0, 2); if (x === null || al <= 0) return; g.save(); place(c, x, h); g.globalAlpha = al; const q = r * c.H, G = g.createRadialGradient(0, 0, q * .5, 0, 0, q * 3.6), base = hex(col); G.addColorStop(0, css(col, .5)); G.addColorStop(1, css(col, 0)); g.fillStyle = G; g.fillRect(-q * 3.6, -q * 3.6, q * 7.2, q * 7.2);
  for (let i = 0; i < 7; i++) { const y = ((i + .5) / 7 - .5) * 2 * q, l = Math.sqrt(Math.max(0, q * q - y * y)); lay(g, brush(base, 'wall', i % 3), i % 2 ? l : -l, y, i % 2 ? -l : l, y, q * .36); } g.restore();
}

// ── Standing things on the curve of the ground ─────────────────────────
const place = (c, x, h) => { const a = (x - c.x) / R, r = (R + h) * c.H; g.translate(c.cx + Math.sin(a) * r, c.cy - Math.cos(a) * r); g.rotate(a); };
const near = (c, x, pad) => { let d = wrap(x) - wrap(c.x); if (d > TURN / 2) d -= TURN; if (d < -TURN / 2) d += TURN; return Math.abs(d) < c.view + pad ? c.x + d : null; };

// ── The camera ─────────────────────────────────────────────────────────
export function view(u) {
  const x = travel(u), z = smooth(u, T.back - .1, T.ring), w = smooth(u, T.enter, T.all - .1), n = smooth(x, .05, 1.5);
  let H = mix(cam.H0, mix(cam.H1, cam.H2, smooth(x, 1.5, 26)), n); H = Math.exp(mix(Math.log(H), Math.log(cam.HR), z)); H = Math.exp(mix(Math.log(H), Math.log(cam.HB), w * w * (2 - w)));
  const gx = mix(cam.x0, cam.gx, n), gy = mix(cam.y0, cam.gy, n), t0 = mix(gy, cam.cy - R * cam.HR, z);
  const c = { u, x, z, w, H, cx: mix(gx, W / 2, z), cy: mix(t0 + R * H, cam.cy, smooth(z, .5, 1)), paint: clamp((u - .03) / .5), wipe: clamp((u - .46) / .44), paper: 1 - smooth(x, .05, 1.5) };
  const s = (Math.hypot(Math.max(c.cx, W - c.cx), S * .75)) / H; c.view = Math.min(TURN / 2, z > .25 ? TURN / 2 : s * (1 + z)) + .15; return c;
}

// ── One frame ──────────────────────────────────────────────────────────
let count = 0;
function frame(u, now, beat) {
  const c = view(u), H = c.H; count++; g.setTransform(D, 0, 0, D, 0, 0);
  if (c.w >= 1) { g.fillStyle = css(PAPER); g.fillRect(0, 0, W, V); return dress(c); }
  paintSky(c); const far = 1 - c.z;
  if (c.z > 0 || c.x > 30) for (const s of stars) { const x = near(c, s.x, 0); if (x === null) continue; const a = (x - c.x) / R, r = (R + s.h) * H, X = c.cx + Math.sin(a) * r, Y = c.cy - Math.cos(a) * r; if (X < -4 || X > W + 4 || Y < -4 || Y > V) continue; g.fillStyle = `rgba(255,248,226,${s.v * (.5 + .4 * Math.sin(now * 1.4 + s.p))})`; const q = s.s * mix(.7, 1, far); g.beginPath(); g.arc(X, Y, q * .62, 0, 7); g.fill(); }
  sunDisc(c, 33.0, .36, .3, [255, 118, 64], far); sunDisc(c, 55.75, .52, .27, [255, 210, 140], far); sunDisc(c, 17.3, 3.5, 1.15, [255, 206, 92], c.z);
  { const x = near(c, 38.4, 1); if (x !== null) { g.save(); place(c, x, 2.12); g.rotate(Math.PI - .7); const q = .14 * H; g.strokeStyle = '#fff4d6'; g.lineCap = 'round'; for (let i = 0; i < 9; i++) { const a = -1.15 + i * .2875; g.lineWidth = q * .34 * Math.cos(a * 1.25); g.beginPath(); g.arc(0, 0, q, a, a + .32); g.stroke(); } g.restore(); } }
  if (far > .02 && c.paper < 1) { g.globalAlpha = far * (1 - c.paper); for (const s of clouds) { const x = near(c, s.x, 1); if (x === null) continue; g.save(); place(c, x, s.h); lay(g, brush(s.c, 'cloud', s.v % 3), -s.l / 2 * H, 0, s.l / 2 * H, 0, s.w * H); g.restore(); } g.globalAlpha = 1; }

  prepare(c, now);
  const street = (a, b) => { for (const G of groups) { if (G.layer < a || G.layer > b) continue; const x = near(c, G.x, G.w); if (x === null) continue; g.save(); place(c, x, 0); const im = G.img && H * D > (G.mini?.h || 0) ? G.img : null, t = im ? clamp((now - im.born) / .35) : 0; if (t < 1) show(mini(G), G, H); if (im) { g.globalAlpha = t; show(im, G, H); g.globalAlpha = 1; } for (const l of G.lamps) { const X = l[2] * H, Y = -l[3] * H; if (l[6]) { const r = .66 * H; g.drawImage(lampLight, X - r, Y - r, r * 2, r * 2); } g.fillStyle = l[6] ? '#fff6d8' : '#6b7280'; g.beginPath(); g.ellipse(X, Y, .032 * H, .017 * H, 0, 0, 7); g.fill(); } g.restore(); } };
  const said = 1 - smooth(c.z, .02, .3);
  if (c.wipe > 0 || !photo) { street(0, 1); if (said > 0 && !debug.mute) { g.globalAlpha = said; for (const w of words) write(c, w, w.h, inkAt(w.x, w.h + .06)); g.globalAlpha = 1; } street(2, 3); }

  // The ground, and the one unbroken line she leaves on it.
  if (c.paper) { g.fillStyle = css(PAPER, c.paper * .5); g.fillRect(0, 0, W, V); }
  g.fillStyle = css(PAPER); g.beginPath(); g.arc(c.cx, c.cy, R * H, 0, 7); g.fill();
  if (c.x > .02) {
    const lw = Math.max(.052 * H, 2.4), step = 1.3, tip = Math.min(1.1, c.x), from = Math.max(0, c.x - c.view - step);
    const seg = (a, b, kind, v) => { const l = (b - a) / 2 * H; g.save(); place(c, (a + b) / 2, 0); lay(g, brush('#e5210f', kind, v), -l, lw * .3, l, lw * .3, lw); g.restore(); };
    for (let i = Math.floor(from / step); i * step < c.x - tip; i++) seg(i * step, Math.min((i + 1) * step + .04, c.x - tip + .3), 'line', i % 3);
    seg(c.x - tip, c.x + (c.z ? .02 : .14), c.z > .02 ? 'line' : 'tip', 0);
  }
  if (said > 0 && c.x < 12 && c.x > .3) { edgeFade = said * smooth(c.x, .5, 1.5); const edge = ui.place.offsetLeft + (cam.tall ? 118 : 176); for (const w of small) write(c, w, w.h, '#4b4b47', edge); g.globalAlpha = 1; }

  // People. Each one starts when she reaches them; at the end, everyone makes the same move.
  const grow = mix(1, cam.big, c.z), tiny = H * grow < 44, all = clamp(c.z * 1.6), sw = Math.sin(beat * Math.PI);
  if (c.x > 1) for (let i = 0; i < crowd.length; i++) {
    const p = crowd[i]; if (p.late && c.x < 20) continue; const px = mix(p.at, p.slot, c.z), x = near(c, px, 1); if (x === null) continue;
    const d = c.x - px, awake = c.z > 0 ? 1 : smooth(d + .95, 0, .75), by = c.z > 0 ? 0 : Math.exp(-d * d / .16), h = H * p.size * mix(grow, .9, by * far);
    const draw = (q, h) => { let o = crowdPose(p.who.move, beat + p.off * far, awake, all, p.wait); if (p.who.wheels) o = seated(o); q.fillStyle = 'rgba(22,38,79,.13)'; q.beginPath(); q.ellipse(o[0] * h, .014 * h, .2 * h, .018 * h, 0, 0, 7); q.fill(); paintDancer(q, p.who, joints(o), h, { far: tiny, plain: tiny, sway: sw * .4 }); };
    g.save(); place(c, x, .012 * by);
    if (tiny) { const s = Math.ceil(h * D * 1.15); if (!p.spr || p.spr.s < s * .85 || p.spr.s > s * 1.6) { p.spr = sheet(s * 1.7, s * 1.6); p.spr.s = s; p.spr.old = 1; } if (p.spr.old || (count + i) % 4 === 0) { const q = p.spr.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, p.spr.width, p.spr.height); q.translate(p.spr.width / 2, s * 1.42); draw(q, p.spr.s); p.spr.old = 0; } const k = h / p.spr.s; g.drawImage(p.spr, -p.spr.width / 2 * k, -p.spr.s * 1.42 * k, p.spr.width * k, p.spr.height * k); }
    else draw(g, h); g.restore();
  }
  // A breath of air between her and everyone else, until the end, when there is no difference.
  const air = far * smooth(c.x, 1, 3) * .13; if (air > .004) { g.fillStyle = css(skyColor(c.x, 1), air); g.beginPath(); g.rect(0, 0, W, V); g.moveTo(c.cx + R * H, c.cy); g.arc(c.cx, c.cy, R * H, 0, Math.PI * 2, true); g.fill('evenodd'); }

  if (c.wipe < 1 && photo) g.drawImage(c.wipe > 0 ? wiped(c.wipe) : still(), 0, 0, W, V);

  const idle = smooth(c.x, .15, .7) * far, pz = leadPose(c.x); let J;
  if (c.z > 0) { const sp = crowdPose('twostep', beat, 1, 1); for (let i = 0; i < pz.length; i++) pz[i] = mix(pz[i], sp[i], all); J = joints(pz); }
  else { pz[1] -= .012 * sw * sw * idle; pz[2] += 1.8 * sw * idle; pz[5] += 4 * sw * idle; pz[7] -= 4 * sw * idle; J = leadJoints(pz, c.x); }
  const hint = photo ? .13 * smooth(now - born, 1.1, 2.3) : 1, r = Math.max(c.paint, hint);
  if (r > 0) { const h = H * grow; g.save(); place(c, c.x, -.035 * far * smooth(c.x, 0, .6)); if (c.wipe > .5) { g.fillStyle = `rgba(22,38,79,${.17 * smooth(c.wipe, .5, 1)})`; g.beginPath(); g.ellipse(pz[0] * h, .014 * h, .24 * h, .02 * h, 0, 0, 7); g.fill(); } paintDancer(g, HER, J, h, { r, far: tiny, plain: tiny, sway: sw * idle + (c.z > 0 ? 0 : Math.sin(c.x * 2.6) * .8) }); g.restore(); }
  dress(c);
}

// The photograph sits on the page itself: its edges run out into the paper.
function still() {
  if (layer) return layer.base; const c = sheet(canvas.width, canvas.height), q = c.getContext('2d'); q.setTransform(D, 0, 0, D, 0, 0); q.fillStyle = css(PAPER); q.fillRect(0, 0, W, V);
  const k = cam.k, x = cam.x0 - PHOTO.x * k, y = cam.y0 - PHOTO.y * k, w = PHOTO.w * k, h = PHOTO.h * k; q.imageSmoothingQuality = 'high'; q.drawImage(photo, x, y, w, h);
  const fade = (x0, y0, x1, y1, b, a = 0) => { const G = q.createLinearGradient(x0, y0, x1, y1); for (let i = 0; i <= 8; i++) { const t = i / 8; G.addColorStop(mix(a, b, t), css(PAPER, 1 - t * t * (3 - 2 * t))); } q.fillStyle = G; q.fillRect(0, 0, W, V); };
  fade(0, y, 0, y + h, cam.tall ? .36 : .16, .02); fade(0, y + h, 0, y, .15); if (y + h < V) { q.fillStyle = css(PAPER); q.fillRect(0, y + h - 1, W, V); }
  if (!cam.tall) fade(Math.max(0, x), 0, Math.max(0, x) + W, 0, .46, .02); else if (x > 0) fade(x, 0, x + W, 0, .12);
  if (x + w < W * 1.1) fade(Math.min(W, x + w), 0, 0, 0, .16);
  layer = { base: c, wipe: sheet(canvas.width, canvas.height) }; return c;
}
const strokes = Array.from({ length: 9 }, (_, i) => { const r = rand(i * 17 + 3); return { y: (i + .5) / 9 + (r() - .5) * .03, d: r() * .26, tilt: (r() - .5) * .05, v: i % 3 }; });
function wiped(t) {
  const b = still(), c = layer.wipe, q = c.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'copy'; q.drawImage(b, 0, 0); q.globalCompositeOperation = 'destination-out'; q.setTransform(D, 0, 0, D, 0, 0);
  for (const s of strokes) { const e = smooth((t - s.d) / .74), l = W * 1.5 * e; if (e > 0) lay(q, brush('#000000', 'wipe', s.v), -W * .12, s.y * V, -W * .12 + l, (s.y + s.tilt) * V, V / 9 * 1.42); }
  q.globalCompositeOperation = 'source-over'; return c;
}

// ── Words that sit on the page rather than in the picture ──────────────
let shown = '', nightNow = null, still0 = false; const seen = {};
const set = (el, k, v) => { const id = el.className.baseVal ?? el.className; if (seen[id + k] !== v) el.style[k] = seen[id + k] = v; };
function dress(c) {
  if (still0) return;
  set(ui.title, 'transform', `translate3d(${(-c.x * c.H).toFixed(1)}px,0,0)`); set(ui.title, 'visibility', c.x * c.H > W * 1.6 ? 'hidden' : 'visible');
  set(ui.by, 'opacity', (1 - smooth(c.u, .02, .3)).toFixed(3)); set(ui.cue, 'opacity', (1 - smooth(c.x, .05, .8)).toFixed(3));
  const night = c.z < .4 && c.w === 0 && c.x > 5 && luma(skyColor(c.x + (cam.tall ? .3 : .6), 2.4)) < .22; if (night !== nightNow) root.classList.toggle('night', nightNow = night);
  const p = placeAt(c.x + (cam.tall ? .25 : .45)), key = p.name + p.time; if (key !== shown) { shown = key; ui.name.textContent = p.name; ui.time.textContent = p.time; }
  const hud = (1 - smooth(c.z, .02, .2)).toFixed(3); set(ui.place, 'opacity', (hud * smooth(c.x, .5, 1.3)).toFixed(3)); set(ui.dial, 'opacity', hud); set(ui.dial, 'visibility', hud > 0 ? 'visible' : 'hidden'); set(ui.arc, 'strokeDashoffset', (100 - 100 * clamp(c.x / TURN)).toFixed(2));
  const h = (1 - smooth(c.w, .1, .3)).toFixed(3); set(ui.top, 'opacity', h); set(ui.top, 'visibility', h > 0 ? 'visible' : 'hidden'); const e = smooth(c.z, .72, 1); set(ui.end, 'opacity', e.toFixed(3)); set(ui.end, 'visibility', e ? 'visible' : 'hidden');
}

// ── Following her ──────────────────────────────────────────────────────
// Left alone, she covers half her own height on every beat: ten steps to a phrase, on the beat, at 123 a minute.
let auto = null, cur = -1, on = false, slow = 0, prev = 0, forced = null, beat = 0, born = 0;
const want = () => forced ?? clamp((scrollY - top) / S, 0, T.all);
export const following = () => !!auto;
export function follow(yes = !auto) {
  if (yes && !auto) { let u = want(); if (u > T.enter - .2) { u = 0; scrollTo({ top, behavior: 'instant' }); cur = 0; } auto = { u, shift: null }; }
  else if (!yes) auto = null;
  root.classList.toggle('following', !!auto); ui.dial.setAttribute('aria-label', auto ? 'Stop here' : 'Follow her'); 
}
function lead(dt) {
  if (auto.y != null && Math.abs(scrollY - auto.y) > 4) return follow(false);   // someone else moved the page: let go
  let u = auto.u; if (u < T.go) u = Math.min(T.go, u + dt * (u < .5 ? .2 : .3));
  else if (u < T.back) { const x = travel(u); if (auto.shift === null) auto.shift = Math.ceil(beat - 2 * x); u = reach(Math.max(x, Math.min(TURN, (beat - auto.shift) / 2))); if (TURN - travel(u) < .01) u = T.back; }
  else u += dt * (u < T.ring ? .3 : u < T.enter ? .2 : .42);
  if (u >= T.all + .35) { follow(false); return; } auto.u = u; scrollTo({ top: top + u * S, behavior: 'instant' }); auto.y = scrollY; return Math.min(u, T.all);
}
function tick(ms) {
  if (!on) return; requestAnimationFrame(tick); const now = ms / 1000, dt = Math.min(.1, (ms - prev) / 1000 || .016); prev = ms; if (!born) born = now; beat += dt * BPM / 60;
  let u = auto ? lead(dt) ?? want() : want(); if (auto) cur = u; else { cur = cur < 0 || Math.abs(u - cur) > 3 ? u : cur + (u - cur) * (1 - Math.exp(-dt / .085)); if (Math.abs(u - cur) < .0004) cur = u; }
  const t0 = performance.now(); frame(cur, now, beat); debug.log?.push([cur, performance.now() - t0]); slow = mix(slow, dt * 1000, .03); if (slow > 38 && quality > .6 && now - born > 4) { quality *= .84; slow = 16; if (auto) auto.y = null; again(); }
}
export async function rest() {                  // for people who ask for less motion: the whole world, standing still
  still0 = true; root.classList.add('calm'); await Promise.all([document.fonts.load(`600 60px "${FONT}"`), document.fonts.load(`500 60px "${FONT}"`)]); setWords(); flush = true;
  const draw = () => { W = root.clientWidth; V = S = Math.round(Math.min(W * 1.02, 900)); D = Math.min(devicePixelRatio || 1, 2); canvas.width = W * D; canvas.height = V * D; canvas.style.height = V + 'px'; cam = { tall: W < 760, H0: 300, H1: 300, H2: 300, x0: W / 2, y0: V, gx: W / 2, gy: V, HR: Math.min(W, V) * .97 / (2 * (R + 1.75)), cy: V / 2, HB: 100, big: 1.6, k: 1 }; root.style.setProperty('--cy', V / 2 + 'px'); for (const G of groups) G.mini = null; for (const p of crowd) p.spr = null; count = 0; born = -9; frame(T.ring + .01, 0, 1.92); };
  draw(); let w = innerWidth; addEventListener('resize', () => { if (innerWidth !== w) { w = innerWidth; draw(); } }); root.classList.add('ready');
}
export async function start(src) {
  const im = new Image(); im.src = src; await Promise.all([im.decode().catch(() => { }), document.fonts.load(`600 60px "${FONT}"`), document.fonts.load(`500 60px "${FONT}"`)]); if (im.naturalWidth) photo = im;
  setWords(); layout(); frame(want(), 0, 0); root.classList.add('ready');
  let w = innerWidth, h = innerHeight; const touch = matchMedia('(pointer: coarse)').matches;
  addEventListener('resize', () => { if (innerWidth !== w || !touch || Math.abs(innerHeight - h) > 160) { w = innerWidth; h = innerHeight; const u = want(); if (auto) auto.y = null; cur = u; again(); if (u < T.all) scrollTo({ top: top + u * S, behavior: 'instant' }); } });
  for (const e of ['wheel', 'touchstart', 'keydown', 'mousedown']) addEventListener(e, v => { if (auto && !v.target.closest?.('.dial, .play, .player') && !['Tab', 'Shift', 'Enter', ' '].includes(v.key)) follow(false); }, { passive: true });
  const run = v => { if (v && !on) { on = true; prev = performance.now(); requestAnimationFrame(tick); } else if (!v) on = false; }; let seenNow = true;
  new IntersectionObserver(([e]) => { root.classList.toggle('past', !e.isIntersecting); run((seenNow = e.isIntersecting) && !document.hidden); }).observe(walk);
  document.addEventListener('visibilitychange', () => run(seenNow && !document.hidden));
}
export const setDock = px => { if (auto) auto.y = null; const u = want(), was = scrollY - top - T.all * S; dock = px; cur = u; again(); scrollTo({ top: u < T.all ? top + u * S : top + T.all * S + was, behavior: 'instant' }); };
export const timeline = T;
export const debug = { log: null, goto: u => scrollTo({ top: top + u * S, behavior: 'instant' }), force: u => { forced = u; cur = u; flush = true; born = born || -9; }, free: () => { forced = null; flush = false; }, frame, get cam() { return cam; }, get at() { return cur; }, get beat() { return beat; }, get x() { return travel(cur); }, get size() { return { W, V, S, D, quality }; }, get slow() { return slow; } };
