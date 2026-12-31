import { pose, joints, mixPose, mixJoints, hit, stand } from './rig.js';
import { clamp, mix, smooth } from './paint.js';

// ── The pose in the photograph ─────────────────────────────────────────
// Read off the 1280×720 still, so the first stroke of paint lands on her exactly.
export const PHOTO = { w: 1280, h: 720, x: 645, y: 646, H: 515 };
const px = (x, y) => [(x - PHOTO.x) / PHOTO.H, (PHOTO.y - y) / PHOTO.H];
export const inPhoto = {
  hip: px(643, 380), chest: px(655, 312), neck: px(676, 262), head: px(717, 243), ha: .42,
  sl: px(645, 240), el: px(575, 212), wl: px(503, 182), tl: px(487, 142), sr: px(700, 285), er: px(740, 320), wr: px(746, 272), tr: px(752, 246),
  hl: px(618, 385), hr: px(668, 385), kl: px(651, 519), kr: px(687, 503), al: px(570, 590), ar: px(703, 597), bl: px(567, 638), br: px(731, 640), lp: 68, rp: -14, ld: 1, rd: 1, tw: 1,
};

// ── Her line down the street ───────────────────────────────────────────
// Each entry: [distance travelled, pose]. Feet are placed on the ground and stay there until they lift.
const at = (x, o) => { const p = { ...o }; for (const k of ['hx', 'lx', 'rx']) p[k] = (p[k] ?? (k === 'hx' ? 0 : k === 'lx' ? -.085 : .085)) + x; return pose(p); };
export const REACH = { hx: 0, hy: .515, lean: 20, bend: 12, head: 26, la: -112, lb: -6, ra: 48, rb: 128, lx: -.15, lp: 62, rx: .16, lk: 1, rk: .55, ld: 1, rd: 1, lh: -40, rh: 10 };
const phraseA = [
  [0, REACH],
  [.5, { hx: -.02, hy: .545, lean: 9, bend: 2, head: -4, la: 62, lb: 34, ra: -52, rb: 24, lx: .26, lp: -14, rx: -.3, rp: 46, lk: 1, rk: 1, ld: 1, rd: 1 }],
  [1, { hx: 0, hy: .5, lean: -7, bend: -10, head: 10, la: -86, lb: -22, ra: 118, rb: 34, lx: -.26, lp: 34, rx: .24, lk: 1, rk: .9, ld: 1, rd: 1 }],
  [1.5, { hx: -.04, hy: .56, lean: -16, bend: -6, head: 8, la: -124, lb: 22, ra: 96, rb: -14, lx: .42, ly: .37, lp: 20, rx: -.02, lk: .7, rk: .6, ld: 1, rd: 1 }],
  [2, { hx: .02, hy: .44, lean: 14, bend: 10, head: -12, la: 88, lb: -20, ra: -74, rb: -34, lx: .3, lp: 0, rx: -.4, rp: 58, lk: 1, rk: 1, ld: 1, rd: 1 }],
  [2.5, { hx: 0, hy: .73, lean: 3, bend: 0, head: 6, la: -150, lb: 14, ra: 146, rb: -10, lx: -.26, ly: .3, lp: 50, rx: .24, ry: .26, rp: 24, lk: 1, rk: 1, ld: 1, rd: 1 }],
  [3, { hx: 0, hy: .43, lean: 12, bend: 16, head: 14, la: -58, lb: -108, ra: 66, rb: 120, lx: -.24, lp: 22, rx: .24, lk: -.2, rk: 1, ld: 1, rd: 1 }],
  [3.5, { hx: .06, hy: .6, lean: -2, bend: -2, head: 0, la: -158, lb: 44, ra: 158, rb: -44, lx: .18, ly: .27, lp: 58, rx: .04, rp: 48, lk: 1, rk: .4, ld: 1, rd: 1, tw: -.35 }],
  [4, { hx: 0, hy: .555, lean: 26, bend: -22, head: -14, la: -98, lb: -6, ra: 112, rb: 8, lx: .02, rx: -.52, ry: .36, rp: 62, lk: .4, rk: .5, ld: 1, rd: 1, tw: .7 }],
  [4.5, { hx: 0, hy: .54, lean: 8, bend: 4, head: 2, la: -40, lb: -30, ra: 58, rb: 40, lx: -.44, lp: 50, rx: .2, rp: -8, lk: 1, rk: 1, ld: 1, rd: 1 }],
];
const phraseB = [
  [0, REACH],
  [.5, { hx: 0, hy: .53, lean: 4, bend: 6, head: -8, la: 74, lb: 60, ra: 104, rb: 58, lx: .24, lp: -10, rx: -.34, rp: 48, lk: 1, rk: 1, ld: 1, rd: 1 }],
  [1, { hx: -.02, hy: .47, lean: -14, bend: -14, head: -16, la: -96, lb: -40, ra: 62, rb: 88, lx: -.3, lp: 0, rx: .28, rp: 0, lk: -.4, rk: 1, ld: 1, rd: 1 }],
  [1.5, { hx: .02, hy: .6, lean: 2, bend: 0, head: 6, la: -172, lb: 10, ra: 86, rb: 6, lx: .06, lp: 46, rx: .24, ry: .2, rp: 66, lk: .5, rk: 1, ld: 1, rd: 1 }],
  [2, { hx: 0, hy: .5, lean: 18, bend: 6, head: 4, la: -64, lb: -34, ra: 128, rb: 26, lx: -.42, lp: 56, rx: .3, lk: 1, rk: 1, ld: 1, rd: 1 }],
  [2.5, { hx: 0, hy: .56, lean: -10, bend: -18, head: -18, la: -132, lb: -34, ra: 30, rb: 122, lx: .16, lp: 0, rx: -.14, rp: 54, lk: .8, rk: 1, ld: 1, rd: 1 }],
  [3, { hx: -.04, hy: .555, lean: -18, bend: 2, head: 12, la: -78, lb: 12, ra: 122, rb: -18, lx: -.02, rx: .5, ry: .46, rp: 30, lk: .5, rk: .4, ld: 1, rd: 1 }],
  [3.5, { hx: 0, hy: .425, lean: 20, bend: 12, head: -22, la: 52, lb: 58, ra: -66, rb: -20, lx: -.36, lp: 60, rx: .3, lk: 1, rk: 1, ld: 1, rd: 1 }],
  [4, { hx: 0, hy: .7, lean: -4, bend: -6, head: -6, la: -118, lb: -30, ra: 128, rb: 40, lx: .3, ly: .34, lp: 30, rx: -.24, ry: .2, rp: 60, lk: 1, rk: 1, ld: 1, rd: 1 }],
  [4.5, { hx: 0, hy: .5, lean: 10, bend: 6, head: 10, la: -48, lb: 40, ra: 44, rb: 60, lx: .22, lp: 0, rx: -.3, rp: 46, lk: 1, rk: 1, ld: 1, rd: 1 }],
];
export const PHRASE = 5.0;
const build = list => [...list, [PHRASE, REACH]].map(([x, o]) => ({ x, p: at(x, o) }));
const phrases = [build(phraseA), build(phraseB)];

// Where she is after dancing `s` body heights down the street.
const buf = [];
export function leadPose(s) {
  const k = Math.floor(s / PHRASE), q = s - k * PHRASE, seq = phrases[((k % 2) + 2) % 2];
  let i = 0; while (i < seq.length - 2 && q >= seq[i + 1].x) i++;
  const A = seq[i], B = seq[i + 1], t = clamp((q - A.x) / (B.x - A.x)), e = hit(t), p = mixPose(A.p, B.p, e, buf).slice();
  p[0] = mix(A.p[0], B.p[0], t * .75 + e * .25);                       // hips keep travelling, limbs snap
  for (const f of [9, 12]) {                                           // feet lift only while they travel
    const d = Math.abs(B.p[f] - A.p[f]); if (d < .02) continue;
    const u = smooth(t, .04, .8), lift = Math.sin(Math.PI * u) * Math.min(.09, d * .11);
    p[f] = mix(A.p[f], B.p[f], u); p[f + 1] = mix(A.p[f + 1], B.p[f + 1], u) + lift; p[f + 2] = mix(A.p[f + 2], B.p[f + 2], u) + Math.sin(Math.PI * u) * 14;
  }
  for (const f of [0, 9, 12]) p[f] -= s - k * PHRASE - 0;              // relative to the point she has reached
  p[0] += 0; return p;
}
// Paint matches the photograph at the very start, then the body takes over.
export const leadJoints = (p, s) => { const J = joints(p), w = smooth(s, 0, .3); return w < 1 ? mixJoints(inPhoto, J, w) : J; };

// ── Everyone else ──────────────────────────────────────────────────────
// Loops of poses, one per beat, each from a different way of moving.
const f = (o, m) => { const r = { ...o }; if (m) { const s = { ...o, hx: -(o.hx || 0), lean: -(o.lean || 0), bend: -(o.bend || 0), head: -(o.head || 0), la: -(o.ra ?? 14), lb: -(o.rb ?? -6), ra: -(o.la ?? -14), rb: -(o.lb ?? 6), lx: -(o.rx ?? .085), ly: o.ry || 0, lp: o.rp || 0, rx: -(o.lx ?? -.085), ry: o.ly || 0, rp: o.lp || 0, lk: -(o.rk ?? .5), rk: -(o.lk ?? -.5), ld: -(o.rd ?? 1), rd: -(o.ld ?? -1), lh: -(o.rh || 0), rh: -(o.lh || 0) }; return s; } return r; };
const both = a => [...a, ...a.map(o => f(o, 1))].map(pose);
export const loops = {
  twostep: both([{ hx: .05, hy: .53, lean: 5, head: 6, la: -34, lb: -52, ra: 30, rb: 70, lx: -.02, lp: 34, rx: .13, lk: .5, rk: .6 }, { hx: .09, hy: .55, lean: -4, head: -5, la: -52, lb: -70, ra: 48, rb: 86, lx: -.13, rx: .13 }]),
  ginga: both([{ hx: -.06, hy: .4, lean: 14, bend: 10, head: -14, la: 62, lb: 74, ra: -48, rb: -28, lx: -.36, lp: 58, rx: .16, lk: -.6, rk: 1, ld: 1 }, { hx: .02, hy: .43, lean: 4, bend: 4, head: -4, la: -46, lb: -84, ra: 52, rb: 92, lx: -.2, rx: .2, lk: -1, rk: 1 }]),
  cartwheel: [{ hx: -.18, hy: .5, lean: -24, head: 6, la: -150, lb: 0, ra: 150, rb: 0, lx: -.3, rx: .1, ry: .1, rp: 20 }, { hx: 0, hy: .62, lean: 178, bend: 0, head: -8, la: 24, lb: 2, ra: -24, rb: -2, lx: -.36, ly: 1.02, lp: 40, rx: .34, ry: 1.0, rp: 40, lk: .2, rk: -.2, ld: -1, rd: 1 }, { hx: .16, hy: .5, lean: 22, head: -6, la: -150, lb: 0, ra: 150, rb: 0, lx: -.1, ly: .1, lp: 20, rx: .3 }, { hy: .42, lean: 6, bend: 8, la: -50, lb: -80, ra: 54, rb: 84, lx: -.2, rx: .2, lk: -1, rk: 1 }].map(pose),
  ballet: [{ hy: .6, head: -4, la: -84, lb: 18, ra: 84, rb: -18, lx: -.02, lp: 56, rx: .02, rp: 56, lk: -.2, rk: .2 }, { hx: -.02, hy: .61, lean: -2, head: 6, la: -160, lb: 40, ra: 160, rb: -40, lx: 0, lp: 58, rx: .1, ry: .29, rp: 66, lk: -.2, rk: 1 }, { hx: .02, hy: .56, lean: 30, bend: -30, head: -18, la: -110, lb: 0, ra: 116, rb: 4, lx: .02, rx: -.56, ry: .5, rp: 66, lk: .2, rk: .1, rd: -1 }, { hy: .5, lean: 0, head: 4, la: -42, lb: 34, ra: 88, rb: -10, lx: -.12, rx: .12, lk: -1, rk: 1 }].map(pose),
  lock: [{ hy: .5, lean: 0, la: -62, lb: 62, ra: 62, rb: -62, lx: -.13, rx: .13, lk: -1, rk: 1 }, { hx: .04, hy: .55, lean: -6, head: 10, la: -34, lb: -96, ra: 154, rb: 6, lx: -.12, rx: .14 }, { hy: .43, lean: 6, bend: 8, head: 4, la: -74, lb: 78, ra: 74, rb: -78, lx: -.16, rx: .16, lk: -1, rk: 1 }, { hx: -.04, hy: .55, lean: 6, head: -10, la: -154, lb: -6, ra: 34, rb: 96, lx: -.14, rx: .12 }].map(pose),
  low: both([{ hx: .03, hy: .42, lean: 26, bend: 16, head: -26, la: -76, lb: 40, ra: 64, rb: -36, lx: -.17, lp: 26, rx: .18, lk: -.8, rk: 1 }, { hx: -.01, hy: .46, lean: 20, bend: 4, head: -6, la: -24, lb: -40, ra: 98, rb: 30, lx: -.17, rx: .15, ry: .12, rp: 24, lk: -1, rk: 1 }]),
  frame: [{ hx: .04, hy: .555, lean: -5, head: 6, la: -128, lb: 112, ra: 92, rb: 0, lx: -.16, lp: 20, rx: .08 }, { hx: -.02, hy: .56, lean: 4, head: -4, la: -150, lb: 118, ra: 150, rb: -118, lx: -.08, rx: .1, lp: 12 }, { hx: -.05, hy: .54, lean: 8, head: -8, la: -92, lb: 0, ra: 128, rb: -112, lx: -.08, rx: .17, rp: 22 }, { hy: .5, lean: 0, bend: -8, la: -72, lb: -88, ra: 72, rb: 88, lx: -.13, rx: .13, lk: -1, rk: 1 }].map(pose),
  jump: [{ hy: .47, lean: 6, la: -40, lb: -20, ra: 40, rb: 20, lx: -.1, rx: .1, lk: -.8, rk: .8 }, { hy: .74, la: -158, lb: 8, ra: 158, rb: -8, lx: -.16, ly: .2, lp: 48, rx: .16, ry: .2, rp: 48, lk: -.8, rk: .8 }].map(pose),
  clap: both([{ hx: .03, hy: .55, lean: 3, head: 5, la: 20, lb: 124, ra: -20, rb: -124, lx: -.09, rx: .1, rp: 16 }, { hx: -.01, hy: .54, lean: 0, la: -36, lb: -78, ra: 36, rb: 78, lx: -.09, rx: .09 }]),
  sway: both([{ hx: .05, hy: .545, lean: 7, head: 8, la: -164, lb: 22, ra: 150, rb: 14, lx: -.1, lp: 22, rx: .1 }, { hx: .02, hy: .555, lean: 2, head: 2, la: -156, lb: -6, ra: 160, rb: -4, lx: -.1, rx: .1 }]),
  stomp: both([{ hx: -.03, hy: .5, lean: -6, head: 4, la: -108, lb: -72, ra: 104, rb: 78, lx: -.1, rx: .16, ry: .24, rp: 6, lk: -.8, rk: 1 }, { hx: .02, hy: .45, lean: 4, bend: 6, la: -70, lb: -92, ra: 74, rb: 90, lx: -.13, rx: .15, lk: -1, rk: 1 }]),
};
export const loopNames = Object.keys(loops);

// The move they all share: hide your face, then throw your arm away.
const hide = { hy: .5, lean: 2, bend: 14, head: 8, la: 66, lb: 118, ra: -52, rb: -132, lx: -.13, rx: .13, lk: -1, rk: 1 };
const away = { hx: .02, hy: .53, lean: 12, bend: 8, head: 16, la: -114, lb: -4, ra: 42, rb: 128, lx: -.17, lp: 36, rx: .14, lk: -.2, rk: .8 };
export const shared = [pose(hide), pose(away), pose(f(hide, 1)), pose(f(away, 1))];

const beat = (seq, b, out) => { const n = seq.length, i = ((Math.floor(b) % n) + n) % n, t = hit(b - Math.floor(b)); return mixPose(seq[i], seq[(i + 1) % n], t, out); };
export function crowdPose(name, b, awake, together, watch = stand) {
  let p = beat(loops[name], b); 
  if (awake < 1) p = mixPose(watch, p, smooth(awake));
  if (together > 0) p = mixPose(p, beat(shared, b / 2), smooth(together));
  return p;
}
// Seated dancers do everything the others do, from the chair.
export function seated(p) { const q = p.slice(); q[1] = .375 + (p[1] - .54) * .12; q[0] = p[0] * .5; q[2] = p[2] * .6; return q; }
export const waiting = [
  pose({}), pose({ hx: .03, la: 30, lb: 78, ra: -34, rb: -74, lx: -.09, rx: .09, head: 4 }), pose({ hx: -.02, la: -30, lb: 84, ra: 12, rb: -4, head: -6, lx: -.07, rx: .1 }), pose({ hx: .02, la: -8, lb: 4, ra: 30, rb: 118, head: 10, lx: -.1, rx: .08 }),
];
