// Calcula el porcentaje semanal por área. No sale ningún nombre de tarea en el resultado.
export const AREAS = ['physical', 'intel', 'spiritual', 'psyche', 'core'];
const DIA = 86_400_000;

const fecha = (iso) => new Date(`${iso}T00:00:00Z`);
const iso = (d) => d.toISOString().slice(0, 10);
const sumar = (dia, n) => iso(new Date(fecha(dia).getTime() + n * DIA));

export function normalizar(titulo) {
  return titulo
    .normalize('NFD').replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/\s*\d{1,2}\/\d{1,2}\/\d{4}\s*$/, '')
    .trim();
}

const lunesDe = (dia) => sumar(dia, -((fecha(dia).getUTCDay() + 6) % 7));
const media = (v) => (v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null);

/**
 * @param tareas [{ titulo, dia: 'AAAA-MM-DD' }] tareas terminadas
 * @param actividades [{ titulo, area, meta, periodo: 'semana' | 'mes' }]
 */
export function calcular(tareas, actividades, desde, hoy) {
  const hechas = tareas.map((t) => ({ titulo: normalizar(t.titulo), dia: t.dia }));
  const dias = (a) => hechas.filter((t) => t.titulo === normalizar(a.titulo)).map((t) => t.dia);
  const semanas = [];
  for (let lunes = lunesDe(desde); lunes <= hoy; lunes = sumar(lunes, 7)) {
    const domingo = sumar(lunes, 6);
    const enCurso = domingo >= hoy;
    const corte = enCurso ? hoy : domingo;
    const porArea = Object.fromEntries(AREAS.map((a) => [a, []]));
    for (const actividad of actividades) {
      const registro = dias(actividad);
      // Lo que nunca se ha registrado todavía no penaliza.
      if (!registro.some((d) => d <= corte)) continue;
      let pct;
      if (actividad.periodo === 'mes') {
        const n = registro.filter((d) => d.slice(0, 7) === corte.slice(0, 7) && d <= corte).length;
        const ultimaDelMes = !enCurso && sumar(corte, 7).slice(0, 7) !== corte.slice(0, 7);
        // Una mensual aún sin hacer solo penaliza en la última semana del mes.
        if (n === 0 && !ultimaDelMes) continue;
        pct = (100 * n) / actividad.meta;
      } else {
        const n = registro.filter((d) => d >= lunes && d <= corte).length;
        pct = (100 * n) / actividad.meta;
      }
      porArea[actividad.area].push(Math.min(100, pct));
    }
    const cumplimiento = Object.fromEntries(AREAS.map((a) => [a, media(porArea[a])]));
    // Psyche es la constancia general: la media de las demás áreas.
    if (!porArea.psyche.length) {
      cumplimiento.psyche = media(AREAS.filter((a) => a !== 'psyche').map((a) => cumplimiento[a]).filter((v) => v !== null));
    }
    semanas.push({ nombre: `Semana del ${lunes.slice(8)}/${lunes.slice(5, 7)}`, en_curso: enCurso, cumplimiento });
  }
  return semanas;
}
