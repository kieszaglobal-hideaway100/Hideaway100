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
export function act(p, beat, out = J) {
  const q = ((beat - 4) % 16 + 16) % 16 + 4, w = smooth(q, 7.5, 8.45) * (1 - smooth(q, 15.45, 16.4)), round = Math.floor((beat + 4) / 16), own = p.set[((round % p.set.length) + p.set.length) % p.set.length];
  if (w < 1) { sample(own, beat + p.phase, A); if (p.flip) mirror(A); } if (w > 0) sample(0, beat + p.off, B);
  const P = w >= 1 ? B : A, between = w > 0 && w < 1 && !p.look.wheels; let floor = 0; if (between) floor = lowest(joints(A, 0, JA)) * (1 - w) + lowest(joints(B, 0, JB)) * w; 
  if (w > 0 && w < 1) {                          // someone with their back to us turns round on the way, always the same way round
    const a = facing(A), b = facing(B), near = (v, c) => c + Math.atan2(Math.sin(v - c), Math.cos(v - c)), d = near(b - a, p.spin ?? 0); p.spin = d; const mid = a + d * w; turn(A, a - mid); turn(B, b - mid); blend(A, B, w);
  } else p.spin = null; if (p.look.wheels) { P[0] = 1; P[1] = P[2] = 0; P[F] = 0; P[F + 1] = .385; P[F + 2] = 0; }
  joints(P, p.yaw, out); if (between) { const d = floor - lowest(out); for (const k in out) if (k !== 'face') out[k][1] += d; } return out;   // feet stay on the line while the body changes its mind
}
export const lean = (p, beat) => Math.sin((beat + p.phase) * Math.PI) * .45;
export const castOf = (n, seed, night = () => false) => { const r = rand(seed); return Array.from({ length: n }, (_, i) => dancer(i, r, night(i))); };
