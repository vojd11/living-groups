// Математика рівня 1: 24 повороти куба як цілочисельні матриці 3×3.
// Осі простору: x праворуч, y вгору, z до глядача. Поворот діє на куб зліва:
// новий стан = R · старий стан, тож осі завжди нерухомі в просторі, а не приклеєні до куба.

export const IDENTITY = [1, 0, 0, 0, 1, 0, 0, 0, 1];

export const mul = (a, b) => {
  const out = new Array(9);
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 3; c++)
      out[3 * r + c] = a[3 * r] * b[c] + a[3 * r + 1] * b[3 + c] + a[3 * r + 2] * b[6 + c];
  return out;
};

export const apply = (m, v) => [
  m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
  m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
  m[6] * v[0] + m[7] * v[1] + m[8] * v[2],
];

export const inverse = (m) => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];

export const key = (m) => m.map((x) => Math.round(x) + 0).join(',');

// Поворот на deg градусів проти годинникової стрілки, якщо дивитися з кінця осі на куб.
export const rotation = (axis, deg) => {
  const n = Math.hypot(...axis);
  const [x, y, z] = axis.map((a) => a / n);
  const c = Math.cos((deg * Math.PI) / 180);
  const s = Math.sin((deg * Math.PI) / 180);
  const t = 1 - c;
  return [
    t * x * x + c, t * x * y - s * z, t * x * z + s * y,
    t * x * y + s * z, t * y * y + c, t * y * z - s * x,
    t * x * z - s * y, t * y * z + s * x, t * z * z + c,
  ];
};

const exact = (m) => m.map((x) => Math.round(x) + 0);

const signs = [1, -1];
export const FACE_AXES = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [-1, 0, 0], [0, -1, 0], [0, 0, -1]];
export const VERTEX_AXES = signs.flatMap((x) => signs.flatMap((y) => signs.map((z) => [x, y, z])));
export const EDGE_AXES = signs.flatMap((a) =>
  signs.flatMap((b) => [[a, b, 0], [a, 0, b], [0, a, b]]));

// Класи спряженості групи: повороти «одного сорту».
export const CLASSES = [
  { id: 'rest', deg: 0, axes: [[0, 1, 0]] },
  { id: 'face180', deg: 180, axes: FACE_AXES.slice(0, 3) },
  { id: 'face90', deg: 90, axes: FACE_AXES },
  { id: 'edge180', deg: 180, axes: EDGE_AXES.filter((a) => a.find((x) => x) > 0) },
  { id: 'vertex120', deg: 120, axes: VERTEX_AXES },
];

export const ELEMENTS = CLASSES.flatMap(({ id, deg, axes }) =>
  axes.map((axis) => {
    const m = exact(rotation(axis, deg));
    return { m, key: key(m), cls: id, axis, deg };
  }));

export const BY_KEY = new Map(ELEMENTS.map((e) => [e.key, e]));

// Чотири просторові діагоналі. Індекс у масиві = «місце» діагоналі у просторі.
export const DIAGONALS = [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]];

// perm[i] = місце, на яке стан m переносить діагональ i.
export const diagonalPermutation = (m) =>
  DIAGONALS.map((d) => {
    const v = apply(m, d);
    return DIAGONALS.findIndex((e) => Math.abs(e[0] * v[0] + e[1] * v[1] + e[2] * v[2]) > 2.5);
  });
