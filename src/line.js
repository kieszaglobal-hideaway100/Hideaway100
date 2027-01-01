import { clamp, mix, smooth, rand, lineTile } from './paint.js';
import { paintDancer } from './figure.js';
import { her, castOf, lean, meld } from './people.js';
import { newJoints, pose, sample, stride, strideX, reach, mirror, joints } from './moves.js';
import { add, setBeat, BPS, beatAt } from './stage.js';
import { person } from './row.js';
import { HOURS } from './cities.js';
// ── One line round the world ───────────────────────────────────────────
// She is painted in the pose of the opening photograph, friends join her in Brooklyn, and the camera follows her: one red line, a hundred people,
// every one of them at their own hour of the same moment. West from Brooklyn, through sunrise, the night, sunset and home. It never cuts and never ends.

// Her pose in the photograph, read off the 1280×720 still, in body heights from where her feet are.
const at = (x, y, z = 0) => [(x - 645) / 515, (646 - y) / 515, z];
const STILL = { hip: at(643, 380), waist: at(655, 318), neck: at(678, 256), head: at(700, 273), top: at(734, 206), face: [.5, -.6, .62], sr: at(646, 240, -.02), er: at(575, 212), wr: at(503, 182), tr: at(486, 144), sl: at(702, 282, .03), el: at(740, 320, .1), wl: at(746, 272, .07), tl: at(752, 240, .06), hr: at(620, 384, -.01), hl: at(668, 384, .01), kr: at(651, 519, .04), kl: at(687, 503, .09), ar: at(570, 590, -.06), al: at(703, 597, .02), br: at(566, 645, -.03), bl: at(741, 638, .05) };
const T = { line: .9, paint: .45, painted: 1.8, alive: 1.95 }, F = 57;   // seconds from when the picture first comes into view

// ── Her way round ──────────────────────────────────────────────────────
// In fours: three times eight beats across the ground, then eight with everybody.
export const SIZE = 1.06; const K = reach.length, LOOP = reach.reduce((a, b) => a + b, 0), cum = n => Math.floor(n / K) * LOOP + reach.slice(0, n % K).reduce((a, b) => a + b, 0), gone = s => s < 2 ? 0 : (s - 2) - Math.floor(s / 4), all = s => s < 2 || s % 4 === 3;
export const way = b => { const s = Math.floor(b / 8); return all(s) ? cum(gone(s)) : cum(gone(s)) + strideX(gone(s) % K, b - s * 8); };
// The camera half follows her and half keeps an even pace, so the line is always moving.
const PACE = LOOP / 64, LATE = Array.from({ length: 256 }, (_, i) => way(80 + i / 4) - PACE * (64 + i / 4)).reduce((a, b) => a + b, 0) / 256, even = b => b < 16 ? 0 : PACE * (b - 16) + LATE * smooth(b, 16, 30);
const KER = Array.from({ length: 41 }, (_, i) => Math.exp(-(((i - 20) * .5 / 3) ** 2) / 2)), SUM = KER.reduce((a, b) => a + b, 0);
export const follow = b => KER.reduce((a, k, i) => { const t = b + (i - 20) * .5; return a + k * (way(t) * .52 + even(t) * .48); }, 0) / SUM;
const P = pose(), Q = pose(), J = newJoints(), M = newJoints(), mem = {};
function moment(s, u, out) { if (all(s)) { sample(0, u, out); out[F] -= cum(gone(s)); } else { mirror(stride(gone(s) % K, u, out)); out[F] -= cum(gone(s)); } return out; }
export function lead(b) {
  const s = Math.floor(b / 8), u = b - s * 8, o = way(b); let a = null, c = null, w = 0; if (u < .5 && s > 1) { a = moment(s - 1, u + 8, P); c = moment(s, u, Q); w = smooth(.5 + u); } else if (u > 7.5) { a = moment(s, u, P); c = moment(s + 1, u - 8, Q); w = smooth(u - 7.5); }
  if (!a) { mem.spin = null; moment(s, u, P); P[F] += o; return joints(P, 0, J); } a[F] += o; c[F] += o; return meld(a, c, w, 0, mem, J);
}

// ── The sky at every hour ──────────────────────────────────────────────
// Hours run on past midnight: 31 is seven the next morning. Each has a colour overhead and one low down, by the line.
const PAPER = [250, 250, 248], SKY = [[7, '#fdeee4', '#fac3a4'], [7.7, '#fbf4ee', '#fde3d2'], [8.6, '#fafaf8', '#fafaf8'], [16, '#fafaf8', '#fafaf8'], [17, '#fbf7ec', '#fdeccb'], [18, '#fbe6c4', '#ffc983'], [18.5, '#f0bda6', '#ff9a66'], [18.8, '#b58ab6', '#f2786f'], [19.1, '#7f74bf', '#d06f9d'], [20, '#3c479f', '#6f66ba'], [21, '#1d2769', '#3a4595'], [22.6, '#0f1548', '#1d2663'], [27.6, '#0f1548', '#1f2866'], [29, '#2a3279', '#6a5da0'], [30, '#8d80bd', '#eb9c98'], [31, '#fdeee4', '#fac3a4']].map(([h, a, b]) => [h, ...[a, b].map(c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)))]);
const luma = c => .2126 * (c[0] / 255) ** 2.2 + .7152 * (c[1] / 255) ** 2.2 + .0722 * (c[2] / 255) ** 2.2;
const sky = (h, low) => { if (h < 7) h += 24; let i = 0; while (i < SKY.length - 2 && h >= SKY[i + 1][0]) i++; const a = SKY[i], b = SKY[i + 1], t = clamp((h - a[0]) / (b[0] - a[0])), u = a[low ? 2 : 1], v = b[low ? 2 : 1]; return [mix(u[0], v[0], t), mix(u[1], v[1], t), mix(u[2], v[2], t)]; };

// ── Who stands where ───────────────────────────────────────────────────
// Distances are in body heights, with Brooklyn at nought. Busy hours stand two deep.
function lay_out() {
  const people = [], marks = [], keys = []; let x = 0;
  for (const [hour, n, sup, part, cities] of HOURS) {
    const k = cities.length, deep = k > 7 && hour > 11, x0 = x += .17, here = cities.includes('Brooklyn') ? cities.indexOf('Brooklyn') : k >> 1;   // the hour stands among its own people
    cities.forEach((city, i) => { if (i === here) { marks.push({ x: x + .31, n, sup, part, hour }); x += .62; } const own = city === 'Brooklyn' ? 2.3 : deep ? .335 : .58; people.push({ x: x + own / 2, city, hour, back: deep && i % 2 === 1 }); x += own; }); keys.push([x0, hour], [x, hour]); x += .17;
  }
  const end = x, TL = x + 5.1, home = people.find(p => p.city === 'Brooklyn').x; for (const [dx, back] of [[-.47], [.48], [-.74, 1], [.76, 1], [-1.0], [1.02]]) people.push({ x: home + dx, hour: 9, back: !!back, friend: 1 }); keys.unshift([end - .1 - TL, -3]);   // from nine at night, on through midnight, to seven the next morning
  for (const o of [people, marks]) for (const p of o) p.x -= home; for (const k of keys) k[0] -= home;
  const first = keys[0][0], hourAt = x => { x = first + (((x - first) % TL) + TL) % TL; let i = 0; while (i < keys.length - 2 && x >= keys[i + 1][0]) i++; const a = keys[i], b = keys[i + 1]; return mix(a[1], b[1], clamp((x - a[0]) / Math.max(.001, b[0] - a[0]))); };
  const N = 900, tint = [0, 1].map(low => Array.from({ length: N }, (_, i) => { const t = [0, 0, 0]; for (let k = -5; k <= 5; k++) sky(hourAt(first + i / N * TL + k * .2), low).forEach((v, q) => t[q] += v / 11); return t; })), tone = (x, low) => { const t = (((x - first) % TL) + TL) % TL / TL * N, i = t | 0, a = tint[low][i % N], b = tint[low][(i + 1) % N], u = t - i; return [mix(a[0], b[0], u), mix(a[1], b[1], u), mix(a[2], b[2], u)]; };
  return { people: people.filter(p => p.city !== 'Brooklyn'), marks, TL, hourAt, tone, night: [end - home, TL - home], home: { x: 0, city: 'Brooklyn', hour: 9 } };
}

const MOON = H => H * .15; let lune = null;
const moon = q => {                               // one curved pull of a brush, as wide as the moon is thick
  const w = Math.ceil(q * 6), r = rand(9), n = 14; if (lune?.width === w) return lune; lune = Object.assign(document.createElement('canvas'), { width: w, height: w }); const g = lune.getContext('2d'); g.translate(w / 2, w / 2); g.scale(2, 2); g.lineCap = 'round'; g.lineWidth = Math.max(.8, q * .5 / n * 1.7);
  for (let i = 0; i <= n; i++) { const v = i / n, a = -1.42 + r() * .3, b = 1.4 - r() * .42; g.strokeStyle = `rgb(255,${240 + r() * 12 | 0},${202 + r() * 34 | 0})`; g.beginPath(); for (let k = 0; k <= 26; k++) { const u = mix(a, b, k / 26), R = q * (1 - v * .5 * Math.cos(u)); g.lineTo(Math.cos(u) * R, Math.sin(u) * R); } g.stroke(); } return lune;
};

export function line(box, calm) {
  const $ = s => box.querySelector(s), c = $('.people'), g = c.getContext('2d'), air = $('.sky'), ag = air.getContext('2d'), AW = 44, AH = 18, img = ag.createImageData(AW, AH), tone = []; air.width = AW; air.height = AH;
  const L = lay_out(), cast = castOf(L.people.length, 2027, i => L.people[i].hour >= 19.5), pals = castOf(24, 2014), el = (tag, cls, into, html) => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; $(into).append(e); return e; }; let pal = 0; L.people.forEach((p, i) => p.who = p.friend ? { ...pals[[0, 1, 3, 5, 2, 4][pal++]], yaw: 0 } : cast[i]);
  const labels = [...[...L.people.filter(p => p.city), L.home].map(p => ({ x: p.x, side: p === L.home ? 0 : null, e: el('span', p.back ? 'far' : '', '.names', p.city) })), ...L.marks.map(m => ({ x: m.x, e: el('span', 'part', '.names', m.part) })), ...L.marks.map(m => ({ x: m.x, big: 1, e: el('b', '', '.marks', `${m.n}<sup>${m.sup}</sup>`) }))];
  const r = rand(77), stars = Array.from({ length: 54 }, () => ({ x: mix(L.night[0] - 3.4, L.night[1] - .6, r()), y: Math.pow(r(), 1.3), s: .7 + r() ** 3 * 1.5, p: r() * 6 }));
  let W, V, D, cam, go = false, born = 0, slide = 0, fling = 0, drag = null, order = [], lastMs = 0;
  const near = v => ((v + L.TL / 2) % L.TL + L.TL) % L.TL - L.TL / 2, halt = { e: $('.halt'), lit: false }, grain = $('.grain');

  const fit = () => {
    W = box.clientWidth; V = box.clientHeight; D = Math.min(devicePixelRatio || 1, 2, Math.sqrt(4.4e6 / (W * V))); c.width = W * D; c.height = V * D;
    const low = V < 430 && W > V, H = Math.min(V * (low ? .54 : .47), W * (low ? .27 : .62)); cam = { H, x: W * (W < V ? .57 : .55), y: V - (low ? 62 : W < 760 ? 74 : 86) }; for (const [k, v] of [['--y', cam.y], ['--n', H * .6], ['--f', Math.min(W < 760 ? 15 : 16, H * .069)]]) box.style.setProperty(k, v + 'px'); for (const l of labels) l.on = null;
    order = L.people.filter(p => { const X = cam.x + p.x * H; return X > -H * .5 && X < W + H * .5; }).sort((a, b) => Math.abs(a.x) - Math.abs(b.x)); L.people.forEach(p => p.come = 0); order.forEach((p, i) => p.come = p.friend ? 11.5 + i * .34 : 14.2 + i * .1);
  };
  const aside = (p, hx, dt, on) => { const u = near(p.x - hx), want = u < -.1 ? -1 : u > .1 ? 1 : p.side ?? 0; p.side = p.side == null ? want : p.side + (want - p.side) * (1 - Math.exp(-dt * 3.4)); return p.side * .39 * Math.exp(-Math.abs(u) / 2.6) * on; };

  const paint = (t, beat, dt) => {
    if (!drag?.on && fling) { slide += fling * dt; fling *= Math.exp(-dt * 2.4); if (Math.abs(fling) < .02) fling = 0; }
    const alive = t >= T.alive, e = smooth(beat, 11.5, 14.6), H = cam.H * mix(1.2, 1, e), sx = cam.x, y = cam.y, cx = slide - follow(beat) * SIZE * e, hx = slide - way(beat) * SIZE;

    // Sky: a handful of colours, stretched over the whole picture. It starts as the paper of the page.
    const up = smooth(beat, 13, 22);
    for (let j = 0, n = 0; j < AH; j++) { const v = smooth(j / (AH - 1) * V / y, .08, 1); for (let i = 0; i < AW; i++, n += 4) { if (!j) { const x = cx + (i / (AW - 1) * W - sx) / H; tone[i] = [0, 1].map(k => L.tone(x, k).map((q, m) => mix(PAPER[m], q, up))); } const [a, b] = tone[i]; img.data[n] = mix(a[0], b[0], v); img.data[n + 1] = mix(a[1], b[1], v); img.data[n + 2] = mix(a[2], b[2], v); img.data[n + 3] = 255; } } ag.putImageData(img, 0, 0);
    { const q = Math.round(clamp(Math.max(...tone.map(t => 248 - Math.min(t[0][2], t[1][2]))) / 50) * 20) / 20; if (q !== grain.o) grain.style.opacity = grain.o = q; }   // the grain comes with the colour, so the picture starts as bare page
    { const now = luma(tone[AW - 2][0]), is = now < (halt.lit ? .2 : .17); if (is !== halt.lit) halt.e.classList.toggle('lit', halt.lit = is); }

    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.setTransform(D, 0, 0, D, 0, 0);
    for (const s of stars) { const X = sx + near(s.x - cx) * H; if (X < -4 || X > W + 4) continue; const a = clamp((.1 - luma(L.tone(s.x, 0))) / .09) * up; if (a <= 0) continue; g.fillStyle = `rgba(255,247,224,${a * (.5 + .4 * Math.sin(beat * .7 + s.p))})`; g.beginPath(); g.arc(X, 10 + s.y * (y - H * .5), s.s, 0, 7); g.fill(); }
    { const mx = mix(L.night[0], L.night[1], .46), X = sx + near(mx - cx) * .55 * H, q = MOON(H); if (X > -q * 3 && X < W + q * 3) { const a = clamp((.1 - luma(L.tone(cx + (X - sx) / H, 0))) / .08) * up; if (a > 0) { g.save(); g.translate(X, Math.max(q * 1.5, (y - H * 1.3) * .5)); g.rotate(-.5); g.globalAlpha = a; g.drawImage(moon(q), -q * 1.5, -q * 1.5, q * 3, q * 3); g.restore(); } } }

    const sweep = smooth(t, 0, T.line); if (sweep > 0) { const tile = lineTile(Math.max(6, cam.H * .046) * D), w = tile.width / D, h = tile.height / D, l = sx - (sx + 40) * sweep, q = sx + (W - sx + 40) * sweep; g.save(); g.beginPath(); g.rect(l, 0, q - l, V); g.clip(); for (let x = -(((cx * H - sx) % w) + w) % w; x < W; x += w) g.drawImage(tile, x, y - 3 / D + H * .004, w + .5, h); g.restore(); }

    // The line opens up round her as she comes through.
    const here = [], open = smooth(beat, 15, 18); for (const p of L.people) { const d = near(p.x - cx); if (Math.abs(d) * H > W + H) { p.side = null; continue; } const u = near(p.x - hx), X = sx + (d + aside(p, hx, dt, open)) * H; if (X < -H * .7 || X > W + H * .7) continue; here.push([p, X, Math.abs(u)]); }
    here.sort((a, b) => (b[0].back ? 1 : 0) - (a[0].back ? 1 : 0) || b[2] - a[2]);
    for (const [p, X] of here) { const q = beat > 30 || !p.come ? alive ? 1 : 0 : clamp((beat - p.come) / 1.1); if (q > 0) person(g, D, p.who, X, p.back ? y - H * .1 : y, H * (p.back ? .92 : 1), beat, q); }

    const rr = clamp((t - T.paint) / (T.painted - T.paint)); if (rr > 0) { let q = STILL; if (alive) { lead(beat); const m = smooth(beat, 11, 12.1); if (m < 1) { for (const k in M) for (let i = 0; i < 3; i++) M[k][i] = mix(STILL[k][i], J[k][i], m); q = M; } else q = J; } her.look.parts = 21; paintDancer(g, her.look, q, H * SIZE, D, (sx + (hx - cx) * H) * D, (y + H * .012) * D, rr, alive ? lean(her, beat) * smooth(beat, 11, 13) : 0); }

    const say = smooth(beat, 14.8, 16.6); for (const k of ['.names', '.marks']) { const n = $(k); if (n.o !== say) n.style.opacity = n.o = say; }
    if (say > 0) for (const l of labels) { const d = near(l.x - cx), far = Math.abs(d) * H > W + H; if (far) l.side = null; const X = sx + (d + (far ? 0 : aside(l, hx, dt, open))) * H, on = X > -130 && X < W + 130; if (on) { l.e.style.transform = `translate3d(${X.toFixed(1)}px,0,0) translate(-50%,${l.big ? '-100%' : '0'})`; const lit = luma(L.tone(l.x, 1)) < .179; if (lit !== l.lit) l.e.classList.toggle('lit', l.lit = lit); } if (on !== l.on) { l.on = on; l.e.style.visibility = on ? 'visible' : 'hidden'; } }
  };

  // A breath of grain, so the sky never breaks into bands.
  { const n = 160, q = Object.assign(document.createElement('canvas'), { width: n, height: n }), a = q.getContext('2d'), d = a.createImageData(n, n), z = rand(3); for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = z() < .5 ? 0 : 255; d.data[i + 3] = z() * 7; } a.putImageData(d, 0, 0); grain.style.backgroundImage = `url(${q.toDataURL()})`; }

  fit(); let scene = {}, redraw = () => { };
  // For anyone who asks for less motion, everyone holds the pose. The line can still be pulled along.
  if (calm) { redraw = () => paint(99, 26.3, 9); redraw(); }
  else {
    // It begins when the picture is well in view, down to her feet, not before.
    new IntersectionObserver((es, io) => { if (es.some(e => e.intersectionRatio > .6)) { go = true; io.disconnect(); } }, { threshold: [.62, .8] }).observe(box);
    scene = add(box, { lead: true, soften() { D *= .75; c.width = W * D; c.height = V * D; }, draw(beat, ms) { if (!go) return; if (!born) { born = ms; setBeat(11 - T.alive * BPS, ms); beat = beatAt(ms); } const dt = Math.min(.05, (ms - lastMs) / 1000 || .016); lastMs = ms; paint((ms - born) / 1000, beat, dt); } });
    const pot = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d'); let i = 0; const ready = () => { const p = L.people[i++]; if (!p) return; person(pot, D, p.who, 0, 0, cam.H, 3); setTimeout(ready, 45); }; setTimeout(ready, 1400);   // everyone's paint, mixed ahead of time
  }
  addEventListener('resize', () => { if (box.clientWidth === W && Math.abs(box.clientHeight - V) < 3) return; fit(); if (calm) redraw(); else if (born) paint((performance.now() - born) / 1000, beatAt(performance.now()), .016); });

  // The line can be pulled along with a finger, a mouse or a trackpad.
  const moved = () => { scene.once = null; redraw(); };
  box.addEventListener('pointerdown', e => { if (e.button || e.target.closest('a,button')) return; drag = { id: e.pointerId, x: e.clientX, on: false, t: e.timeStamp }; fling = 0; });
  addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x; if (!drag.on) { if (Math.abs(dx) < 6) return; drag.on = true; box.classList.add('pulled'); } const d = -dx / cam.H, dt = Math.max(1, e.timeStamp - drag.t) / 1000; slide += d; fling = calm ? 0 : mix(fling, clamp(d / dt, -9, 9), .45); drag.x = e.clientX; drag.t = e.timeStamp; moved(); });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (!drag || e.pointerId !== drag.id) return; if (!drag.on || e.timeStamp - drag.t > 90) fling = 0; drag = null; box.classList.remove('pulled'); });
  box.addEventListener('wheel', e => { if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; e.preventDefault(); slide += e.deltaX / cam.H; moved(); }, { passive: false });
  return { get at() { return { hour: L.hourAt(slide - follow(beatAt(performance.now())) * SIZE), TL: L.TL, slide, H: cam.H, y: cam.y, go }; }, set slide(v) { slide = v; } };
}
