// Lee las tareas terminadas de Notion y escribe web/datos.json. Los registros de Actions son
// públicos: aquí nunca se imprimen títulos ni contenido.
import { writeFileSync } from 'node:fs';
import { calcular, AREAS } from './cumplimiento.mjs';

const DATA_SOURCE = '23834cee-b462-813a-a96d-000bf2ec61dd';
const DESDE = '2026-12-28';
const { NOTION_TOKEN, ACTIVIDADES } = process.env;

function fallar(mensaje) {
  console.error(mensaje);
  process.exit(1);
}

let actividades;
try {
  actividades = JSON.parse(ACTIVIDADES);
} catch {
  fallar('El secreto ACTIVIDADES falta o no es un JSON válido.');
}
if (!actividades.every((a) => a.titulo && AREAS.includes(a.area) && a.meta > 0)) {
  fallar('Cada actividad necesita titulo, area válida y meta mayor que 0.');
}

const tareas = [];
let cursor;
do {
  const r = await fetch(`https://api.notion.com/v1/data_sources/${DATA_SOURCE}/query`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${NOTION_TOKEN}`,
      'Notion-Version': '2025-09-03',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      filter: {
        and: [
          { property: 'Status', status: { equals: 'Done' } },
          // Desde un mes antes, para las actividades mensuales.
          { property: 'Date', date: { on_or_after: '2026-12-01' } },
        ],
      },
      page_size: 100,
      start_cursor: cursor,
    }),
  });
  if (!r.ok) fallar(`Notion respondió ${r.status}. Revisa el token y que la base esté compartida con la integración.`);
  const pagina = await r.json();
  for (const fila of pagina.results) {
    const titulo = fila.properties.Tasks.title.map((t) => t.plain_text).join('');
    const inicio = fila.properties.Date.date.start;
    // Las fechas con hora se pasan al día de Madrid.
    const dia = inicio.length > 10
      ? new Date(inicio).toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' })
      : inicio;
    tareas.push({ titulo, dia });
  }
  cursor = pagina.has_more ? pagina.next_cursor : undefined;
} while (cursor);

const hoy = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' });
const semanas = calcular(tareas, actividades, DESDE, hoy);
writeFileSync('web/datos.json', JSON.stringify({ ejemplo: false, actualizado: hoy, semanas }, null, 2));
console.log(`datos.json generado con ${semanas.length} semana(s).`);
