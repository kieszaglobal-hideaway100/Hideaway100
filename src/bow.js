import { brush, lay, rand, clamp, smooth } from './paint.js';
import { paintDancer, joints } from './rig.js';
import { crowdPose, seated } from './moves.js';
import { HER, person } from './looks.js';

// The curtain call: everyone back on one street. Eight beats each their own way, eight beats together.
export function curtain(box, calm) {
  const c = box.querySelector('canvas'), g = c.getContext('2d'), r = rand(41); let W, V, D, on = false, prev = 0, beat = 8, row = [];
  const cast = Array.from({ length: 41 }, (_, i) => { const d = i - 20, who = d ? person((i * 7) % 40, r) : { ...HER, move: 'twostep' }; return { d, who, size: (who.size || 1) * (d ? .93 + r() * .1 : 1.04), off: r() < .3 ? 1 : 0 }; });
  const fit = () => { W = box.clientWidth; V = box.clientHeight; D = Math.min(devicePixelRatio || 1, 2); c.width = W * D; c.height = V * D; const n = Math.ceil(W / 2 / (V * .37)) + 1; row = cast.filter(p => Math.abs(p.d) <= n).sort((a, b) => Math.abs(b.d) - Math.abs(a.d)); };
  const draw = () => {
    g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, V); const H = V * .66, y = V * .935, w = H * .062, part = ((beat % 16) + 16) % 16, all = calm ? 1 : smooth(part, 7.4, 8.4) * (1 - smooth(part, 15.4, 16));
    for (let x = -30, i = 0; x < W; x += 600, i++) lay(g, brush('#e5210f', 'line', i % 3), x, y + w * .32, x + 632, y + w * .32, w);
    for (const p of row) { let q = crowdPose(p.who.move, beat + p.off * (1 - all), 1, all); if (p.who.wheels) q = seated(q); const h = H * p.size; g.save(); g.translate(W / 2 + p.d * V * .37, y); paintDancer(g, p.who, joints(q), h, { sway: Math.sin(beat * Math.PI) * .4 }); g.restore(); }
  };
  const tick = t => { if (!on) return; requestAnimationFrame(tick); beat += Math.min(.1, (t - prev) / 1000) * 123 / 60; prev = t; draw(); };
  let made = false; const wake = () => { if (!made) { made = true; fit(); if (calm) { beat = 9.92; draw(); } addEventListener('resize', () => { if (box.clientWidth !== W) { fit(); draw(); } }); } };
  new IntersectionObserver(([e]) => { if (e.isIntersecting) { wake(); if (!calm && !on) { on = true; prev = performance.now(); requestAnimationFrame(tick); } } else on = false; }, { rootMargin: '20% 0px' }).observe(box);
}
