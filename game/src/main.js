// main.js — wires the engine, rivals, renderer, UI, motion, audio and input into one game loop,
// and builds the deterministic `?shot=table|title|victory|defeat` showcase states.

import { SUITS, makeInstance } from './cards.js';
import { PIERS, createDuel, startTurn, deploy, recall, redraw, computeClash, applyClash, cardPower } from './engine.js';
import { RIVALS, RIVAL_BY_ID, planTurn, rivalLine, EVENT_MOOD } from './rivals.js';
import { createTableRenderer } from './table-renderer.js';
import { createAudio } from './audio.js';
import { bindInput } from './input.js';
import { createUI } from './ui.js';
import { setStill, dealHand, flipReveal, snapToPier, clashImpact, victoryFlourish, defeatDouse } from './motion.js';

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

const game = { screen: 'title', rivalId: 'maren', defeated: new Set(), duel: null, rulesOpen: false };
let view = freshView();

function freshView() {
  return {
    selected: null,
    hoverPier: null,
    dragging: null,
    resolving: false,
    clash: null,
    clashStep: -1,
    revealed: new Set(),
    flipping: new Set(),
    displayHp: null,
    mood: 'neutral',
    speech: '',
    impactPier: null,
    muted: audio.muted,
    defeated: game.defeated,
  };
}

// ------------------------------------------------------------------ rendering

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
    const bd = cardPower(s.piers, 'player', i);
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
        const bonus = cardPower(s.piers, 'player', j).parts.find((p) => p.tag === 'catalyst');
        const ly = lane(i);
        links.push({
          x1: you.x + you.w / 2, y1: you.y + 8, x2: nb.x + nb.w / 2, y2: nb.y + 8, lift: 2 * (you.y + 8 - ly),
          color: '#FFD36B', label: `GILT CATALYST +${bonus ? bonus.value : 2}`,
          lx: 0.75 * (you.x + you.w / 2) + 0.25 * (nb.x + nb.w / 2), ly, // sits by its gilt source
        });
      }
    }
  });
  renderer.setLinks(links);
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

// ------------------------------------------------------------------ flow

function showTitle() {
  setScreen('title');
  renderer.setMode('title');
  renderer.setLinks([]);
  ui.renderTitle(game.rivalId, game.defeated);
}

function startDuel(rivalId) {
  game.rivalId = rivalId;
  game.duel = createDuel({ rival: RIVAL_BY_ID[rivalId], seed: (Math.random() * 1e9) >>> 0 });
  view = freshView();
  setScreen('duel');
  renderer.setMode('table');
  nextTurn();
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
    ui.toast('Select a card first (1–5), then Q / W / E.', 'warn');
    return;
  }
  const res = deploy(s, view.selected, pier);
  if (!res.ok) {
    ui.toast(res.reason, 'warn');
    audio.play('error');
    return;
  }
  view.selected = null;
  audio.play('snap');
  render();
  const slot = ui.slotRect(pier, 'you');
  snapToPier(root.querySelector(`[data-slot="you-${pier}"] .card`), renderer, SUITS[res.card.suit].glow, { x: slot.x + slot.w / 2, y: slot.y + 10 });
  const bd = cardPower(s.piers, 'player', pier);
  if (bd.parts.some((p) => p.tag === 'counter')) {
    audio.play('chime');
    counterImpact(pier);
    speak('countered');
    render();
    setTimeout(() => {
      view.impactPier = null;
      render();
    }, 1200);
  }
  if (res.card.suit === 'gilt') ui.floatText(slot.x + slot.w / 2, slot.y + 30, '+1 LANTERN', 'gold');
  if (res.drew.length) {
    audio.play('deal');
    ui.toast(`DRAW — ${res.drew[0].name} joins your hand.`);
  }
}

/** "+2 COUNTER!" bursts in the lane of `pier`, standing in for its canvas label meanwhile. */
function counterImpact(pier) {
  const you = ui.slotRect(pier, 'you');
  const foe = ui.slotRect(pier, 'foe');
  view.impactPier = pier;
  clashImpact(stage, { x: you.x + you.w / 2, y: (foe.y + foe.h + you.y) / 2 }, '+2 COUNTER!', {
    renderer, color: SUITS[game.duel.piers[pier].player.suit].glow, shakeEl: root.querySelector(`[data-slot="foe-${pier}"]`),
  });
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
    view.displayHp[victim] = Math.max(0, view.displayHp[victim] - 4);
    ui.banner(report.blitz === 'player' ? 'HARBOR BLITZ! +4' : 'RIVAL HARBOR BLITZ! +4', '#FFD36B');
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
  if (report.blitz) rows.push({ pier: 'Harbor Blitz', you: '', foe: '', result: report.blitz === 'player' ? '+4' : '−4', cls: report.blitz === 'player' ? 'won' : 'lost' });
  return rows;
}

function finishDuel() {
  const s = game.duel;
  const won = s.winner === 'player';
  if (won) game.defeated.add(s.rival.id);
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
  });
  const panel = root.querySelector('.result-panel');
  if (won) victoryFlourish(panel, renderer);
  else defeatDouse(panel, renderer);
  audio.play(won ? 'victory' : 'defeat');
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
    switch (name) {
      case 'start-game':
        return startDuel(game.rivalId);
      case 'pick-rival':
        return pickRival(arg);
      case 'rules':
        return toggleRules();
      case 'mute':
        return controller.toggleMute();
      case 'select':
        return selectCard(Number(arg));
      case 'deploy':
      case 'pier':
        return view.selected !== null || name === 'deploy' ? deployTo(Number(arg)) : undefined;
      case 'recall':
        return recallFrom(Number(arg));
      case 'resolve':
        return resolveClash();
      case 'redraw':
        return doRedraw();
      case 'next-rival':
        return startDuel(nextRivalId());
      case 'play-again':
      case 'rematch':
        return startDuel(game.rivalId);
      case 'choose-rival':
        return showTitle();
      default:
        return undefined;
    }
  },
};

bindInput({ stage, getScale: () => scale, controller });
ui.renderRules();

// ------------------------------------------------------------------ deterministic showcase states

function stagedDuel(rivalId, seed) {
  const s = createDuel({ rival: RIVAL_BY_ID[rivalId], seed });
  s.player.deck.length = 22;
  s.player.discard = ['em02', 'ga03', 'gi01', 'ti02', 'em04', 'ga01', 'gi03', 'ti03', 'em03'].map(makeInstance);
  return s;
}

function shotTable() {
  const s = stagedDuel('maren', 4);
  s.turn = 4;
  s.player.hp = 16;
  s.foe.hp = 13;
  s.player.score = 1450;
  s.foe.score = 1020;
  s.player.hand = ['ga06', 'ti06', 'em05', 'ga02'].map(makeInstance);
  s.foe.hand = ['em07', 'em10'].map(makeInstance);
  s.piers[0] = { player: makeInstance('ti01'), foe: makeInstance('em01'), sealed: false };
  s.piers[1] = { player: makeInstance('gi06'), foe: makeInstance('em06'), sealed: false };
  s.piers[2] = { player: null, foe: makeInstance('em03'), sealed: true };
  s.player.maxLanterns = 4;
  s.player.lanterns = 2;
  game.duel = s;
  view = freshView();
  view.selected = 1;
  view.hoverPier = 2;
  view.speech = 'Tide on my Ember, gold beside it? Annoyingly clever.';
  view.mood = 'startled';
  setScreen('duel');
  renderer.setMode('table');
  render();
  counterImpact(0);
  render();
  renderer.prewarm(2);
}

function shotVictory() {
  const s = stagedDuel('maren', 9);
  Object.assign(s, { turn: 6, phase: 'over', winner: 'player' });
  Object.assign(s.player, { hp: 14, score: 3280, lanterns: 3, maxLanterns: 4 });
  Object.assign(s.foe, { hp: 0, score: 1310 });
  s.player.hand = ['ga02', 'em06', 'ti03', 'gi04'].map(makeInstance);
  s.foe.hand = ['em02', 'gi07'].map(makeInstance);
  game.duel = s;
  game.defeated = new Set(['maren']);
  view = freshView();
  view.mood = 'defeated';
  view.speech = rivalLine(s.rival, 'victory');
  setScreen('result');
  render();
  ui.showResult('victory', {
    rival: s.rival,
    mood: 'defeated',
    line: rivalLine(s.rival, 'victory'),
    playerHp: 14,
    rivalHp: 0,
    score: 3280,
    turns: 6,
    bestCombo: { name: 'HARBOR BLITZ', value: 11 },
    cards: ['ti08', 'gi05', 'ti10'].map(makeInstance),
    progress: 1,
    defeated: game.defeated,
  });
  victoryFlourish(root.querySelector('.result-panel'), renderer);
  renderer.prewarm(2.4);
}

function shotDefeat() {
  const s = stagedDuel('bram', 13);
  Object.assign(s, { turn: 7, phase: 'over', winner: 'foe' });
  Object.assign(s.player, { hp: 0, score: 1840, lanterns: 0, maxLanterns: 3 });
  Object.assign(s.foe, { hp: 9, score: 2410 });
  s.player.hand = ['ga04', 'em02', 'ti07'].map(makeInstance);
  s.foe.hand = ['gi03', 'em06', 'ti05'].map(makeInstance);
  game.duel = s;
  game.rivalId = 'bram';
  game.defeated = new Set(['maren', 'oru', 'vesper']);
  view = freshView();
  view.mood = 'smug';
  view.speech = rivalLine(s.rival, 'defeat');
  setScreen('result');
  render();
  ui.showResult('defeat', {
    rival: s.rival,
    mood: 'smug',
    line: rivalLine(s.rival, 'defeat'),
    playerHp: 0,
    rivalHp: 9,
    score: 1840,
    turns: 7,
    bestCombo: { name: 'TIDE SURGE', value: 7 },
    breakdown: [
      { pier: 'West Pier', you: 7, foe: 10, result: '−5', cls: 'lost' },
      { pier: 'Central Crane', you: 8, foe: 3, result: '+3', cls: 'won' },
      { pier: 'East Lighthouse', you: 4, foe: 10, result: '−5', cls: 'lost' },
    ],
    foeCards: ['ti06', 'gi05', 'em09'].map(makeInstance),
    progress: 3,
    defeated: game.defeated,
  });
  defeatDouse(root.querySelector('.result-panel'), renderer);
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
