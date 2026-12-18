// engine.js — the pure Lantern Tide duel state machine.
// Three Harbor Piers under rolling Pier Tides, three Lanterns a turn (+1 banked), 20 HP each,
// elemental counters, Gilt catalysts, same-suit surges, the 3-pier Harbor Blitz, one Tactical
// Redraw per turn, the player's Harbor Relics and the rival's Boss Power (both read from s.mods).
// No DOM, no audio, no timers: the UI animates the reports this module returns.

import { SUITS, COUNTER_BONUS, CATALYST_BONUS, buildDeck, createRng, shuffle } from './cards.js';
import { TIDES, TIDE_BY_ID } from './tides.js';

export const PIERS = [
  { id: 'west', name: 'West Pier', key: 'Q' },
  { id: 'center', name: 'Central Crane', key: 'W' },
  { id: 'east', name: 'East Lighthouse', key: 'E' },
];

export const RULES = {
  maxHp: 20, baseLanterns: 3, maxBank: 1, handSize: 5, rivalHandSize: 6,
  blitzDamage: 4, pierceDamage: 2, pierDamageCap: 3, surgeKeywordBonus: 2, undertowHeal: 2,
};

const SCORE = { pier: 100, damage: 30, counter: 50, catalyst: 40, surge: 120, blitz: 300, victory: 500, hpLeft: 20 };

/** A rival's lantern budget this turn; a list cycles turn by turn (Bram's Tide Clock: 3, 4, 3, 4…). */
export function rivalLanterns(rival, turn) {
  const l = rival.lanterns;
  return Array.isArray(l) ? l[(Math.max(1, turn) - 1) % l.length] : l;
}

const other = (side) => (side === 'player' ? 'foe' : 'player');
/** Does `side` hold relic / boss power `id`? `m` is a duel's mods: { player: [relic ids], foe: [power id] }. */
export const has = (m, side, id) => Boolean(m && m[side].includes(id));

function makeSide(deck, hp = RULES.maxHp) {
  return { hp, maxHp: hp, deck, hand: [], discard: [], lanterns: 0, maxLanterns: 0, bank: 0, windfall: 0, extraDraw: 0, redrawUsed: false, score: 0 };
}

/** A fresh duel against `rival` (a definition from rivals.js). */
export function createDuel({ rival, seed = 1, playerDeckIds, relics = [] } = {}) {
  const rng = createRng(seed);
  const s = {
    rival, rng, turn: 0, phase: 'plan', winner: null,
    mods: { player: [...relics], foe: [rival.power.id] },
    piers: PIERS.map(() => ({ player: null, foe: null, sealed: false })),
    player: makeSide(buildDeck(playerDeckIds, rng)),
    foe: makeSide(buildDeck(rival.deck, rng), rival.hp),
    stats: { bestCombo: { name: '—', value: 0 }, piersWon: 0, damageDealt: 0, lastReport: null, winningCards: [] },
  };
  if (relics.includes('ledger')) s.player.extraDraw = 1;
  return s;
}

export function drawCards(s, side, count) {
  const who = s[side];
  const drawn = [];
  for (let n = 0; n < count; n += 1) {
    if (who.deck.length === 0) {
      if (who.discard.length === 0) break;
      who.deck = shuffle(who.discard.splice(0), s.rng);
    }
    const card = who.deck.pop();
    who.hand.push(card);
    drawn.push(card);
  }
  return drawn;
}

/**
 * Begins the next turn: refills hands, lights lanterns, and lets the rival commit its telegraphed plan.
 * `planner(state)` returns [{ uid, pier, sealed }] (see rivals.js).
 */
export function startTurn(s, planner) {
  s.turn += 1;
  s.phase = 'plan';
  const p = s.player;
  const f = s.foe;
  const pDrawn = drawCards(s, 'player', Math.max(0, RULES.handSize + p.extraDraw - p.hand.length));
  drawCards(s, 'foe', Math.max(0, RULES.rivalHandSize + f.extraDraw - f.hand.length));
  const tides = shuffle(TIDES.map((t) => t.id), s.rng);
  s.piers.forEach((pier, i) => (pier.tide = tides[i]));
  p.maxLanterns = RULES.baseLanterns + p.bank + p.windfall + (has(s.mods, 'player', 'astrolabe') && s.turn % 3 === 0 ? 1 : 0);
  p.bell = null;
  p.lanterns = p.maxLanterns;
  p.bank = 0;
  p.windfall = 0;
  p.extraDraw = 0;
  p.redrawUsed = false;
  f.lanterns = f.maxLanterns = rivalLanterns(s.rival, s.turn) + f.windfall;
  f.windfall = 0;
  f.extraDraw = 0;
  const plan = planner ? planner(s) : [];
  for (const step of plan) placeFoe(s, step.uid, step.pier, step.sealed);
  return { drawn: pDrawn, plan };
}

function payFor(side, card) {
  side.lanterns -= card.cost;
  if (card.suit === 'gilt') side.lanterns += 1; // Gilt Catalyst refunds one Lantern
}

export function placeFoe(s, uid, pier, sealed) {
  const f = s.foe;
  const idx = f.hand.findIndex((c) => c.uid === uid);
  if (idx < 0 || s.piers[pier].foe) return false;
  const [card] = f.hand.splice(idx, 1);
  payFor(f, card);
  s.piers[pier].foe = card;
  s.piers[pier].sealed = Boolean(sealed);
  if (card.kw === 'DRAW') drawCards(s, 'foe', 1);
  return true;
}

export function canDeploy(s, handIdx, pier) {
  if (s.phase !== 'plan') return { ok: false, reason: 'The clash is underway.' };
  const card = s.player.hand[handIdx];
  if (!card) return { ok: false, reason: 'No card in that slot.' };
  if (pier < 0 || pier > 2) return { ok: false, reason: 'Choose a pier.' };
  if (s.piers[pier].player) return { ok: false, reason: `${PIERS[pier].name} is already crewed.` };
  if (card.cost > s.player.lanterns) return { ok: false, reason: `Needs ${card.cost} Lanterns — you have ${s.player.lanterns}.` };
  return { ok: true, reason: '' };
}

export function deploy(s, handIdx, pier) {
  const check = canDeploy(s, handIdx, pier);
  if (!check.ok) return { ok: false, reason: check.reason };
  const [card] = s.player.hand.splice(handIdx, 1);
  payFor(s.player, card);
  if (card.suit === 'tide' && !s.player.bell && has(s.mods, 'player', 'bell')) {
    s.player.lanterns += 1; // Tide Bell
    s.player.bell = card.uid;
  }
  s.piers[pier].player = card;
  const drew = card.kw === 'DRAW' ? drawCards(s, 'player', 1) : [];
  return { ok: true, card, drew };
}

export function recall(s, pier) {
  const card = s.piers[pier]?.player;
  if (s.phase !== 'plan' || !card) return { ok: false, reason: 'Nothing to recall there.' };
  if (card.kw === 'DRAW') return { ok: false, reason: 'DRAW cards are committed once played.' };
  s.piers[pier].player = null;
  s.player.lanterns += card.cost - (card.suit === 'gilt' ? 1 : 0);
  if (s.player.bell === card.uid) {
    s.player.lanterns -= 1;
    s.player.bell = null;
  }
  s.player.hand.push(card);
  return { ok: true, card };
}

/** Tactical Redraw: once per turn, cycle one hand card to the bottom of the deck and draw anew. */
export function redraw(s, handIdx) {
  const p = s.player;
  if (s.phase !== 'plan') return { ok: false, reason: 'Not during a clash.' };
  if (p.redrawUsed) return { ok: false, reason: 'Tactical Redraw already used this turn.' };
  const card = p.hand[handIdx];
  if (!card) return { ok: false, reason: 'Select a card (1–7), then press R to redraw it.' };
  p.hand.splice(handIdx, 1);
  p.deck.unshift(card);
  const [fresh] = drawCards(s, 'player', 1);
  if (fresh) {
    if (has(s.mods, 'player', 'vial')) fresh.boost = 1; // Stormglass Vial
    p.hand.splice(handIdx, 0, fresh);
    p.hand.pop();
  }
  p.redrawUsed = true;
  return { ok: true, card: fresh, old: card };
}

/** Power breakdown of `side`'s card on pier `i` given a (current or hypothetical) pier layout and mods. */
export function cardPower(piers, side, i, m) {
  const pier = piers[i];
  const card = pier[side];
  if (!card) return null;
  const opp = pier[other(side)];
  const own = piers.map((p) => p[side]).filter(Boolean);
  const parts = [{ tag: 'base', label: 'Base', value: card.power }];
  const add = (tag, label, value) => parts.push({ tag, label, value });
  const mirror = has(m, side, 'sextant') || has(m, side, 'mirror');
  if (opp && SUITS[card.suit].beats === opp.suit) add('counter', 'COUNTER', COUNTER_BONUS + (mirror ? 1 : 0));
  for (const j of [i - 1, i + 1]) {
    const ally = piers[j]?.[side];
    if (ally && ally.suit === 'gilt') {
      parts.push({ tag: 'catalyst', label: 'GILT CATALYST', value: CATALYST_BONUS + (ally.kw === 'CATALYST' ? 1 : 0) });
    }
  }
  const sameSuit = own.filter((c) => c.suit === card.suit).length;
  if (card.kw === 'SURGE' && sameSuit >= 2) parts.push({ tag: 'surge', label: 'SURGE', value: RULES.surgeKeywordBonus });
  if (card.suit === 'ember' && sameSuit >= 2) add('wildfire', 'WILDFIRE', 1);
  const tide = TIDE_BY_ID[pier.tide];
  if (tide && tide.suit === card.suit) add('tide', tide.name.toUpperCase(), 1);
  if (pier.tide === 'fog' && side === 'foe' && pier.sealed) add('tide', 'FOG BEACON', 1);
  if (has(m, side, 'flint') && card.suit === 'ember' && piers.findIndex((p) => p[side]?.suit === 'ember') === i) add('relic', 'CINDER FLINT', 1);
  if (has(m, side, 'compass') && card.suit === 'gilt' && (piers[i - 1]?.[side] || piers[i + 1]?.[side])) add('relic', 'GILDED COMPASS', 1);
  if (card.boost) add('relic', 'STORMGLASS', card.boost);
  const total = parts.reduce((sum, part) => sum + part.value, 0);
  return { card, total, parts };
}

/** Suits with two or more cards deployed by `side` (each triggers that suit's surge). */
export function activeSurges(piers, side) {
  const counts = {};
  for (const p of piers) if (p[side]) counts[p[side].suit] = (counts[p[side].suit] || 0) + 1;
  return Object.keys(counts).filter((suit) => counts[suit] >= 2);
}

function pierOutcome(piers, i, m) {
  const you = cardPower(piers, 'player', i, m);
  const foe = cardPower(piers, 'foe', i, m);
  const yp = you ? you.total : 0;
  const fp = foe ? foe.total : 0;
  let winner = null;
  if (yp > fp) winner = 'player';
  else if (fp > yp) winner = 'foe';
  let damage = 0;
  let pierce = 0;
  let ward = 0;
  if (winner) {
    const win = winner === 'player' ? you : foe;
    const lose = winner === 'player' ? foe : you;
    const loser = other(winner);
    pierce = win.card.kw === 'PIERCE' ? RULES.pierceDamage : 0;
    if (has(m, winner, 'galedive') && win.card.suit === 'gale' && piers.findIndex((p) => p[winner]?.suit === 'gale') === i) pierce += 1;
    ward = lose && lose.card.kw === 'WARD' ? lose.card.ward : 0;
    if (i === 1 && (has(m, loser, 'buckler') || has(m, loser, 'centrallock'))) ward += 1;
    if (i === 2 && has(m, loser, 'ironfleet')) ward += 1;
    if (piers[i].tide === 'breakwater') ward += 1;
    damage = Math.max(0, Math.min(RULES.pierDamageCap, Math.abs(yp - fp)) + pierce - ward);
  }
  return { i, you, foe, winner, damage, pierce, ward, to: winner ? other(winner) : null };
}

/** Live forecast of every pier as the player currently sees it (sealed rival power is hidden). */
export function forecast(s) {
  return s.piers.map((p, i) => {
    const out = pierOutcome(s.piers, i, s.mods);
    out.hidden = p.sealed && Boolean(p.foe);
    return out;
  });
}

/** What the player's card at `handIdx` would total on `pier`, with its effect on neighbours. */
export function previewDeploy(s, handIdx, pier) {
  const card = s.player.hand[handIdx];
  if (!card || s.piers[pier].player) return null;
  const piers = s.piers.map((p) => ({ ...p }));
  piers[pier].player = card;
  return {
    affordable: card.cost <= s.player.lanterns,
    at: cardPower(piers, 'player', pier, s.mods),
    sealed: s.piers[pier].sealed && Boolean(s.piers[pier].foe),
    foe: s.piers[pier].foe ? cardPower(piers, 'foe', pier, s.mods) : null,
    neighbours: [0, 1, 2].filter((j) => j !== pier && piers[j].player).map((j) => ({ i: j, after: cardPower(piers, 'player', j, s.mods).total, before: cardPower(s.piers, 'player', j, s.mods).total })),
  };
}

function comboName(report, side) {
  if (report.blitz === side) return 'HARBOR BLITZ';
  const surges = report.surges[side];
  if (surges.length) return `${SUITS[surges[0]].name.toUpperCase()} SURGE`;
  if (report.counters[side] >= 2) return 'DOUBLE COUNTER';
  if (report.catalysts[side] > 0) return 'GILT CATALYST';
  if (report.counters[side] === 1) return 'ELEMENTAL COUNTER';
  return 'CLEAN STRIKE';
}

/** Resolves the clash without mutating state: everything the UI needs to animate it. */
export function computeClash(s) {
  const m = s.mods;
  const piers = s.piers.map((_, i) => pierOutcome(s.piers, i, m));
  const both = () => ({ player: 0, foe: 0 });
  const report = {
    turn: s.turn, piers, blitz: null, blitzDmg: RULES.blitzDamage, signet: 0,
    dmg: both(), heal: both(), counters: both(), catalysts: both(), wins: both(), scoreGain: both(), hoist: both(),
    surges: { player: activeSurges(s.piers, 'player'), foe: activeSurges(s.piers, 'foe') },
  };
  for (const p of piers) {
    if (p.winner) {
      report.wins[p.winner] += 1;
      report.dmg[p.to] += p.damage;
      if (s.piers[p.i].tide === 'hoist') report.hoist[p.winner] += 1;
      if (p.winner === 'player' && s.piers[p.i].sealed && has(m, 'player', 'signet')) report.signet += 1;
    }
    for (const [side, bd] of [['player', p.you], ['foe', p.foe]]) {
      if (!bd) continue;
      report.counters[side] += bd.parts.some((x) => x.tag === 'counter') ? 1 : 0;
      report.catalysts[side] += bd.parts.filter((x) => x.tag === 'catalyst').length;
    }
  }
  for (const side of ['player', 'foe']) {
    if (report.wins[side] < 3) continue;
    report.blitz = side;
    if (has(m, side, 'flare')) report.blitzDmg += 2;
    report.dmg[other(side)] += report.blitzDmg;
  }
  // Zephyr Vane wards 1 once every hit (Blitz too) is in, scoring only if it blocked.
  for (const side of ['player', 'foe']) {
    if (report.surges[side].includes('tide')) report.heal[side] = RULES.undertowHeal;
    const vane = report.surges[side].includes('gale') && has(m, side, 'vane') && report.dmg[side] > 0;
    if (vane) report.dmg[side] -= 1;
    report.scoreGain[side] =
      report.wins[side] * SCORE.pier +
      report.dmg[other(side)] * SCORE.damage +
      report.counters[side] * SCORE.counter +
      report.catalysts[side] * SCORE.catalyst +
      report.surges[side].length * SCORE.surge +
      (report.blitz === side ? SCORE.blitz : 0) +
      (vane ? 200 : 0);
  }
  report.combo = { name: comboName(report, 'player'), value: report.dmg.foe };
  report.foeCombo = { name: comboName(report, 'foe'), value: report.dmg.player };
  return report;
}

/** Applies a computed clash: HP, score, surges, lantern bank, discards and the duel result. */
export function applyClash(s, report) {
  const p = s.player;
  const f = s.foe;
  for (const [side, who] of [['player', p], ['foe', f]]) {
    who.hp = Math.max(0, who.hp - report.dmg[side]);
    if (who.hp > 0) who.hp = Math.min(who.maxHp, who.hp + report.heal[side]);
    who.score += report.scoreGain[side];
    if (report.surges[side].includes('gale')) who.extraDraw = 1;
    if (report.surges[side].includes('gilt')) who.windfall = 1;
    who.windfall += report.hoist[side];
  }
  p.extraDraw += report.signet;
  p.bank = Math.min(RULES.maxBank + (has(s.mods, 'player', 'anchor') ? 1 : 0), Math.max(0, p.lanterns));
  s.stats.piersWon += report.wins.player;
  s.stats.damageDealt += report.dmg.foe;
  if (report.combo.value > s.stats.bestCombo.value) s.stats.bestCombo = { ...report.combo };
  s.stats.lastReport = report;
  s.stats.winningCards = s.piers.map((x) => x.player).filter(Boolean);
  s.stats.rivalCards = s.piers.map((x) => x.foe).filter(Boolean);
  for (const pier of s.piers) {
    if (pier.player) p.discard.push(pier.player);
    for (const c of [...p.hand, pier.player]) if (c) delete c.boost;
    if (pier.foe) f.discard.push(pier.foe);
    pier.player = null;
    pier.foe = null;
    pier.sealed = false;
  }
  if (f.hp <= 0 || p.hp <= 0) {
    s.phase = 'over';
    s.winner = f.hp <= 0 && (p.hp > 0 || p.hp >= f.hp) ? 'player' : 'foe';
    if (s.winner === 'player') p.score += SCORE.victory + p.hp * SCORE.hpLeft;
  }
  return s.winner;
}
