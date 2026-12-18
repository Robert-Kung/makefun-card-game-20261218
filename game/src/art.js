// art.js — inline SVG for the shapes the UI recolours (suit emblems, keyword glyphs, lantern pips)
// plus <img> hooks for the painted assets under game/art/: 40 bespoke card illustrations,
// 4 rivals × 4 mood portraits and the static interface plates (art/ui/).
// Inline SVG uses flat fills only (no gradient ids), so every copy renders identically.

import { SUITS } from './cards.js';

const IVORY = '#FFF8E7';
const BRASS = '#D9A441';
const BRASS_DEEP = '#7A5A1E';

const svg = (viewBox, body, cls = '') => `<svg class="${cls}" viewBox="${viewBox}" aria-hidden="true">${body}</svg>`;

// ---------------------------------------------------------------- suit emblems (100×100)

function flame(c, deep, light) {
  return `<path d="M50 4C56 20 70 28 76 44C82 60 80 78 68 88C60 95 40 95 32 88C20 78 18 60 26 46C30 39 34 36 36 28C42 36 42 42 44 48C48 34 44 18 50 4Z" fill="${c}" stroke="${deep}" stroke-width="3.5" stroke-linejoin="round"/>
<path d="M52 46C58 58 66 64 64 76C62 86 56 90 50 90C42 90 36 84 37 75C38 66 46 62 46 54C50 58 50 62 52 64C54 58 52 52 52 46Z" fill="${light}"/>
<ellipse cx="50" cy="80" rx="6" ry="8" fill="${IVORY}" opacity=".9"/>`;
}

function wave(c, deep, light) {
  return `<path d="M6 70C16 70 22 62 26 50C32 30 50 16 70 18C86 20 96 34 92 48C89 58 78 62 71 56C66 52 67 44 74 43C70 36 58 38 53 50C47 66 56 80 76 80L94 80L94 92L6 92Z" fill="${c}" stroke="${deep}" stroke-width="3.5" stroke-linejoin="round"/>
<path d="M30 50C36 32 52 24 68 25" fill="none" stroke="${light}" stroke-width="4" stroke-linecap="round"/>
<path d="M10 86C20 81 28 90 38 85S58 81 68 86" fill="none" stroke="${IVORY}" stroke-width="3" stroke-linecap="round" opacity=".85"/>
<circle cx="80" cy="30" r="3.5" fill="${IVORY}"/><circle cx="88" cy="38" r="2.5" fill="${IVORY}"/>`;
}

function feather(c, deep, light, angle) {
  return `<g transform="rotate(${angle} 50 58)"><path d="M50 4C64 20 68 50 56 80L52 94L48 94L44 80C32 50 36 20 50 4Z" fill="${c}" stroke="${deep}" stroke-width="3" stroke-linejoin="round"/>
<path d="M50 12L50 98" stroke="${deep}" stroke-width="3" stroke-linecap="round"/>
<path d="M50 30L61 23M50 46L64 39M50 62L62 56M50 36L39 29M50 52L37 46" stroke="${light}" stroke-width="2.5" stroke-linecap="round"/></g>`;
}

function coin(c, deep, light) {
  let rays = '';
  for (let k = 0; k < 12; k += 1) {
    const a = (k * Math.PI) / 6;
    const pt = (r, da) => `${(50 + r * Math.cos(a + da)).toFixed(1)} ${(50 + r * Math.sin(a + da)).toFixed(1)}`;
    rays += `M${pt(47, 0)}L${pt(31, 0.2)}L${pt(31, -0.2)}Z`;
  }
  return `<path d="${rays}" fill="${c}" stroke="${deep}" stroke-width="2" stroke-linejoin="round"/>
<circle cx="50" cy="50" r="30" fill="${c}" stroke="${deep}" stroke-width="3.5"/>
<circle cx="50" cy="50" r="23" fill="none" stroke="${light}" stroke-width="3"/>
<rect x="42" y="42" width="16" height="16" transform="rotate(45 50 50)" fill="${deep}"/>
<circle cx="40" cy="38" r="4" fill="${IVORY}" opacity=".8"/>`;
}

/** The suit's emblem. `mono` paints the whole shape in one colour (wax seal embossing, tiny marks). */
export function suitEmblem(suitId, { mono = null, cls = 'emblem' } = {}) {
  const s = SUITS[suitId];
  const c = mono || s.color;
  const deep = mono || s.deep;
  const light = mono ? mono : s.glow;
  let body;
  if (suitId === 'ember') body = flame(c, deep, light);
  else if (suitId === 'tide') body = wave(c, deep, light);
  else if (suitId === 'gale') body = feather(c, deep, light, -24) + feather(c, deep, light, 24);
  else body = coin(c, deep, light);
  return svg('0 0 100 100', body, cls);
}

// ---------------------------------------------------------------- keyword archetype glyphs (24×24)

const GLYPHS = {
  PIERCE: `<path d="M3 21L17 7" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><path d="M13 4L21 3L20 11Z" fill="currentColor"/><path d="M5 15L9 19" stroke="currentColor" stroke-width="2"/>`,
  WARD: `<path d="M12 2L21 5V11C21 17 17 20.5 12 22C7 20.5 3 17 3 11V5Z" fill="currentColor"/><path d="M12 6V18M7 11H17" stroke="${IVORY}" stroke-width="2"/>`,
  SURGE: `<path d="M4 13L12 5L20 13M4 20L12 12L20 20" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`,
  DRAW: `<rect x="3" y="6" width="11" height="15" rx="2" fill="currentColor" opacity=".55" transform="rotate(-12 8 13)"/><rect x="9" y="3" width="11" height="15" rx="2" fill="currentColor"/><path d="M14.5 7V14M11 10.5H18" stroke="${IVORY}" stroke-width="2"/>`,
  CATALYST: `<circle cx="12" cy="12" r="6.5" fill="none" stroke="currentColor" stroke-width="3"/><path d="M12 1.5V5M12 19V22.5M1.5 12H5M19 12H22.5M4.5 4.5L7 7M17 17L19.5 19.5M19.5 4.5L17 7M7 17L4.5 19.5" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><circle cx="12" cy="12" r="2.2" fill="currentColor"/>`,
};

export function keywordGlyph(kw) {
  return svg('0 0 24 24', GLYPHS[kw] || GLYPHS.SURGE, 'glyph');
}

// ---------------------------------------------------------------- HUD icon (tinted by CSS currentColor)

export function lanternIcon(cls = 'lantern-icon') {
  return svg(
    '0 0 24 34',
    `<path d="M12 0.5V4" stroke="${BRASS_DEEP}" stroke-width="2"/><path d="M6 5H18L16 9H8Z" fill="${BRASS}"/>
<rect x="6" y="9" width="12" height="17" rx="4" fill="currentColor" stroke="${BRASS}" stroke-width="1.6"/>
<path d="M12 13C14 16 15 18 12 22C9 18 10 16 12 13Z" fill="#FFF4C8" opacity=".9"/>
<path d="M8 26H16L17 30H7Z" fill="${BRASS}"/>`,
    cls,
  );
}

// ---------------------------------------------------------------- painted assets under game/art/

const img = (src, cls) => `<img class="${cls}" src="./art/${src}.svg" alt="" draggable="false" />`;

/** Static interface plates in art/ui/: card back, wax seals, title lantern, captioned counter wheel. */
export const cardBack = () => img('ui/card-back', 'card-back-art');
export const waxSeal = (suitId) => img(`ui/seal-${suitId}`, 'wax-seal');
export const counterWheel = () => img('ui/counter-wheel', 'wheel-svg');
/** The brass harbour lantern; `doused` draws it cold and smoking (the defeat crest). */
export const titleLantern = (doused = false) => img(doused ? 'ui/lantern-doused' : 'ui/lantern', `title-lantern${doused ? ' doused' : ''}`);

/** A lettered plate (title logo, title strips, result crests) with its words as alt text. */
export const plate = (name, alt) => `<img class="plate-${name}" src="./art/ui/${name}.svg" alt="${alt}" draggable="false" />`;

/** A rival portrait plate (art/rivals/<id>-<mood>.svg, rim-lit storybook art) in one of four moods. */
export const portrait = (rivalId, mood = 'neutral') => img(`rivals/${rivalId}-${mood}`, 'portrait-img');

/** A card's bespoke illustration (art/cards/<id>.svg). */
export const cardIllustration = (card) => img(`cards/${card.id}`, 'c-illus');
