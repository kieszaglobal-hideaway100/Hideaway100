import { NAMES, DATA } from './moves.data.js';
import { STEPS } from './steps.data.js';
// ── How people move ────────────────────────────────────────────────────
// Every phrase was danced by a real person wearing motion sensors, then traced here: eight beats, eight samples to a beat.
// A pose is nineteen directions (one per bone) and where the hips are, so any two can be mixed without bending a limb out of shape.
const N = 64, BONES = 19, F = BONES * 3, SIZE = F + 3;
export const names = NAMES, id = n => NAMES.indexOf(n);
// Numbers are stored as the change since the moment before.
const unpack = (raw, count, n) => Array.from({ length: count }, (_, m) => {
  const out = new Float32Array(n * SIZE); let p = m * n * (F + 6);
  for (let c = 0; c < F; c++) { let v = 0; for (let i = 0; i < n; i++) { v = (v + raw[p++]) & 255; out[i * SIZE + c] = (v > 127 ? v - 256 : v) / 127; } }
  for (let c = 0; c < 3; c++) { let v = 0; for (let i = 0; i < n; i++) { v = (v + raw[p++] + raw[p++] * 256) & 65535; out[i * SIZE + F + c] = (v > 32767 ? v - 65536 : v) / 8192; } }
  return out;
}), bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), phrases = unpack(bytes(DATA), NAMES.length, N), strides = unpack(bytes(STEPS), 6, 80);
export const pose = () => new Float32Array(SIZE);
const norm = p => { for (let i = 0; i < F; i += 3) { const l = Math.hypot(p[i], p[i + 1], p[i + 2]) || 1; p[i] /= l; p[i + 1] /= l; p[i + 2] /= l; } return p; };
export function sample(m, beat, out) {
  const A = phrases[m], t = ((beat / 8) % 1 + 1) % 1 * N, i = Math.floor(t), u = t - i, a = ((i + N - 1) % N) * SIZE, b = (i % N) * SIZE, c = ((i + 1) % N) * SIZE, d = ((i + 2) % N) * SIZE;
  const u2 = u * u, u3 = u2 * u, w0 = -.5 * u3 + u2 - .5 * u, w1 = 1.5 * u3 - 2.5 * u2 + 1, w2 = -1.5 * u3 + 2 * u2 + .5 * u, w3 = .5 * u3 - .5 * u2;
  for (let k = 0; k < SIZE; k++) out[k] = A[a + k] * w0 + A[b + k] * w1 + A[c + k] * w2 + A[d + k] * w3; return norm(out);
}
// Her way across the ground: eight beats of real travel, with a beat to spare at either end (`u` runs from -1 to 9).
export const reach = strides.map(s => s[72 * SIZE + F]);
export const strideX = (k, u) => { const t = Math.max(0, Math.min(78.999, (u + 1) * 8)), i = t | 0; return strides[k][i * SIZE + F] + (strides[k][(i + 1) * SIZE + F] - strides[k][i * SIZE + F]) * (t - i); };
export function stride(k, u, out) {
  const A = strides[k], t = Math.max(0, Math.min(78.999, (u + 1) * 8)), i = t | 0, v = t - i, a = Math.max(0, i - 1) * SIZE, b = i * SIZE, c = (i + 1) * SIZE, d = Math.min(79, i + 2) * SIZE, v2 = v * v, v3 = v2 * v, w0 = -.5 * v3 + v2 - .5 * v, w1 = 1.5 * v3 - 2.5 * v2 + 1, w2 = -1.5 * v3 + 2 * v2 + .5 * v, w3 = .5 * v3 - .5 * v2;
  for (let q = 0; q < SIZE; q++) out[q] = A[a + q] * w0 + A[b + q] * w1 + A[c + q] * w2 + A[d + q] * w3; return norm(out);
}
// Which way a body faces, and turning it.
export const facing = p => Math.atan2(p[2] + p[20], p[0] + p[18]);
export function turn(p, a) { const c = Math.cos(a), s = Math.sin(a); for (let i = 0; i < SIZE; i += 3) { const x = p[i], z = p[i + 2]; p[i] = x * c + z * s; p[i + 2] = z * c - x * s; } return p; }
// From one pose to another: every bone swings round the shortest way at an even pace. If it has to go right over to the other side, it goes by the front.
export function blend(a, b, t, out = a) {
  const fr = Math.sin(Math.PI * t) * .9;
  for (let i = 0; i < F; i += 3) {
    const ax = a[i], ay = a[i + 1], az = a[i + 2], bx = b[i], by = b[i + 1], bz = b[i + 2], c = Math.max(-1, Math.min(1, ax * bx + ay * by + az * bz)); let p = 1 - t, q = t;
    if (c < .97 && c > -.98) { const o = Math.acos(c), s = Math.sin(o); p = Math.sin((1 - t) * o) / s; q = Math.sin(t * o) / s; }
    let x = ax * p + bx * q, y = ay * p + by * q, z = az * p + bz * q, g = Math.max(0, Math.min(1, (-c - .45) / .4));
    if (g) { g = g * g * (3 - 2 * g); const u = ax * (1 - t) + bx * t, v = ay * (1 - t) + by * t, w = az * (1 - t) + bz * t + fr, l = Math.hypot(u, v, w) || 1; x += (u / l - x) * g; y += (v / l - y) * g; z += (w / l - z) * g; }
    out[i] = x; out[i + 1] = y; out[i + 2] = z;
  }
  for (let k = F; k < SIZE; k++) out[k] = a[k] + (b[k] - a[k]) * t; return norm(out);
}
// Left becomes right.
const SWAP = [0, 1, 2, 3, 4, 5, 6, 8, 7, 10, 9, 12, 11, 14, 13, 16, 15, 18, 17], tmp = new Float32Array(SIZE);
export function mirror(p) { tmp.set(p); for (let b = 0; b < BONES; b++) { const s = SWAP[b] * 3, e = b === 0 || b === 6 ? -1 : 1; p[b * 3] = -tmp[s] * e; p[b * 3 + 1] = tmp[s + 1] * e; p[b * 3 + 2] = tmp[s + 2] * e; } p[F] = -tmp[F]; return p; }

// ── A body ─────────────────────────────────────────────────────────────
// One unit is one body height. x runs along the line, y up from it, z towards you.
const L = { hipline: .088, low: .105, high: .165, neck: .05, skull: .13, shoulder: .172, upper: .152, fore: .137, hand: .068, thigh: .262, shin: .255, foot: .118 };
const J = {}; for (const k of ['hip', 'hl', 'hr', 'waist', 'neck', 'head', 'top', 'sl', 'sr', 'el', 'er', 'wl', 'wr', 'tl', 'tr', 'kl', 'kr', 'al', 'ar', 'bl', 'br', 'face']) J[k] = [0, 0, 0];
export function joints(p, yaw = 0, o = J) {
  const c = Math.cos(yaw), s = Math.sin(yaw), q = (to, from, b, l) => { const i = b * 3, x = p[i], z = p[i + 2]; to[0] = from[0] + (x * c + z * s) * l; to[1] = from[1] + p[i + 1] * l; to[2] = from[2] + (z * c - x * s) * l; };
  const r = o.hip; r[0] = p[F] * c + p[F + 2] * s; r[1] = p[F + 1]; r[2] = p[F + 2] * c - p[F] * s;
  q(o.hl, r, 0, L.hipline / 2); q(o.hr, r, 0, -L.hipline / 2); q(o.waist, r, 1, L.low); q(o.neck, o.waist, 2, L.high); q(o.head, o.neck, 3, L.neck); q(o.top, o.head, 4, L.skull); const O = [0, 0, 0]; q(o.face, O, 5, 1);
  const m = [0, 0, 0]; q(m, o.neck, 2, -.018); q(o.sl, m, 6, L.shoulder / 2); q(o.sr, m, 6, -L.shoulder / 2);
  q(o.el, o.sl, 7, L.upper); q(o.er, o.sr, 8, L.upper); q(o.wl, o.el, 9, L.fore); q(o.wr, o.er, 10, L.fore); q(o.tl, o.wl, 11, L.hand); q(o.tr, o.wr, 12, L.hand);
  q(o.kl, o.hl, 13, L.thigh); q(o.kr, o.hr, 14, L.thigh); q(o.al, o.kl, 15, L.shin); q(o.ar, o.kr, 16, L.shin); q(o.bl, o.al, 17, L.foot); q(o.br, o.ar, 18, L.foot); return o;
}
export const newJoints = () => { const o = {}; for (const k in J) o[k] = [0, 0, 0]; return o; };
