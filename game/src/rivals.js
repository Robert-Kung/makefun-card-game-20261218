// rivals.js — the four Harbor Rivals: decks, personalities, telegraph/wax-seal bluff logic and quips.
// Each rival has a readable "tell" about which card it seals, so the player can read and counter it.

import { SUITS } from './cards.js';
import { cardPower } from './engine.js';

export const RIVALS = [
  {
    id: 'maren',
    name: 'Captain Maren',
    species: 'Fox',
    title: 'Smuggler of the Ninth Wharf',
    stars: 1,
    archetype: 'Bluffer',
    suits: ['ember', 'gilt'],
    lanterns: 3,
    noise: 3,
    bluff: 'weakest',
    tell: 'Seals her WEAKEST cargo as bait',
    accent: '#C8622A',
    deck: ['em01', 'em02', 'em03', 'em03', 'em04', 'em05', 'em06', 'em07', 'em08', 'ti02', 'ga03', 'gi01', 'gi02', 'gi04', 'gi07', 'gi10', 'ti04', 'ga04', 'ga06', 'ti01'], // two Spark Skiffs, no Sunwheel: the gentle first rival
    weights: { pierce: 1.2, ward: 0, catalyst: 0.5, center: 0 },
    quips: {
      intro: ['Welcome aboard, landlubber. Mind the crates — some of them bite.'],
      telegraph: ['That sealed crate? Perfectly ordinary cargo. Trust me.', 'Two cards on the table, one in my sleeve. Fair trade.', 'Go on, guess what the wax is hiding.'],
      countered: ['Hah! You read the wind better than my first mate.', 'Clever. Annoyingly clever.'],
      hurt: ['That one singed my whiskers!', 'Ow — put it on my tab.'],
      hit: ['Smuggled right past your guard!', 'Cargo delivered. Sign here.'],
      victory: ['I strike my colours, harbour-keeper. You sail truer than any fox.'],
      defeat: ['Another fool trusts a fox. The tide is mine tonight!'],
    },
  },
  {
    id: 'oru',
    name: 'Tidekeeper Oru',
    species: 'Pelican',
    title: 'Master of the Breakwater',
    stars: 2,
    archetype: 'Warden',
    suits: ['tide', 'gale'],
    lanterns: 4,
    noise: 2,
    bluff: 'center',
    tell: 'Always seals the CENTRAL CRANE',
    accent: '#2F7FB8',
    deck: ['ti01', 'ti02', 'ti03', 'ti04', 'ti05', 'ti06', 'ti07', 'ti08', 'ti09', 'ti10', 'ga01', 'ga02', 'ga03', 'ga05', 'ga07', 'gi03', 'gi06', 'em02', 'em04', 'em08'],
    weights: { pierce: 0, ward: 1.6, catalyst: 0.5, center: 1.5 },
    quips: {
      intro: ['The breakwater has stood ninety winters. Let us see about you.'],
      telegraph: ['The Crane carries what the Crane carries. Sealed, as always.', 'Steady hands, steady tides.', 'My seal is on the Crane. As ever.'],
      countered: ['Hmph. The current turned against me.', 'A fair reading of the water.'],
      hurt: ['The wall cracks... but holds.', 'Hrrk! A rogue wave.'],
      hit: ['The tide returns what it is given.', 'Patience wins every harbour.'],
      victory: ['The breakwater bows to you. Pass, harbour-keeper.'],
      defeat: ['Waves break. Walls remain. Come back when you are deeper.'],
    },
  },
  {
    id: 'vesper',
    name: 'Madame Vesper',
    species: 'Owl',
    title: 'Appraiser of Midnight Lots',
    stars: 3,
    archetype: 'Tactician',
    suits: ['gale', 'gilt'],
    lanterns: 4,
    noise: 1,
    bluff: 'strongest',
    tell: 'Seals her STRONGEST card; counters your main suit',
    accent: '#5B7F4A',
    deck: ['ga01', 'ga02', 'ga03', 'ga04', 'ga05', 'ga06', 'ga07', 'ga08', 'ga09', 'ga10', 'gi02', 'gi05', 'gi06', 'gi08', 'gi09', 'ti03', 'ti06', 'em05', 'em09', 'ti08'],
    weights: { pierce: 0.6, ward: 0.4, catalyst: 1, center: 0, appraise: 1.8 },
    quips: {
      intro: ['I have already appraised your hand, darling. Modest.'],
      telegraph: ['Beneath my seal lies the finest lot of the evening.', 'Bid wisely. I always do.', 'I priced your counter before you thought of it.'],
      countered: ['Oh! An unexpected bid.', 'How... gauche. And effective.'],
      hurt: ['My feathers! The insolence!', 'A costly lot, that one.'],
      hit: ['Sold — to the owl in the velvet.', 'Appraised, outbid, dismissed.'],
      victory: ['Remarkable provenance. You have earned the gavel.'],
      defeat: ['Hoo. Overvalued, as I suspected.'],
    },
  },
  {
    id: 'bram',
    name: 'Arch-Clocksmith Bram',
    species: 'Badger',
    title: 'Keeper of the Tide Clock',
    stars: 4,
    archetype: 'Engine',
    suits: ['gilt', 'ember', 'tide'],
    lanterns: [3, 4],
    noise: 0,
    bluff: 'gilt',
    tell: 'A GOLD seal hides his Catalyst',
    accent: '#8C6A3A',
    deck: ['gi01', 'gi02', 'gi03', 'gi04', 'gi05', 'gi06', 'gi07', 'gi08', 'gi09', 'gi10', 'em05', 'em06', 'em07', 'em09', 'ti05', 'ti06', 'ti07', 'ti08', 'ga05', 'ga08'],
    weights: { pierce: 0.8, ward: 0.6, catalyst: 2, center: 0.5 },
    quips: {
      intro: ['Tick. Every gear in this harbour turns for me. Tock.'],
      telegraph: ['The mechanism is wound. Observe the gold.', 'Precision beats luck — tick, tock.', 'Each pier a gear, each gear a trap.'],
      countered: ['A slipped cog?! Impossible.', 'Recalibrating... grrr.'],
      hurt: ['My springs! My beautiful springs!', 'That jarred the escapement.'],
      hit: ['Clockwork never misses.', 'Right on schedule.'],
      victory: ['The clock... stops. Well wound, harbour-keeper. Well wound.'],
      defeat: ['Your time ran out exactly when I calculated. Tick. Tock.'],
    },
  },
];

export const RIVAL_BY_ID = Object.fromEntries(RIVALS.map((r) => [r.id, r]));

/** Picks a line for an event; `rng` keeps showcase screenshots deterministic. */
export function rivalLine(rival, event, rng = Math.random) {
  const lines = rival.quips[event] || rival.quips.telegraph;
  return lines[Math.floor(rng() * lines.length) % lines.length];
}

export const EVENT_MOOD = {
  intro: 'neutral',
  telegraph: 'smug',
  countered: 'startled',
  hurt: 'startled',
  hit: 'smug',
  victory: 'defeated',
  defeat: 'smug',
};

function dominantSuit(hand) {
  const counts = {};
  for (const c of hand) counts[c.suit] = (counts[c.suit] || 0) + 1;
  return Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0] || null;
}

function scorePlan(s, rival, cards, rng) {
  const piers = cards.map((c) => ({ player: null, foe: c, sealed: false }));
  const w = rival.weights;
  const appraised = w.appraise ? dominantSuit(s.player.hand) : null;
  let score = 0;
  cards.forEach((card, i) => {
    if (!card) {
      score -= 6; // an unguarded pier invites a free strike
      return;
    }
    const bd = cardPower(piers, 'foe', i);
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
  switch (rival.bluff) {
    case 'weakest':
      return byPower[0].i;
    case 'strongest':
      return byPower[byPower.length - 1].i;
    case 'center':
      return cards[1] ? 1 : byPower[0].i;
    case 'gilt': {
      const gilt = placed.find((x) => x.c.suit === 'gilt');
      return gilt ? gilt.i : byPower[byPower.length - 1].i;
    }
    default:
      return byPower[0].i;
  }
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

/** A short intent tag for a face-up telegraphed card, shown under its power medallion, e.g. "PIERCE +2". */
export function intentBadge(card) {
  if (card.kw === 'WARD') return `WARD +${card.ward}`;
  if (card.kw === 'PIERCE') return 'PIERCE +2';
  if (card.suit === 'gilt') return 'CATALYST';
  return 'STRIKE';
}
