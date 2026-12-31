import { curtain } from './bow.js';
import { start, rest, follow, setDock, timeline, debug } from './main.js';
const $ = s => document.querySelector(s), root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
curtain($('.bow'), calm);
if (calm) rest(); else { start('her.webp'); $('.dial').addEventListener('click', () => follow()); }

// The song plays from Kiesza's own video on YouTube. Nothing loads until someone asks for it.
const play = $('.play'), player = $('.player'), hole = $('.player div');
const song = on => {
  if (on) { const f = document.createElement('iframe'); f.src = 'https://www.youtube-nocookie.com/embed/ESXgJ9-H-2U?autoplay=1&playsinline=1&rel=0'; f.title = 'Kiesza, Hideaway, official video'; f.allow = 'autoplay; encrypted-media; picture-in-picture'; f.referrerPolicy = 'strict-origin-when-cross-origin'; f.allowFullscreen = true; hole.replaceChildren(f); }
  else hole.replaceChildren();
  player.hidden = !on; root.classList.toggle('playing', on); play.textContent = on ? 'Stop the song' : 'Play the song';
  if (!calm) { setDock(on && innerWidth < 760 ? player.offsetHeight : 0); if (on && debug.at < timeline.go) setTimeout(() => { if (!player.hidden) follow(true); }, 1600); }
};
play.addEventListener('click', () => song(player.hidden));
$('.player button').addEventListener('click', () => { song(false); if (!calm || play.getClientRects().length) play.focus({ preventScroll: true }); });
if (TEST) window.W = { timeline, debug, follow };
