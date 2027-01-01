import { id, sample, mirror, blend, joints, pose, newJoints, facing, turn } from './moves.js';
import { HER, person } from './looks.js';
import { rand, smooth, mix } from './paint.js';
// ── Who dances, and when ───────────────────────────────────────────────
// Sixteen beats to a round: eight your own way, eight together. Nobody does the same thing two rounds running.
const BIG = ['hop', 'leap', 'high', 'fan', 'line', 'kicks', 'pop', 'toprock', 'strut', 'ballet', 'squat', 'splits', 'footwork'], WARM = ['salsa1', 'whirl', 'twist', 'salsa3', 'arc', 'side', 'salsa4', 'charleston', 'reach', 'salsa2', 'lift', 'easy', 'sweep', 'salsa5'];
const EASY = ['salsa2', 'arc', 'easy', 'twist', 'charleston', 'salsa5', 'side', 'whirl'], KID = ['kicks', 'hop', 'twist', 'leap', 'strut', 'squat'], CHAIR = ['arc', 'side', 'reach', 'twist', 'hop'];
const F = 57;
export const her = { look: HER, set: ['hop', 'whirl', 'leap', 'salsa3', 'high', 'ballet'].map(id), phase: 0, yaw: 0, size: 1.02, off: 0 };
const bright = ['#ff8a0a', '#ffc21a', '#ff4fa0', '#1fa79a', '#e4e8ea', '#5cb3ea', '#8fd3b6', '#a58be0', '#e5210f', '#f0784a'];
export function dancer(i, r, night = false) {
  const look = { ...person(i, r) }; delete look.move; delete look.face; let pool = look.wheels ? CHAIR : look.size < .8 ? KID : look.hair === '#b9bcc4' ? EASY : i % 2 ? WARM : look.skirt ? BIG.slice(0, 10) : BIG;
  if (look.size < .8) { look.headSize = 1.3; if (look.hair === '#b9bcc4') look.hair = '#3b2417'; }
  if (night) { const dull = c => /^#(16264f|4a566e|0b55c4|8c1d3f|6a3fc0)$/.test(c || ''), swap = k => { if (dull(look[k])) look[k] = bright[Math.floor(r() * bright.length)]; }; ['legs', 'skirt2', 'shoe', 'chair'].forEach(swap); if (dull(look.top)) { look.top = bright[Math.floor(r() * bright.length)]; if (look.sleeve) look.sleeve = look.top; } if (look.style === 'cap' || look.style === 'hat' || look.style === 'scarf') swap('hair'); if (look.legs === look.top) look.legs = '#e4e8ea'; }
  const k = Math.floor(r() * pool.length), n = pool.length; return { look, set: [0, 1, 2, 3].map(q => id(pool[(k + q * 3 + (q > 1 ? 1 : 0)) % n])), phase: Math.floor(r() * 8), flip: r() < .5, yaw: look.wheels ? .1 : (r() - .5) * .8, size: (look.size || 1) * mix(.94, 1.03, r()), off: (r() - .5) * .1 };
}
const A = pose(), B = pose(), J = newJoints(), JA = newJoints(), JB = newJoints(), lowest = j => Math.min(j.bl[1], j.br[1], j.al[1] - .042, j.ar[1] - .042);
// Halfway between two poses. Someone with their back to us turns round on the way, always the same way round, and feet stay on the line.
export function meld(a, b, w, yaw, who, out) {
  const floor = lowest(joints(a, 0, JA)) * (1 - w) + lowest(joints(b, 0, JB)) * w, fa = facing(a), fb = facing(b), c = who.spin ?? 0, d = c + Math.atan2(Math.sin(fb - fa - c), Math.cos(fb - fa - c)), mid = fa + d * w, xa = a[F], xb = b[F]; who.spin = d;
  a[F] = b[F] = 0; turn(a, fa - mid); turn(b, fb - mid); a[F] += xa; b[F] += xb; blend(a, b, w); joints(a, yaw, out); const up = floor - lowest(out); for (const k in out) if (k !== 'face') out[k][1] += up; return out;
}
export function act(p, beat, out = J) {
  const q = ((beat - 4) % 16 + 16) % 16 + 4, w = smooth(q, 7.5, 8.45) * (1 - smooth(q, 15.45, 16.4)), round = Math.floor((beat + 4) / 16), own = p.set[((round % p.set.length) + p.set.length) % p.set.length], seat = P => { if (p.look.wheels) { P[0] = 1; P[1] = P[2] = 0; P[F] = 0; P[F + 1] = .385; P[F + 2] = 0; } return P; };
  if (w < 1) { sample(own, beat + p.phase, A); if (p.flip) mirror(A); } if (w > 0) sample(0, beat + p.off, B);
  if (w > 0 && w < 1) return p.look.wheels ? joints(seat(blend(A, B, w)), p.yaw, out) : meld(A, B, w, p.yaw, p, out);
  p.spin = null; return joints(seat(w ? B : A), p.yaw, out);
}
export const lean = (p, beat) => Math.sin((beat + p.phase) * Math.PI) * .45;
export const castOf = (n, seed, night = () => false) => { const r = rand(seed); return Array.from({ length: n }, (_, i) => dancer(i, r, night(i))); };
