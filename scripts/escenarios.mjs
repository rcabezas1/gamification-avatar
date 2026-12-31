// Decide qué escenario toca en unas fechas concretas. Solo se publican hoy y mañana,
// para que el calendario completo no quede a la vista.
export const TIPOS = { 'Fin de año': 1, Navidad: 2, 'Cumpleaños': 3 };

function cae(dia, { desde, hasta, anual }) {
  if (!anual) return dia >= desde && dia <= hasta;
  const [d, a, b] = [dia, desde, hasta].map((f) => f.slice(5));
  return a <= b ? d >= a && d <= b : d >= a || d <= b;
}

/** @param filas [{ tipo: 'Navidad', desde, hasta, anual }] */
export function proximos(filas, hoy) {
  const manana = new Date(Date.parse(`${hoy}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
  return [hoy, manana].flatMap((dia) => {
    const fila = filas.find((f) => TIPOS[f.tipo] && cae(dia, f));
    return fila ? [{ fecha: dia, escena: TIPOS[fila.tipo] }] : [];
  });
}
