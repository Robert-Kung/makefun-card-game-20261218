// puzzles.js — 8 handcrafted one-turn Tactical Harbor Puzzles: fixed telegraph, Pier Tides, hand,
// Lanterns and relics; sink the rival this turn. Each has one winning layout (tools/puzzle_solve.mjs).
// A '*' marks the rival's wax-sealed card.

import { makeInstance } from './cards.js';
import { createDuel } from './engine.js';
import { RIVAL_BY_ID } from './rivals.js';

// [name, rival, rival HP, lanterns, hand, rival West/Central/East, tides, relics, goal]
export const PUZZLES = [
  ['The Gilded Fork', 'maren', 7, 3, 'gi05 ti04 ga04 em02', 'ga03 em06 em03*', 'swell forge tailwind', '', 'A Gilt catalyst refunds 1 Lantern and lifts both neighbours.'],
  ['Wax-Seal Bluff', 'maren', 8, 4, 'ti08 ti04 ga06 ti02', 'em08 em05 em02*', 'forge swell fog', '', 'Her seal is bait: her weakest card. Spend big elsewhere.'],
  ['Central Lock', 'oru', 7, 3, 'em15 ga13 ga04 gi11 ti12', 'ga05 ti10* ti01', 'forge breakwater tailwind', 'sextant', 'The Crane is locked (WARD +1). Win both flanks instead.'],
  ['Undertow Gambit', 'maren', 6, 4, 'ti06 ti14 ti11 ti13 gi04', 'em08 gi10 em01*', 'swell hoist fog', 'bell', 'Tide Bell refunds your first Tide card. Spend every Lantern.'],
  ['Harbor Blitz Finale', 'oru', 10, 3, 'ga02 ga04 gi01 em11', 'ti02 ti07* ga01', 'tailwind breakwater hoist', 'flare', 'Signal Flare: win all three piers for a 6-damage Blitz.'],
  ['Tide Clock Break', 'bram', 10, 4, 'ti08 em12 ga13 ti11 gi11', 'gi05 em06 gi08*', 'forge hoist swell', '', 'Concede the Crane. PIERCE adds +2 on every pier you win.'],
  ['Gale Dive Ambush', 'kestrel', 15, 4, 'em09 ti14 gi12 em13 ti11', 'ga06 em05* -', 'tailwind forge swell', '', '15 HP in one turn: only a full Harbor Blitz will do.'],
  ['Iron Fleet Breach', 'sable', 8, 5, 'ga09 ti08 em13 ga12 gi11', 'ti14 gi08* em12', 'tailwind swell forge', 'sextant', 'The sealed Crane fuels his flanks. Breach West, hold the Crane.'],
].map(([name, rival, hp, lan, hand, foe, tides, relics, goal]) => ({
  name, rival, hp, lan, goal,
  hand: hand.split(' '),
  foe: foe.split(' '),
  tides: tides.split(' '),
  relics: relics ? relics.split(' ') : [],
}));

/** A fresh duel frozen at puzzle `n`'s planning phase. */
export function buildPuzzle(n) {
  const z = PUZZLES[n];
  const s = createDuel({ rival: RIVAL_BY_ID[z.rival], relics: z.relics });
  Object.assign(s, { turn: 1, puzzle: n });
  Object.assign(s.player, { hand: z.hand.map(makeInstance), deck: [], lanterns: z.lan, maxLanterns: z.lan, redrawUsed: true });
  Object.assign(s.foe, { hp: z.hp, maxHp: z.hp, hand: [], deck: [] });
  s.piers = z.foe.map((id, i) => ({ player: null, foe: id === '-' ? null : makeInstance(id.replace('*', '')), sealed: id.endsWith('*'), tide: z.tides[i] }));
  return s;
}
