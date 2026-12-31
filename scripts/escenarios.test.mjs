import test from 'node:test';
import assert from 'node:assert/strict';
import { proximos } from './escenarios.mjs';

const fin = { tipo: 'Fin de año', desde: '2026-12-31', hasta: '2026-12-31', anual: true };

test('sale el día indicado y se repite cada año', () => {
  assert.deepEqual(proximos([fin], '2026-12-31'), [{ fecha: '2026-12-31', escena: 1 }]);
  assert.deepEqual(proximos([fin], '2027-12-30'), [{ fecha: '2027-12-31', escena: 1 }]);
  assert.deepEqual(proximos([fin], '2027-03-01'), []);
});

test('sin repetir solo vale ese año', () => {
  assert.deepEqual(proximos([{ ...fin, anual: false }], '2027-12-31'), []);
});

test('un rango puede cruzar de año', () => {
  const r = { ...fin, hasta: '2027-01-01' };
  assert.equal(proximos([r], '2027-12-31').length, 2);
});
