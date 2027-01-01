import { brush, lay, clamp, mix, smooth, rand, lineTile } from './paint.js';
import { paintDancer } from './figure.js';
import { act, her, castOf, lean, meld } from './people.js';
import { newJoints, pose, sample, stride, strideX, reach, mirror, joints } from './moves.js';
import { add, setBeat, BPS, beatAt } from './stage.js';
import { person } from './row.js';
// ── The world in one take ──────────────────────────────────────────────
// A photograph, for a moment. Paint lands on her, the street is brushed away, people join her, and the camera follows her round the world:
// one line, a hundred people, every one of them at their own hour of the same moment. West from Brooklyn, through sunrise, the night, sunset and home.
const PHOTO = { w: 1280, h: 720, x: 645, y: 646, H: 515 }, at = (x, y, z = 0) => [(x - PHOTO.x) / PHOTO.H, (PHOTO.y - y) / PHOTO.H, z];
// Read off the 1280×720 still, so the first stroke lands on her exactly.
const STILL = { hip: at(643, 380), waist: at(655, 318), neck: at(678, 256), head: at(700, 273), top: at(734, 206), face: [.5, -.6, .62], sr: at(646, 240, -.02), er: at(575, 212), wr: at(503, 182), tr: at(486, 144), sl: at(702, 282, .03), el: at(740, 320, .1), wl: at(746, 272, .07), tl: at(752, 240, .06), hr: at(620, 384, -.01), hl: at(668, 384, .01), kr: at(651, 519, .04), kl: at(687, 503, .09), ar: at(570, 590, -.06), al: at(703, 597, .02), br: at(566, 645, -.03), bl: at(741, 638, .05) };
const T = { paint: 1.7, painted: 3.2, wipe: 2.95, clean: 3.9, alive: 3.6 }, PAPER = '250,250,248', F = 57;   // seconds

// ── Her way round ──────────────────────────────────────────────────────
// In fours: three times eight beats across the ground, then eight with everybody.
export const SIZE = 1.06; const K = reach.length, LOOP = reach.reduce((a, b) => a + b, 0), cum = n => Math.floor(n / K) * LOOP + reach.slice(0, n % K).reduce((a, b) => a + b, 0), gone = s => s < 2 ? 0 : (s - 2) - Math.floor(s / 4), all = s => s < 2 || s % 4 === 3;
export const way = b => { const s = Math.floor(b / 8); return all(s) ? cum(gone(s)) : cum(gone(s)) + strideX(gone(s) % K, b - s * 8); };
const PACE = LOOP / 64, LATE = Array.from({ length: 256 }, (_, i) => way(80 + i / 4) - PACE * (64 + i / 4)).reduce((a, b) => a + b, 0) / 256, even = b => b < 16 ? 0 : PACE * (b - 16) + LATE * smooth(b, 16, 30);
const KER = Array.from({ length: 41 }, (_, i) => Math.exp(-(((i - 20) * .5 / 3) ** 2) / 2)), SUM = KER.reduce((a, b) => a + b, 0); export const follow = b => KER.reduce((a, k, i) => { const t = b + (i - 20) * .5; return a + k * (way(t) * .52 + even(t) * .48); }, 0) / SUM;
const P = pose(), Q = pose(), J = newJoints(), M = newJoints(), mem = {};
function moment(s, u, out) { if (all(s)) { sample(0, u, out); out[F] -= cum(gone(s)); } else { mirror(stride(gone(s) % K, u, out)); out[F] -= cum(gone(s)); } return out; }
export function lead(b) {
  const s = Math.floor(b / 8), u = b - s * 8, o = way(b); let a = null, c = null, w = 0; if (u < .5 && s > 1) { a = moment(s - 1, u + 8, P); c = moment(s, u, Q); w = smooth(.5 + u); } else if (u > 7.5) { a = moment(s, u, P); c = moment(s + 1, u - 8, Q); w = smooth(u - 7.5); }
  if (!a) { mem.spin = null; moment(s, u, P); P[F] += o; return joints(P, 0, J); } a[F] += o; c[F] += o; return meld(a, c, w, 0, mem, J);
}

// ── The sky at every hour ──────────────────────────────────────────────
// Hours run on past midnight: 31 is seven the next morning. Each has a colour overhead and one low down, by the line.
const SKY = [[7, '#fdeee4', '#fac3a4'], [7.7, '#fbf4ee', '#fde3d2'], [8.6, '#fafaf8', '#fafaf8'], [16, '#fafaf8', '#fafaf8'], [17, '#fbf7ec', '#fdeccb'], [18, '#fbe6c4', '#ffc983'], [18.5, '#f0bda6', '#ff9a66'], [18.8, '#b58ab6', '#f2786f'], [19.1, '#7f74bf', '#d06f9d'], [20, '#3c479f', '#6f66ba'], [21, '#1d2769', '#3a4595'], [22.6, '#0f1548', '#1d2663'], [27.6, '#0f1548', '#1f2866'], [29, '#2a3279', '#6a5da0'], [30, '#8d80bd', '#eb9c98'], [31, '#fdeee4', '#fac3a4']].map(([h, a, b]) => [h, ...[a, b].map(c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)))]);
const luma = c => .2126 * (c[0] / 255) ** 2.2 + .7152 * (c[1] / 255) ** 2.2 + .0722 * (c[2] / 255) ** 2.2;
const sky = (h, low) => { if (h < 7) h += 24; let i = 0; while (i < SKY.length - 2 && h >= SKY[i + 1][0]) i++; const a = SKY[i], b = SKY[i + 1], t = clamp((h - a[0]) / (b[0] - a[0])), u = a[low ? 2 : 1], v = b[low ? 2 : 1]; return [mix(u[0], v[0], t), mix(u[1], v[1], t), mix(u[2], v[2], t)]; };

// ── The line itself ────────────────────────────────────────────────────
// The list in the page is the source: hours, and the cities where it is that hour. Busy hours stand two deep.
function lay_out(list) {
  const people = [], marks = [], keys = []; let x = 0;
  for (const li of list.children) {
    const hour = +li.dataset.hour, cities = [...li.querySelectorAll('li')].map(c => c.firstChild.textContent.trim()), n = cities.length, deep = n > 7 && hour > 11, x0 = x += .17, at = cities.includes('Brooklyn') ? cities.indexOf('Brooklyn') : n >> 1;   // the hour stands among its own people
    cities.forEach((city, i) => { if (i === at) { marks.push({ x: x + .31, n: li.dataset.n, sup: li.dataset.sup, part: li.dataset.part, hour }); x += .62; } const own = city === 'Brooklyn' ? 2.3 : deep ? .335 : .58; people.push({ x: x + own / 2, city, hour, back: deep && i % 2 === 1 }); x += own; }); keys.push([x0, hour], [x, hour]); x += .17;
  }
  const end = x, TL = x + 5.1, home = people.find(p => p.city === 'Brooklyn').x; for (const [dx, back] of [[-.47], [.48], [-.74, 1], [.76, 1], [-1.0], [1.02]]) people.push({ x: home + dx, hour: 9, back: !!back, friend: 1 }); keys.unshift([end - .1 - TL, -3]);   // from nine at night, on through midnight, to seven the next morning
  for (const o of [people, marks]) for (const p of o) p.x -= home; for (const k of keys) k[0] -= home;
  const first = keys[0][0], hourAt = x => { x = first + (((x - first) % TL) + TL) % TL; let i = 0; while (i < keys.length - 2 && x >= keys[i + 1][0]) i++; const a = keys[i], b = keys[i + 1]; return mix(a[1], b[1], clamp((x - a[0]) / Math.max(.001, b[0] - a[0]))); };
  const N = 900, tint = [0, 1].map(low => Array.from({ length: N }, (_, i) => { const t = [0, 0, 0]; for (let k = -5; k <= 5; k++) sky(hourAt(first + i / N * TL + k * .2), low).forEach((v, q) => t[q] += v / 11); return t; })), tone = (x, low) => { const t = (((x - first) % TL) + TL) % TL / TL * N, i = t | 0, a = tint[low][i % N], b = tint[low][(i + 1) % N], u = t - i; return [mix(a[0], b[0], u), mix(a[1], b[1], u), mix(a[2], b[2], u)]; };
  return { people: people.filter(p => p.city !== 'Brooklyn'), marks, TL, hourAt, tone, night: [end - home, TL - home], home: { x: 0, city: 'Brooklyn', hour: 9 } };
}

const H_MOON = H => H * .15; let lune = null;
const moon = q => {                               // one curved pull of a brush, as wide as the moon is thick
  const w = Math.ceil(q * 6), r = rand(9), n = 14; if (lune?.width === w) return lune; lune = Object.assign(document.createElement('canvas'), { width: w, height: w }); const g = lune.getContext('2d'); g.translate(w / 2, w / 2); g.scale(2, 2); g.lineCap = 'round'; g.lineWidth = Math.max(.8, q * .5 / n * 1.7);
  for (let i = 0; i <= n; i++) { const v = i / n, a = -1.42 + r() * .3, b = 1.4 - r() * .42; g.strokeStyle = `rgb(255,${240 + r() * 12 | 0},${202 + r() * 34 | 0})`; g.beginPath(); for (let k = 0; k <= 26; k++) { const u = mix(a, b, k / 26), R = q * (1 - v * .5 * Math.cos(u)); g.lineTo(Math.cos(u) * R, Math.sin(u) * R); } g.stroke(); } return lune;
};

export async function take(box, src, calm) {
  const $ = s => box.querySelector(s), c = $('.people'), g = c.getContext('2d'), air = $('.sky'), ag = air.getContext('2d'), by = $('.by'), AW = 44, AH = 18, img = ag.createImageData(AW, AH), tone = []; air.width = AW; air.height = AH;
  const L = lay_out($('.hours')), cast = castOf(L.people.length, 2027, i => L.people[i].hour >= 19.5), pals = castOf(24, 2014), el = (tag, cls, into, html) => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; $(into).append(e); return e; }; let pal = 0; L.people.forEach((p, i) => p.who = p.friend ? { ...pals[[0, 1, 3, 5, 2, 4][pal++]], yaw: 0 } : cast[i]);
  const labels = [...[...L.people.filter(p => p.city), L.home].map(p => ({ x: p.x, side: p === L.home ? 0 : null, back: p.back, e: el('span', p.back ? 'far' : '', '.names', p.city) })), ...L.marks.map(m => ({ x: m.x, e: el('span', 'part', '.names', m.part) })), ...L.marks.map(m => ({ x: m.x, big: 1, e: el('b', '', '.marks', `${m.n}<sup>${m.sup}</sup>`) }))];
  const r = rand(77), stars = Array.from({ length: 54 }, () => ({ x: mix(L.night[0] - 3.4, L.night[1] - .6, r()), y: Math.pow(r(), 1.3), s: .7 + r() ** 3 * 1.5, p: r() * 6 }));
  let W, V, D, S = 0, sing = 0, want = 0, dock = 0, cam, base, wipe, photo = null, born = 0, slide = 0, fling = 0, drag = null, clear = 0, order = [], lastMs = 0, state = '';
  const im = new Image(); im.src = src; await Promise.all([im.decode().catch(() => { }), document.fonts.load('600 60px "Hideaway Display"')]); if (im.naturalWidth) photo = im;
  const ink = [...box.querySelectorAll('.title span,.logo,.pause,.play')].map(e => ({ e, lit: false }));
  const meta = document.querySelector('meta[name=theme-color]'), PAGE = meta.content; let shown = '', tick = 0; const bar = c => { if (c !== shown) meta.content = shown = c; };
  const near = v => ((v + L.TL / 2) % L.TL + L.TL) % L.TL - L.TL / 2;

  const frame = () => {                           // where things stand on this screen, and how they make room for the song
    const { tall, low } = cam, z = sing; S = V - (tall ? dock * z : 0); cam.y1 = S - (tall ? mix(100, 62, z) : low ? 62 : 112); cam.H1 = Math.min((tall ? mix(.34, .43, z) : low ? .52 : .4) * S, W * (tall ? .62 : .27)); cam.sx = W * (tall ? .57 : low ? mix(.55, .2, z) : .55); box.style.setProperty('--y', cam.y1 + 'px'); box.style.setProperty('--n', cam.H1 * .6 + 'px');
  };
  const fit = () => {
    W = box.clientWidth; V = box.clientHeight; D = Math.min(devicePixelRatio || 1, 2, Math.sqrt(4.4e6 / (W * V))); c.width = W * D; c.height = V * D; const tall = !matchMedia('(min-aspect-ratio:9/10)').matches, k = (tall ? Math.min(.56 * V, W * 1.05) : Math.min(.68 * V, W * .42)) / PHOTO.H;
    cam = { tall, low: !tall && V < 580, k, H0: PHOTO.H * k, x0: tall ? W * .55 : W * .655, y0: V * (tall ? .855 : .9) }; base = null; frame(); for (const l of labels) l.on = null;
    for (const o of ink) { const b = o.e.getBoundingClientRect(), t = box.getBoundingClientRect(); o.x = (b.left + b.right) / 2 - t.left; o.y = (b.top + b.bottom) / 2 - t.top; } clear = tall ? 0 : Math.max(...[...box.querySelectorAll('.title span')].map(e => e.getBoundingClientRect().right)) + H_MOON(cam.H1) * 1.6;
    order = L.people.filter(p => { const X = cam.sx + p.x * cam.H1; return X > -cam.H1 * .5 && X < W + cam.H1 * .5; }).sort((a, b) => Math.abs(a.x) - Math.abs(b.x)); L.people.forEach(p => p.come = 0); order.forEach((p, i) => p.come = p.friend ? 11.5 + i * .34 : 14.2 + i * .1);
  };
  // The photograph sits on the page itself: its edges run out into the paper.
  const print = () => {
    if (base) return base; base = document.createElement('canvas'); base.width = c.width; base.height = c.height; wipe = base.cloneNode(); const q = base.getContext('2d'), { k, tall } = cam, x = cam.x0 - PHOTO.x * k, y = cam.y0 - PHOTO.y * k, w = PHOTO.w * k, h = PHOTO.h * k; q.setTransform(D, 0, 0, D, 0, 0); q.fillStyle = `rgb(${PAPER})`; q.fillRect(0, 0, W, V); q.imageSmoothingQuality = 'high'; q.drawImage(photo, x, y, w, h);
    const fade = (x0, y0, x1, y1, b, a = 0) => { const G = q.createLinearGradient(x0, y0, x1, y1); for (let i = 0; i <= 8; i++) { const t = i / 8; G.addColorStop(mix(a, b, t), `rgba(${PAPER},${1 - t * t * (3 - 2 * t)})`); } q.fillStyle = G; q.fillRect(0, 0, W, V); };
    fade(0, y, 0, y + h, tall ? .36 : .16, .02); fade(0, y + h, 0, y, .15); if (y + h < V) { q.fillStyle = `rgb(${PAPER})`; q.fillRect(0, y + h - 1, W, V); } if (!tall) fade(Math.max(0, x), 0, Math.max(0, x) + W, 0, .46, .02); else if (x > 0) fade(x, 0, x + W, 0, .12); if (x + w < W * 1.1) fade(Math.min(W, x + w), 0, 0, 0, .16); return base;
  };
  const strokes = Array.from({ length: 9 }, (_, i) => { const r = rand(i * 17 + 3); return { y: (i + .5) / 9 + (r() - .5) * .03, d: r() * .26, tilt: (r() - .5) * .05, v: i % 3 }; });
  const wiped = t => { const b = print(), q = wipe.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'copy'; q.drawImage(b, 0, 0); q.globalCompositeOperation = 'destination-out'; q.setTransform(D, 0, 0, D, 0, 0); for (const s of strokes) { const e = smooth((t - s.d) / .74); if (e > 0) lay(q, brush('#000000', 'wipe', s.v, V / 9 * 1.42 * D), -W * .12, s.y * V, -W * .12 + W * 1.5 * e, (s.y + s.tilt) * V, V / 9 * 1.42); } q.globalCompositeOperation = 'source-over'; return wipe; };

  const aside = (p, hx, dt, on) => { const u = near(p.x - hx), want = u < -.1 ? -1 : u > .1 ? 1 : p.side ?? 0; p.side = p.side == null ? want : p.side + (want - p.side) * (1 - Math.exp(-dt * 3.4)); return p.side * .39 * Math.exp(-Math.abs(u) / 2.6) * on; };
  const paint = (t, beat, dt) => {
    if (sing !== want) { sing += (want - sing) * (1 - Math.exp(-dt * 6)); if (Math.abs(want - sing) < .002) sing = want; frame(); }
    if (!drag?.on && fling) { slide += fling * dt; fling *= Math.exp(-dt * 2.4); if (Math.abs(fling) < .02) fling = 0; }
    const alive = !photo || t >= T.alive, e = smooth(beat, 11.5, 14.6), H = mix(cam.H0, cam.H1, e), sx = mix(cam.x0, cam.sx, e), y = mix(cam.y0, cam.y1, e), cx = slide - follow(beat) * SIZE * e, hx = slide - way(beat) * SIZE, off = photo ? clamp((t - T.wipe) / (T.clean - T.wipe)) : 1, rr = photo ? clamp((t - T.paint) / (T.painted - T.paint)) : 1;

    // Sky: a handful of colours, stretched over the whole picture.
    for (let j = 0, n = 0; j < AH; j++) { const v = smooth(j / (AH - 1) * V / y, .08, 1); for (let i = 0; i < AW; i++, n += 4) { if (!j) { const x = cx + (i / (AW - 1) * W - sx) / H; tone[i] = [L.tone(x, 0), L.tone(x, 1)]; } const [a, b] = tone[i]; img.data[n] = mix(a[0], b[0], v); img.data[n + 1] = mix(a[1], b[1], v); img.data[n + 2] = mix(a[2], b[2], v); img.data[n + 3] = 255; } } ag.putImageData(img, 0, 0);
    if (++tick % 20 === 0) bar(scrollY < V * .4 ? `rgb(${tone[AW >> 1][0].map(v => Math.round(v / 6) * 6)})` : PAGE);

    // Each word is dark on a light sky and light on a dark one, and turns over as the edge of the night goes by.
    for (const o of ink) { const q = clamp(o.x / W) * (AW - 1), i = Math.min(AW - 2, q | 0), v = smooth(o.y / y, .08, 1), m = k => mix(luma(tone[i][k]), luma(tone[i + 1][k]), q - i), now = mix(m(0), m(1), v), is = e === 1 && now < (o.lit ? .2 : .17); if (is !== o.lit) o.e.classList.toggle('lit', o.lit = is); }

    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.setTransform(D, 0, 0, D, 0, 0);
    for (const s of stars) { const X = sx + near(s.x - cx) * H; if (X < -4 || X > W + 4) continue; const a = clamp((.1 - luma(L.tone(s.x, 0))) / .09); if (a <= 0) continue; g.fillStyle = `rgba(255,247,224,${a * (.5 + .4 * Math.sin(beat * .7 + s.p))})`; g.beginPath(); g.arc(X, 12 + s.y * (y - H * .5), s.s, 0, 7); g.fill(); }

    { const mx = mix(L.night[0], L.night[1], .46), X = sx + near(mx - cx) * .55 * H, q = H_MOON(H); if (X > -q * 3 && X < W + q * 3) { const a = clamp((.1 - luma(L.tone(cx + (X - sx) / H, 0))) / .08) * (clear ? smooth(X, clear, clear + W * .09) : 1); if (a > 0) { g.save(); g.translate(X, V * (cam.tall ? .37 : .2)); g.rotate(-.5); g.globalAlpha = a; g.drawImage(moon(q), -q * 1.5, -q * 1.5, q * 3, q * 3); g.restore(); } } }

    const sweep = smooth(t, T.alive - .3, T.alive + .8); if (sweep > 0) { const tile = lineTile(Math.max(6, cam.H1 * .046) * D), w = tile.width / D, h = tile.height / D, l = sx - (sx + 40) * sweep, q = sx + (W - sx + 40) * sweep; g.save(); g.beginPath(); g.rect(l, 0, q - l, V); g.clip(); for (let x = -(((cx * H - sx) % w) + w) % w; x < W; x += w) g.drawImage(tile, x, y - 3 / D + H * .004, w + .5, h); g.restore(); }

    // The line opens up round her as she comes through.
    const here = [], open = smooth(beat, 15, 18); for (const p of L.people) { const d = near(p.x - cx); if (Math.abs(d) * H > W + H) { p.side = null; continue; } const u = near(p.x - hx), X = sx + (d + aside(p, hx, dt, open)) * H; if (X < -H * .7 || X > W + H * .7) continue; here.push([p, X, Math.abs(u)]); }
    here.sort((a, b) => (b[0].back ? 1 : 0) - (a[0].back ? 1 : 0) || b[2] - a[2]);
    for (const [p, X] of here) { const q = beat > 30 || !p.come ? alive ? 1 : 0 : clamp((beat - p.come) / 1.1); if (q > 0) person(g, D, p.who, X, p.back ? y - H * .1 : y, H * (p.back ? .92 : 1), beat, q); }

    g.setTransform(D, 0, 0, D, 0, 0); if (photo && off < 1) { g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(off > 0 ? wiped(off) : print(), 0, 0); }
    if (rr > 0) { let q = STILL; if (alive) { lead(beat); const m = smooth(beat, 11, 12.1); if (m < 1) { for (const k in M) for (let i = 0; i < 3; i++) M[k][i] = mix(STILL[k][i], J[k][i], m); q = M; } else q = J; } her.look.parts = 21; paintDancer(g, her.look, q, H * mix(1, SIZE, e), D, (sx + (hx - cx) * H) * D, (y + H * .012 * e) * D, rr, alive ? lean(her, beat) * smooth(beat, 11, 13) : 0); }

    const say = smooth(beat, 14.8, 16.6); for (const k of ['.names', '.marks']) { const n = $(k); if (n.o !== say) n.style.opacity = n.o = say; }
    if (say > 0) for (const l of labels) { const d = near(l.x - cx), far = Math.abs(d) * H > W + H; if (far) l.side = null; const X = sx + (d + (far ? 0 : aside(l, hx, dt, open))) * H, on = X > -130 && X < W + 130; if (on) { l.e.style.transform = `translate3d(${X.toFixed(1)}px,0,0) translate(-50%,${l.big ? '-100%' : '0'})`; const lit = luma(L.tone(l.x, 1)) < .179; if (lit !== l.lit) l.e.classList.toggle('lit', l.lit = lit); } if (on !== l.on) { l.on = on; l.e.style.visibility = on ? 'visible' : 'hidden'; } }
    const st = alive ? 'on' : 'photo'; if (st !== state) { state = st; by.classList.toggle('gone', alive); }
  };

  // A breath of grain, so the sky never breaks into bands.
  { const n = 160, q = Object.assign(document.createElement('canvas'), { width: n, height: n }), a = q.getContext('2d'), d = a.createImageData(n, n), z = rand(3); for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = z() < .5 ? 0 : 255; d.data[i + 3] = z() * 7; } a.putImageData(d, 0, 0); $('.grain').style.backgroundImage = `url(${q.toDataURL()})`; }

  if (calm) return { replay() { }, dock() { } };   // for anyone who asks for less motion, the photograph stays a photograph
  fit();
  const scene = add(box, { lead: true, sleep() { bar(PAGE); }, soften() { D *= .75; c.width = W * D; c.height = V * D; base = null; }, draw(beat, ms) { if (!born) { born = ms; setBeat(11 - T.alive * BPS, ms); beat = beatAt(ms); } const dt = Math.min(.05, (ms - lastMs) / 1000 || .016); lastMs = ms; paint((ms - born) / 1000, beat, dt); } });
  let h = V; addEventListener('resize', () => { if (box.clientWidth !== W || Math.abs(box.clientHeight - h) > 2) { fit(); h = V; if (born) paint((performance.now() - born) / 1000, beatAt(performance.now()), .016); } });

  // The line can be pulled along with a finger, a mouse or a trackpad.
  box.addEventListener('pointerdown', e => { if (e.button || e.target.closest('a,button')) return; drag = { id: e.pointerId, x: e.clientX, on: false, t: e.timeStamp }; fling = 0; });
  addEventListener('pointermove', e => { if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x; if (!drag.on) { if (Math.abs(dx) < 6) return; drag.on = true; box.classList.add('pulled'); } const d = -dx / cam.H1, dt = Math.max(1, e.timeStamp - drag.t) / 1000; slide += d; fling = mix(fling, clamp(d / dt, -9, 9), .45); drag.x = e.clientX; drag.t = e.timeStamp; scene.once = null; });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => { if (!drag || e.pointerId !== drag.id) return; if (!drag.on || e.timeStamp - drag.t > 90) fling = 0; drag = null; box.classList.remove('pulled'); });
  box.addEventListener('wheel', e => { if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; e.preventDefault(); slide += e.deltaX / cam.H1; scene.once = null; }, { passive: false });
  { const pot = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d'); let i = 0; const go = () => { const p = L.people[i++]; if (!p) return; person(pot, D, p.who, 0, 0, cam.H1, 3); setTimeout(go, 45); }; setTimeout(go, 900); }
  paint(0, 0, 0); return { replay() { born = 0; slide = fling = 0; state = ''; }, dock(px) { want = px > 0 ? 1 : 0; if (px > 0) dock = px; }, get at() { return { hour: L.hourAt(slide - follow(beatAt(performance.now())) * SIZE), TL: L.TL, slide, H: cam.H1 }; }, set slide(v) { slide = v; } };
}
