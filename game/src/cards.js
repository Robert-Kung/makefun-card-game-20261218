// cards.js — the 60 original Lantern Tide cards, suit metadata and deck building.
// Every suit is told apart by BOTH a colour and a distinct geometric emblem (see art.js).

export const SUITS = {
  ember: { id: 'ember', name: 'Ember', color: '#D93829', deep: '#8A1E14', glow: '#FF8A5C', shape: 'Flame', beats: 'gale', surge: { name: 'Wildfire', text: 'Each of your Ember cards gains +1 power.' } },
  tide: { id: 'tide', name: 'Tide', color: '#1A6FB0', deep: '#0E3F68', glow: '#6FC3FF', shape: 'Wave Crest', beats: 'ember', surge: { name: 'Undertow', text: 'Heal 2 HP after the clash.' } },
  gale: { id: 'gale', name: 'Gale', color: '#1A8F63', deep: '#0D5139', glow: '#6EF0B4', shape: 'Twin Feather', beats: 'tide', surge: { name: 'Tailwind', text: 'Draw 1 extra card next turn.' } },
  gilt: { id: 'gilt', name: 'Gilt', color: '#D69214', deep: '#7A4E06', glow: '#FFD36B', shape: 'Sun Coin', beats: null, surge: { name: 'Windfall', text: 'Bank +1 extra Lantern next turn.' } },
};

/** Elemental counter bonus: a card whose suit beats the opposing card's suit gains this much. */
export const COUNTER_BONUS = 2;
/** Gilt Catalyst bonus granted to each of its owner's cards on adjacent piers. */
export const CATALYST_BONUS = 2;

export const KEYWORDS = {
  SURGE: 'Gains +2 power if another of your deployed cards shares its suit.',
  WARD: 'If this pier is lost, absorb this much of the damage.',
  PIERCE: 'If this pier is won, deal +2 extra damage.',
  DRAW: 'Draw 1 card the moment it is deployed (cannot be recalled).',
  CATALYST: 'Gilt catalyst is stronger: adjacent allies gain +3 instead of +2.',
};

// [id, name, cost, power, keyword] — the id's prefix names the suit (em, ti, ga, gi)
const CARD_TABLE = [
  ['em01', 'Cinder Gull', 1, 3, 'PIERCE'],
  ['em02', 'Kiln Stoker', 1, 2, 'DRAW'],
  ['em03', 'Spark Skiff', 1, 3, 'SURGE'],
  ['em04', 'Brazier Warden', 1, 2, 'WARD'],
  ['em05', 'Flare Runner', 2, 5, 'PIERCE'],
  ['em06', 'Forge Bosun', 2, 4, 'SURGE'],
  ['em07', 'Ashen Corsair', 2, 4, 'DRAW'],
  ['em08', 'Furnace Hulk', 3, 7, 'WARD'],
  ['em09', 'Pitch Lancer', 3, 7, 'PIERCE'],
  ['em10', 'Beacon Drake', 3, 8, 'SURGE'],
  ['em11', 'Lamplighter Imp', 1, 2, 'DRAW'],
  ['em12', 'Smelter Crab', 2, 4, 'WARD'],
  ['em13', 'Torchbearer Otter', 2, 4, 'SURGE'],
  ['em14', 'Kiln Golem', 3, 7, 'WARD'],
  ['em15', 'Phoenix Figurehead', 3, 7, 'PIERCE'],

  ['ti01', 'Brine Scout', 1, 2, 'DRAW'],
  ['ti02', 'Kelp Sentry', 1, 2, 'WARD'],
  ['ti03', 'Shoal Dancer', 1, 3, 'SURGE'],
  ['ti04', 'Rope Hauler', 1, 3, 'PIERCE'],
  ['ti05', 'Tidal Clerk', 2, 4, 'DRAW'],
  ['ti06', 'Undertow Mage', 2, 5, 'SURGE'],
  ['ti07', 'Seawall Mason', 2, 4, 'WARD'],
  ['ti08', 'Riptide Harpooner', 3, 7, 'PIERCE'],
  ['ti09', 'Dredge Leviathan', 3, 6, 'WARD'],
  ['ti10', 'Moonpool Oracle', 3, 7, 'SURGE'],
  ['ti11', 'Pearl Diver', 1, 3, 'PIERCE'],
  ['ti12', 'Coral Bellringer', 1, 2, 'WARD'],
  ['ti13', 'Squid Cartographer', 2, 4, 'DRAW'],
  ['ti14', 'Narwhal Lancer', 2, 5, 'PIERCE'],
  ['ti15', 'Tidewell Turtle', 3, 6, 'WARD'],

  ['ga01', 'Kite Courier', 1, 3, 'DRAW'],
  ['ga02', 'Squall Sprite', 1, 3, 'SURGE'],
  ['ga03', 'Reed Piper', 1, 2, 'WARD'],
  ['ga04', 'Gust Harrier', 1, 3, 'PIERCE'],
  ['ga05', 'Sailmender', 2, 4, 'WARD'],
  ['ga06', 'Gyre Falconer', 2, 5, 'PIERCE'],
  ['ga07', 'Weathervane Seer', 2, 4, 'DRAW'],
  ['ga08', 'Cyclone Rigger', 3, 7, 'SURGE'],
  ['ga09', 'Stormcrow Admiral', 3, 7, 'PIERCE'],
  ['ga10', 'Zephyr Choir', 3, 6, 'DRAW'],
  ['ga11', 'Pinwheel Urchin', 1, 2, 'DRAW'],
  ['ga12', 'Kitefin Ray', 1, 3, 'SURGE'],
  ['ga13', 'Albatross Pilot', 2, 4, 'PIERCE'],
  ['ga14', 'Windmill Monk', 2, 4, 'WARD'],
  ['ga15', 'Thunderhead Heron', 3, 7, 'SURGE'],

  ['gi01', 'Brass Tally', 1, 1, 'CATALYST'],
  ['gi02', 'Coin Lantern', 1, 2, 'DRAW'],
  ['gi03', 'Gilded Buoy', 1, 1, 'WARD'],
  ['gi04', 'Ledger Moth', 1, 2, 'SURGE'],
  ['gi05', 'Sunwheel Abacus', 2, 3, 'CATALYST'],
  ['gi06', 'Mint Warden', 2, 3, 'WARD'],
  ['gi07', 'Guild Purser', 2, 3, 'DRAW'],
  ['gi08', 'Bullion Crane', 3, 5, 'CATALYST'],
  ['gi09', 'Gilt Clockwork', 3, 4, 'SURGE'],
  ['gi10', 'Sovereign Lamp', 3, 5, 'PIERCE'],
  ['gi11', 'Counting Mouse', 1, 1, 'CATALYST'],
  ['gi12', 'Gilded Scarab', 1, 2, 'PIERCE'],
  ['gi13', 'Pawnbroker Toad', 2, 3, 'DRAW'],
  ['gi14', 'Brass Automaton', 2, 3, 'WARD'],
  ['gi15', 'Golden Galleon', 3, 5, 'SURGE'],
];

const SUIT_OF = { em: 'ember', ti: 'tide', ga: 'gale', gi: 'gilt' };

export const CARDS = CARD_TABLE.map(([id, name, cost, power, kw]) => ({ id, name, suit: SUIT_OF[id.slice(0, 2)], cost, power, kw, ward: kw === 'WARD' ? cost + 1 : 0 }));

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

/** Short keyword label as printed on the card face, e.g. "WARD 3". */
export function keywordLabel(card) {
  return card.kw === 'WARD' ? `WARD ${card.ward}` : card.kw;
}

let uidCounter = 0;

/** A playable copy of a card definition with its own unique id. */
export function makeInstance(cardId) {
  const def = CARD_BY_ID[cardId];
  if (!def) throw new Error(`Unknown card ${cardId}`);
  uidCounter += 1;
  return { ...def, uid: `${cardId}#${uidCounter}` };
}

/** Deterministic seeded PRNG (mulberry32). */
export function createRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(list, rng) {
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

/** Builds a shuffled deck of instances from card ids (defaults to all 60 cards). */
export function buildDeck(ids = CARDS.map((c) => c.id), rng = Math.random) {
  return shuffle(ids.map(makeInstance), rng);
}
