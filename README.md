# Hideaway 100

The website at hideaway100.com. Everything on `main` goes live by itself.

- `index.html` holds all the words, and the list of a hundred cities with the hour it is in each of them.
- `hideaway.css` holds the look.
- `hideaway.js` makes people dance. It is built from the files in `src/`, so change those and then run:

      npx esbuild@0.28.2 src/page.js --bundle --minify --format=esm --target=es2020,safari15 --define:TEST=false --outfile=hideaway.js

In `src/`:

- `take.js`: the first screen, one shot that never cuts. The photograph, the paint, the friends who join in Brooklyn, and then west round the world, built from the list in `index.html`. It moves sideways by itself and can be pulled along with a finger.
- `row.js`: the last row of dancers.
- `people.js`: who dances, and when. Eight beats your own way, eight beats together.
- `moves.js`, `moves.data.js` and `steps.data.js`: the dancing, and her steps across the ground. `looks.js`: clothes, hair and skin tones.
- `figure.js` and `paint.js`: the bodies and the brush.
- `stage.js`: one beat for the whole page, 123 a minute.

The hour is 13:00 UTC on Sunday 11 April 2027: 9 in the morning in Brooklyn. Every city on the list is between 7 in the morning and 9 at night at that moment, one city in each country. If the hour changes, every time in `index.html` has to change with it.

The steps are traced from recordings of real dancers. The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.

The two typefaces are used under the SIL Open Font Licence. The licences are in `fonts/`.
