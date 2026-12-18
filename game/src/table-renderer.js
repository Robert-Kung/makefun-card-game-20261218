// table-renderer.js — the living Canvas backdrop beneath the cards and the FX layer above them.
// Backdrop: mahogany rim, teal-slate linen mat, brass inlay, midnight harbour water (compass lines,
// shimmer, lantern reflections) under the translucent piers, hanging lanterns and drifting motes.
// FX (pointer-events: none): synergy arcs, the card flight trail, clash bolts, spark bursts,
// victory fireworks and rising sky lanterns, the defeat storm (silver rain, doused smoking lanterns).

import { createRng } from './cards.js';

const W = 1280;
const H = 800;
const WATER = { x: 272, y: 142, w: 736, h: 430 };
const LANTERNS = [
  { x: 270, y: 136 },
  { x: 1010, y: 136 },
];
const PIER_X = [400, 640, 880];

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function paintStatic(rng) {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');

  // Mahogany woodgrain
  ctx.fillStyle = '#4A1F10';
  ctx.fillRect(0, 0, W, H);
  for (let i = 0; i < 24; i += 1) {
    const y = rng() * H;
    const amp = 2 + rng() * 6;
    const freq = 0.004 + rng() * 0.01;
    const phase = rng() * 6.28;
    ctx.strokeStyle = rng() > 0.5 ? `rgba(20,6,2,${0.1 + rng() * 0.14})` : `rgba(150,70,35,${0.05 + rng() * 0.08})`;
    ctx.lineWidth = 0.6 + rng() * 2.2;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 16) ctx.lineTo(x, y + Math.sin(x * freq + phase) * amp);
    ctx.stroke();
  }

  // Teal-slate linen mat with linen weave
  const mx = 16;
  const my = 16;
  roundRect(ctx, mx, my, W - 2 * mx, H - 2 * my, 28);
  ctx.save();
  ctx.clip();
  const mat = ctx.createRadialGradient(W / 2, H * 0.48, 80, W / 2, H / 2, 820);
  mat.addColorStop(0, '#2F5A5F');
  mat.addColorStop(0.55, '#21434A');
  mat.addColorStop(1, '#122A30');
  ctx.fillStyle = mat;
  ctx.fillRect(0, 0, W, H);
  // soft linen mottling (low-frequency, so screenshots stay crisp and light)
  for (let i = 0; i < 40; i += 1) {
    const x = rng() * W;
    const y = rng() * H;
    const r = 40 + rng() * 120;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, rng() > 0.5 ? 'rgba(200,235,230,0.035)' : 'rgba(0,10,14,0.06)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Harbour water under the piers
  roundRect(ctx, WATER.x, WATER.y, WATER.w, WATER.h, 22);
  const water = ctx.createLinearGradient(0, WATER.y, 0, WATER.y + WATER.h);
  water.addColorStop(0, '#08303F');
  water.addColorStop(0.5, '#0D4352');
  water.addColorStop(1, '#072431');
  ctx.fillStyle = water;
  ctx.fill();
  // faint nautical compass: rhumb lines and rings centred on the harbour
  const cx = WATER.x + WATER.w / 2;
  const cy = WATER.y + WATER.h / 2;
  ctx.strokeStyle = 'rgba(160,220,225,0.085)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let k = 0; k < 16; k += 1) {
    const a = (k * Math.PI) / 8;
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * 520, cy + Math.sin(a) * 520);
  }
  for (const r of [90, 170, 260]) {
    ctx.moveTo(cx + r, cy);
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
  }
  ctx.stroke();
  ctx.restore();

  // Brass inlay border
  ctx.strokeStyle = 'rgba(201,153,62,0.6)';
  ctx.lineWidth = 3;
  roundRect(ctx, mx + 6, my + 6, W - 2 * mx - 12, H - 2 * my - 12, 22);
  ctx.stroke();

  // Vignette
  const vig = ctx.createRadialGradient(W / 2, H / 2, 300, W / 2, H / 2, 900);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);
  return c;
}

/** A brass lantern on its chain; `doused` leaves it cold glass with a curl of smoke. */
function drawHangingLantern(ctx, x, y, flicker, doused = false, t = 0) {
  ctx.strokeStyle = '#8A6A2A';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y - 30);
  ctx.lineTo(x, y + 4);
  ctx.stroke();
  ctx.fillStyle = '#C9993E';
  ctx.fillRect(x - 10, y + 4, 20, 6);
  ctx.fillStyle = doused ? '#2C3448' : `rgba(255,${170 + flicker * 40},70,1)`;
  roundRect(ctx, x - 9, y + 10, 18, 26, 6);
  ctx.fill();
  if (doused) {
    ctx.strokeStyle = 'rgba(200,210,235,0.45)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let k = 0; k <= 10; k += 1) ctx.lineTo(x + Math.sin(k * 0.8 + t * 1.5) * (2 + k), y + 4 - k * 7);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#FFF2C6';
    ctx.beginPath();
    ctx.ellipse(x, y + 24, 3.5, 6 + flicker * 2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#C9993E';
  ctx.fillRect(x - 11, y + 36, 22, 5);
}

/** A paper sky lantern (victory): warm glowing body, brass rim, soft halo. */
function drawSkyLantern(ctx, x, y, s, flicker) {
  const halo = ctx.createRadialGradient(x, y, 0, x, y, 34 * s);
  halo.addColorStop(0, `rgba(255,200,90,${0.45 + flicker * 0.15})`);
  halo.addColorStop(1, 'rgba(255,170,60,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(x - 34 * s, y - 34 * s, 68 * s, 68 * s);
  ctx.fillStyle = '#FFB648';
  ctx.beginPath();
  ctx.moveTo(x - 9 * s, y - 13 * s);
  ctx.lineTo(x + 9 * s, y - 13 * s);
  ctx.lineTo(x + 12 * s, y + 9 * s);
  ctx.lineTo(x - 12 * s, y + 9 * s);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#FFF0B8';
  ctx.fillRect(x - 3 * s, y - 6 * s, 6 * s, 12 * s);
  ctx.fillStyle = '#B5781E';
  ctx.fillRect(x - 12 * s, y + 9 * s, 24 * s, 3 * s);
}

export function createTableRenderer(bgCanvas, fxCanvas, { seed = 7 } = {}) {
  const rng = createRng(seed);
  const bg = bgCanvas.getContext('2d');
  const fx = fxCanvas.getContext('2d');
  const base = paintStatic(rng);
  let mode = 'table';
  let links = [];
  const motes = [];
  const sparks = [];
  const bolts = [];
  const rockets = [];
  const rain = [];
  const confetti = [];
  const skyLanterns = [];
  let trail = null;
  let t = 0;
  let last = 0;
  let running = false;
  let fireworksOn = false;
  let rocketTimer = 0;

  for (let i = 0; i < 30; i += 1) {
    motes.push({ x: rng() * W, y: rng() * H, r: 0.8 + rng() * 2.2, vy: 6 + rng() * 14, ph: rng() * 6.28 });
  }
  const golds = ['#FFD36B', '#F6B13A', '#FFF1C2', '#E0902A'];
  for (let i = 0; i < 70; i += 1) {
    confetti.push({ x: rng() * W, y: rng() * H, vy: 50 + rng() * 70, spin: rng() * 6, w: 6 + rng() * 6, h: 3 + rng() * 4, c: golds[i % 4], ph: rng() * 6.28 });
  }
  for (let i = 0; i < 200; i += 1) rain.push({ x: rng() * (W + 300), y: rng() * H, v: 560 + rng() * 300, l: 16 + rng() * 22 });
  for (let i = 0; i < 16; i += 1) {
    const side = i % 2 ? 30 + rng() * 210 : 1040 + rng() * 210;
    skyLanterns.push({ x: i % 5 === 4 ? 300 + rng() * 680 : side, y: rng() * H, v: 18 + rng() * 26, s: 0.7 + rng() * 0.6, ph: rng() * 6.28 });
  }

  function burst(x, y, color = '#FFC75A', count = 26, power = 220) {
    for (let i = 0; i < count; i += 1) {
      const a = rng() * Math.PI * 2;
      const v = power * (0.3 + rng() * 0.7);
      sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.9 + rng() * 0.9, age: 0, color, r: 2 + rng() * 2.8 });
    }
  }

  function bolt(x1, y1, x2, y2, color = '#FFE08A') {
    const pts = [];
    const n = 9;
    for (let i = 0; i <= n; i += 1) {
      const k = i / n;
      const jitter = i === 0 || i === n ? 0 : (rng() - 0.5) * 26;
      pts.push([x1 + (x2 - x1) * k + jitter, y1 + (y2 - y1) * k + jitter * 0.4]);
    }
    bolts.push({ pts, color, age: 0, life: 0.55 });
    burst(x2, y2, color, 30, 260);
  }

  let launches = 0;
  function launchRocket() {
    const colors = ['#FFD36B', '#FF8A5C', '#6FC3FF', '#6EF0B4', '#FFF1C2'];
    launches += 1;
    const side = launches % 2 ? 40 + rng() * 220 : 1020 + rng() * 220;
    const x = rng() < 0.3 ? 300 + rng() * 680 : side;
    rockets.push({ x, y: H + 10, vy: -(640 + rng() * 220), tx: 50 + rng() * 260, color: colors[Math.floor(rng() * colors.length)] });
  }

  function step(dt) {
    t += dt;
    for (const m of motes) {
      m.y -= m.vy * dt;
      m.x += Math.sin(t * 0.8 + m.ph) * 8 * dt;
      if (m.y < -10) {
        m.y = H + 10;
        m.x = rng() * W;
      }
    }
    for (let i = sparks.length - 1; i >= 0; i -= 1) {
      const s = sparks[i];
      s.age += dt;
      s.vy += 260 * dt;
      s.vx *= 0.985;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (s.age > s.life) sparks.splice(i, 1);
    }
    for (let i = bolts.length - 1; i >= 0; i -= 1) {
      bolts[i].age += dt;
      if (bolts[i].age > bolts[i].life) bolts.splice(i, 1);
    }
    if (fireworksOn) {
      rocketTimer -= dt;
      if (rocketTimer <= 0) {
        launchRocket();
        rocketTimer = 0.1 + rng() * 0.14;
      }
    }
    for (let i = rockets.length - 1; i >= 0; i -= 1) {
      const r = rockets[i];
      r.y += r.vy * dt;
      r.vy += 380 * dt;
      if (r.y <= r.tx || r.vy >= -60) {
        burst(r.x, r.y, r.color, 80, 320);
        burst(r.x, r.y, '#FFF4D6', 14, 140);
        rockets.splice(i, 1);
      }
    }
    if (fireworksOn) {
      for (const c of confetti) {
        c.y += c.vy * dt;
        c.x += Math.sin(t * 1.5 + c.ph) * 30 * dt;
        if (c.y > H + 10) c.y = -10;
      }
    }
    if (mode === 'defeat') {
      for (const d of rain) {
        d.y += d.v * dt;
        d.x -= d.v * 0.4 * dt;
        if (d.y > H) {
          d.y = -30;
          d.x = rng() * (W + 300);
        }
      }
    }
    if (mode === 'victory') {
      for (const l of skyLanterns) {
        l.y -= l.v * dt;
        if (l.y < -40) l.y = H + 40;
      }
    }
  }

  function drawBackdrop() {
    bg.drawImage(base, 0, 0);
    // water shimmer
    bg.save();
    roundRect(bg, WATER.x, WATER.y, WATER.w, WATER.h, 22);
    bg.clip();
    bg.lineWidth = 1.5;
    for (let row = 0; row < 8; row += 1) {
      const y = WATER.y + 26 + row * 52;
      bg.strokeStyle = `rgba(140,220,230,${0.05 + 0.05 * Math.sin(t * 1.3 + row)})`;
      bg.beginPath();
      for (let x = WATER.x; x <= WATER.x + WATER.w; x += 12) {
        bg.lineTo(x, y + Math.sin(x * 0.03 + t * 1.6 + row * 0.7) * 3);
      }
      bg.stroke();
    }
    bg.restore();
    // warm lantern pools
    bg.globalCompositeOperation = 'lighter';
    const pools = [...LANTERNS.map((l) => ({ x: l.x, y: l.y + 30, r: 260 })), { x: 640, y: 690, r: 420 }];
    pools.forEach((p, i) => {
      const flick = 0.85 + 0.15 * Math.sin(t * 7 + i * 2.1) * Math.sin(t * 3.3 + i);
      const warm = mode === 'defeat' ? 'rgba(90,120,200,' : 'rgba(255,170,70,';
      const g = bg.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
      g.addColorStop(0, `${warm}${(0.2 * flick).toFixed(3)})`);
      g.addColorStop(1, `${warm}0)`);
      bg.fillStyle = g;
      bg.fillRect(p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
    });
    for (const m of motes) {
      const a = 0.25 + 0.35 * Math.sin(t * 2 + m.ph) ** 2;
      bg.fillStyle = mode === 'defeat' ? `rgba(160,190,255,${a * 0.6})` : `rgba(255,196,96,${a})`;
      bg.beginPath();
      bg.arc(m.x, m.y, m.r, 0, Math.PI * 2);
      bg.fill();
    }
    // pier-lantern reflections: warm wavering streaks on the water below each pier head
    if (mode === 'table') {
      for (const [i, x] of PIER_X.entries()) {
        for (let k = 0; k < 12; k += 1) {
          const y = WATER.y + 40 + k * 32;
          const w = 22 + 10 * Math.sin(t * 1.7 + k + i);
          bg.fillStyle = `rgba(255,190,90,${(0.16 - k * 0.011).toFixed(3)})`;
          bg.fillRect(x - w / 2 + Math.sin(t * 2.3 + k * 0.9 + i) * 6, y, w, 2);
        }
      }
    }
    bg.globalCompositeOperation = 'source-over';
    if (mode !== 'title') LANTERNS.forEach((l, i) => drawHangingLantern(bg, l.x, l.y, Math.sin(t * 9 + i * 3) * 0.5 + 0.5, mode === 'defeat', t));
    if (mode === 'defeat') {
      bg.fillStyle = 'rgba(10,18,46,0.5)';
      bg.fillRect(0, 0, W, H);
      const storm = bg.createRadialGradient(W / 2, H / 2, 260, W / 2, H / 2, 820);
      storm.addColorStop(0, 'rgba(6,10,30,0)');
      storm.addColorStop(1, 'rgba(4,8,26,0.75)');
      bg.fillStyle = storm;
      bg.fillRect(0, 0, W, H);
    }
  }

  /** Golden flight path from the selected card to a pier, sparks riding it. */
  function drawTrail(tr) {
    // a low skim off the hand that hooks up into the pier, clear of the medallion rails
    const cx = tr.x2 - 10;
    const cy = tr.y1 + 10;
    const at = (k) => [(1 - k) ** 2 * tr.x1 + 2 * (1 - k) * k * cx + k * k * tr.x2, (1 - k) ** 2 * tr.y1 + 2 * (1 - k) * k * cy + k * k * tr.y2];
    fx.save();
    fx.lineCap = 'round';
    fx.shadowColor = '#FFC84A';
    fx.shadowBlur = 18;
    fx.strokeStyle = 'rgba(255,200,90,0.35)';
    fx.lineWidth = 12;
    fx.beginPath();
    fx.moveTo(tr.x1, tr.y1);
    fx.quadraticCurveTo(cx, cy, tr.x2, tr.y2);
    fx.stroke();
    fx.strokeStyle = '#FFE7A0';
    fx.lineWidth = 3.5;
    fx.setLineDash([16, 9]);
    fx.lineDashOffset = -t * 70;
    fx.stroke();
    fx.setLineDash([]);
    fx.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 14; k += 1) {
      const u = (k / 14 + t * 0.35) % 1;
      const [x, y] = at(u);
      fx.fillStyle = k % 3 ? '#FFD36B' : '#FFF6D0';
      fx.beginPath();
      fx.arc(x + Math.sin(k * 7.3) * 6, y + Math.cos(k * 5.1) * 6, 1.6 + (k % 3), 0, Math.PI * 2);
      fx.fill();
    }
    const [ex, ey] = at(0.97);
    const ring = fx.createRadialGradient(tr.x2, tr.y2, 0, tr.x2, tr.y2, 24);
    ring.addColorStop(0, 'rgba(255,240,190,0.85)');
    ring.addColorStop(1, 'rgba(255,190,80,0)');
    fx.fillStyle = ring;
    fx.fillRect(tr.x2 - 24, tr.y2 - 24, 48, 48);
    fx.fillStyle = '#FFF4D0';
    fx.beginPath();
    fx.arc(ex, ey, 5, 0, Math.PI * 2);
    fx.fill();
    fx.restore();
  }

  function drawLink(l, placed) {
    const midX = (l.x1 + l.x2) / 2 + (l.bend || 0);
    const midY = (l.y1 + l.y2) / 2 - (l.lift || 0);
    const pulse = 0.6 + 0.4 * Math.sin(t * 4);
    fx.save();
    fx.strokeStyle = l.color;
    fx.shadowColor = l.color;
    fx.shadowBlur = 14 * pulse;
    fx.lineWidth = 4;
    fx.setLineDash([10, 8]);
    fx.lineDashOffset = -t * 40;
    fx.beginPath();
    fx.moveTo(l.x1, l.y1);
    fx.quadraticCurveTo(midX, midY, l.x2, l.y2);
    fx.stroke();
    fx.setLineDash([]);
    for (const [x, y] of [[l.x1, l.y1], [l.x2, l.y2]]) {
      fx.fillStyle = l.color;
      fx.beginPath();
      fx.arc(x, y, 5, 0, Math.PI * 2);
      fx.fill();
    }
    if (l.label) {
      let lx = l.lx ?? (l.x1 + 2 * midX + l.x2) / 4;
      const ly = l.ly ?? (l.y1 + 2 * midY + l.y2) / 4;
      fx.font = 'bold 13px "Trebuchet MS", "DejaVu Sans", sans-serif';
      const w = fx.measureText(l.label).width + 16;
      // two labels in one lane never overlap: slide this one clear of any placed before it
      for (const p of placed) if (Math.abs(p.y - ly) < 26 && Math.abs(p.x - lx) < (p.w + w) / 2 + 8) lx = p.x + (p.w + w) / 2 + 8;
      placed.push({ x: lx, y: ly, w });
      fx.shadowBlur = 10;
      fx.fillStyle = 'rgba(28,14,6,0.92)';
      roundRect(fx, lx - w / 2, ly - 12, w, 24, 12);
      fx.fill();
      fx.shadowBlur = 0;
      fx.strokeStyle = l.color;
      fx.lineWidth = 2;
      fx.stroke();
      fx.fillStyle = '#FFF4D6';
      fx.textAlign = 'center';
      fx.textBaseline = 'middle';
      fx.fillText(l.label, lx, ly + 1);
    }
    fx.restore();
  }

  function drawFx() {
    fx.clearRect(0, 0, W, H);
    const placed = [];
    links.forEach((l) => drawLink(l, placed));
    if (trail) drawTrail(trail);
    if (mode === 'victory') skyLanterns.forEach((l, i) => drawSkyLantern(fx, l.x + Math.sin(t * 0.9 + l.ph) * 10, l.y, l.s, Math.sin(t * 6 + i) * 0.5 + 0.5));
    fx.save();
    fx.globalCompositeOperation = 'lighter';
    for (const b of bolts) {
      const a = 1 - b.age / b.life;
      fx.strokeStyle = b.color;
      fx.shadowColor = b.color;
      fx.shadowBlur = 22;
      fx.globalAlpha = a;
      fx.lineWidth = 5 * a + 1;
      fx.beginPath();
      b.pts.forEach(([x, y], i) => (i ? fx.lineTo(x, y) : fx.moveTo(x, y)));
      fx.stroke();
    }
    fx.shadowBlur = 0;
    for (const r of rockets) {
      fx.globalAlpha = 1;
      fx.fillStyle = r.color;
      fx.fillRect(r.x - 1.5, r.y, 3, 14);
    }
    for (const s of sparks) {
      const a = Math.max(0, 1 - s.age / s.life);
      fx.fillStyle = s.color;
      fx.globalAlpha = a * 0.18;
      fx.beginPath();
      fx.arc(s.x, s.y, s.r * 2.2, 0, Math.PI * 2);
      fx.fill();
      fx.globalAlpha = a;
      fx.beginPath();
      fx.arc(s.x, s.y, s.r * (0.6 + a * 0.6), 0, Math.PI * 2);
      fx.fill();
    }
    fx.restore();
    if (fireworksOn) {
      for (const c of confetti) {
        fx.save();
        fx.translate(c.x, c.y);
        fx.rotate(t * c.spin + c.ph);
        fx.scale(1, Math.abs(Math.sin(t * 3 + c.ph)) + 0.15);
        fx.fillStyle = c.c;
        fx.globalAlpha = 0.9;
        fx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
        fx.restore();
      }
    }
    if (mode === 'defeat') {
      fx.strokeStyle = 'rgba(205,220,245,0.55)';
      fx.lineWidth = 1.6;
      fx.beginPath();
      for (const d of rain) {
        fx.moveTo(d.x, d.y);
        fx.lineTo(d.x - d.l * 0.4, d.y + d.l);
      }
      fx.stroke();
    }
  }

  function frame(now) {
    const dt = Math.min(0.05, last ? (now - last) / 1000 : 0.016);
    last = now;
    step(dt);
    drawBackdrop();
    drawFx();
    if (running) requestAnimationFrame(frame);
  }

  return {
    setMode(next) {
      mode = next;
      fireworksOn = next === 'victory';
      if (next !== 'victory') rockets.length = 0;
    },
    setLinks(next) {
      links = next || [];
    },
    /** The selected card's flight path ({x1, y1, x2, y2}) or null. */
    setTrail(next) {
      trail = next;
    },
    burst,
    bolt,
    /** Advances the simulation without drawing, so showcase screenshots open mid-celebration. */
    prewarm(seconds) {
      for (let s = 0; s < seconds; s += 1 / 60) step(1 / 60);
      drawBackdrop();
      drawFx();
    },
    start() {
      if (running) return;
      running = true;
      requestAnimationFrame(frame);
    },
  };
}
