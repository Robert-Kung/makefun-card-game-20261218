// art.js — procedural inline SVG artwork: suit emblems, keyword glyphs, card back, wax seals,
// the title lantern, the counter wheel and four expressive Harbor Rival portraits (4 moods each).
// Flat fills only (no gradient ids), so every copy renders identically wherever it is placed.

import { SUITS } from './cards.js';

const INK = '#2B1D14';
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

// ---------------------------------------------------------------- card back & wax seal

export function cardBack() {
  let lattice = '';
  for (let k = -120; k <= 140; k += 16) lattice += `M${k} 12L${k + 120} 132M${k + 120} 12L${k} 132`;
  return svg(
    '0 0 100 140',
    `<rect width="100" height="140" rx="9" fill="#123A40"/>
<svg x="10" y="12" width="80" height="116" viewBox="10 12 80 116"><path d="${lattice}" stroke="#1F5A60" stroke-width="2"/></svg>
<rect x="5" y="5" width="90" height="130" rx="7" fill="none" stroke="${BRASS}" stroke-width="3"/>
<rect x="10" y="11" width="80" height="118" rx="4" fill="none" stroke="${BRASS_DEEP}" stroke-width="1.5"/>
<circle cx="50" cy="70" r="25" fill="#0B262B" stroke="${BRASS}" stroke-width="3"/>
<path d="M50 47L55 65L73 70L55 75L50 93L45 75L27 70L45 65Z" fill="${BRASS}"/>
<path d="M50 56L53 67L64 70L53 73L50 84L47 73L36 70L47 67Z" fill="#F7C35A"/>
<circle cx="50" cy="70" r="4" fill="#FFF1C2"/>
<g fill="${BRASS}"><circle cx="16" cy="17" r="3"/><circle cx="84" cy="17" r="3"/><circle cx="16" cy="123" r="3"/><circle cx="84" cy="123" r="3"/></g>`,
    'card-back-art',
  );
}

export function waxSeal(suitId) {
  const s = SUITS[suitId];
  let d = '';
  const n = 18;
  for (let k = 0; k <= n; k += 1) {
    const a = (k / n) * Math.PI * 2;
    const r = k % 2 ? 41 : 46;
    d += `${k ? 'L' : 'M'}${(50 + r * Math.cos(a)).toFixed(1)} ${(50 + r * Math.sin(a)).toFixed(1)}`;
  }
  return svg(
    '0 0 100 100',
    `<path d="${d}Z" fill="${s.color}" stroke="${s.deep}" stroke-width="3" stroke-linejoin="round"/>
<circle cx="50" cy="50" r="31" fill="${s.deep}" opacity=".45"/>
<circle cx="50" cy="50" r="31" fill="none" stroke="${IVORY}" stroke-width="2" opacity=".55"/>
<svg x="27" y="27" width="46" height="46" viewBox="0 0 100 100">${suitEmblem(suitId, { mono: IVORY }).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg>
<ellipse cx="36" cy="30" rx="9" ry="5" fill="${IVORY}" opacity=".35" transform="rotate(-30 36 30)"/>`,
    'wax-seal',
  );
}

// ---------------------------------------------------------------- HUD icons

export function heartIcon() {
  return svg('0 0 100 90', `<path d="M50 86C20 64 4 48 4 28C4 13 16 3 29 3C39 3 46 9 50 17C54 9 61 3 71 3C84 3 96 13 96 28C96 48 80 64 50 86Z" fill="#B3202A" stroke="#5E0D12" stroke-width="4"/><path d="M20 22C22 14 30 11 36 13" stroke="#FFB3A8" stroke-width="5" stroke-linecap="round" fill="none"/>`, 'heart');
}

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

export function titleLantern() {
  return svg(
    '0 0 120 160',
    `<circle cx="60" cy="88" r="58" fill="#FFB54A" opacity=".16"/><circle cx="60" cy="88" r="40" fill="#FFC861" opacity=".2"/>
<path d="M60 2C68 2 72 8 72 13" fill="none" stroke="${BRASS}" stroke-width="5" stroke-linecap="round"/>
<path d="M60 14V26" stroke="${BRASS}" stroke-width="5"/>
<path d="M34 28H86L78 44H42Z" fill="${BRASS}" stroke="${BRASS_DEEP}" stroke-width="3" stroke-linejoin="round"/>
<rect x="36" y="44" width="48" height="76" rx="14" fill="#FFB33C" stroke="${BRASS}" stroke-width="5"/>
<path d="M60 58C72 74 76 88 60 108C44 88 48 74 60 58Z" fill="#FFF1C4"/>
<path d="M60 76C66 86 66 94 60 104C54 94 54 86 60 76Z" fill="#FF8A3D"/>
<path d="M48 46V118M72 46V118" stroke="${BRASS_DEEP}" stroke-width="3" opacity=".7"/>
<path d="M30 120H90L84 136H36Z" fill="${BRASS}" stroke="${BRASS_DEEP}" stroke-width="3" stroke-linejoin="round"/>
<path d="M44 136L40 150M76 136L80 150" stroke="${BRASS}" stroke-width="4" stroke-linecap="round"/>`,
    'title-lantern',
  );
}

/** Elemental Counter Wheel: Ember > Gale > Tide > Ember, Gilt in the hub as the +2 Catalyst. */
export function counterWheel() {
  const R = 64;
  const pos = { ember: -90, gale: 30, tide: 150 };
  const at = (deg, r = R) => [100 + r * Math.cos((deg * Math.PI) / 180), 100 + r * Math.sin((deg * Math.PI) / 180)];
  const order = [['ember', 'gale'], ['gale', 'tide'], ['tide', 'ember']];
  let arrows = '';
  for (const [from, to] of order) {
    const a0 = pos[from] + 27;
    let a1 = pos[to] - 27;
    if (a1 < a0) a1 += 360;
    const [x0, y0] = at(a0);
    const [x1, y1] = at(a1);
    const tip = at(a1 + 6);
    const wing1 = at(a1 - 3, R + 7);
    const wing2 = at(a1 - 3, R - 7);
    const mid = at((a0 + a1) / 2, R + 22);
    arrows += `<path d="M${x0.toFixed(1)} ${y0.toFixed(1)}A${R} ${R} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}" fill="none" stroke="${SUITS[from].color}" stroke-width="5" stroke-linecap="round"/>
<path d="M${tip[0].toFixed(1)} ${tip[1].toFixed(1)}L${wing1[0].toFixed(1)} ${wing1[1].toFixed(1)}L${wing2[0].toFixed(1)} ${wing2[1].toFixed(1)}Z" fill="${SUITS[from].color}"/>
<text x="${mid[0].toFixed(1)}" y="${(mid[1] + 6).toFixed(1)}" class="wheel-plus">+2</text>`;
  }
  let nodes = '';
  for (const suit of ['ember', 'gale', 'tide']) {
    const [x, y] = at(pos[suit]);
    nodes += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="23" fill="${IVORY}" stroke="${SUITS[suit].color}" stroke-width="4"/>
<svg x="${(x - 16).toFixed(1)}" y="${(y - 16).toFixed(1)}" width="32" height="32" viewBox="0 0 100 100">${inner(suitEmblem(suit))}</svg>`;
  }
  let ticks = '';
  for (let k = 0; k < 36; k += 1) {
    const [x0, y0] = at(k * 10, 95);
    const [x1, y1] = at(k * 10, k % 3 ? 91 : 87);
    ticks += `M${x0.toFixed(1)} ${y0.toFixed(1)}L${x1.toFixed(1)} ${y1.toFixed(1)}`;
  }
  return svg(
    '0 0 200 200',
    `<circle cx="100" cy="100" r="98" fill="#3B2414" stroke="${BRASS}" stroke-width="4"/>
<circle cx="100" cy="100" r="86" fill="#173E44" stroke="${BRASS_DEEP}" stroke-width="2"/>
<path d="${ticks}" stroke="${BRASS}" stroke-width="2"/>
${arrows}${nodes}
<circle cx="100" cy="100" r="25" fill="#2A1A0E" stroke="${SUITS.gilt.color}" stroke-width="3"/>
<svg x="80" y="80" width="40" height="40" viewBox="0 0 100 100">${inner(suitEmblem('gilt'))}</svg>`,
    'wheel-svg',
  );
}

function inner(svgString) {
  return svgString.replace(/^<svg[^>]*>|<\/svg>$/g, '');
}

// ---------------------------------------------------------------- rival portraits (120×120)

function eyes(lx, rx, y, r, mood, iris, skin) {
  if (mood === 'defeated') {
    const arc = (x) => `<path d="M${x - r} ${y + 1}Q${x} ${y - r * 0.9} ${x + r} ${y + 1}" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>`;
    return arc(lx) + arc(rx) + `<path d="M${rx + r + 2} ${y + 4}q3 5 0 8q-3 -3 0 -8Z" fill="#8FD3FF"/>`;
  }
  const R = mood === 'startled' ? r * 1.3 : r;
  const one = (x) => {
    const px = mood === 'smug' ? x + R * 0.28 : x;
    let e = `<circle cx="${x}" cy="${y}" r="${R}" fill="#FFF9EE" stroke="${INK}" stroke-width="1.4"/>
<circle cx="${px}" cy="${y}" r="${R * 0.72}" fill="${iris}"/>
<circle cx="${px}" cy="${y}" r="${R * (mood === 'startled' ? 0.26 : 0.42)}" fill="#120C08"/>
<circle cx="${px - R * 0.28}" cy="${y - R * 0.3}" r="${R * 0.2}" fill="#fff"/>`;
    if (mood === 'smug') e += `<path d="M${x - R - 1.5} ${y + 0.5}A${R + 1.5} ${R + 1.5} 0 0 1 ${x + R + 1.5} ${y + 0.5}Z" fill="${skin}"/><path d="M${x - R - 1} ${y + 0.5}H${x + R + 1}" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`;
    return e;
  };
  return one(lx) + one(rx);
}

function brows(lx, rx, y, mood, color = INK, w = 11) {
  const h = w / 2;
  let l;
  let rr;
  if (mood === 'smug') {
    l = `M${lx - h} ${y + 1}L${lx + h} ${y + 2}`;
    rr = `M${rx - h} ${y - 2}Q${rx} ${y - 7} ${rx + h} ${y - 3}`;
  } else if (mood === 'startled') {
    l = `M${lx - h} ${y - 4}Q${lx} ${y - 10} ${lx + h} ${y - 5}`;
    rr = `M${rx - h} ${y - 5}Q${rx} ${y - 10} ${rx + h} ${y - 4}`;
  } else if (mood === 'defeated') {
    l = `M${lx - h} ${y + 2}L${lx + h} ${y - 3}`;
    rr = `M${rx - h} ${y - 3}L${rx + h} ${y + 2}`;
  } else {
    l = `M${lx - h} ${y}L${lx + h} ${y - 1}`;
    rr = `M${rx - h} ${y - 1}L${rx + h} ${y}`;
  }
  return `<path d="${l}${rr}" fill="none" stroke="${color}" stroke-width="3.2" stroke-linecap="round"/>`;
}

function mouth(x, y, mood) {
  if (mood === 'startled') return `<ellipse cx="${x}" cy="${y + 2}" rx="3.6" ry="4.6" fill="#4A1E16" stroke="${INK}" stroke-width="1.2"/>`;
  const d = {
    neutral: `M${x - 6} ${y}Q${x} ${y + 2.5} ${x + 6} ${y}`,
    smug: `M${x - 7} ${y + 1}Q${x + 1} ${y + 4} ${x + 8} ${y - 4}`,
    defeated: `M${x - 7} ${y + 4}Q${x} ${y - 3} ${x + 7} ${y + 4}`,
  }[mood];
  return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>`;
}

function shock(mood) {
  return mood === 'startled' ? `<path d="M14 26L22 32M10 40L19 42M106 26L98 32M110 40L101 42" stroke="#FFF1C2" stroke-width="3" stroke-linecap="round"/>` : '';
}

function fox(mood) {
  const skin = '#D9732E';
  return `<path d="M20 120C24 97 42 89 60 89C78 89 96 97 100 120Z" fill="#24304A"/>
<path d="M48 90L60 108L72 90" fill="none" stroke="${BRASS}" stroke-width="3"/><circle cx="60" cy="114" r="2.5" fill="${BRASS}"/>
<path d="M34 46L24 10L52 34Z" fill="${skin}" stroke="#7A3A12" stroke-width="2"/><path d="M35 39L29 20L45 33Z" fill="#3A2418"/>
<path d="M86 46L96 10L68 34Z" fill="${skin}" stroke="#7A3A12" stroke-width="2"/><path d="M85 39L91 20L75 33Z" fill="#3A2418"/>
<path d="M60 97C44 97 30 85 26 67C24 57 28 47 34 41L60 31L86 41C92 47 96 57 94 67C90 85 76 97 60 97Z" fill="${skin}" stroke="#7A3A12" stroke-width="2"/>
<path d="M60 97C48 97 36 89 32 77C40 81 50 79 54 71L60 75L66 71C70 79 80 81 88 77C84 89 72 97 60 97Z" fill="#F6E8D6"/>
<ellipse cx="60" cy="76" rx="5.5" ry="4" fill="#2A1A14"/>
${eyes(46, 74, 58, 5.2, mood, '#E9A93A', skin)}${brows(46, 74, 49, mood, '#5A2A0E')}${mouth(60, 86, mood)}
<path d="M22 36C38 22 82 22 98 36C88 31 77 31 72 24C66 14 54 14 48 24C43 31 32 31 22 36Z" fill="#2B1E2E" stroke="${BRASS}" stroke-width="2.5" stroke-linejoin="round"/>
<circle cx="60" cy="22" r="3.5" fill="${BRASS}"/>
<circle cx="90" cy="44" r="4" fill="none" stroke="${BRASS}" stroke-width="2.2"/>${shock(mood)}`;
}

function pelican(mood) {
  const skin = '#F4EFE6';
  const open = mood === 'startled';
  const droop = mood === 'defeated';
  const upper = open ? 'M60 62L106 64L102 69L60 70Z' : droop ? 'M60 66L100 88L96 92L60 74Z' : 'M60 64L106 76L102 81L60 72Z';
  const pouch = open ? 'M60 74C72 98 94 96 102 82L60 74Z' : droop ? 'M60 74C66 96 86 100 96 92L60 74Z' : 'M60 72C70 92 92 92 102 81L60 72Z';
  return `<path d="M18 120C22 98 40 90 60 90C80 90 98 98 102 120Z" fill="#1F3B5A"/>
<path d="M24 104L40 98L42 104L26 110Z M96 104L80 98L78 104L94 110Z" fill="${BRASS}"/>
<path d="M44 92L60 102L76 92" fill="none" stroke="#F4EFE6" stroke-width="3"/>
<ellipse cx="56" cy="60" rx="28" ry="30" fill="${skin}" stroke="#9A8F80" stroke-width="2"/>
<path d="M44 34C46 26 52 24 54 30C56 22 62 22 62 30" fill="none" stroke="#C9BFAE" stroke-width="3" stroke-linecap="round"/>
<path d="${pouch}" fill="#F2B25C" stroke="#B5681E" stroke-width="2" stroke-linejoin="round"/>
<path d="${upper}" fill="#E8952F" stroke="#B5681E" stroke-width="2" stroke-linejoin="round"/>
${eyes(44, 66, 56, 4.6, mood, '#3A3A46', skin)}${brows(44, 66, 47, mood, '#6B6255', 10)}
<path d="M28 42C30 24 82 24 84 42Z" fill="#1B2D44"/><path d="M24 43H88L84 50H28Z" fill="#0F1B2A"/>
<circle cx="56" cy="34" r="5" fill="${BRASS}"/><path d="M56 30V38M53 36Q56 39 59 36" stroke="#1B2D44" stroke-width="1.5" fill="none"/>${shock(mood)}`;
}

function owl(mood) {
  const skin = '#8A6A4A';
  const beak = mood === 'startled' ? 'M60 66L54 74L60 86L66 74Z' : 'M60 67L55 74L60 81L65 74Z';
  return `<path d="M18 120C22 96 40 88 60 88C80 88 98 96 102 120Z" fill="#4A2E4E"/>
<path d="M36 96Q60 112 84 96" fill="none" stroke="#F1E6D6" stroke-width="4" stroke-dasharray="1 5" stroke-linecap="round"/>
<path d="M32 38L22 10L46 28Z M88 38L98 10L74 28Z" fill="#6E5238" stroke="#4A3524" stroke-width="2" stroke-linejoin="round"/>
<path d="M60 100C36 100 22 84 22 62C22 40 36 26 60 26C84 26 98 40 98 62C98 84 84 100 60 100Z" fill="${skin}" stroke="#4A3524" stroke-width="2"/>
<path d="M48 90L52 94L56 90M64 90L68 94L72 90" fill="none" stroke="#5E4630" stroke-width="2"/>
<circle cx="45" cy="60" r="17" fill="#E8D8B8"/><circle cx="75" cy="60" r="17" fill="#E8D8B8"/>
${eyes(45, 75, 60, 8.5, mood, '#F2B231', '#E8D8B8')}${brows(45, 75, 45, mood, '#4A3524', 16)}
<path d="${beak}" fill="#D9A441" stroke="#7A5A1E" stroke-width="1.6" stroke-linejoin="round"/>
<circle cx="75" cy="60" r="13" fill="none" stroke="${BRASS}" stroke-width="2.6"/>
<path d="M88 63Q96 80 90 96" fill="none" stroke="${BRASS}" stroke-width="1.6"/>${shock(mood)}`;
}

function badger(mood) {
  const skin = '#DCDAD3';
  return `<path d="M18 120C22 96 40 88 60 88C80 88 98 96 102 120Z" fill="#5A4030"/>
<path d="M44 92H76V120H44Z" fill="#7A5A40"/><circle cx="60" cy="106" r="7" fill="none" stroke="${BRASS}" stroke-width="3" stroke-dasharray="3 2"/>
<circle cx="30" cy="38" r="9" fill="#2A2A2E"/><circle cx="90" cy="38" r="9" fill="#2A2A2E"/><circle cx="30" cy="38" r="4" fill="#8A8A8A"/><circle cx="90" cy="38" r="4" fill="#8A8A8A"/>
<path d="M60 100C38 100 22 86 22 64C22 44 38 30 60 30C82 30 98 44 98 64C98 86 82 100 60 100Z" fill="${skin}" stroke="#5A5A5E" stroke-width="2"/>
<path d="M38 34C46 46 50 60 48 76C42 72 34 64 30 52C30 44 33 38 38 34Z M82 34C74 46 70 60 72 76C78 72 86 64 90 52C90 44 87 38 82 34Z" fill="#2A2A2E"/>
${eyes(44, 76, 62, 4.6, mood, '#6B4A2A', '#2A2A2E')}${brows(44, 76, 53, mood, '#F1F0EA', 11)}
<ellipse cx="60" cy="80" rx="7" ry="5" fill="#1E1E22"/>
<path d="M60 86C52 92 42 92 38 86C46 88 54 86 60 84C66 86 74 88 82 86C78 92 68 92 60 86Z" fill="#F4F3EE" stroke="#8A8A8A" stroke-width="1"/>
${mood === 'neutral' || mood === 'smug' ? '' : mouth(60, 92, mood)}
<path d="M30 40Q60 30 90 40" fill="none" stroke="#5A4030" stroke-width="4"/>
<circle cx="48" cy="38" r="9" fill="#3E8C8C" stroke="${BRASS}" stroke-width="3.5"/><circle cx="72" cy="38" r="9" fill="#3E8C8C" stroke="${BRASS}" stroke-width="3.5"/>
<circle cx="45" cy="35" r="2.5" fill="#CFF" opacity=".8"/><circle cx="69" cy="35" r="2.5" fill="#CFF" opacity=".8"/>${shock(mood)}`;
}

const PORTRAITS = { maren: fox, oru: pelican, vesper: owl, bram: badger };

/** A rival portrait in one of four moods: neutral, smug, startled, defeated. */
export function portrait(rivalId, mood = 'neutral') {
  const draw = PORTRAITS[rivalId] || fox;
  return svg('0 0 120 120', draw(mood), `portrait-svg mood-${mood}`);
}
