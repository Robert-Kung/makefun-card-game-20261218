// motion.js — the feel of Lantern Tide: every deal, flip, snap, clash impact and end-of-duel beat.
// Built on the Web Animations API so main.js can await each beat. `still` mode (the ?shot= pages)
// skips the tweening and leaves every element at its final, composed pose.
//
//   dealHand(cards, fromEl, scale)       cards fly from the deck (or rival hand) into the fan
//   flipReveal(flipper)                  the wax-sealed card turns face up
//   flight(stage, html, a, b, k)         a played card arcs from hand to pier, 2 afterimages trailing
//   snapToPier(cardEl, renderer, glow)   a deployed card slams onto the pier with a spark ring
//   clashImpact(stage, at, text, opts)   shake + bolt + burst label ("+2 COUNTER!", "−3")
//   victoryFlourish(panel, renderer)     golden crest pop, winning hand fans in, lanterns rise
//   defeatDouse(panel, renderer)         the harbour lanterns gutter out under the storm

let still = false;

/** Freeze all motion (deterministic showcase screenshots). */
export function setStill(value) {
  still = value;
}

const calm = () => still || matchMedia('(prefers-reduced-motion: reduce)').matches;
const done = Promise.resolve();
const centre = (el) => {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
};

export function dealHand(cards, fromEl, scale = 1) {
  if (calm() || !fromEl || !cards.length) return done;
  const from = centre(fromEl);
  const runs = [...cards].map((el, i) => {
    const to = centre(el);
    const dx = (from.x - to.x) / scale;
    const dy = (from.y - to.y) / scale;
    return el.animate(
      [
        { transform: `translate(${dx}px, ${dy}px) rotate(-28deg) scale(.45)`, opacity: 0 },
        { opacity: 1, offset: 0.25 },
        { transform: 'translate(0, -14px) rotate(3deg) scale(1.04)', offset: 0.78 },
        { transform: 'none', opacity: 1 },
      ],
      { duration: 520, delay: i * 75, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' },
    ).finished;
  });
  return Promise.all(runs);
}

export function flipReveal(flipper) {
  if (!flipper) return done;
  if (calm()) {
    flipper.style.transform = 'rotateY(180deg)';
    return done;
  }
  return flipper.animate(
    [
      { transform: 'rotateY(0) scale(1)' },
      { transform: 'rotateY(90deg) scale(1.14)', offset: 0.5 },
      { transform: 'rotateY(180deg) scale(1)' },
    ],
    { duration: 700, easing: 'cubic-bezier(.4,.1,.2,1)', fill: 'forwards' },
  ).finished;
}

/**
 * A card (`html`) arcing from stage point `a` to `b` over a raised control point, trailed by two
 * fading afterimages. Still mode freezes the flight at progress `k` and keeps it on screen.
 */
export function flight(stage, html, a, b, k = 1, c = { x: (a.x + b.x) / 2 - 60, y: Math.min(a.y, b.y) - 70 }) {
  if (calm() && k === 1) return done;
  const pose = (u) => {
    const v = 1 - u;
    const x = v * v * a.x + 2 * v * u * c.x + u * u * b.x;
    const y = v * v * a.y + 2 * v * u * c.y + u * u * b.y;
    return `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${18 * Math.sin(u * Math.PI)}deg) scale(${1 + 0.1 * Math.sin(u * Math.PI)})`;
  };
  const runs = [0.35, 0.6, 1].map((o, n) => {
    const el = document.createElement('div');
    el.className = `flight ${n < 2 ? 'after' : ''}`;
    el.style.opacity = o;
    el.innerHTML = html;
    stage.appendChild(el);
    if (calm()) {
      el.style.transform = pose(Math.max(0, k - (2 - n) * 0.1));
      return done;
    }
    const frames = [0, 0.25, 0.5, 0.75, 1].map((u) => ({ transform: pose(u) }));
    return el.animate(frames, { duration: 360, delay: (2 - n) * 45, easing: 'cubic-bezier(.4,.1,.6,1)', fill: 'both' }).finished.then(() => el.remove());
  });
  return runs[2];
}

export function snapToPier(cardEl, renderer, glow, at) {
  if (at) renderer.burst(at.x, at.y, glow, 22, 180);
  if (calm() || !cardEl) return done;
  return cardEl.animate(
    [
      { transform: 'translateY(-38px) scale(1.22) rotate(-4deg)', filter: 'brightness(1.6)' },
      { transform: 'translateY(3px) scale(.97, 1.03)', filter: 'brightness(1.15)', offset: 0.6 },
      { transform: 'none', filter: 'none' },
    ],
    { duration: 420, easing: 'cubic-bezier(.3,1.4,.5,1)' },
  ).finished;
}

/**
 * A clash beat at stage point `at`: a ringed burst label, sparks, and an optional bolt from `from`
 * and shake of `shakeEl`. Returns the label element (kept on screen in still mode).
 */
export function clashImpact(stage, at, text, { renderer, from, color = '#FFD36B', shakeEl, cls = 'good' } = {}) {
  if (renderer) {
    if (from) renderer.bolt(from.x, from.y, at.x, at.y, color);
    else renderer.burst(at.x, at.y, color, 30, 240);
  }
  const el = document.createElement('div');
  el.className = `impact-burst ${cls}`;
  el.style.cssText = `left:${at.x}px;top:${at.y}px;--glow:${color}`;
  el.innerHTML = `<span>${text}</span>`;
  stage.appendChild(el);
  if (calm()) return el;
  el.animate(
    [
      { transform: 'translate(-50%,-50%) scale(.3)', opacity: 0 },
      { transform: 'translate(-50%,-50%) scale(1.18)', opacity: 1, offset: 0.18 },
      { transform: 'translate(-50%,-50%) scale(1)', opacity: 1, offset: 0.7 },
      { transform: 'translate(-50%,-90%) scale(.96)', opacity: 0 },
    ],
    { duration: 1250, easing: 'ease-out', fill: 'forwards' },
  ).finished.then(() => el.remove());
  shakeEl?.animate(
    [{ transform: 'none' }, { transform: 'translate(-5px,2px)' }, { transform: 'translate(4px,-2px)' }, { transform: 'translate(-2px,1px)' }, { transform: 'none' }],
    { duration: 300 },
  );
  return el;
}

export function victoryFlourish(panel, renderer) {
  renderer.setMode('victory');
  if (calm() || !panel) return done;
  panel.animate(
    [{ transform: 'scale(.82) translateY(40px)', opacity: 0 }, { transform: 'scale(1.03)', opacity: 1, offset: 0.7 }, { transform: 'none' }],
    { duration: 650, easing: 'cubic-bezier(.2,1.3,.4,1)' },
  );
  panel.querySelectorAll('.fan-card').forEach((el, i) =>
    el.animate([{ translate: '0 160px', opacity: 0 }, { translate: '0 0', opacity: 1 }], { duration: 520, delay: 380 + i * 140, easing: 'cubic-bezier(.2,1.2,.4,1)', fill: 'backwards' }),
  );
  const crest = panel.querySelector('.res-banner');
  return crest ? crest.animate([{ transform: 'scale(1.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 700, easing: 'cubic-bezier(.2,1.4,.4,1)' }).finished : done;
}

export function defeatDouse(panel, renderer) {
  renderer.setMode('defeat');
  if (calm() || !panel) return done;
  panel.animate(
    [{ transform: 'translateY(-50px)', opacity: 0, filter: 'brightness(2)' }, { transform: 'translateY(6px)', opacity: 1, offset: 0.6 }, { transform: 'none', filter: 'none' }],
    { duration: 900, easing: 'cubic-bezier(.3,.9,.3,1)' },
  );
  return Promise.all(
    [...panel.querySelectorAll('.title-lantern')].map((el) =>
      el.animate([{ filter: 'brightness(1.8) saturate(1.4)' }, { filter: 'brightness(1)' }], { duration: 1400, easing: 'ease-in' }).finished,
    ),
  );
}
