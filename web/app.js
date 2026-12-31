// El dibujo y las reglas están en Blood (avatar.wasm); aquí solo se conecta con la página.
const AREAS = [
  ['physical', 'Physical'],
  ['intel', 'Intel'],
  ['spiritual', 'Spiritual'],
  ['psyche', 'Psyche'],
  ['core', 'Core'],
];
const NIVEL_INICIAL = 2;
const TAM = 65536;
const $ = (id) => document.getElementById(id);

async function iniciar() {
  const [modulo, datos] = await Promise.all([
    fetch('avatar.wasm', { cache: 'no-cache' }).then((r) => r.arrayBuffer()).then((b) => WebAssembly.instantiate(b, {})),
    fetch('datos.json', { cache: 'no-cache' }).then((r) => r.json()),
  ]);
  const wasm = modulo.instance.exports;
  wasm.__wasm_call_ctors?.();
  const salida = wasm.blood_alloc(TAM, 16) >>> 0;
  if (!salida) throw new Error('sin memoria');

  // Historial de niveles: se aplica la regla semana a semana.
  let actual = Object.fromEntries(AREAS.map(([id]) => [id, NIVEL_INICIAL]));
  const historial = datos.semanas.map((semana) => {
    const regla = semana.en_curso ? wasm.gav_live_level : wasm.gav_next_level;
    // Un área sin registros (null) conserva su nivel.
    actual = Object.fromEntries(AREAS.map(([id]) => {
      const pct = semana.cumplimiento[id];
      return [id, pct == null ? actual[id] : regla(actual[id], pct)];
    }));
    return actual;
  });

  // AAAA-MM-DD → "31 dic 2026"
  $('origen').textContent = new Date(`${datos.actualizado}T12:00:00Z`)
    .toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  $('origen').hidden = !datos.actualizado;
  $('origen').setAttribute('aria-label', `Actualizado el ${$('origen').textContent}`);

  // Un bit por área con meta, en el orden de AREAS.
  const metas = AREAS.reduce((m, [id], i) => m | (datos.metas.includes(id) ? 1 << i : 0), 0);
  // El escenario especial solo se ve en su fecha (hora de Madrid).
  const hoy = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Madrid' });
  const escena = datos.escenarios?.find((e) => e.fecha === hoy)?.escena ?? 0;
  let indice = historial.length - 1;
  let espalda = false;

  function pintar() {
    const n = historial[indice];
    const largo = wasm.gav_render(n.physical, n.intel, n.spiritual, n.psyche, n.core, metas, escena, espalda ? 1 : 0, salida, TAM);
    if (!largo) throw new Error('el dibujo no cabe');
    $('escena').innerHTML = new TextDecoder().decode(new Uint8Array(wasm.memory.buffer, salida, largo));
    $('escena').setAttribute('aria-label', `Avatar ${espalda ? 'de espaldas' : 'de frente'}`);
    const semana = datos.semanas[indice];
    $('resumen').textContent = `${semana.nombre}${semana.en_curso ? ' (en curso)' : ''}: ` + AREAS.filter(([id]) => datos.metas.includes(id)).map(([id, area]) => `${area} ${n[id]}`).join(', ');
    for (const [id] of AREAS) {
      const pct = semana.cumplimiento[id];
      const avance = pct == null ? 'sin registros' : `semana al ${pct} %`;
      $(`d-${id}`).textContent = datos.metas.includes(id) ? `nivel ${n[id]} de 5 · ${avance}` : 'sin meta en Notion';
    }
  }

  for (const [i, [id, area]] of AREAS.entries()) {
    const li = document.createElement('li');
    const n = wasm.gav_icon(i, salida, TAM);
    const icono = new TextDecoder().decode(new Uint8Array(wasm.memory.buffer, salida, n));
    li.innerHTML = `${icono}<span>${area}<small id="d-${id}"></small></span>`;
    if (!datos.metas.includes(id)) li.classList.add('sin-meta');
    $('areas').append(li);
  }

  const semana = $('semana');
  semana.max = historial.length - 1;
  semana.value = indice;
  semana.hidden = $('etiqueta-semana').hidden = historial.length < 2;
  semana.oninput = () => { indice = Number(semana.value); pintar(); };

  $('girar').onclick = () => {
    $('escena').style.transform = 'scaleX(0)';
    setTimeout(() => { espalda = !espalda; pintar(); $('escena').style.transform = 'scaleX(1)'; }, 250);
  };

  pintar();
}

// Tema: el del sistema por defecto, o el que se elija con el botón.
const TEMAS = { auto: 'Automático', claro: 'Claro', oscuro: 'Oscuro' };
function ponerTema(tema) {
  if (tema === 'auto') delete document.documentElement.dataset.tema;
  else document.documentElement.dataset.tema = tema;
  $('tema').textContent = `Tema: ${TEMAS[tema]}`;
  $('tema').onclick = () => {
    const nombres = Object.keys(TEMAS);
    const siguiente = nombres[(nombres.indexOf(tema) + 1) % nombres.length];
    try { localStorage.setItem('tema', siguiente); } catch {}
    ponerTema(siguiente);
  };
}
let guardado = 'auto';
try { guardado = localStorage.getItem('tema') ?? 'auto'; } catch {}
ponerTema(guardado in TEMAS ? guardado : 'auto');

iniciar().catch((error) => { $('resumen').textContent = `No se pudo cargar el avatar: ${error.message}`; });
