// main.js — wires the engine, rivals, relics, puzzles, renderer, UI, motion, audio and input into one
// game loop, and builds the deterministic `?shot=table|title|victory|defeat` showcase states.

import { SUITS, makeInstance } from './cards.js';
import { PIERS, createDuel, startTurn, deploy, recall, redraw, computeClash, applyClash, cardPower } from './engine.js';
import { RIVALS, RIVAL_BY_ID, planTurn, rivalLine, EVENT_MOOD } from './rivals.js';
import { RELIC_BY_ID, draftOptions } from './relics.js';
import { PUZZLES, buildPuzzle } from './puzzles.js';
import { createTableRenderer } from './table-renderer.js';
import { createAudio } from './audio.js';
import { bindInput } from './input.js';
import { createUI } from './ui.js';
import { setStill, dealHand, flipReveal, flight, snapToPier, clashImpact, victoryFlourish, defeatDouse } from './motion.js';

const root = document.getElementById('app');
const stage = document.getElementById('stage');
const shot = new URLSearchParams(location.search).get('shot');

let scale = 1;
function fit() {
  scale = Math.min(window.innerWidth / 1280, window.innerHeight / 800);
  const dx = (window.innerWidth - 1280 * scale) / 2;
  const dy = (window.innerHeight - 800 * scale) / 2;
  stage.style.transform = `translate(${dx}px, ${dy}px) scale(${scale})`;
}
fit();
window.addEventListener('resize', fit);

const audio = createAudio();
const renderer = createTableRenderer(document.getElementById('bgCanvas'), document.getElementById('fxCanvas'), { seed: 11 });
const ui = createUI(root, { getScale: () => scale });
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const center = (r) => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });

const game = { screen: 'title', rivalId: 'maren', defeated: new Set(), relics: [], draft: [], pick: null, solved: new Set(), duel: null, rulesOpen: false };
let view = freshView();

function freshView() {
  return {
    selected: null, hoverPier: null, dragging: null, resolving: false, clash: null, clashStep: -1, revealed: new Set(), flipping: new Set(),
    displayHp: null, mood: 'neutral', speech: '', impactPier: null, muted: audio.muted, defeated: game.defeated, solved: game.solved,
  };
}

// ---- rendering

function render() {
  view.muted = audio.muted;
  if (game.duel && game.screen !== 'title') ui.renderDuel(game.duel, view);
  updateLinks();
}

/** Glowing synergy arcs for every live COUNTER and GILT CATALYST bonus on the player's side. */
function updateLinks() {
  const s = game.duel;
  if (!s || game.screen !== 'duel' || view.resolving) {
    renderer.setLinks([]);
    renderer.setTrail(null);
    return;
  }
  const links = [];
  // Every label rides the open lane between the rival row and your row of cards.
  const lane = (i) => {
    const you = ui.slotRect(i, 'you');
    const foe = ui.slotRect(i, 'foe');
    return (foe.y + foe.h + you.y) / 2;
  };
  s.piers.forEach((pier, i) => {
    const bd = cardPower(s.piers, 'player', i, s.mods);
    if (!bd) return;
    const you = ui.slotRect(i, 'you');
    const foe = ui.slotRect(i, 'foe');
    if (!you || !foe) return;
    const counter = bd.parts.find((p) => p.tag === 'counter');
    if (counter) {
      links.push({
        x1: you.x + 16, y1: you.y + 6, x2: foe.x + 16, y2: foe.y + foe.h - 6, bend: -40,
        color: SUITS[bd.card.suit].glow, label: view.impactPier === i ? null : `COUNTER +${counter.value}`,
        lx: you.x + you.w / 2, ly: lane(i),
      });
    }
    if (bd.card.suit === 'gilt') {
      for (const j of [i - 1, i + 1]) {
        if (!s.piers[j] || !s.piers[j].player) continue;
        const nb = ui.slotRect(j, 'you');
        const bonus = cardPower(s.piers, 'player', j, s.mods).parts.find((p) => p.tag === 'catalyst');
        const ly = lane(i);
        links.push({
          x1: you.x + you.w / 2, y1: you.y + 8, x2: nb.x + nb.w / 2, y2: nb.y + 8, lift: 2 * (you.y + 8 - ly),
          color: '#FFD36B', label: `GILT CATALYST +${bonus ? bonus.value : 2}`,
          lx: 0.75 * (you.x + you.w / 2) + 0.25 * (nb.x + nb.w / 2), ly, // sits by its gilt source
        });
      }
    }
  });
  // The rival's intent: a glowing arrow from its fanned hand to the pier it sealed.
  const hand = ui.elementRect('#rivalHand .opp-fan');
  const sealed = s.piers.findIndex((p) => p.sealed && p.foe);
  const seal = sealed >= 0 && ui.slotRect(sealed, 'foe');
  if (hand && seal) links.push({ x1: hand.x + hand.w - 20, y1: hand.y + hand.h - 24, x2: seal.x + seal.w / 2, y2: seal.y + 4, bend: -60, color: '#FF8A5C' });
  renderer.setLinks(links);
  if (view.flight) return renderer.setTrail(view.flight);
  // The selected card's flight path to the pier under the pointer.
  const from = view.selected !== null && ui.elementRect(`[data-hand-index="${view.selected}"] .card`);
  const to = from && view.hoverPier !== null && !s.piers[view.hoverPier].player && ui.slotRect(view.hoverPier, 'you');
  renderer.setTrail(to ? { x1: from.x + from.w / 2, y1: from.y + 10, x2: to.x + 6, y2: to.y + to.h * 0.55 } : null);
}

function speak(event, text) {
  const rival = game.duel.rival;
  view.speech = text || rivalLine(rival, event);
  view.mood = EVENT_MOOD[event] || 'neutral';
}

function setScreen(name) {
  game.screen = name;
  ui.setScreen(name);
}

// ---- flow

function showTitle() {
  setScreen('title');
  renderer.setMode('title');
  renderer.setLinks([]);
  ui.renderTitle(game.rivalId, game.defeated);
}

function startDuel(rivalId) {
  game.rivalId = rivalId;
  if (game.pick) game.relics.push(game.pick);
  game.pick = null;
  game.duel = createDuel({ rival: RIVAL_BY_ID[rivalId], seed: (Math.random() * 1e9) >>> 0, relics: game.relics });
  view = freshView();
  setScreen('duel');
  renderer.setMode('table');
  nextTurn();
}

/** Tactical Harbor Puzzle `n`: one fixed turn — sink the rival before the tide turns. */
function startPuzzle(n) {
  if (view.resolving) return;
  const s = buildPuzzle(Number(n));
  const z = PUZZLES[s.puzzle];
  game.duel = s;
  game.rivalId = z.rival;
  view = freshView();
  view.speech = `PUZZLE ${s.puzzle + 1}/8 · ${z.name}: ${z.goal}`;
  setScreen('duel');
  renderer.setMode('table');
  render();
  dealHand(root.querySelectorAll('#hand .card'), document.getElementById('deckStack'), scale);
  audio.play('deal');
}

function nextTurn() {
  const s = game.duel;
  startTurn(s, planTurn);
  view.revealed.clear();
  view.selected = null;
  view.resolving = false;
  speak(s.turn === 1 ? 'intro' : 'telegraph');
  render();
  dealHand(root.querySelectorAll('#hand .card'), document.getElementById('deckStack'), scale);
  dealHand(root.querySelectorAll('.slot-foe > .card'), document.getElementById('rivalHand'), scale);
  for (let k = 0; k < 5; k += 1) setTimeout(() => audio.play('deal'), k * 80);
}

function selectCard(i, force = false) {
  const s = game.duel;
  if (game.screen === 'title') {
    if (RIVALS[i]) pickRival(RIVALS[i].id);
    return;
  }
  if (game.screen !== 'duel' || view.resolving || !s.player.hand[i]) return;
  view.selected = view.selected === i && !force ? null : i;
  audio.play('select');
  render();
}

function deployTo(pier) {
  const s = game.duel;
  if (game.screen !== 'duel' || view.resolving) return;
  if (view.selected === null) {
    if (s.piers[pier].player) return recallFrom(pier);
    ui.toast('Select a card first (1–7), then Q / W / E.', 'warn');
    return;
  }
  const from = ui.elementRect(`[data-hand-index="${view.selected}"] .card`);
  const res = deploy(s, view.selected, pier);
  if (!res.ok) {
    ui.toast(res.reason, 'warn');
    audio.play('error');
    return;
  }
  view.selected = null;
  render();
  const slot = ui.slotRect(pier, 'you');
  root.querySelector(`[data-slot="you-${pier}"] .card`).style.opacity = 0;
  // it arcs from the hand, then lands (unless recalled or the duel changed): snap, maybe a counter
  flight(stage, ui.cardHTML(res.card, { size: 'hand' }), center(from), center(slot)).then(() => {
    if (s !== game.duel || s.piers[pier].player !== res.card) return;
    const card = root.querySelector(`[data-slot="you-${pier}"] .card`); // re-query: renders replace it
    card.style.opacity = '';
    audio.play('snap');
    snapToPier(card, renderer, SUITS[res.card.suit].glow, { x: slot.x + slot.w / 2, y: slot.y + 10 });
    if (res.card.suit === 'gilt') ui.floatText(slot.x + slot.w / 2, slot.y + 30, '+1 LANTERN', 'gold');
    if (view.resolving || !cardPower(s.piers, 'player', pier, s.mods).parts.some((p) => p.tag === 'counter')) return;
    audio.play('chime');
    counterImpact(pier);
    speak('countered', boardLine(pier));
    render();
    setTimeout(() => {
      view.impactPier = null;
      render();
    }, 1200);
  });
  if (res.drew.length) {
    audio.play('deal');
    ui.toast(`DRAW — ${res.drew[0].name} joins your hand.`);
  }
}

/** "+2 COUNTER!" bursts in the lane of `pier`, 2px low: 4px more clearance under the rival card. */
function counterImpact(pier) {
  const s = game.duel;
  const you = ui.slotRect(pier, 'you');
  const foe = ui.slotRect(pier, 'foe');
  const bonus = cardPower(s.piers, 'player', pier, s.mods).parts.find((p) => p.tag === 'counter').value;
  view.impactPier = pier;
  clashImpact(stage, { x: you.x + you.w / 2, y: (foe.y + foe.h + you.y) / 2 + 2 }, `+${bonus} COUNTER!`, {
    renderer, color: SUITS[game.duel.piers[pier].player.suit].glow, shakeEl: root.querySelector(`[data-slot="foe-${pier}"]`),
  });
}

/** The rival reacts to the board: "Tide on my Ember, gold beside it? Annoyingly clever." */
function boardLine(pier, rng) {
  const s = game.duel;
  const name = (side, i) => SUITS[s.piers[i][side].suit].name;
  const gold = [pier - 1, pier + 1].some((j) => s.piers[j]?.player?.suit === 'gilt');
  return `${name('player', pier)} on my ${name('foe', pier)}${gold ? ', gold beside it' : ''}? ${rivalLine(s.rival, 'countered', rng)}`;
}

function recallFrom(pier) {
  const res = recall(game.duel, pier);
  if (!res.ok) {
    ui.toast(res.reason, 'warn');
    audio.play('error');
    return;
  }
  audio.play('flip');
  render();
}

function doRedraw() {
  const s = game.duel;
  if (game.screen !== 'duel' || view.resolving) return;
  const res = redraw(s, view.selected ?? -1);
  if (!res.ok) {
    ui.toast(res.reason, 'warn');
    audio.play('error');
    return;
  }
  view.selected = null;
  audio.play('deal');
  ui.toast(`Redrew ${res.old.name} → ${res.card.name}`);
  render();
}

async function resolveClash() {
  const s = game.duel;
  if (game.screen !== 'duel' || view.resolving || s.phase !== 'plan') return;
  view.resolving = true;
  view.selected = null;
  render();

  const sealed = s.piers.findIndex((p) => p.sealed && p.foe);
  if (sealed >= 0) {
    view.revealed.add(sealed);
    view.flipping.add(sealed);
    audio.play('flip');
    render();
    await flipReveal(root.querySelector(`[data-slot="foe-${sealed}"] .flipper`));
    view.flipping.delete(sealed);
  }

  const report = computeClash(s);
  view.clash = report;
  view.displayHp = { player: s.player.hp, foe: s.foe.hp };
  for (let i = 0; i < 3; i += 1) {
    view.clashStep = i;
    const o = report.piers[i];
    if (o.winner) view.displayHp[o.to] = Math.max(0, view.displayHp[o.to] - o.damage);
    render();
    if (o.winner) {
      const from = center(ui.slotRect(i, o.winner === 'player' ? 'you' : 'foe'));
      const to = ui.slotRect(i, o.to === 'player' ? 'you' : 'foe');
      const winCard = o.winner === 'player' ? o.you.card : o.foe.card;
      clashImpact(stage, center(to), o.damage ? `−${o.damage}` : 'WARDED', {
        renderer, from, color: SUITS[winCard.suit].glow, cls: o.to === 'foe' ? 'good big' : 'bad big',
        shakeEl: root.querySelector(`[data-pier="${i}"]`),
      });
      audio.play(o.damage ? 'hit' : 'snap');
      if ((o.winner === 'player' ? o.you : o.foe).parts.some((p) => p.tag === 'counter')) audio.play('chime');
    } else {
      audio.play('snap');
    }
    await wait(620);
  }
  for (const side of ['player', 'foe']) {
    for (const suit of report.surges[side]) {
      ui.banner(`${side === 'player' ? '' : 'RIVAL '}${SUITS[suit].name.toUpperCase()} SURGE · ${SUITS[suit].surge.name.toUpperCase()}`, SUITS[suit].glow);
      audio.play('combo');
      await wait(650);
    }
  }
  if (report.blitz) {
    const victim = report.blitz === 'player' ? 'foe' : 'player';
    view.displayHp[victim] = Math.max(0, view.displayHp[victim] - report.blitzDmg);
    ui.banner(`${report.blitz === 'player' ? '' : 'RIVAL '}HARBOR BLITZ! +${report.blitzDmg}`, '#FFD36B');
    audio.play('combo');
    for (let i = 0; i < 3; i += 1) {
      const r = ui.slotRect(i, report.blitz === 'player' ? 'foe' : 'you');
      renderer.burst(r.x + r.w / 2, r.y + r.h / 2, '#FFD36B', 40, 280);
    }
    render();
    await wait(800);
  }

  applyClash(s, report);
  view.clash = null;
  view.clashStep = -1;
  view.displayHp = null;
  if (s.puzzle !== undefined) return finishPuzzle();
  if (s.phase === 'over') {
    finishDuel();
    return;
  }
  if (report.dmg.foe > report.dmg.player) speak(report.counters.player ? 'countered' : 'hurt');
  else if (report.dmg.player > 0) speak('hit');
  nextTurn();
  ui.toast(`Turn ${s.turn} · You dealt ${report.dmg.foe}, took ${report.dmg.player}.`);
}

function breakdownRows(report) {
  if (!report) return [];
  const rows = report.piers.map((o) => ({
    pier: PIERS[o.i].name,
    you: o.you ? o.you.total : '—',
    foe: o.foe ? o.foe.total : '—',
    result: o.winner === 'player' ? `+${o.damage}` : o.winner === 'foe' ? `−${o.damage}` : '±0',
    cls: o.winner === 'player' ? 'won' : o.winner === 'foe' ? 'lost' : 'tie',
  }));
  if (report.blitz) rows.push({ pier: 'Harbor Blitz', you: '', foe: '', result: `${report.blitz === 'player' ? '+' : '−'}${report.blitzDmg}`, cls: report.blitz === 'player' ? 'won' : 'lost' });
  return rows;
}

function finishDuel() {
  const s = game.duel;
  const won = s.winner === 'player';
  const fresh = won && !game.defeated.has(s.rival.id); // only a newly beaten rival yields a relic
  if (won) game.defeated.add(s.rival.id);
  game.draft = fresh ? draftOptions(game.relics) : [];
  game.pick = game.draft[0] ? game.draft[0].id : null;
  view.resolving = false;
  setScreen('result');
  render();
  ui.showResult(won ? 'victory' : 'defeat', {
    rival: s.rival,
    mood: won ? 'defeated' : 'smug',
    line: rivalLine(s.rival, won ? 'victory' : 'defeat'),
    playerHp: s.player.hp,
    rivalHp: s.foe.hp,
    score: s.player.score,
    turns: s.turn,
    bestCombo: s.stats.bestCombo,
    cards: s.stats.winningCards,
    breakdown: won ? null : breakdownRows(s.stats.lastReport),
    foeCards: s.stats.rivalCards,
    progress: game.defeated.size,
    defeated: game.defeated,
    draft: game.draft,
    pick: game.pick,
  });
  const panel = root.querySelector('.result-panel');
  if (won) victoryFlourish(panel, renderer);
  else defeatDouse(panel, renderer);
  audio.play(won ? 'victory' : 'defeat');
}

function finishPuzzle() {
  const s = game.duel;
  const ok = s.winner === 'player';
  if (ok) game.solved.add(s.puzzle);
  view.resolving = false;
  setScreen('result');
  render();
  ui.showPuzzleResult(s.puzzle, ok);
  const panel = root.querySelector('.result-panel');
  if (ok) victoryFlourish(panel, renderer);
  else defeatDouse(panel, renderer);
  audio.play(ok ? 'victory' : 'defeat');
}

function pickRelic(id) {
  game.pick = id;
  ui.pickRelic(id);
  ui.toast(`${RELIC_BY_ID[id].name} will sail with you into the next duel.`);
  audio.play('select');
}

function pickRival(id) {
  game.rivalId = id;
  audio.play('select');
  ui.renderTitle(game.rivalId, game.defeated);
}

function toggleRules(force) {
  game.rulesOpen = typeof force === 'boolean' ? force : !game.rulesOpen;
  ui.showRules(game.rulesOpen);
  audio.play('flip');
}

function nextRivalId() {
  const next = RIVALS.find((r) => !game.defeated.has(r.id));
  return next ? next.id : RIVALS[0].id;
}

/** Click intents from `data-action` buttons (`data-arg` is passed through). */
const ACTIONS = {
  'start-game': () => startDuel(game.rivalId),
  'pick-rival': pickRival,
  rules: () => toggleRules(),
  mute: () => controller.toggleMute(),
  select: (i) => selectCard(Number(i)),
  deploy: (i) => deployTo(Number(i)),
  pier: (i) => deployTo(Number(i)),
  recall: (i) => recallFrom(Number(i)),
  resolve: () => resolveClash(),
  redraw: () => doRedraw(),
  'next-rival': () => startDuel(nextRivalId()),
  'play-again': () => startDuel(game.rivalId),
  rematch: () => startDuel(game.rivalId),
  'choose-rival': () => showTitle(),
  puzzle: (n) => startPuzzle(n),
  draft: (id) => pickRelic(id),
};

const controller = {
  gesture: () => audio.unlock(),
  selectCard,
  deployTo,
  redraw: doRedraw,
  toggleRules: () => toggleRules(),
  toggleMute() {
    const muted = audio.toggleMute();
    ui.toast(muted ? 'Sound muted' : 'Sound on');
    render();
  },
  confirm() {
    if (game.rulesOpen) return toggleRules(false);
    if (game.screen === 'title') return startDuel(game.rivalId);
    if (game.screen === 'duel') return resolveClash();
    if (game.screen === 'result' && game.duel.puzzle !== undefined) return startPuzzle(game.duel.winner === 'player' ? (game.duel.puzzle + 1) % 8 : game.duel.puzzle);
    if (game.screen === 'result') return game.duel.winner === 'player' ? startDuel(nextRivalId()) : startDuel(game.rivalId);
    return undefined;
  },
  cancel() {
    if (game.rulesOpen) return toggleRules(false);
    if (view.selected !== null) {
      view.selected = null;
      render();
    }
    return undefined;
  },
  hoverCard(i) {
    if (i !== null && game.screen === 'duel' && !view.resolving) audio.play('hover');
  },
  hoverPier(p) {
    view.hoverPier = p;
    if (game.screen === 'duel' && view.selected !== null) render();
  },
  dropCard(index, pier) {
    view.selected = index;
    if (pier === null) render();
    else deployTo(pier);
  },
  action(name, arg) {
    if (name === 'pier' && view.selected === null) return undefined;
    return ACTIONS[name]?.(arg);
  },
};

bindInput({ stage, getScale: () => scale, controller });
ui.renderRules();

// ---- deterministic showcase states

/** A duel frozen mid-gauntlet: `set` is merged into the state, its `player` and `foe` into those sides. */
function stagedDuel(rivalId, seed, { player, foe, ...set }) {
  const s = createDuel({ rival: RIVAL_BY_ID[rivalId], seed });
  s.player.deck.length = 22;
  s.player.discard = ['em02', 'ga03', 'gi01', 'ti02', 'em04', 'ga01', 'gi03', 'ti03', 'em03'].map(makeInstance);
  Object.assign(s, set);
  Object.assign(s.player, player, { hand: player.hand.map(makeInstance) });
  Object.assign(s.foe, foe, { hand: foe.hand.map(makeInstance) });
  game.duel = s;
  view = freshView();
  return s;
}

function shotTable() {
  const s = stagedDuel('maren', 4, {
    turn: 4,
    player: { hp: 16, score: 1450, lanterns: 2, maxLanterns: 4, hand: ['ga06', 'em13', 'ga12', 'gi05', 'ti06'] },
    foe: { hp: 13, score: 1020, hand: ['em07', 'gi02', 'em05', 'ti04', 'gi07'] },
  });
  s.mods.player = ['bell', 'flare', 'anchor'];
  const pier = (you, foe, tide, sealed = false) => ({ player: you && makeInstance(you), foe: makeInstance(foe), sealed, tide });
  s.piers = [pier('ti01', 'em01', 'swell'), pier('gi06', 'em06', 'breakwater'), pier(null, 'em03', 'fog', true)];
  // The frozen beat: Undertow Mage mid-arc to East Lighthouse, whose seal is mid-flip.
  Object.assign(view, { flying: 4, peek: 2, speech: boardLine(0, () => 0.99), mood: 'startled' });
  setScreen('duel');
  renderer.setMode('table');
  render();
  const a = { x: 915, y: 730 };
  const b = center(ui.slotRect(2, 'you'));
  const c = { x: 965, y: 440 };
  view.flight = { x1: a.x, y1: a.y, x2: b.x, y2: b.y, cx: c.x, cy: c.y };
  flight(stage, ui.cardHTML(s.player.hand[4], { size: 'pier' }), a, b, 0.55, c);
  counterImpact(0);
  render();
  renderer.prewarm(2);
}

/** A result screen over a staged duel; `d` is the extra showResult data. */
function shotResult(kind, s, d) {
  const won = kind === 'victory';
  const mood = won ? 'defeated' : 'smug';
  const line = rivalLine(s.rival, won ? 'victory' : 'defeat');
  Object.assign(view, { mood, speech: line });
  setScreen('result');
  render();
  ui.showResult(kind, { rival: s.rival, mood, line, playerHp: s.player.hp, rivalHp: s.foe.hp, score: s.player.score, turns: s.turn, progress: game.defeated.size, defeated: game.defeated, ...d });
  (won ? victoryFlourish : defeatDouse)(root.querySelector('.result-panel'), renderer);
}

function shotVictory() {
  game.defeated = new Set(['maren']);
  const s = stagedDuel('maren', 9, {
    turn: 6, phase: 'over', winner: 'player',
    player: { hp: 14, score: 3280, lanterns: 3, maxLanterns: 4, hand: ['ga02', 'em06', 'ti03', 'gi04'] },
    foe: { hp: 0, score: 1310, hand: ['em02', 'gi07'] },
  });
  game.pick = 'flare';
  const draft = ['sextant', 'anchor', 'flare'].map((id) => RELIC_BY_ID[id]);
  shotResult('victory', s, { bestCombo: { name: 'HARBOR BLITZ', value: 11 }, cards: ['ti14', 'gi05', 'ti10'].map(makeInstance), draft, pick: game.pick });
  renderer.prewarm(2.4);
}

function shotDefeat() {
  game.defeated = new Set(['maren', 'oru', 'vesper']);
  const s = stagedDuel('bram', 13, {
    turn: 7, phase: 'over', winner: 'foe',
    player: { hp: 0, score: 1840, lanterns: 0, maxLanterns: 3, hand: ['ga04', 'em02', 'ti07'] },
    foe: { hp: 9, score: 2410, hand: ['gi03', 'em06', 'ti05'] },
  });
  game.rivalId = 'bram';
  const row = (pier, you, foe, result, cls) => ({ pier, you, foe, result, cls });
  shotResult('defeat', s, {
    bestCombo: { name: 'TIDE SURGE', value: 7 },
    breakdown: [row('West Pier', 7, 10, '−5', 'lost'), row('Central Crane', 8, 3, '+3', 'won'), row('East Lighthouse', 4, 10, '−5', 'lost')],
    foeCards: ['ti06', 'gi05', 'em09'].map(makeInstance),
  });
  renderer.prewarm(1.2);
}

if (shot) {
  root.classList.add('shot');
  setStill(true);
}
if (shot === 'table') shotTable();
else if (shot === 'victory') shotVictory();
else if (shot === 'defeat') shotDefeat();
else showTitle();
renderer.start();
