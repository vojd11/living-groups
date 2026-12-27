import test from 'node:test';
import assert from 'node:assert/strict';
import {
  IDENTITY, ELEMENTS, BY_KEY, CLASSES, FACE_AXES, EDGE_AXES, VERTEX_AXES,
  mul, inverse, key, apply, rotation, diagonalPermutation,
} from '../js/cube.js';

test('рівно 24 різні повороти, класи 1 + 3 + 6 + 6 + 8', () => {
  assert.equal(ELEMENTS.length, 24);
  assert.equal(BY_KEY.size, 24);
  assert.deepEqual(CLASSES.map((c) => c.axes.length), [1, 3, 6, 6, 8]);
});

test('кожен елемент ціла матриця з визначником +1 (поворот, а не відбиття)', () => {
  for (const { m } of ELEMENTS) {
    assert.ok(m.every((x) => [-1, 0, 1].includes(x)));
    const det = m[0] * (m[4] * m[8] - m[5] * m[7]) - m[1] * (m[3] * m[8] - m[5] * m[6]) + m[2] * (m[3] * m[7] - m[4] * m[6]);
    assert.equal(det, 1);
  }
});

test('це група: замкненість, нейтральний, обернений, асоціативність', () => {
  assert.ok(BY_KEY.has(key(IDENTITY)));
  for (const a of ELEMENTS) {
    assert.ok(BY_KEY.has(key(inverse(a.m))));
    assert.equal(key(mul(a.m, inverse(a.m))), key(IDENTITY));
    for (const b of ELEMENTS) {
      assert.ok(BY_KEY.has(key(mul(a.m, b.m))));
      for (const c of ELEMENTS)
        assert.equal(key(mul(mul(a.m, b.m), c.m)), key(mul(a.m, mul(b.m, c.m))));
    }
  }
});

test('число комутуючих пар на сторінці правильне: 120 із 576', () => {
  let same = 0;
  for (const a of ELEMENTS) for (const b of ELEMENTS) if (key(mul(a.m, b.m)) === key(mul(b.m, a.m))) same++;
  assert.equal(same, 120);
});

test('поворот проти годинникової стрілки: z → x навколо осі y', () => {
  assert.deepEqual(apply(rotation([0, 1, 0], 90), [0, 0, 1]).map(Math.round).map((x) => x + 0), [1, 0, 0]);
});

test('діагоналі: 24 повороти дають усі 24 перестановки, композиція узгоджена', () => {
  assert.equal(new Set(ELEMENTS.map((e) => diagonalPermutation(e.m).join(''))).size, 24);
  for (const a of ELEMENTS) for (const b of ELEMENTS) {
    const pa = diagonalPermutation(a.m), pb = diagonalPermutation(b.m);
    assert.deepEqual(diagonalPermutation(mul(b.m, a.m)), pa.map((i) => pb[i]));
  }
});

test('сорт повороту визначає цикли перестановки, як написано на сторінці', () => {
  const type = (p) => {
    const seen = new Set(), out = [];
    p.forEach((_, i) => { let n = 0; for (let j = i; !seen.has(j); j = p[j]) { seen.add(j); n++; } if (n) out.push(n); });
    return out.sort().join('');
  };
  const want = { rest: '1111', face180: '22', face90: '4', edge180: '112', vertex120: '13' };
  for (const e of ELEMENTS) assert.equal(type(diagonalPermutation(e.m)), want[e.cls]);
});

test('видимих ручок досить: з будь-якого стану один дотик веде в кожен інший або за два', () => {
  const visible = (a) => a.some((x) => x > 0);
  const moves = [
    ...FACE_AXES.filter(visible).map((a) => rotation(a, 90)),
    ...VERTEX_AXES.filter(visible).map((a) => rotation(a, 120)),
    ...EDGE_AXES.filter(visible).map((a) => rotation(a, 180)),
  ];
  assert.equal(moves.length, 3 + 7 + 9);
  const one = new Set(moves.map(key));
  const two = new Set([...one, ...moves.flatMap((a) => moves.map((b) => key(mul(b, a))))]);
  assert.equal(two.size, 24);
});
