import { lay, oneLine } from './paint.js';
import { paintDancer } from './figure.js';
import { act, lean, her, castOf } from './people.js';
import { add, quality } from './stage.js';
export const sharp = (w, h) => Math.min(devicePixelRatio || 1, 2, Math.sqrt(3.4e6 / (w * h))) * (quality.level > 1 ? .7 : 1);
export const red = (g, D, x0, x1, y, w, v = 0) => lay(g, oneLine((x1 - x0) * D, w * D, '#e5210f', v % 3), x0, y, x1, y, w);
export function person(g, D, p, x, y, H, beat, r = 1) { paintDancer(g, p.look, act(p, beat), H * p.size, D, x * D, y * D, r, lean(p, beat)); }

// The last row: everyone back on one street, with her in the middle.
export function lastRow(box, calm) {
  const c = box.querySelector('canvas'), g = c.getContext('2d'), cast = castOf(30, 41); let W, V, D, row = [];
  const fit = () => { W = box.clientWidth; V = box.clientHeight; D = sharp(W, V); c.width = W * D; c.height = V * D; const H = V * .7, gap = H * .62, n = Math.ceil(W / 2 / gap); row = []; for (let d = n; d > 0; d--) for (const s of [-1, 1]) row.push([cast[(d * 2 + (s > 0 ? 1 : 0)) % 30], s * d * gap]); row.push([her, 0]); };
  const draw = beat => { const H = V * .7, y = V * .945; g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, V); red(g, D, -30, W + 30, y + H * .018, H * .046); for (const [p, x] of row) person(g, D, p, W / 2 + x, y, H, beat); };
  fit(); const s = add(box, { draw: b => draw(calm ? 10.4 : b), soften: fit }); addEventListener('resize', () => { if (box.clientWidth !== W) { fit(); draw(calm ? 10.4 : 10.4); } }); return s;
}
