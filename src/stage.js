// ── One beat for the whole page ────────────────────────────────────────
// Everything on the page dances to the same count: 123 beats a minute, the speed of the song.
export const BPS = 123 / 60;
const scenes = []; let zero = 0, held = false, heldAt = 0, running = false, last = 0, slow = 16, tick = 0;
export const cost = [], quality = { level: 0 };            // 0 full, 1 rows take turns, 2 softer too
export const setBeat = (beat, ms) => { zero = ms - beat / BPS * 1000; };
export const beatAt = ms => (held ? heldAt : ms - zero) / 1000 * BPS;
export const hold = on => { const now = performance.now(); if (on && !held) { heldAt = now - zero; held = true; } else if (!on && held) { zero = now - heldAt; held = false; } return held; };
function frame(ms) {
  if (!running) return; const live = scenes.filter(s => s.live && (s.seen || !s.ready)); if (document.hidden || !scenes.some(s => s.live)) { running = false; return; } requestAnimationFrame(frame); if (ms - last < 11) return;
  const dt = ms - last; last = ms; if (dt < 200) slow += (dt - slow) * .04; if (slow > 27 && quality.level < 2 && ++tick > 90) { quality.level++; tick = 0; slow = 16; for (const s of scenes) s.soften?.(); }
  const t0 = (typeof TEST !== "undefined" && TEST) ? performance.now() : 0, b = beatAt(ms), turn = frame.n = (frame.n || 0) + 1; live.forEach((s, i) => { if (!held || s.once !== heldAt) { if (quality.level === 0 || s.lead || (turn + i) % 2 === 0) { s.draw(b, ms); s.ready = true; } if (held && turn % 4 === 0) s.once = heldAt; } });
  if (typeof TEST !== "undefined" && TEST) cost.push(performance.now() - t0);
}
const wake = () => { if (!running && !document.hidden && scenes.some(s => s.live)) { running = true; last = performance.now() - 16; requestAnimationFrame(frame); } };
document.addEventListener('visibilitychange', wake);
const io = new IntersectionObserver(es => { for (const e of es) { const s = e.target.scene; s.live = e.isIntersecting; if (!s.live) { s.ready = false; s.sleep?.(); } } wake(); }, { rootMargin: '14% 0px' }), eyes = new IntersectionObserver(es => { for (const e of es) e.target.scene.seen = e.isIntersecting; });
export const add = (el, scene) => { el.scene = scene; scenes.push(scene); io.observe(el); eyes.observe(el); return scene; };
export const drop = el => { const i = scenes.indexOf(el.scene); if (i >= 0) scenes.splice(i, 1); io.unobserve(el); eyes.unobserve(el); };
