import test from 'node:test';
import assert from 'node:assert/strict';
import { calcular } from './cumplimiento.mjs';

const actividades = [
  { titulo: 'Correr', area: 'physical', meta: 5, periodo: 'semana' },
  { titulo: 'Visita', area: 'core', meta: 1, periodo: 'mes' },
  { titulo: 'Leer', area: 'intel', meta: 3, periodo: 'semana' },
];
const tareas = ['28', '29', '30', '31'].map((d) => ({ titulo: `Correr ${d}/12/2026`, dia: `2026-12-${d}` }));
tareas.push({ titulo: 'Visita 27/12/2026', dia: '2026-12-27' });

test('semana en curso: porcentaje, mensual cumplida y área sin registros', () => {
  const [s] = calcular(tareas, actividades, '2026-12-28', '2026-12-31');
  assert.equal(s.en_curso, true);
  assert.deepEqual(s.cumplimiento, { physical: 80, intel: null, spiritual: null, psyche: null, core: 100 });
});

test('al cambiar de mes, la mensual pendiente no penaliza a mitad de mes', () => {
  const semanas = calcular(tareas, actividades, '2026-12-28', '2027-01-05');
  assert.equal(semanas.length, 2);
  assert.equal(semanas[0].en_curso, false);
  assert.equal(semanas[1].cumplimiento.physical, 0);
  assert.equal(semanas[1].cumplimiento.core, null);
});

test('la mensual sin hacer cuenta 0 en la última semana del mes', () => {
  const semanas = calcular(tareas, actividades, '2027-01-25', '2027-02-02');
  assert.equal(semanas[0].cumplimiento.core, 0);
});
