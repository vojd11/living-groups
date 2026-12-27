import { IDENTITY, CLASSES, ELEMENTS, BY_KEY, FACE_AXES, VERTEX_AXES, EDGE_AXES, mul, key, rotation, diagonalPermutation } from './cube.js';
import { Stage, drawDie, DIAGONAL_COLORS } from './view.js';

const $ = (id) => document.getElementById(id);
const THROUGH = { face: 'грань', vertex: 'вершину', edge: 'ребро' };
const NAMES = {
  rest: 'на 0°, тобто спокій', face180: 'на 180° навколо осі крізь грань', face90: 'на 90° навколо осі крізь грань',
  edge180: 'на 180° навколо осі крізь ребро', vertex120: 'на 120° навколо осі крізь вершину',
};
const ROWS = { rest: 'Спокій', face180: 'Грань, 180°', face90: 'Грань, 90°', edge180: 'Ребро, 180°', vertex120: 'Вершина, 120°' };

// Кружечки лише там, де їх видно: з боку верхньої, передньої та правої граней.
const seen = (a) => a.some((x) => x > 0);
const side = ([x, y, z]) => [y > 0 ? 'згори' : y < 0 ? 'знизу' : '', z > 0 ? 'спереду' : z < 0 ? 'ззаду' : '', x > 0 ? 'праворуч' : x < 0 ? 'ліворуч' : ''].filter(Boolean).join(' ');
const pinsOf = (kind, axes, deg) => axes.filter(seen).map((axis) => ({
  axis, deg, kind, label: `Повернути на ${deg}° навколо осі крізь ${THROUGH[kind]} ${side(axis)}`,
}));
const PINS = { face: pinsOf('face', FACE_AXES, 90), vertex: pinsOf('vertex', VERTEX_AXES, 120), edge: pinsOf('edge', EDGE_AXES, 180) };
const kindSwitch = (box, stage) => {
  const use = () => stage.setPins(PINS[box.querySelector('input:checked').value]);
  box.addEventListener('change', use); use();
  return (kind) => { box.querySelector(`[value=${kind}]`).checked = true; use(); };
};
const after = (state, { axis, deg }) => mul(rotation(axis, deg), state).map((x) => Math.round(x) + 0);

// 1. Збери всі 24
{
  const STORE = 'living-groups:cube:found';
  let state = IDENTITY, turns = 0, found = new Set([key(IDENTITY)]);
  try { for (const k of JSON.parse(localStorage.getItem(STORE)) ?? []) if (BY_KEY.has(k)) found.add(k); } catch { /* без памʼяті теж працює */ }

  const tiles = new Map();
  for (const { id } of CLASSES) {
    const row = document.createElement('div');
    row.innerHTML = `<h3>${ROWS[id]}</h3><div></div>`;
    for (const e of ELEMENTS.filter((x) => x.cls === id)) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'tile'; b.innerHTML = '<canvas></canvas>';
      b.addEventListener('click', async () => {
        stage.set(IDENTITY); state = e.m; turns = 1; show();
        await stage.turn(e.axis, e.deg, 800);
      });
      row.lastChild.append(b); tiles.set(e.key, b);
    }
    $('rows').append(row);
  }
  const paint = () => {
    for (const e of ELEMENTS) {
      const c = tiles.get(e.key).firstChild, size = c.parentNode.clientWidth, dpr = Math.min(3, devicePixelRatio || 1);
      if (!size) continue;
      c.width = c.height = Math.round(size * dpr);
      const ctx = c.getContext('2d'); ctx.scale(dpr, dpr);
      drawDie(ctx, e.m, size, size * 0.265);
    }
  };
  new ResizeObserver(paint).observe($('rows'));

  const show = () => {
    const now = BY_KEY.get(key(state)), all = found.size === 24;
    $('count').textContent = found.size;
    for (const [k, b] of tiles) {
      const got = found.has(k), e = BY_KEY.get(k);
      b.classList.toggle('got', got); b.classList.toggle('now', k === now.key); b.disabled = !got;
      b.setAttribute('aria-label', got ? `Показати поворот ${NAMES[e.cls]}` : `Ще не знайдено: поворот ${NAMES[e.cls]}`);
    }
    $('hint').hidden = all;
    const same = now.cls === 'rest'
      ? 'Кубик знову стоїть, як на початку.'
      : turns > 1 ? `Поворотів поспіль: ${turns}. Але так само кубик став би після одного: ${NAMES[now.cls]}.` : `Один поворот ${NAMES[now.cls]}.`;
    $('status').textContent = !turns
      ? 'Кубик стоїть, як на початку. Це теж поворот: на 0°.'
      : all ? `${same} Усі 24 знайдено, двадцять пʼятого не існує.` : same;
  };

  const stage = new Stage($('die'), { onTurn: (pin) => {
    state = after(state, pin); turns++;
    found.add(key(state));
    try { localStorage.setItem(STORE, JSON.stringify([...found])); } catch { /* приватний режим */ }
    stage.turn(pin.axis, pin.deg); clearHint(); show();
  } });
  const setKind = kindSwitch($('kinds'), stage);
  const clearHint = () => stage.pins.forEach((p) => p.el.classList.remove('hint'));

  $('hint').addEventListener('click', () => {
    const fresh = (p) => !found.has(key(after(state, p)));
    const current = $('kinds').querySelector('input:checked').value;
    const kind = [current, 'face', 'vertex', 'edge'].find((k) => PINS[k].some(fresh));
    if (!kind) { // за один дотик нового нема: покажемо будь-який хід, що веде до нового за два
      const step = Object.values(PINS).flat().find((p) => Object.values(PINS).flat().some((q) => !found.has(key(after(after(state, p), q)))));
      setKind(step.kind); stage.pins.find((p) => p.axis === step.axis).el.classList.add('hint');
      return;
    }
    if (kind !== current) setKind(kind); else clearHint();
    stage.pins.filter(fresh).forEach((p) => p.el.classList.add('hint'));
  });
  $('reset').addEventListener('click', () => {
    state = IDENTITY; turns = 0; found = new Set([key(IDENTITY)]);
    try { localStorage.removeItem(STORE); } catch { /* нічого зберігати */ }
    stage.set(IDENTITY); clearHint(); show();
  });
  show();
}

// 2. Порядок має значення
{
  const TURNS = [
    { name: '90° навколо вертикальної осі', axis: [0, 1, 0], deg: 90 },
    { name: '180° навколо вертикальної осі', axis: [0, 1, 0], deg: 180 },
    { name: '90° навколо осі праворуч', axis: [1, 0, 0], deg: 90 },
    { name: '180° навколо осі праворуч', axis: [1, 0, 0], deg: 180 },
    { name: '120° крізь ближню вершину', axis: [1, 1, 1], deg: 120 },
    { name: '180° крізь верхнє праве ребро', axis: [1, 1, 0], deg: 180 },
  ];
  const left = new Stage($('left'), { unit: 0.235 }), right = new Stage($('right'), { unit: 0.235 });
  const [first, second] = [$('first'), $('second')];
  for (const s of [first, second]) TURNS.forEach((t, i) => s.add(new Option(t.name, i)));
  first.value = 0; second.value = 2;
  let run = 0;
  const clear = () => { run++; left.set(IDENTITY); right.set(IDENTITY); $('verdict').textContent = ''; };
  first.addEventListener('change', clear); second.addEventListener('change', clear);
  $('run').addEventListener('click', async () => {
    clear();
    const id = run, a = TURNS[first.value], b = TURNS[second.value], pause = () => new Promise((r) => setTimeout(r, 220));
    for (const [l, r] of [[a, b], [b, a]]) {
      await Promise.all([left.turn(l.axis, l.deg, 800), right.turn(r.axis, r.deg, 800)]);
      await pause();
      if (id !== run) return;
    }
    const same = key(after(after(IDENTITY, a), b)) === key(after(after(IDENTITY, b), a));
    $('verdict').textContent = !same ? 'Кубики стоять по-різному. Ті самі повороти, інший порядок, інший результат.'
      : a === b ? 'Однаково, бо це двічі той самий поворот.'
      : key(a.axis) === key(b.axis) ? 'Однаково: повороти навколо спільної осі просто додаються.'
      : 'Однаково. Для цієї пари порядок байдужий, але таке трапляється рідко.';
  });
}

// 3. Чому саме 24
{
  const CYCLES = {
    rest: 'Усі чотири діагоналі на своїх місцях. Так буває лише в спокої.',
    face90: 'Усі чотири діагоналі пішли по колу.',
    face180: 'Діагоналі помінялися двома парами.',
    edge180: 'Дві діагоналі помінялися місцями, дві лишилися.',
    vertex120: 'Три діагоналі пішли по колу. Четверта на місці, бо вона і є віссю.',
  };
  let state = IDENTITY;
  const x = (i) => 46 + i * 76;
  const show = () => {
    const now = BY_KEY.get(key(state)), perm = diagonalPermutation(state);
    const dot = (i, cy, c) => `<circle cx="${x(i)}" cy="${cy}" r="13" fill="${DIAGONAL_COLORS[c]}"/>`;
    $('perm').innerHTML = `<text x="33" y="14">на початку</text><text x="33" y="168">зараз</text>`
      + perm.map((to, i) => `<line x1="${x(i)}" y1="38" x2="${x(to)}" y2="134" stroke="${DIAGONAL_COLORS[i]}" stroke-width="5" stroke-linecap="round"/>`).join('')
      + perm.map((to, i) => dot(i, 38, i) + dot(to, 134, i)).join('');
    $('permText').textContent = `${now.cls === 'rest' ? '' : `Разом це поворот ${NAMES[now.cls]}. `}${CYCLES[now.cls]}`;
  };
  const stage = new Stage($('glass'), { glass: true, onTurn: (pin) => { state = after(state, pin); stage.turn(pin.axis, pin.deg); show(); } });
  kindSwitch($('glassKinds'), stage);
  $('glassReset').addEventListener('click', () => { state = IDENTITY; stage.set(state); show(); });
  show();
  const redraw = () => dispatchEvent(new Event('lg:theme'));
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', redraw);
  new MutationObserver(redraw).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
}
