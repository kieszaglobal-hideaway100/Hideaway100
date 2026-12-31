# Hideaway 100

The website at hideaway100.com. Everything on `main` goes live by itself.

- `index.html` holds all the words below the walk.
- `hideaway.css` holds the look.
- `hideaway.js` draws the walk. It is built from the files in `src/`, so change those and then run:

      npx esbuild@0.28.2 src/page.js --bundle --minify --format=esm --target=es2020,safari15 --define:TEST=false --outfile=hideaway.js

In `src/`:

- `world.js`: the places, their clock times, the height of the sun over each one at 14:00 UTC on 11 April 2027, the buildings, and the sentence on the walls. If the sentence changes, change the hidden copy in `index.html` too (`class="said"`), because that is what screen readers read.
- `moves.js`: the dancing.
- `looks.js`: the clothes, hair and skin tones.
- `rig.js` and `paint.js`: the bodies and the brush.
- `main.js`: the camera. `bow.js`: the curtain call at the end.

The two typefaces are used under the SIL Open Font Licence. The licences are in `fonts/`.
