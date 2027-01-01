// People, by what they put on that morning. Paint, not portraits.
export const HER = { skin: '#fbae72', sleeve: '#f03a17', sleeves: .8, fore: '#ff9a0a', hand: '#e5210f', thumb: '#ff4fa0', legs: '#0b55c4', edge: '#1fa79a', patch: '#16264f', shoe: '#e5210f', sock: '#ff4fa0', hair: '#e5210f', style: 'curls', top: '#efece4', crop: true, band: '#16264f', braces: '#16264f' };
const S = { umber: '#5a2e1c', cocoa: '#7b4325', chestnut: '#9c5a31', amber: '#c4814a', honey: '#dda06a', sand: '#efbf92', rose: '#f2b7a0' };
const H = { ink: '#1b1a22', bark: '#3b2417', rust: '#a6431b', straw: '#e2ae4c', silver: '#b9bcc4', plum: '#5c2350' };
const C = { cobalt: '#0b55c4', navy: '#16264f', teal: '#1fa79a', pink: '#ff4fa0', orange: '#ff8a0a', red: '#e5210f', sun: '#ffc21a', leaf: '#2f8f4e', mint: '#8fd3b6', lilac: '#a58be0', violet: '#6a3fc0', sky: '#5cb3ea', brick: '#b8492a', milk: '#e4e8ea', slate: '#4a566e', clay: '#d6704a', wine: '#8c1d3f' };
export const looks = [
  { skin: S.cocoa, top: C.sun, sleeves: 0, legs: '#dfe5ea', wide: 1, shoe: S.cocoa, hair: H.ink, style: 'crop', band: C.leaf, move: 'ginga' },
  { skin: S.chestnut, top: C.orange, sleeves: .5, sleeve: C.orange, legs: C.wine, skirt: 1.55, skirt2: C.red, cut: 0, shoe: S.chestnut, hair: H.ink, style: 'bun', move: 'ballet' },
  { skin: S.honey, top: C.violet, sleeves: 1.9, sleeve: C.violet, legs: C.navy, shoe: C.slate, hair: H.ink, style: 'cap', move: 'lock' },
  { skin: S.rose, top: C.teal, sleeves: 0, legs: C.slate, shoe: C.orange, hair: H.straw, style: 'bob', move: 'frame' },
  { skin: S.sand, top: C.navy, sleeves: .6, sleeve: C.navy, legs: C.red, shoe: C.slate, hair: H.rust, style: 'crop', move: 'twostep' },
  { skin: S.umber, top: C.pink, sleeves: 0, legs: C.cobalt, shoe: C.sun, hair: H.ink, style: 'afro', move: 'low' },
  { skin: S.umber, top: C.milk, sleeves: .6, sleeve: C.milk, legs: C.leaf, wide: 1, shoe: C.red, hair: H.bark, style: 'braids', move: 'stomp' },
  { skin: S.amber, top: C.red, stripe: C.milk, sleeves: 1.9, sleeve: C.red, legs: C.navy, shoe: C.slate, hair: H.ink, style: 'hat', move: 'clap' },
  { skin: S.honey, top: C.mint, sleeves: 1.9, sleeve: C.mint, legs: C.lilac, skirt: 1.86, skirt2: C.violet, cut: 2, shoe: C.navy, hair: C.violet, style: 'scarf', move: 'sway' },
  { skin: S.cocoa, top: C.cobalt, sleeves: .6, sleeve: C.cobalt, legs: C.clay, shoe: C.milk, hair: H.ink, style: 'bald', beard: H.ink, big: 1.16, move: 'twostep' },
  { skin: S.sand, top: C.sky, sleeves: .55, sleeve: C.sky, legs: C.sun, cut: .9, shoe: C.red, hair: H.bark, style: 'crop', size: .66, move: 'jump' },
  { skin: S.amber, top: C.leaf, sleeves: .6, sleeve: C.leaf, legs: C.navy, shoe: C.orange, hair: H.ink, style: 'long', wheels: 1, chair: C.red, move: 'sway' },
  { skin: S.rose, top: C.lilac, sleeves: 1.9, sleeve: C.lilac, legs: C.slate, skirt: 1.4, skirt2: C.navy, cut: 0, shoe: C.wine, hair: H.silver, style: 'bun', move: 'clap', size: .95 },
  { skin: S.chestnut, top: C.sun, sleeves: .55, sleeve: C.sun, legs: C.pink, cut: 1, shoe: C.milk, hair: H.ink, style: 'afro', size: .72, move: 'jump' },
  { skin: S.honey, top: C.milk, stripe: C.navy, sleeves: 1.9, sleeve: C.milk, legs: C.brick, wide: 1, shoe: C.navy, hair: H.ink, style: 'bob', move: 'frame' },
  { skin: S.umber, top: C.orange, sleeves: 0, sash: C.violet, legs: C.violet, skirt: 1.7, skirt2: C.orange, cut: 0, shoe: S.umber, hair: C.orange, style: 'bun', move: 'stomp' },
  { skin: S.amber, top: C.slate, sleeves: 1.9, sleeve: C.slate, legs: C.navy, shoe: C.navy, hair: H.silver, style: 'crop', beard: H.silver, move: 'twostep' },
  { skin: S.cocoa, top: C.teal, sleeves: .6, sleeve: C.teal, legs: C.sun, wide: 1, shoe: C.red, hair: H.ink, style: 'long', move: 'sway' },
  { skin: S.sand, top: C.red, sleeves: 0, legs: C.navy, cut: 1.2, shoe: C.milk, hair: H.ink, style: 'crop', move: 'cartwheel' },
  { skin: S.chestnut, top: C.violet, sleeves: .6, sleeve: C.violet, legs: C.teal, shoe: C.pink, hair: H.plum, style: 'curls', big: 1.12, move: 'lock' },
];

// Ninety-nine different people from twenty ways of dressing.
const skins = Object.values(S), hairs = [H.ink, H.ink, H.bark, H.ink, H.rust, H.straw, H.silver, H.plum], cloth = ['#0b55c4', '#1fa79a', '#ff4fa0', '#ff8a0a', '#e5210f', '#ffc21a', '#2f8f4e', '#8fd3b6', '#a58be0', '#6a3fc0', '#5cb3ea', '#b8492a', '#d6704a', '#8c1d3f', '#e4e8ea'], below = ['#0b55c4', '#16264f', '#4a566e', '#2f8f4e', '#b8492a', '#1fa79a', '#8c1d3f', '#6a3fc0', '#e5210f', '#ffc21a', '#16264f'], shoes = ['#4a566e', '#e5210f', '#ff8a0a', '#ffc21a', '#16264f', '#ff4fa0', '#1fa79a'];
export function person(i, rnd) {
  const base = looks[i % looks.length]; if (i < looks.length) return { ...base, v: i % 3 };
  const p = a => a[Math.floor(rnd() * a.length)], o = { ...base, v: i % 3 }; o.skin = p(skins); o.top = p(cloth); if (o.sleeve) o.sleeve = o.top; do o.legs = p(below); while (o.legs === o.top);
  if (o.skirt2) { do o.skirt2 = p(cloth); while (o.skirt2 === o.legs); } o.shoe = p(shoes); o.hair = o.style === 'scarf' ? p(cloth) : o.style === 'cap' || o.style === 'hat' ? p(['#1b1a22', '#e5210f', '#16264f', '#ffc21a']) : p(hairs); if (o.sash) do o.sash = p(cloth); while (o.sash === o.top); if (o.stripe) o.stripe = o.top === '#e4e8ea' ? '#16264f' : '#f3f4f2'; if (o.band) o.band = p(cloth); if (o.beard) o.beard = o.hair;
  o.face = rnd() < .5 ? 1 : -1; return o;
}
