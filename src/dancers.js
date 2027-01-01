/*! The dancing is traced from recordings of real dancers. The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217. */
// The two places people dance on hideaway100.com: the line under the opening photograph, and the last row above the footer.
// ../dancers.js is built from this file. After a change here, run this from the top folder:
//   npx esbuild@0.28.2 src/dancers.js --bundle --minify --format=esm --target=es2020,safari15 --define:TEST=false --outfile=dancers.js
import { line } from './line.js';
import { lastRow } from './row.js';
import { hold, quality, beatAt, setBeat, cost } from './stage.js';
import { shelfSize } from './paint.js';
const strip = document.querySelector('.dancers'), end = document.querySelector('.dancers-end');
try {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, shot = line(strip, calm); lastRow(end, calm);

  // A button to stop everyone, for those who need it. It shows when the picture is touched, pointed at or reached with the Tab key.
  const halt = strip.querySelector('.halt'); let still = false, seen = 0; if (calm) halt.remove();
  const settle = () => hold(still || !!document.querySelector('dialog[open]'));
  halt.addEventListener('click', () => { still = !still; settle(); halt.classList.toggle('go', still); halt.setAttribute('aria-label', still ? 'Let them dance' : 'Pause the dancers'); });
  strip.addEventListener('pointerdown', () => { strip.classList.add('near'); clearTimeout(seen); seen = setTimeout(() => strip.classList.remove('near'), 3200); });
  // Nobody dances behind an open panel.
  const watch = new MutationObserver(settle); for (const d of document.querySelectorAll('dialog')) watch.observe(d, { attributes: true, attributeFilter: ['open'] });
  if (TEST) window.W = { quality, cost, shelfSize, shot, beat: () => beatAt(performance.now()), setBeat: b => setBeat(b, performance.now()) };
} catch (e) { strip.remove(); end.remove(); throw e; }   // if anything goes wrong, the page is simply the page it was
