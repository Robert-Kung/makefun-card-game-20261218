// rivals.js — the six Harbor Rivals: decks, Boss Powers, personalities, telegraph/wax-seal bluff logic and quips.
// Each rival has a readable "tell" about which card it seals, so the player can read and counter it.

import { SUITS } from './cards.js';
import { cardPower } from './engine.js';

export const RIVALS = [
  {
    id: 'maren', name: 'Captain Maren', species: 'Fox', title: 'Smuggler of the Ninth Wharf', stars: 1, archetype: 'Bluffer', accent: '#C8622A',
    suits: ['ember', 'gilt'], lanterns: 3, noise: 3, bluff: 'weakest', tell: 'Seals her WEAKEST cargo as bait',
    power: { id: 'bait', name: 'Bait Seal', text: 'Her seal hides her weakest card.' },
    deck: 'em01 em02 em03 em03 em04 em05 em06 em07 em08 ti02 ga03 gi01 gi02 gi04 gi07 gi10 ti04 ga04 ga06 ti01'.split(' '),
    weights: { pierce: 1.2, ward: 0, catalyst: 0.5, center: 0 },
    quips: {
      intro: ['Welcome aboard, landlubber. Mind the crates — some of them bite.'],
      telegraph: ['That sealed crate? Perfectly ordinary cargo. Trust me.', 'Two cards on the table, one in my sleeve. Fair trade.'],
      countered: ['Hah! You read the wind better than my first mate.', 'Annoyingly clever.'],
      hurt: ['That one singed my whiskers!'],
      hit: ['Smuggled right past your guard!'],
      victory: ['I strike my colours, harbour-keeper. You sail truer than any fox.'],
      defeat: ['Another fool trusts a fox. The tide is mine tonight!'],
    },
  },
  {
    id: 'oru', name: 'Tidekeeper Oru', species: 'Pelican', title: 'Master of the Breakwater', stars: 2, archetype: 'Warden', accent: '#2F7FB8',
    suits: ['tide', 'gale'], lanterns: [4, 4, 5], noise: 2, bluff: 'center', tell: 'Always seals the CENTRAL CRANE',
    power: { id: 'centrallock', name: 'Central Lock', text: 'His Central Crane has WARD +1.' },
    deck: 'ti01 ti02 ti03 ti04 ti05 ti06 ti07 ti08 ti09 ti10 ga01 ga02 ga03 ga05 ga07 gi03 gi06 em02 em04 em08'.split(' '),
    weights: { pierce: 0, ward: 1.6, catalyst: 0.5, center: 1.5 },
    quips: {
      intro: ['The breakwater has stood ninety winters. Let us see about you.'],
      telegraph: ['The Crane carries what it carries. Sealed.', 'Steady hands, steady tides.'],
      countered: ['Hmph. The current turned against me.'],
      hurt: ['The wall cracks... but holds.'],
      hit: ['The tide returns what it is given.'],
      victory: ['The breakwater bows to you. Pass, harbour-keeper.'],
      defeat: ['Waves break. Walls remain. Come back when you are deeper.'],
    },
  },
  {
    id: 'vesper', name: 'Madame Vesper', species: 'Owl', title: 'Appraiser of Midnight Lots', stars: 3, archetype: 'Tactician', accent: '#5B7F4A',
    suits: ['gale', 'gilt'], lanterns: [4, 4, 5], noise: 1, bluff: 'strongest', tell: 'Seals her STRONGEST card; counters your main suit',
    power: { id: 'mirror', name: 'Mirror Counter', text: 'Her COUNTER bonus is +3, not +2.' },
    deck: 'ga01 ga02 ga03 ga04 ga05 ga06 ga07 ga08 ga09 ga10 gi02 gi05 gi06 gi08 gi09 ti03 ti06 em05 em09 ti08'.split(' '),
    weights: { pierce: 0.6, ward: 0.4, catalyst: 1, center: 0, appraise: 1.8 },
    quips: {
      intro: ['I have already appraised your hand, darling. Modest.'],
      telegraph: ['Beneath my seal lies the finest lot of the evening.', 'Bid wisely. I always do.'],
      countered: ['Oh! An unexpected bid.'],
      hurt: ['My feathers! The insolence!'],
      hit: ['Sold — to the owl in the velvet.'],
      victory: ['Remarkable provenance. You have earned the gavel.'],
      defeat: ['Hoo. Overvalued, as I suspected.'],
    },
  },
  {
    id: 'bram', name: 'Arch-Clocksmith Bram', species: 'Badger', title: 'Keeper of the Tide Clock', stars: 4, archetype: 'Engine', accent: '#8C6A3A',
    suits: ['gilt', 'ember', 'tide'], lanterns: [4, 3, 4], noise: 0, bluff: 'gilt', tell: 'A GOLD seal hides his Catalyst',
    power: { id: 'clock', name: 'Tide Clock 3/4', text: 'His Lanterns tick 4, 3, 4, 4, 3, 4…' },
    deck: 'gi01 gi02 gi03 gi04 gi05 gi06 gi07 gi08 gi09 gi10 em05 em06 em07 em09 ti05 ti06 ti07 ti08 ga05 ga08'.split(' '),
    weights: { pierce: 0.8, ward: 0.6, catalyst: 2, center: 0.5 },
    quips: {
      intro: ['Tick. Every gear in this harbour turns for me. Tock.'],
      telegraph: ['The mechanism is wound. Observe the gold.', 'Precision beats luck — tick, tock.'],
      countered: ['A slipped cog?! Impossible.'],
      hurt: ['My springs! My beautiful springs!'],
      hit: ['Clockwork never misses.'],
      victory: ['The clock... stops. Well wound, harbour-keeper. Well wound.'],
      defeat: ['Your time ran out exactly when I calculated. Tick. Tock.'],
    },
  },
  {
    id: 'kestrel', name: 'Corsair Kestrel', species: 'Osprey', title: 'Raider of the Squall Line', stars: 4, archetype: 'Raider', accent: '#3E8F7A',
    suits: ['gale', 'ember'], hp: 22, lanterns: [5, 6], noise: 1, bluff: 'pierce', tell: 'Seals a PIERCE raider; dives on Gale',
    power: { id: 'galedive', name: 'Gale Dive', text: '22 HP · first Gale pier: PIERCE +1.' },
    deck: 'ga02 ga04 ga06 ga09 ga14 ga12 ga13 ga15 ga01 ga08 em01 em03 em05 em09 em13 em15 em12 ti14 gi12 gi05'.split(' '),
    weights: { pierce: 1.6, ward: 0.2, catalyst: 0.5, center: 0 },
    quips: {
      intro: ['Strike your colours now, harbour-keeper, and I may spare your lanterns.'],
      telegraph: ['Talons out. Guess which pier I dive on.', 'The squall line answers to me.'],
      countered: ['You clipped my wing!'],
      hurt: ['Feathers everywhere!'],
      hit: ['Dive, strike, gone.'],
      victory: ['I strike my sails. You fly the sharper wind.'],
      defeat: ['Swooped and looted. Better luck next squall.'],
    },
  },
  {
    id: 'sable', name: 'Admiral SABLE', species: 'Walrus', title: 'Grandmaster of the Iron Fleet', stars: 5, archetype: 'Grandmaster', accent: '#46598C',
    suits: ['tide', 'gilt', 'ember'], hp: 24, lanterns: [5, 6, 5, 6, 6], noise: 0, bluff: 'strongest', tell: 'Seals his FLAGSHIP; 24 HP hull',
    power: { id: 'ironfleet', name: 'Iron Fleet', text: '24 HP · East Lighthouse: WARD +1.' },
    deck: 'ti08 ti09 ti10 ti14 ti15 ti06 ti13 gi05 gi08 gi15 gi14 gi11 gi09 em08 em10 em14 em15 em12 ga08 ga15'.split(' '),
    weights: { pierce: 0.8, ward: 0.8, catalyst: 1.4, center: 0.6, appraise: 1.2 },
    quips: {
      intro: ['The Iron Fleet has never lost a harbour. Kneel, or sink.'],
      telegraph: ['My flagship sails under seal. As it should.', 'Every pier is a broadside.'],
      countered: ['A hole in the hull?! Bail!'],
      hurt: ['Harrumph! Merely a scratch on the iron.'],
      hit: ['Broadside!'],
      victory: ['The Iron Fleet... lowers its flag. Harbour-keeper, the sea is yours.'],
      defeat: ['Sunk, as the fleet foretold. Harrumph.'],
    },
  },
];

export const RIVAL_BY_ID = Object.fromEntries(RIVALS.map((r) => [r.id, r]));

/** Picks a line for an event; `rng` keeps showcase screenshots deterministic. */
export function rivalLine(rival, event, rng = Math.random) {
  const lines = rival.quips[event] || rival.quips.telegraph;
  return lines[Math.floor(rng() * lines.length) % lines.length];
}

export const EVENT_MOOD = { intro: 'neutral', telegraph: 'smug', countered: 'startled', hurt: 'startled', hit: 'smug', victory: 'defeated', defeat: 'smug' };

function dominantSuit(hand) {
  const counts = {};
  for (const c of hand) counts[c.suit] = (counts[c.suit] || 0) + 1;
  return Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0] || null;
}

function scorePlan(s, rival, cards, rng) {
  const piers = cards.map((c, i) => ({ player: null, foe: c, sealed: false, tide: s.piers[i].tide }));
  const w = rival.weights;
  const appraised = w.appraise ? dominantSuit(s.player.hand) : null;
  let score = 0;
  cards.forEach((card, i) => {
    if (!card) {
      score -= 6; // an unguarded pier invites a free strike
      return;
    }
    const bd = cardPower(piers, 'foe', i, s.mods);
    score += bd.total;
    score += (card.kw === 'PIERCE' ? w.pierce : 0) + (card.kw === 'WARD' ? w.ward * card.ward * 0.5 : 0);
    score += bd.parts.filter((p) => p.tag === 'catalyst').length * w.catalyst;
    if (i === 1) score += w.center * (card.power / 4);
    if (appraised && SUITS[card.suit].beats === appraised) score += w.appraise * 2;
  });
  return score + rng() * rival.noise;
}

function chooseSealed(rival, cards) {
  const placed = cards.map((c, i) => ({ c, i })).filter((x) => x.c);
  if (placed.length < 2) return -1;
  const byPower = [...placed].sort((a, b) => a.c.power - b.c.power);
  const weakest = byPower[0];
  const strongest = byPower[byPower.length - 1];
  const pick = {
    weakest,
    strongest,
    center: cards[1] ? { i: 1 } : weakest,
    pierce: placed.find((x) => x.c.kw === 'PIERCE') || strongest,
    gilt: placed.find((x) => x.c.suit === 'gilt') || strongest,
  }[rival.bluff];
  return (pick || weakest).i;
}

/**
 * The rival's telegraphed plan for this turn: every affordable assignment of hand cards
 * to the three piers is scored by the rival's personality, then one card is wax-sealed.
 */
export function planTurn(s) {
  const rival = s.rival;
  const hand = s.foe.hand;
  const budget = s.foe.lanterns;
  const options = [null, ...hand];
  let best = null;
  let bestScore = -Infinity;
  for (const a of options) {
    for (const b of options) {
      if (b && b === a) continue;
      for (const c of options) {
        if (c && (c === a || c === b)) continue;
        const cards = [a, b, c];
        const cost = cards.reduce((sum, card) => sum + (card ? card.cost - (card.suit === 'gilt' ? 1 : 0) : 0), 0);
        if (cost > budget) continue;
        const score = scorePlan(s, rival, cards, s.rng);
        if (score > bestScore) {
          bestScore = score;
          best = cards;
        }
      }
    }
  }
  if (!best) return [];
  const sealed = chooseSealed(rival, best);
  return best
    .map((card, pier) => (card ? { uid: card.uid, pier, sealed: pier === sealed } : null))
    .filter(Boolean);
}

/** A short intent tag for a face-up telegraphed card, shown under its power medallion, e.g. "PIERCE 3". */
export function intentBadge(card) {
  if (card.kw === 'WARD') return `WARD +${card.ward}`;
  if (card.kw === 'PIERCE') return `PIERCE ${card.power}`;
  if (card.suit === 'gilt') return 'CATALYST +2';
  return `STRIKE ${card.power}`;
}
