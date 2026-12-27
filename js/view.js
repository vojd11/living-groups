// Малювання куба на canvas без бібліотек: гральний кубик або скляний куб із діагоналями.
import { apply, mul, rotation, DIAGONALS } from './cube.js';

const PITCH = 25, YAW = -37, CAMERA = 9;
export const DIAGONAL_COLORS = ['#ff5a4f', '#ffc928', '#56b4ff', '#ffffff'];
const INK = '#0b2c31', RED = '#d9302a';

const camera = (yaw = 0) => mul(rotation([1, 0, 0], PITCH), rotation([0, 1, 0], YAW + yaw));

// Грані тіла: нормаль, дві дотичні, число очок (сума протилежних 7).
const FACES = [
  [[0, 1, 0], [1, 0, 0], [0, 0, 1], 1], [[0, -1, 0], [1, 0, 0], [0, 0, 1], 6],
  [[0, 0, 1], [1, 0, 0], [0, 1, 0], 2], [[0, 0, -1], [1, 0, 0], [0, 1, 0], 5],
  [[1, 0, 0], [0, 1, 0], [0, 0, 1], 3], [[-1, 0, 0], [0, 1, 0], [0, 0, 1], 4],
];
const k = 0.48;
const PIPS = {
  1: [[0, 0]], 2: [[-k, -k], [k, k]], 3: [[-k, -k], [0, 0], [k, k]],
  4: [[-k, -k], [-k, k], [k, -k], [k, k]], 5: [[-k, -k], [-k, k], [0, 0], [k, -k], [k, k]],
  6: [[-k, -k], [-k, 0], [-k, k], [k, -k], [k, 0], [k, k]],
};
const at = (n, u, v, a, b) => [0, 1, 2].map((i) => n[i] + u[i] * a + v[i] * b);
const mix = (t) => {
  const a = [168, 192, 192], b = [255, 255, 255];
  return `rgb(${a.map((x, i) => Math.round(x + (b[i] - x) * t)).join()})`;
};
const shade = (n) => mix(Math.min(1, 0.42 + 0.62 * Math.max(0, n[1] * 0.86 + n[2] * 0.42 + n[0] * 0.12)));

export function project(p, size, unit, yaw = 0) {
  const v = apply(camera(yaw), p);
  const f = (unit * CAMERA) / (CAMERA - v[2]);
  return [size / 2 + v[0] * f, size / 2 - v[1] * f, v[2]];
}

function path(ctx, pts, round = 0) {
  ctx.beginPath();
  const n = pts.length;
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % n], prev = pts[(i + n - 1) % n];
    const near = (a, b) => [a[0] + (b[0] - a[0]) * round, a[1] + (b[1] - a[1]) * round];
    const [a, b] = [near(p, prev), near(p, q)];
    if (i) ctx.lineTo(...a); else ctx.moveTo(...a);
    if (round) ctx.quadraticCurveTo(p[0], p[1], ...b);
  });
  ctx.closePath();
}

const line = (ctx, a, b, color, width) => {
  ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.stroke();
};

const isFront = (R, n, yaw) => {
  const v = apply(camera(yaw), apply(R, n));
  return v[2] * CAMERA > 1; // площина грані дивиться на камеру
};

export function drawDie(ctx, R, size, unit, yaw = 0) {
  const P = (p) => project(apply(R, p), size, unit, yaw);
  const shown = FACES.filter(([n]) => isFront(R, n, yaw));
  ctx.lineJoin = 'round';
  for (const [n, u, v] of shown) {
    path(ctx, [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => P(at(n, u, v, a * 0.97, b * 0.97))));
    ctx.fillStyle = ctx.strokeStyle = '#9db7b7';
    ctx.lineWidth = unit * 0.1; ctx.fill(); ctx.stroke();
  }
  for (const [n, u, v, count] of shown) {
    path(ctx, [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => P(at(n, u, v, a * 0.97, b * 0.97))), 0.13);
    ctx.fillStyle = shade(apply(R, n)); ctx.fill();
    const r = count === 1 ? 0.27 : 0.17;
    ctx.fillStyle = count === 1 ? RED : INK;
    for (const [a, b] of PIPS[count]) {
      path(ctx, Array.from({ length: 20 }, (_, i) => {
        const t = (i / 20) * 2 * Math.PI;
        return P(at(n, u, v, a + r * Math.cos(t), b + r * Math.sin(t)));
      }));
      ctx.fill();
    }
  }
}

export function drawGlass(ctx, R, size, unit, yaw = 0) {
  const P = (p) => project(apply(R, p), size, unit, yaw);
  const quad = ([n, u, v]) => path(ctx, [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => P(at(n, u, v, a, b))));
  const face = (f, fill, stroke, w) => {
    quad(f); ctx.fillStyle = fill; ctx.fill();
    ctx.strokeStyle = stroke; ctx.lineWidth = w; ctx.lineJoin = 'round'; ctx.stroke();
  };
  const back = FACES.filter(([n]) => !isFront(R, n, yaw)), front = FACES.filter(([n]) => isFront(R, n, yaw));
  back.forEach((f) => face(f, 'rgba(140,212,207,.07)', 'rgba(140,212,207,.35)', 1));
  const O = P([0, 0, 0]);
  DIAGONALS.flatMap((d, i) => [1, -1].map((s) => ({ i, p: P(d.map((x) => x * s)) })))
    .sort((a, b) => a.p[2] - b.p[2])
    .forEach(({ i, p }) => {
      line(ctx, O, p, '#0c3238', unit * 0.17);
      line(ctx, O, p, DIAGONAL_COLORS[i], unit * 0.1);
      ctx.beginPath(); ctx.arc(p[0], p[1], unit * 0.15 * (1 + p[2] * 0.09), 0, 7);
      ctx.fillStyle = DIAGONAL_COLORS[i]; ctx.fill();
      ctx.strokeStyle = '#0c3238'; ctx.lineWidth = unit * 0.035; ctx.stroke();
    });
  front.forEach((f) => face(f, 'rgba(190,240,236,.09)', 'rgba(220,250,247,.75)', 1.5));
}

const ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.2 8.2A7 7 0 1 1 5 12.6M6.6 3.6v4.9h4.9" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const calm = matchMedia('(prefers-reduced-motion: reduce)');

// Сцена: куб, осі з кружечками-кнопками, анімація повороту.
export class Stage {
  constructor(root, { glass = false, unit = 0.19, onTurn = () => {} } = {}) {
    this.root = root; this.glass = glass; this.k = unit; this.onTurn = onTurn;
    this.R = [1, 0, 0, 0, 1, 0, 0, 0, 1];
    this.pins = []; this.yaw = 0; this.move = null;
    this.canvas = root.querySelector('canvas');
    this.ctx = this.canvas.getContext('2d');
    new ResizeObserver(() => this.draw()).observe(root);
    addEventListener('lg:theme', () => this.draw());
    this.#orbit();
  }

  setPins(pins) {
    this.root.querySelectorAll('.pin').forEach((b) => b.remove());
    this.pins = pins.map((pin) => {
      const el = document.createElement('button');
      el.type = 'button'; el.className = 'pin'; el.innerHTML = ARROW;
      el.setAttribute('aria-label', pin.label);
      el.addEventListener('click', () => this.onTurn(pin));
      this.root.append(el);
      const n = Math.hypot(...pin.axis);
      return { ...pin, el, foot: pin.axis, head: pin.axis.map((x) => x * (1 + 0.52 / n)) };
    });
    this.draw();
  }

  set(R) { this.#finish(); this.R = R; this.draw(); }

  // Повернути; обіцянка виконується, коли куб став на місце.
  turn(axis, deg, ms = 520) {
    this.#finish();
    const from = this.R, to = mul(rotation(axis, deg), from).map((x) => Math.round(x) + 0);
    if (!deg || calm.matches) { this.R = to; this.draw(); return Promise.resolve(); }
    return new Promise((done) => {
      const move = { axis, to, done, start: performance.now() };
      this.move = move;
      const step = (now) => {
        if (this.move !== move) return;
        const t = Math.min(1, Math.max(0, (now - move.start) / ms));
        if (t === 1) return this.#finish();
        const e = t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
        this.R = mul(rotation(axis, deg * e), from);
        this.draw();
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }

  #finish() {
    const m = this.move;
    if (!m) return;
    this.move = null; this.R = m.to; this.draw(); m.done();
  }

  draw() {
    const size = this.root.clientWidth;
    if (!size) return;
    const dpr = Math.min(3, devicePixelRatio || 1), px = Math.round(size * dpr);
    if (this.canvas.width !== px) this.canvas.width = this.canvas.height = px;
    const { ctx } = this, unit = size * this.k, ink = getComputedStyle(this.root).color;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);
    const P = (p) => project(p, size, unit, this.yaw);
    const axis = this.move?.axis, n = axis && Math.hypot(...axis);
    const color = this.glass ? '#ff8a80' : RED;
    if (axis) {
      const ends = [1, -1].map((s) => ({ far: P(axis.map((x) => x * s * (1 + 0.52 / n))), foot: P(axis.map((x) => x * s)) }));
      ends.filter((e) => e.far[2] < 0).forEach((e) => line(ctx, P([0, 0, 0]), e.far, color, 3));
      (this.glass ? drawGlass : drawDie)(ctx, this.R, size, unit, this.yaw);
      ends.filter((e) => e.far[2] >= 0).forEach((e) => line(ctx, e.foot, e.far, color, 3));
    } else {
      (this.glass ? drawGlass : drawDie)(ctx, this.R, size, unit, this.yaw);
    }
    this.root.classList.toggle('busy', !!this.yaw);
    for (const pin of this.pins) {
      const foot = P(pin.foot), head = P(pin.head);
      if (!this.yaw && !axis) line(ctx, foot, head, ink, 2);
      pin.el.style.transform = `translate(${head[0]}px,${head[1]}px) translate(-50%,-50%)`;
    }
  }

  // Потягни вбік, щоб зазирнути за ребро; відпустиш, і камера повернеться.
  #orbit() {
    let from = null;
    const { canvas } = this;
    canvas.addEventListener('pointerdown', (e) => { from = e.clientX; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', (e) => {
      if (from === null) return;
      this.yaw = Math.max(-170, Math.min(170, (e.clientX - from) * 0.6)); this.draw();
    });
    const release = () => {
      if (from === null) return;
      from = null;
      const start = this.yaw, t0 = performance.now();
      const back = (now) => {
        if (from !== null) return;
        const t = calm.matches ? 1 : Math.min(1, Math.max(0, (now - t0) / 350));
        this.yaw = start * (1 - t) ** 3; this.draw();
        if (t < 1) requestAnimationFrame(back);
      };
      requestAnimationFrame(back);
    };
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);
  }
}
