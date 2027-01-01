import { brush, lay, clamp, mix, smooth, rand } from './paint.js';
import { paintDancer } from './figure.js';
import { act, her, castOf, lean } from './people.js';
import { newJoints } from './moves.js';
import { add, setBeat, BPS, beatAt } from './stage.js';
import { sharp, red, person } from './row.js';
// ── The opening ────────────────────────────────────────────────────────
// The photograph, for a moment. Then paint lands on her, the street is brushed away, she drops the pose and dances, and people join her.
const PHOTO = { w: 1280, h: 720, x: 645, y: 646, H: 515 }, at = (x, y, z = 0) => [(x - PHOTO.x) / PHOTO.H, (PHOTO.y - y) / PHOTO.H, z];
// Read off the 1280×720 still, so the first stroke lands on her exactly.
const STILL = { hip: at(643, 380), waist: at(655, 318), neck: at(678, 256), head: at(700, 273), top: at(734, 206), face: [.5, -.6, .62], sr: at(646, 240, -.02), er: at(575, 212), wr: at(503, 182), tr: at(486, 144), sl: at(702, 282, .03), el: at(740, 320, .1), wl: at(746, 272, .07), tl: at(752, 240, .06), hr: at(620, 384, -.01), hl: at(668, 384, .01), kr: at(651, 519, .04), kl: at(687, 503, .09), ar: at(570, 590, -.06), al: at(703, 597, .02), br: at(566, 645, -.03), bl: at(741, 638, .05) };
const T = { paint: 1.9, painted: 3.55, wipe: 3.3, clean: 4.3, alive: 4.0 };   // seconds
const PAPER = '250,250,248';
export async function hero(box, src, calm) {
  const c = box.querySelector('canvas'), g = c.getContext('2d'), still = { by: box.querySelector('.by'), joined: box.querySelector('.joined') }, cast = castOf(24, 2014), J = newJoints(), K = newJoints(); let W, V, D, cam, base, wipe, photo = null, born = 0, alive = false, state = '';
  const im = new Image(); im.src = src; await im.decode().catch(() => { }); if (im.naturalWidth) photo = im;
  const fit = () => {
    W = box.clientWidth; V = box.clientHeight; D = Math.min(devicePixelRatio || 1, 2, Math.sqrt(4.4e6 / (W * V))); c.width = W * D; c.height = V * D; const tall = !matchMedia('(min-aspect-ratio:9/10)').matches, k = (tall ? Math.min(.56 * V, W * 1.05) : Math.min(.68 * V, W * .42)) / PHOTO.H;
    cam = { tall, k, H0: PHOTO.H * k, x0: tall ? W * .55 : W * .655, y0: V * (tall ? .855 : .9), H1: tall ? Math.min(.245 * V, W * .5) : Math.min(.385 * V, W * .25), y1: V - (tall ? 108 : 118) };
    cam.gap = cam.H1 * .55; cam.n = Math.ceil(W / 2 / cam.gap); cam.up = tall ? cam.y1 - cam.H1 * 1.3 : 0; base = null;
  };
  // The photograph sits on the page itself: its edges run out into the paper.
  const print = () => {
    if (base) return base; base = document.createElement('canvas'); base.width = c.width; base.height = c.height; wipe = base.cloneNode(); const q = base.getContext('2d'), { k, tall } = cam, x = cam.x0 - PHOTO.x * k, y = cam.y0 - PHOTO.y * k, w = PHOTO.w * k, h = PHOTO.h * k; q.setTransform(D, 0, 0, D, 0, 0); q.fillStyle = `rgb(${PAPER})`; q.fillRect(0, 0, W, V); q.imageSmoothingQuality = 'high'; q.drawImage(photo, x, y, w, h);
    const fade = (x0, y0, x1, y1, b, a = 0) => { const G = q.createLinearGradient(x0, y0, x1, y1); for (let i = 0; i <= 8; i++) { const t = i / 8; G.addColorStop(mix(a, b, t), `rgba(${PAPER},${1 - t * t * (3 - 2 * t)})`); } q.fillStyle = G; q.fillRect(0, 0, W, V); };
    fade(0, y, 0, y + h, tall ? .36 : .16, .02); fade(0, y + h, 0, y, .15); if (y + h < V) { q.fillStyle = `rgb(${PAPER})`; q.fillRect(0, y + h - 1, W, V); } if (!tall) fade(Math.max(0, x), 0, Math.max(0, x) + W, 0, .46, .02); else if (x > 0) fade(x, 0, x + W, 0, .12); if (x + w < W * 1.1) fade(Math.min(W, x + w), 0, 0, 0, .16); return base;
  };
  const strokes = Array.from({ length: 9 }, (_, i) => { const r = rand(i * 17 + 3); return { y: (i + .5) / 9 + (r() - .5) * .03, d: r() * .26, tilt: (r() - .5) * .05, v: i % 3 }; });
  const wiped = t => { const b = print(), q = wipe.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'copy'; q.drawImage(b, 0, 0); q.globalCompositeOperation = 'destination-out'; q.setTransform(D, 0, 0, D, 0, 0); for (const s of strokes) { const e = smooth((t - s.d) / .74); if (e > 0) lay(q, brush('#000000', 'wipe', s.v, V / 9 * 1.42 * D), -W * .12, s.y * V, -W * .12 + W * 1.5 * e, (s.y + s.tilt) * V, V / 9 * 1.42); } q.globalCompositeOperation = 'source-over'; return wipe; };
  const say = s => { if (s !== state) { state = s; still.by.classList.toggle('gone', s !== 'photo'); still.joined.classList.toggle('here', s === 'joined'); } };
  const paint = (t, beat) => {
    g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, V); const e = smooth(beat, 13, 18), H = mix(cam.H0, cam.H1, e), x = mix(cam.x0, W / 2, e), y = mix(cam.y0, cam.y1, e), off = photo ? clamp((t - T.wipe) / (T.clean - T.wipe)) : 1, r = photo ? clamp((t - T.paint) / (T.painted - T.paint)) : 1;
    if (photo && off < 1) { g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(off > 0 ? wiped(off) : print(), 0, 0); g.setTransform(D, 0, 0, D, 0, 0); }
    const sweep = smooth(t, T.alive - .3, T.alive + .9), lw = Math.max(6, cam.H1 * .046); if (sweep > 0) { const l = x - (x + 40) * sweep, rr = x + (W - x + 40) * sweep; g.save(); g.beginPath(); g.rect(l, 0, rr - l, V); g.clip(); red(g, D, -30, W + 30, y + H * .018, lw); g.restore(); }
    if (cam.up) { const w = smooth(beat, 20.5, 22.5); if (w > 0) { g.save(); g.beginPath(); g.rect(0, 0, W * w, V); g.clip(); red(g, D, -30, W + 30, cam.up + H * .018, lw, 1); g.restore(); const n = Math.round(W / cam.gap); for (let i = 0; i <= n; i++) { const come = 21.3 + i * .8; if (beat > come) person(g, D, cast[(i + 11) % 24], (i + .5 * (n % 2 ? 0 : 1)) * W / n, cam.up, cam.H1, beat, clamp((beat - come) / 1.5)); } } }
    g.setTransform(D, 0, 0, D, 0, 0);
    for (let d = cam.n; d > 0; d--) for (const s of [-1, 1]) { const i = d * 2 - (s > 0 ? 1 : 2), come = 16.2 + i * 6.2 / (cam.n * 2), p = cast[i % 24]; if (beat > come) person(g, D, p, x + s * d * cam.gap * H / cam.H1, y, H, beat, clamp((beat - come) / 1.5)); }
    if (r > 0) { let q = STILL; if (alive) { act(her, beat, J); const m = smooth(beat, 11, 12.1); if (m < 1) { for (const k in K) for (let i = 0; i < 3; i++) K[k][i] = mix(STILL[k][i], J[k][i], m); q = K; } else q = J; } her.look.parts = 21; paintDancer(g, her.look, q, H * mix(1, her.size, e), D, x * D, y * D, r, alive ? lean(her, beat) * smooth(beat, 11, 13) : 0); }
    say(!alive ? 'photo' : beat > 16 ? 'joined' : 'alone');
  };
  fit();
  if (calm) return { replay() { } };               // for anyone who asks for less motion, the photograph stays a photograph
  add(box, { lead: true, soften() { D *= .75; c.width = W * D; c.height = V * D; base = null; }, draw(beat, ms) { if (!born) { born = ms; setBeat(11 - T.alive * BPS, ms); beat = beatAt(ms); } const t = (ms - born) / 1000; if (!photo || t > T.alive || beat >= 11) alive = true; paint(t, beat); } });
  let h = V; addEventListener('resize', () => { if (box.clientWidth !== W || Math.abs(box.clientHeight - h) > 2) { fit(); h = V; if (born) paint((performance.now() - born) / 1000, beatAt(performance.now())); } });
  paint(0, 0); return { replay() { born = 0; alive = false; state = ''; } };
}
