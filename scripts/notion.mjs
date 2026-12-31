// Lee las tareas terminadas de Notion y escribe web/datos.json. Los registros de Actions son
// públicos: aquí nunca se imprimen títulos ni contenido.
import { readFileSync, writeFileSync } from 'node:fs';
import { calcular, AREAS } from './cumplimiento.mjs';
import { proximos } from './escenarios.mjs';

const TAREAS = '23834cee-b462-813a-a96d-000bf2ec61dd';
const REGLAS = '44334cee-b462-81ea-8103-000bb91d3623';
const ESCENARIOS = '44734cee-b462-8190-b94d-000b5c4dfc37';
const DESDE = '2026-12-28';
const { NOTION_TOKEN } = process.env;

function fallar(mensaje) {
  console.error(mensaje);
  process.exit(1);
}

async function notion(ruta, cuerpo) {
  const r = await fetch(`https://api.notion.com/v1/${ruta}`, {
    method: cuerpo ? 'POST' : 'GET',
    headers: {
      Authorization: `Bearer ${NOTION_TOKEN}`,
      'Notion-Version': '2025-09-03',
      'Content-Type': 'application/json',
    },
    body: cuerpo && JSON.stringify(cuerpo),
  });
  if (!r.ok) fallar(`Notion respondió ${r.status}. Revisa el token y que las bases estén compartidas con la integración.`);
  return r.json();
}

async function filas(base, filter) {
  const todas = [];
  let cursor;
  do {
    const pagina = await notion(`data_sources/${base}/query`, { filter, page_size: 100, start_cursor: cursor });
    todas.push(...pagina.results);
    cursor = pagina.has_more ? pagina.next_cursor : undefined;
  } while (cursor);
  return todas;
}

const texto = (partes = []) => partes.map((t) => t.plain_text).join('');
const paginas = new Map();
const pagina = async (id) => {
  if (!paginas.has(id)) paginas.set(id, await notion(`pages/${id}`));
  return paginas.get(id);
};

// Regla → Quest → Sub-Stats → Categories: de ahí sale el área de cada meta.
async function areasDeRegla(regla) {
  const areas = new Set();
  for (const quest of regla.properties.Quest.relation) {
    for (const stat of (await pagina(quest.id)).properties['Sub-Stats'].relation) {
      for (const c of (await pagina(stat.id)).properties.Categories.multi_select) {
        if (AREAS.includes(c.name.toLowerCase())) areas.add(c.name.toLowerCase());
      }
    }
  }
  return [...areas];
}

const actividades = [];
let sinArea = 0;
for (const regla of await filas(REGLAS, { property: 'Activa', checkbox: { equals: true } })) {
  const p = regla.properties;
  const titulo = (texto(p['Título de la tarea'].rich_text) || texto(p.Nombre.title)).replace('{fecha}', '').trim();
  const meta = p.Meta.number;
  const periodo = p.Periodo.select?.name.toLowerCase();
  const areas = await areasDeRegla(regla);
  if (!titulo || !(meta > 0) || !periodo || !areas.length) {
    sinArea += 1;
    continue;
  }
  for (const area of areas) actividades.push({ titulo, area, meta, periodo });
}
if (!actividades.length) fallar('No hay reglas activas con meta, periodo y área.');
if (sinArea) console.log(`${sinArea} regla(s) omitida(s) por faltar meta, periodo o área.`);

const tareas = (await filas(TAREAS, {
  and: [
    { property: 'Status', status: { equals: 'Done' } },
    // Desde un mes antes, para las actividades mensuales.
    { property: 'Date', date: { on_or_after: '2026-12-01' } },
  ],
})).map((fila) => {
  const inicio = fila.properties.Date.date.start;
  // Las fechas con hora se pasan al día de Madrid.
  const dia = inicio.length > 10
    ? new Date(inicio).toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' })
    : inicio;
  return { titulo: texto(fila.properties.Tasks.title), dia };
});

const hoy = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' });
const semanas = calcular(tareas, actividades, DESDE, hoy);
// Si la integración aún no ve la base de escenarios, se conservan los del repositorio.
let escenarios;
const r = await fetch(`https://api.notion.com/v1/data_sources/${ESCENARIOS}/query`, {
  method: 'POST',
  headers: { Authorization: `Bearer ${NOTION_TOKEN}`, 'Notion-Version': '2025-09-03', 'Content-Type': 'application/json' },
  body: JSON.stringify({ filter: { property: 'Activo', checkbox: { equals: true } }, page_size: 100 }),
});
if (r.ok) {
  const lista = (await r.json()).results.flatMap(({ properties: p }) => {
    const fecha = p.Fecha.date;
    if (!fecha) return [];
    const desde = fecha.start.slice(0, 10);
    return [{ tipo: p.Escenario.select?.name, desde, hasta: fecha.end?.slice(0, 10) ?? desde, anual: p['Repetir cada año'].checkbox }];
  });
  escenarios = proximos(lista, hoy);
  console.log('Escenarios leídos de Notion.');
} else {
  console.log(`::warning::Escenarios: Notion respondió ${r.status}. Comparte la base "Escenarios del avatar" con la integración.`);
  escenarios = JSON.parse(readFileSync('web/datos.json')).escenarios ?? [];
}

writeFileSync('web/datos.json', JSON.stringify({ ejemplo: false, escenarios, actualizado: hoy, metas: [...new Set(actividades.map((a) => a.area))], semanas }, null, 2));
console.log(`datos.json generado con ${semanas.length} semana(s).`);
