// El dibujo y las reglas están en Blood (avatar.wasm); aquí solo se conecta con la página.
const AREAS = [
  ['physical', 'Physical', 'Hacha'],
  ['intel', 'Intel', 'Libros'],
  ['spiritual', 'Spiritual', 'Planta'],
  ['psyche', 'Psyche', 'Escudo'],
  ['core', 'Core', 'Guitarra'],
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

  $('origen').textContent = datos.ejemplo
    ? 'Datos de ejemplo, aún sin conectar con Notion.'
    : `Datos de Notion, actualizados el ${datos.actualizado}.`;

  let indice = historial.length - 1;
  let niveles = { ...historial[indice] };
  let espalda = false;

  function pintar() {
    const n = niveles;
    const largo = wasm.gav_render(n.physical, n.intel, n.spiritual, n.psyche, n.core, espalda ? 1 : 0, salida, TAM);
    if (!largo) throw new Error('el dibujo no cabe');
    $('escena').innerHTML = new TextDecoder().decode(new Uint8Array(wasm.memory.buffer, salida, largo));
    $('escena').setAttribute('aria-label', `Avatar ${espalda ? 'de espaldas' : 'de frente'}`);
    const semana = datos.semanas[indice];
    $('resumen').textContent = `${semana.nombre}${semana.en_curso ? ' (en curso)' : ''}: ` + AREAS.map(([id, area]) => `${area} ${n[id]}`).join(', ');
    for (const [id] of AREAS) {
      const pct = semana.cumplimiento[id];
      const avance = pct == null ? 'sin registros' : `semana al ${pct} %`;
      $(`d-${id}`).textContent = `nivel ${n[id]} de 5 · ${avance}`;
    }
  }

  for (const [id, area, objeto] of AREAS) {
    const li = document.createElement('li');
    li.innerHTML = `<span>${area} · ${objeto}<small id="d-${id}"></small></span>`;
    for (const [signo, paso, verbo] of [['−', -1, 'Bajar'], ['+', 1, 'Subir']]) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = signo;
      b.setAttribute('aria-label', `${verbo} ${objeto.toLowerCase()}`);
      b.onclick = () => { niveles[id] = Math.max(1, Math.min(5, niveles[id] + paso)); pintar(); };
      li.append(b);
    }
    $('areas').append(li);
  }

  const semana = $('semana');
  semana.max = historial.length - 1;
  semana.value = indice;
  semana.oninput = () => { indice = Number(semana.value); niveles = { ...historial[indice] }; pintar(); };

  $('girar').onclick = () => {
    $('escena').style.transform = 'scaleX(0)';
    setTimeout(() => { espalda = !espalda; pintar(); $('escena').style.transform = 'scaleX(1)'; }, 250);
  };

  pintar();
}

iniciar().catch((error) => { $('resumen').textContent = `No se pudo cargar el avatar: ${error.message}`; });
