// relics.js — the 12 Harbor Relics: passive boons drafted (1 of 3) after every Gauntlet victory and
// carried into the next duel. The engine reads them by id through s.mods.player; art: art/relics/<id>.svg.

import { shuffle } from './cards.js';

export const RELICS = [
  ['sextant', 'Brass Sextant', 'Your COUNTER bonus is +3, not +2.'],
  ['bell', 'Tide Bell', 'First Tide card each turn refunds 1 Lantern.'],
  ['signet', 'Wax Signet', 'Beat a sealed card: draw +1 next turn.'],
  ['flint', 'Cinder Flint', 'Your leftmost Ember card gains +1 power.'],
  ['vane', 'Zephyr Vane', 'Gale Surge wards 1 damage, +200 score.'],
  ['compass', 'Gilded Compass', 'A Gilt card beside an ally gains +1.'],
  ['anchor', 'Harbor Anchor', 'Bank up to 2 unspent Lanterns.'],
  ['vial', 'Stormglass Vial', 'Your redrawn card gains +1 power.'],
  ['flare', 'Signal Flare', 'Your Harbor Blitz deals 6, not 4.'],
  ['buckler', 'Barnacle Buckler', 'Your Central Crane always has WARD +1.'],
  ['ledger', "Smuggler's Ledger", 'Open each duel with +1 card in hand.'],
  ['astrolabe', 'Clockwork Astrolabe', 'Every 3rd turn: +1 Lantern.'],
].map(([id, name, text]) => ({ id, name, text }));

export const RELIC_BY_ID = Object.fromEntries(RELICS.map((r) => [r.id, r]));

/** Three relics the player does not own yet (fewer once the shelf runs dry), for the victory draft. */
export function draftOptions(owned, rng = Math.random) {
  return shuffle(RELICS.filter((r) => !owned.includes(r.id)), rng).slice(0, 3);
}
