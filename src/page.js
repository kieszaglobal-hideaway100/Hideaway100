import { hero } from './hero.js';
import { day } from './day.js';
import { lastRow } from './row.js';
import { shelfSize } from './paint.js';
import { hold, quality, beatAt, setBeat, cost } from './stage.js';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
root.classList.toggle('calm', calm);
let opening = null; hero($('.hero'), 'her.webp', calm).then(h => { opening = h; root.classList.add('ready'); });
$('.again-top').addEventListener('click', () => opening?.replay());
const wall = day($('.day'), calm); lastRow($('.bow'), calm);

// Everyone stops where they are, or goes on.
for (const b of $$('.still')) b.addEventListener('click', () => { const on = hold(b.textContent === 'Hold still'); for (const x of $$('.still')) x.textContent = on ? 'Dance again' : 'Hold still'; });

// The song plays from Kiesza's own video on YouTube. Nothing loads until someone asks for it.
const plays = $$('.play'), player = $('.player'), hole = $('.player div');
const song = (on, from) => {
  if (on) { const f = document.createElement('iframe'); f.src = 'https://www.youtube-nocookie.com/embed/ESXgJ9-H-2U?autoplay=1&playsinline=1&rel=0'; f.title = 'Kiesza, Hideaway, official video'; f.allow = 'autoplay; encrypted-media; picture-in-picture'; f.referrerPolicy = 'strict-origin-when-cross-origin'; f.allowFullscreen = true; hole.replaceChildren(f); } else hole.replaceChildren();
  player.hidden = !on; root.classList.toggle('playing', on); for (const p of plays) p.textContent = on ? 'Stop the song' : p.dataset.say; if (!on) from?.focus({ preventScroll: true });
};
let asked = null; for (const p of plays) p.addEventListener('click', () => { asked = p; const on = player.hidden; song(on, p); if (on && p.closest('.day')) glide(true); });
$('.player button').addEventListener('click', () => song(false, asked));

// Down the line in one take: the page moves by itself until the night, or until you touch it.
let gliding = 0; const night = $('.night');
function glide(on) {
  if (!on || calm) { gliding = 0; return; } let y = scrollY, t = 0, last = 0; const me = gliding = Math.random(), end = () => night.getBoundingClientRect().top + scrollY - innerHeight * .34, speed = Math.max(30, innerHeight / 22);
  const step = ms => { if (gliding !== me) return; const dt = Math.min(.05, last ? (ms - last) / 1000 : 0); last = ms; t += dt; if (Math.abs(scrollY - y) > 5 || player.hidden) { gliding = 0; return; } y += speed * Math.min(1, t / 1.6) * dt; if (y >= end()) { gliding = 0; return; } scrollTo({ top: y, behavior: 'instant' }); requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
for (const e of ['wheel', 'touchstart', 'keydown', 'mousedown']) addEventListener(e, v => { if (gliding && !v.target.closest?.('.play, .player, .still')) glide(false); }, { passive: true });
if (TEST) window.W = { wall, quality, cost, shelfSize, beat: () => beatAt(performance.now()), setBeat: b => setBeat(b, performance.now()), get gliding() { return !!gliding; } };
