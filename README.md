# avatar

Avatar que crece o se encoge según el cumplimiento semanal de cinco áreas. Escrito en [Blood](https://github.com/anomalyco/blood) 0.0.28 y compilado a WebAssembly.

| Área | Elemento |
|---|---|
| Physical | Hacha |
| Intel | Libros |
| Spiritual | Planta |
| Psyche | Escudo |
| Core | Guitarra |

Regla semanal: 80 % o más sube un nivel, menos de 50 % baja, el resto se mantiene (niveles 1 a 5).

## Desarrollo

```sh
blood test
blood build avatar.main -o web/avatar.wasm --emit cdylib --target wasm32-unknown-unknown
python3 -m http.server -d web
```

## Notion

Cada día, Actions lee las reglas activas (meta, periodo y área vía Quest → Sub-Stats → Categories) y las tareas terminadas, y publica solo el porcentaje semanal por área.

Necesita el secreto `NOTION_TOKEN` en *Settings → Secrets and variables → Actions*: una integración de solo lectura con acceso a Reglas de automatización, Quest Tasks Beta, Project Quests Beta y All Stats Beta.

Los escenarios especiales (fin de año, navidad, cumpleaños) se configuran en la base **Escenarios del avatar**, que también hay que compartir con la integración.

Sin `NOTION_TOKEN` se publican los datos de ejemplo de `web/datos.json`.

## Publicación

GitHub Actions compila y publica `web/` en cada push a `main`. En *Settings → Pages*, el origen debe ser **GitHub Actions**.
