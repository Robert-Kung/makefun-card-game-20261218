// ui.js — renders every screen into the DOM: title, the duel table (rival bar, 3-pier arena,
// counter wheel, clash forecast, player bar and fanned hand), the clash sequence, victory,
// defeat and the rules modal. It reads state and the controller's `view`; it never mutates either.

import { SUITS, KEYWORDS, keywordLabel } from './cards.js';
import { PIERS, RULES, forecast, previewDeploy, activeSurges, rivalLanterns } from './engine.js';
import { RIVALS, intentBadge } from './rivals.js';
import { suitEmblem, keywordGlyph, cardBack, waxSeal, heartIcon, lanternIcon, titleLantern, counterWheel, portrait } from './art.js';

const fmt = (n) => n.toLocaleString('en-US');
const stars = (n) => '★'.repeat(n) + '☆'.repeat(4 - n);
const esc = (t) => String(t).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);

function suitVars(suitId) {
  const s = SUITS[suitId];
  return `--suit:${s.color};--suit-deep:${s.deep};--suit-glow:${s.glow}`;
}

/** A face-up card. `size` is one of hand | pier | mini. */
export function cardHTML(card, { size = 'pier', cls = '', attrs = '', age = 0 } = {}) {
  const s = SUITS[card.suit];
  return `<div class="card sz-${size} suit-${card.suit} ${cls}" style="${suitVars(card.suit)};--age:${age}ms" ${attrs}>
  <div class="c-power">${card.power}</div>
  <div class="c-mark">${suitEmblem(card.suit, { cls: 'mark' })}</div>
  <div class="c-cost" title="Lantern cost"><span>${card.cost}</span></div>
  <div class="c-band">${s.name.toUpperCase()}</div>
  <div class="c-art">${suitEmblem(card.suit)}<span class="c-glyph">${keywordGlyph(card.kw)}</span></div>
  <div class="c-name ${card.name.length > 13 ? 'long' : ''}">${esc(card.name)}</div>
  <div class="c-kw">${keywordLabel(card)}</div>
</div>`;
}

function backHTML({ size = 'pier', sealed = null, cls = '', style = '' } = {}) {
  const seal = sealed
    ? `<div class="seal">${waxSeal(sealed)}</div><div class="seal-tag" style="${suitVars(sealed)}">SEALED · ${SUITS[sealed].name.toUpperCase()}</div>`
    : '';
  return `<div class="card card-back sz-${size} ${sealed ? 'sealed' : ''} ${cls}" style="${style}">${cardBack()}${seal}</div>`;
}

function medallion(hp, label, cls) {
  return `<div class="medallion ${cls}">${heartIcon()}<div class="hp-num">${hp}</div><div class="hp-max">/${RULES.maxHp}</div><div class="hp-label">${label}</div></div>`;
}

export function createUI(root, { getScale }) {
  const $ = (id) => root.querySelector(`#${id}`);
  const born = new Map();
  const cache = {};

  function put(id, html) {
    if (cache[id] === html) return;
    cache[id] = html;
    $(id).innerHTML = html;
  }

  /** Entry-animation class for an element first drawn < 900 ms ago; `age` keeps re-renders seamless. */
  function fresh(uid, cls) {
    const now = performance.now();
    if (!born.has(uid)) born.set(uid, now);
    const age = Math.round(now - born.get(uid));
    return age < 900 ? { cls, age } : { cls: '', age: 0 };
  }

  function stagePoint(el) {
    const stage = $('stage').getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const k = getScale();
    return { x: (r.left - stage.left) / k, y: (r.top - stage.top) / k, w: r.width / k, h: r.height / k };
  }

  // ------------------------------------------------------------- rival bar

  function renderRivalBar(s, view) {
    const r = s.rival;
    put('rivalPortrait', `<div class="portrait-frame mood-${view.mood}" style="--accent:${r.accent}">${portrait(r.id, view.mood)}</div>`);
    put(
      'rivalInfo',
      `<div class="rival-name">${esc(r.name)}</div>
<div class="rival-title">The ${r.species} · ${esc(r.title)}</div>
<div class="rival-tags"><span class="stars">${stars(r.stars)}</span><span class="tag">${r.archetype}</span>${r.suits.map((x) => `<span class="suit-dot" style="${suitVars(x)}">${suitEmblem(x, { cls: 'dot' })}</span>`).join('')}</div>`,
    );
    put('speech', `<p class="speech-text">“${esc(view.speech)}”</p>`);
    const n = s.foe.hand.length;
    const backs = s.foe.hand
      .map((_, i) => {
        const k = i - (n - 1) / 2;
        return backHTML({ size: 'opp', style: `--rot:${k * 9}deg;--x:${k * 46}px;--y:${Math.abs(k) * 7}px` });
      })
      .join('');
    put('rivalHand', `<div class="opp-fan">${backs}</div><div class="opp-label">RIVAL HAND · ${n}</div>`);
    const hp = view.displayHp ? view.displayHp.foe : s.foe.hp;
    put('rivalStats', `${medallion(hp, 'RIVAL HP', 'rival')}<div class="score-box"><div class="score-label">RIVAL SCORE</div><div class="score-num">${fmt(s.foe.score)}</div><div class="score-sub">${rivalLanterns(s.rival, s.turn)} lanterns this turn${Array.isArray(s.rival.lanterns) ? ' · Tide Clock' : ''}</div></div>`);
    put('gauntlet', gauntletHTML(view.defeated, r.id));
  }

  function gauntletHTML(defeated, currentId) {
    const items = RIVALS.map((x) => {
      const state = defeated.has(x.id) ? 'done' : x.id === currentId ? 'current' : 'locked';
      return `<div class="g-pip ${state}" title="${esc(x.name)}"><div class="g-face">${portrait(x.id, defeated.has(x.id) ? 'defeated' : 'neutral')}</div>${state === 'done' ? '<span class="g-check">✓</span>' : ''}</div>`;
    }).join('');
    return `<div class="g-label">HARBOR GAUNTLET <b>${defeated.size}/4</b></div><div class="g-row">${items}</div>`;
  }

  // ------------------------------------------------------------- arena

  function partsChips(bd) {
    return bd.parts
      .filter((p) => p.tag !== 'base')
      .map((p) => `<span class="chip chip-${p.tag}">+${p.value} ${p.label}</span>`)
      .join('');
  }

  function renderPiers(s, view) {
    const fc = view.clash ? view.clash.piers : forecast(s);
    const html = PIERS.map((pier, i) => {
      const slot = s.piers[i];
      const out = fc[i];
      const revealed = view.revealed.has(i);
      const sealedNow = slot.sealed && !revealed;
      const step = view.clash ? view.clashStep : -1;
      const resolved = view.clash && i <= step;
      let foeHTML;
      if (!slot.foe) foeHTML = '<div class="slot-empty foe-empty">UNGUARDED</div>';
      else if (sealedNow) {
        const f = fresh(`${slot.foe.uid}-b`, 'deal-in');
        foeHTML = backHTML({ sealed: slot.foe.suit, cls: f.cls, style: `--age:${f.age}ms` });
      }
      else if (revealed && view.flipping.has(i)) {
        foeHTML = `<div class="flipper flip-now"><div class="face face-back">${backHTML({ sealed: slot.foe.suit })}</div><div class="face face-front">${cardHTML(slot.foe)}</div></div>`;
      } else foeHTML = cardHTML(slot.foe, fresh(slot.foe.uid, 'deal-in'));
      const intent = slot.foe && !sealedNow ? `<div class="intent">${intentBadge(slot.foe)}</div>` : slot.foe ? '<div class="intent intent-sealed">POWER ?</div>' : '';

      let youHTML;
      let ghost = '';
      if (slot.player) {
        const lock = slot.player.kw === 'DRAW' ? '' : '<span class="recall">↩ recall</span>';
        youHTML = `<div class="placed" data-action="recall" data-arg="${i}">${cardHTML(slot.player, fresh(slot.player.uid, 'snap-in'))}${view.resolving ? '' : lock}</div>`;
      } else if (view.selected !== null && !view.resolving) {
        const pv = previewDeploy(s, view.selected, i);
        if (pv) {
          ghost = pv.affordable ? 'droppable' : 'blocked';
          youHTML = `<div class="ghost ${view.hoverPier === i ? 'focus' : ''}" data-action="deploy" data-arg="${i}">
  <div class="ghost-title">${pv.affordable ? `DEPLOY <kbd>${pier.key}</kbd>` : 'NEED LANTERNS'}</div>
  <div class="ghost-total">${pv.at.total}</div><div class="ghost-sub">POWER${pv.sealed ? ' vs ?' : pv.foe ? ` vs ${pv.foe.total}` : ''}</div>
  <div class="ghost-chips">${partsChips(pv.at)}</div>
  ${pv.neighbours.filter((nb) => nb.after !== nb.before).map((nb) => `<div class="ghost-nb">${PIERS[nb.i].name}: ${nb.before} → ${nb.after}</div>`).join('')}
</div>`;
        }
      } else {
        youHTML = `<div class="slot-empty you-empty" data-action="deploy" data-arg="${i}"><kbd>${pier.key}</kbd><span>Drop a card</span></div>`;
      }
      if (!youHTML) youHTML = `<div class="slot-empty you-empty"><kbd>${pier.key}</kbd></div>`;

      const yt = out.you ? out.you.total : 0;
      const ft = out.foe ? out.foe.total : 0;
      let verdict = '';
      let pierCls = '';
      if (resolved) {
        pierCls = out.winner === 'player' ? 'won' : out.winner === 'foe' ? 'lost' : 'tie';
        verdict = out.winner ? `<span class="verdict ${pierCls}">${out.winner === 'player' ? 'WON' : 'LOST'} · ${out.damage} DMG</span>` : '<span class="verdict tie">STANDOFF</span>';
      }
      const foeTotal = slot.foe ? (sealedNow ? '?' : ft) : '0';
      const youTotal = slot.player ? yt : '—';
      return `<div class="pier ${ghost} ${pierCls} ${view.hoverPier === i ? 'hover' : ''}" data-pier="${i}" data-action="pier" data-arg="${i}">
  <div class="pier-head">${lanternIcon('pier-lantern')}<span>${pier.name.toUpperCase()}</span><kbd>${pier.key}</kbd></div>
  <div class="slot slot-foe" data-slot="foe-${i}">${foeHTML}${intent}</div>
  <div class="clash-strip"><span class="tot tot-foe">${foeTotal}</span><span class="vs">VS</span><span class="tot tot-you">${youTotal}</span></div>
  <div class="verdict-row">${verdict}</div>
  <div class="slot slot-you" data-slot="you-${i}">${youHTML}</div>
</div>`;
    }).join('');
    put('piers', html);
  }

  function renderWheel(s) {
    put(
      'wheelPanel',
      `<div class="wheel">${counterWheel()}</div>
<div class="wheel-cap"><b>COUNTER WHEEL</b><span>${suitWord('ember')} › ${suitWord('gale')} › ${suitWord('tide')} › ${suitWord('ember')}</span><span>Winner gains <b>+2</b> · ${suitWord('gilt')} = <b>+2</b> adjacent</span></div>
<div class="turn-box"><div class="turn-label">TURN</div><div class="turn-num">${s.turn}</div><div class="deck-info">Deck ${s.player.deck.length} · Discard ${s.player.discard.length}</div></div>`,
    );
  }

  function suitWord(id) {
    return `<i class="sw" style="color:${SUITS[id].color}">${SUITS[id].name}</i>`;
  }

  function renderForecast(s, view) {
    const fc = view.clash ? view.clash.piers : forecast(s);
    let deal = 0;
    let take = 0;
    let unknown = false;
    const rows = fc
      .map((o, i) => {
        const slot = s.piers[i];
        const hidden = slot.sealed && !view.revealed.has(i) && slot.foe;
        if (hidden) unknown = true;
        else if (o.winner === 'player') deal += o.damage;
        else if (o.winner === 'foe') take += o.damage;
        const you = o.you ? o.you.total : '—';
        const foe = slot.foe ? (hidden ? '?' : o.foe.total) : 0;
        const cls = hidden ? 'unknown' : o.winner === 'player' ? 'won' : o.winner === 'foe' ? 'lost' : 'tie';
        const res = hidden ? '?' : !o.winner ? '±0' : o.damage === 0 ? 'WARD' : `${o.winner === 'player' ? '+' : '−'}${o.damage}`;
        return `<div class="fc-row ${cls}"><span class="fc-name">${PIERS[i].name}</span><span class="fc-you">${you}</span><span class="fc-vs">vs</span><span class="fc-foe">${foe}</span><span class="fc-res">${res}</span></div>`;
      })
      .join('');
    const bonus = new Map();
    for (const o of fc) {
      if (!o.you) continue;
      for (const p of o.you.parts) {
        if (p.tag === 'base') continue;
        const b = bonus.get(p.label) || { tag: p.tag, value: 0, n: 0 };
        b.value += p.value;
        b.n += 1;
        bonus.set(p.label, b);
      }
    }
    const chips = [...bonus].map(([label, b]) => `<span class="chip chip-${b.tag}">${label} +${b.value}${b.n > 1 ? ` (×${b.n})` : ''}</span>`);
    const SURGE_NOTE = { tide: '+2 HP', gale: '+1 CARD', gilt: '+1 LANTERN' };
    for (const suit of activeSurges(s.piers, 'player')) {
      if (SURGE_NOTE[suit]) chips.push(`<span class="chip chip-surge" style="${suitVars(suit)}">${SUITS[suit].surge.name.toUpperCase()} ${SURGE_NOTE[suit]}</span>`);
    }
    const filled = s.piers.filter((p) => p.player).length;
    const blitz = fc.every((o) => o.winner === 'player') ? '<div class="blitz-ready">HARBOR BLITZ READY · +4</div>' : `<div class="blitz-hint">Win all 3 piers → <b>HARBOR BLITZ +4</b></div>`;
    put(
      'forecast',
      `<div class="fc-title">CLASH FORECAST</div>
<div class="fc-head"><span></span><span>YOU</span><span></span><span>RIVAL</span><span>DMG</span></div>${rows}
<div class="fc-sum"><span>Deal <b class="good">${deal}${unknown ? '+?' : ''}</b></span><span>Take <b class="bad">${take}${unknown ? '+?' : ''}</b></span></div>
<div class="fc-sub">ACTIVE COMBOS</div><div class="fc-chips">${chips.join('') || '<span class="chip chip-none">Deploy cards to light combos</span>'}</div>
${filled ? blitz : '<div class="blitz-hint">Read the seal · counter its suit</div>'}
<div class="fc-tell"><b>RIVAL TELL</b> ${esc(s.rival.tell)}</div>`,
    );
  }

  // ------------------------------------------------------------- player bar

  function renderPlayerBar(s, view) {
    const p = s.player;
    const hp = view.displayHp ? view.displayHp.player : p.hp;
    let pips = '';
    for (let k = 0; k < Math.max(p.maxLanterns, p.lanterns); k += 1) {
      const banked = k >= RULES.baseLanterns;
      const ready = k < p.lanterns;
      pips += `<div class="pip ${ready ? 'ready' : 'spent'} ${banked ? 'banked' : ''}">${lanternIcon('pip-icon')}</div>`;
    }
    put(
      'playerStats',
      `${medallion(hp, 'YOUR HP', 'player')}
<div class="pstats"><div class="score-label">MATCH SCORE</div><div class="score-num big">${fmt(p.score)}</div>
<div class="lanterns"><div class="pips">${pips}</div><div class="lantern-text"><b>${p.lanterns}</b> LANTERNS${p.maxLanterns > RULES.baseLanterns ? ' · +1 BANKED' : ''}</div></div></div>`,
    );
    const handCard = (card) => {
      const f = fresh(card.uid, 'deal-in');
      return cardHTML(card, { size: 'hand', cls: `hand-card ${f.cls}`, age: f.age });
    };
    const n = p.hand.length;
    const spacing = n > 1 ? Math.min(120, 560 / (n - 1)) : 0;
    const cards = p.hand
      .map((card, i) => {
        const k = i - (n - 1) / 2;
        const sel = view.selected === i;
        const poor = card.cost > p.lanterns;
        const style = `--x:${k * spacing}px;--y:${k * k * 5}px;--rot:${k * 4}deg;--d:${i * 70}ms`;
        return `<div class="hand-slot ${sel ? 'selected' : ''} ${poor ? 'poor' : ''} ${view.dragging === i ? 'dragging' : ''}" style="${style}" data-hand-index="${i}" data-action="select" data-arg="${i}">
<kbd class="hand-key">${i + 1}</kbd>${handCard(card)}${poor ? `<div class="poor-tag">NEED ${card.cost}</div>` : ''}</div>`;
      })
      .join('');
    put('hand', cards);
    const busy = view.resolving || s.phase !== 'plan';
    put(
      'controls',
      `<button class="btn btn-resolve" data-action="resolve" ${busy ? 'disabled' : ''}><span>RESOLVE CLASH</span><kbd>SPACE</kbd></button>
<button class="btn btn-redraw" data-action="redraw" ${busy || p.redrawUsed ? 'disabled' : ''}><span>TACTICAL REDRAW</span><kbd>R</kbd><em>${p.redrawUsed ? 'used' : '1 left'}</em></button>
<div class="mini-row"><button class="btn btn-mini" data-action="rules">RULES <kbd>H</kbd></button><button class="btn btn-mini" data-action="mute">${view.muted ? 'SFX OFF' : 'SFX ON'} <kbd>M</kbd></button></div>
<div class="key-hint">1–5 select · Q/W/E deploy · drag to a pier</div>`,
    );
  }

  // ------------------------------------------------------------- public API

  return {
    cardHTML,

    setScreen(name) {
      root.dataset.screen = name;
    },

    renderDuel(s, view) {
      renderRivalBar(s, view);
      renderWheel(s);
      renderPiers(s, view);
      renderForecast(s, view);
      renderPlayerBar(s, view);
    },

    /** Stage-space rectangle of a pier slot's card: side is 'you' or 'foe'. */
    slotRect(pier, side) {
      const el = root.querySelector(`[data-slot="${side}-${pier}"]`);
      return el ? stagePoint(el) : null;
    },

    elementRect(selector) {
      const el = root.querySelector(selector);
      return el ? stagePoint(el) : null;
    },

    toast(msg, kind = 'info') {
      const el = $('toast');
      el.textContent = msg;
      el.className = `toast show ${kind}`;
      clearTimeout(el._t);
      el._t = setTimeout(() => (el.className = 'toast'), 2200);
    },

    banner(text, color = '#FFD36B') {
      const el = $('banner');
      el.innerHTML = `<span style="--banner:${color}">${esc(text)}</span>`;
      el.className = 'banner';
      void el.offsetWidth;
      el.className = 'banner show';
    },

    floatText(x, y, text, cls = '') {
      const el = document.createElement('div');
      el.className = `float-text ${cls}`;
      el.style.left = `${x}px`;
      el.style.top = `${y}px`;
      el.textContent = text;
      $('stage').appendChild(el);
      setTimeout(() => el.remove(), 1300);
    },

    renderTitle(selectedId, defeated) {
      const cards = RIVALS.map(
        (r) => `<button class="rival-card ${r.id === selectedId ? 'chosen' : ''} ${defeated.has(r.id) ? 'beaten' : ''}" data-action="pick-rival" data-arg="${r.id}" style="--accent:${r.accent}">
  <div class="rc-portrait">${portrait(r.id, r.id === selectedId ? 'smug' : 'neutral')}</div>
  <div class="rc-name">${esc(r.name)}</div>
  <div class="rc-species">The ${r.species}</div>
  <div class="rc-stars">${stars(r.stars)}</div>
  <div class="rc-suits">${r.suits.map((x) => `<span class="suit-dot" style="${suitVars(x)}">${suitEmblem(x, { cls: 'dot' })}</span>`).join('')}<span class="tag">${r.archetype}</span></div>
  <div class="rc-tell">${esc(r.tell)}</div>
  ${defeated.has(r.id) ? '<div class="rc-beaten">DEFEATED ✓</div>' : ''}
</button>`,
      ).join('');
      put(
        'titleScreen',
        `<div class="title-wrap">
  <div class="logo">${titleLantern()}<div class="logo-text"><h1>LANTERN TIDE</h1><div class="subtitle">A Harbor Card Duel of Lanterns, Seals &amp; Tides</div></div>${titleLantern()}</div>
  <div class="scale-strip"><span><b>4</b> Rivals</span><i>◆</i><span><b>40</b> Unique Cards</span><i>◆</i><span><b>4</b> Suits</span><i>◆</i><span><b>3</b>-Pier Gauntlet</span></div>
  <div class="suit-strip">${Object.values(SUITS).map((x) => `<span class="ss" style="${suitVars(x.id)}">${suitEmblem(x.id, { cls: 'ss-icon' })}<b>${x.name}</b><em>${x.shape}</em></span>`).join('')}</div>
  <div class="rival-select">${cards}</div>
  <div class="title-buttons"><button class="btn btn-primary" id="startGameBtn" data-action="start-game">ENTER HARBOR GAUNTLET</button><button class="btn btn-secondary" data-action="rules">HOW TO PLAY</button></div>
  <div class="title-foot">Click a rival to choose your opponent · Keyboard: 1–5 · Q/W/E · Space · R · H · M</div>
</div>`,
      );
    },

    showResult(kind, d) {
      const victory = kind === 'victory';
      const r = d.rival;
      const cards = (d.cards || [])
        .map((c, i, arr) => {
          const k = i - (arr.length - 1) / 2;
          return `<div class="fan-card" style="--rot:${k * 7}deg;--x:${k * 124}px;--y:${Math.abs(k) * 10}px">${cardHTML(c, { size: 'pier' })}</div>`;
        })
        .join('');
      const breakdown = d.breakdown
        ? `<div class="breakdown"><div class="bd-title">DECISIVE CLASH · TURN ${d.turns}</div>${d.breakdown
            .map((b) => `<div class="bd-row ${b.cls}"><span>${b.pier}</span><span>You ${b.you}</span><span>${esc(r.name.split(' ').pop())} ${b.foe}</span><b>${b.result}</b></div>`)
            .join('')}</div>`
        : '';
      const gauntlet = victory
        ? `<div class="res-gauntlet"><div class="g-label">GAUNTLET PROGRESS <b>${d.progress}/4 RIVALS DEFEATED</b></div><div class="g-row">${RIVALS.map((x) => `<div class="g-pip ${d.defeated.has(x.id) ? 'done' : 'locked'}"><div class="g-face">${portrait(x.id, d.defeated.has(x.id) ? 'defeated' : 'neutral')}</div>${d.defeated.has(x.id) ? '<span class="g-check">✓</span>' : ''}</div>`).join('')}</div></div>`
        : '';
      const buttons = victory
        ? `${d.progress < 4 ? '<button class="btn btn-primary" data-action="next-rival">NEXT RIVAL ›</button>' : '<button class="btn btn-primary" data-action="choose-rival">GAUNTLET COMPLETE!</button>'}<button class="btn btn-secondary" data-action="play-again">PLAY AGAIN</button>`
        : '<button class="btn btn-primary" data-action="rematch">REMATCH</button><button class="btn btn-secondary" data-action="choose-rival">CHOOSE RIVAL</button>';
      put(
        'resultScreen',
        `<div class="result-panel ${kind}">
  <div class="res-banner"><div class="rb-row">${titleLantern()}<span>${victory ? 'VICTORY' : 'DEFEAT'}</span>${titleLantern()}</div><small>${victory ? `${esc(r.name)} strikes the colours` : `${esc(r.name)} holds the harbour`}</small></div>
  <div class="res-body">
    <div class="res-left">
      <div class="res-portrait portrait-frame mood-${d.mood}" style="--accent:${r.accent}">${portrait(r.id, d.mood)}</div>
      <div class="res-quote">“${esc(d.line)}”</div>
      <div class="res-stats">
        <div class="stat"><em>YOUR HP</em><b class="${victory ? 'good' : 'bad'}">${d.playerHp}/20</b></div>
        <div class="stat"><em>RIVAL HP</em><b class="${victory ? 'bad' : ''}">${d.rivalHp}/20</b></div>
        <div class="stat"><em>FINAL SCORE</em><b class="gold">${fmt(d.score)}</b></div>
        <div class="stat"><em>TURNS</em><b>${d.turns}</b></div>
        <div class="stat wide"><em>BEST COMBO</em><b class="gold">${esc(d.bestCombo.name)} (+${d.bestCombo.value})</b></div>
      </div>
    </div>
    <div class="res-right">
      ${victory ? `<div class="res-sub">WINNING HAND</div><div class="fan">${cards}</div>` : `<div class="res-sub">THE TIDE TURNED HERE</div>${breakdown}`}
      ${gauntlet}
      ${victory ? '' : `<div class="res-sub">${esc(r.name.split(' ').pop().toUpperCase())}’S FINAL PLAY</div><div class="fan fan-sm">${(d.foeCards || []).map((c, i, arr) => `<div class="fan-card" style="--rot:${(i - (arr.length - 1) / 2) * 7}deg;--x:${(i - (arr.length - 1) / 2) * 96}px;--y:0px">${cardHTML(c, { size: 'mini' })}</div>`).join('')}</div>
      <div class="res-tip">Tip: read the wax seal’s suit and answer it with its counter.</div>`}
    </div>
  </div>
  <div class="res-buttons">${buttons}</div>
</div>`,
      );
    },

    renderRules() {
      const suitRows = Object.values(SUITS)
        .map((x) => `<div class="rule-suit" style="${suitVars(x.id)}">${suitEmblem(x.id, { cls: 'rs-icon' })}<div><b>${x.name}</b> <em>${x.shape}</em><br>${x.beats ? `Beats <b>${SUITS[x.beats].name}</b> (+2)` : 'Catalyst: +2 to adjacent allies, refunds 1 Lantern'}<br><span>Surge · ${x.surge.name}: ${x.surge.text}</span></div></div>`)
        .join('');
      const kws = Object.entries(KEYWORDS).map(([k, v]) => `<div class="rule-kw"><span class="kw-icon">${keywordGlyph(k)}</span><b>${k}</b> ${v}</div>`).join('');
      put(
        'rulesModal',
        `<div class="rules-panel">
  <div class="rules-head"><h2>HOW TO PLAY</h2><button class="btn btn-mini" data-action="rules">CLOSE <kbd>ESC</kbd></button></div>
  <div class="rules-cols">
    <div class="rules-col">
      <ol>
        <li>Each turn the Rival <b>telegraphs</b> 3 cards onto the <b>3 Harbor Piers</b>: 2 face-up with intent badges, 1 hidden under a <b>wax seal</b> that still shows its <b>suit</b>.</li>
        <li>You get <b>3 Lanterns</b> (+1 banked if unspent last turn). Deploy hand cards to piers by paying their <b>Lantern cost</b> (amber hexagon).</li>
        <li>Press <b>Resolve Clash</b>. On each pier the higher <b>power</b> wins and deals the difference as damage (<b>max 3</b> per pier). <b>PIERCE</b> adds +2; <b>WARD</b> absorbs. An unguarded pier takes the full hit.</li>
        <li>Win all three piers for a <b>HARBOR BLITZ</b>: +4 direct damage.</li>
        <li>Bring the Rival from <b>20 HP to 0</b>. Beat all four Rivals to clear the Gauntlet.</li>
      </ol>
      <div class="rules-keys"><kbd>1–5</kbd> select <kbd>Q</kbd><kbd>W</kbd><kbd>E</kbd> deploy <kbd>SPACE</kbd> resolve <kbd>R</kbd> redraw (1/turn) <kbd>H</kbd> rules <kbd>M</kbd> mute <kbd>ESC</kbd> cancel · Click a deployed card to recall it.</div>
    </div>
    <div class="rules-col">${suitRows}<div class="rules-kws">${kws}</div></div>
  </div>
</div>`,
      );
    },

    showRules(open) {
      root.classList.toggle('rules-open', open);
    },
  };
}
