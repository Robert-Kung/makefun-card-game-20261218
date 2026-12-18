// input.js — keyboard and mouse wiring. It translates raw events into controller intents;
// it never touches game state itself.
//   1–5 select a hand card · Q/W/E deploy to West/Center/East · Space/Enter resolve the clash
//   R tactical redraw · H rules · M mute · Esc cancel. Mouse: click, hover, drag a card onto a pier.

const KEY_PIER = { q: 0, w: 1, e: 2 };
const DRAG_THRESHOLD = 9;

export function bindInput({ stage, getScale, controller }) {
  window.addEventListener('keydown', (ev) => {
    if (ev.repeat || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    controller.gesture();
    const key = ev.key.toLowerCase();
    if (key >= '1' && key <= '6') controller.selectCard(Number(key) - 1);
    else if (key in KEY_PIER) controller.deployTo(KEY_PIER[key]);
    else if (key === ' ' || key === 'enter') controller.confirm();
    else if (key === 'r') controller.redraw();
    else if (key === 'h') controller.toggleRules();
    else if (key === 'm') controller.toggleMute();
    else if (key === 'escape') controller.cancel();
    else return;
    ev.preventDefault();
  });

  stage.addEventListener('click', (ev) => {
    controller.gesture();
    const el = ev.target.closest('[data-action]');
    if (!el || el.disabled) return;
    controller.action(el.dataset.action, el.dataset.arg);
  });

  let hoverCard = null;
  let hoverPier = null;
  stage.addEventListener('pointerover', (ev) => {
    const card = ev.target.closest('[data-hand-index]');
    const pier = ev.target.closest('[data-pier]');
    const ci = card ? Number(card.dataset.handIndex) : null;
    const pi = pier ? Number(pier.dataset.pier) : null;
    if (ci !== hoverCard) {
      hoverCard = ci;
      controller.hoverCard(ci);
    }
    if (pi !== hoverPier) {
      hoverPier = pi;
      controller.hoverPier(pi);
    }
  });

  // Drag-to-deploy: a hand card follows the pointer and lands on the pier beneath it.
  let drag = null;
  stage.addEventListener('pointerdown', (ev) => {
    const card = ev.target.closest('[data-hand-index]');
    if (!card || ev.button !== 0) return;
    drag = { el: card, index: Number(card.dataset.handIndex), x: ev.clientX, y: ev.clientY, moving: false };
  });
  window.addEventListener('pointermove', (ev) => {
    if (!drag) return;
    const dx = (ev.clientX - drag.x) / getScale();
    const dy = (ev.clientY - drag.y) / getScale();
    if (!drag.moving && Math.hypot(dx, dy) > DRAG_THRESHOLD) {
      drag.moving = true;
      drag.el.classList.add('dragging');
      controller.selectCard(drag.index, true);
      drag.el = stage.querySelector(`[data-hand-index="${drag.index}"]`) || drag.el;
      drag.el.classList.add('dragging');
    }
    if (drag.moving) {
      drag.el.style.setProperty('--drag-x', `${dx}px`);
      drag.el.style.setProperty('--drag-y', `${dy}px`);
      const under = document.elementsFromPoint(ev.clientX, ev.clientY).find((n) => n.dataset && n.dataset.pier !== undefined);
      const pi = under ? Number(under.dataset.pier) : null;
      if (pi !== hoverPier) {
        hoverPier = pi;
        controller.hoverPier(pi);
      }
    }
  });
  window.addEventListener('pointerup', (ev) => {
    if (!drag) return;
    const wasMoving = drag.moving;
    const { index, el } = drag;
    drag = null;
    if (!wasMoving) return;
    el.classList.remove('dragging');
    el.style.removeProperty('--drag-x');
    el.style.removeProperty('--drag-y');
    const under = document.elementsFromPoint(ev.clientX, ev.clientY).find((n) => n.dataset && n.dataset.pier !== undefined);
    controller.dropCard(index, under ? Number(under.dataset.pier) : null);
    // swallow the click that may follow this drag, but only within the same gesture
    const swallow = (c) => c.stopPropagation();
    window.addEventListener('click', swallow, { capture: true, once: true });
    setTimeout(() => window.removeEventListener('click', swallow, { capture: true }), 0);
  });
}
