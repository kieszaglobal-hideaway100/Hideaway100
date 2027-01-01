import { take } from './take.js';
import { lastRow } from './row.js';
import { hold, quality, beatAt, setBeat, cost } from './stage.js';
import { shelfSize } from './paint.js';
const $ = s => document.querySelector(s), root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
root.classList.toggle('calm', calm);
let shot = null; take($('.take'), 'her.webp', calm).then(t => { shot = t; root.classList.add('ready'); if (TEST) window.W.shot = t; }); lastRow($('.bow'), calm);
$('.again').addEventListener('click', () => shot?.replay());

// Everyone stops where they are, or goes on.
const pause = $('.pause'); pause.addEventListener('click', () => { const on = hold(!root.classList.contains('held')); root.classList.toggle('held', on); pause.setAttribute('aria-label', on ? 'Let them dance' : 'Pause the dancing'); });

// The song plays from Kiesza's own video on YouTube. Nothing loads until someone asks for it.
const play = $('.play'), player = $('.player'), hole = $('.player div');
const song = on => {
  if (on) { const f = document.createElement('iframe'); f.src = 'https://www.youtube-nocookie.com/embed/ESXgJ9-H-2U?autoplay=1&playsinline=1&rel=0'; f.title = 'Kiesza, Hideaway, official video'; f.allow = 'autoplay; encrypted-media; picture-in-picture'; f.referrerPolicy = 'strict-origin-when-cross-origin'; f.allowFullscreen = true; hole.replaceChildren(f); } else hole.replaceChildren();
  player.hidden = !on; root.classList.toggle('playing', on); play.textContent = on ? 'Stop the song' : 'Play the song'; shot?.dock(on ? player.offsetHeight : 0);
};
play.addEventListener('click', () => song(player.hidden));
$('.player button').addEventListener('click', () => { song(false); play.focus({ preventScroll: true }); });
if (TEST) window.W = { quality, cost, shelfSize, beat: () => beatAt(performance.now()), setBeat: b => setBeat(b, performance.now()) };
