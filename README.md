# gamification-avatar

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

Cada día, Actions lee las tareas terminadas y publica solo el porcentaje semanal por área. Necesita dos secretos en *Settings → Secrets and variables → Actions*:

- `NOTION_TOKEN`: token de una integración de solo lectura con acceso a la base de tareas.
- `ACTIVIDADES`: lista JSON como `[{"titulo":"Correr","area":"physical","meta":5,"periodo":"semana"}]`.

Sin `NOTION_TOKEN` se publican los datos de ejemplo de `web/datos.json`.

## Publicación

GitHub Actions compila y publica `web/` en cada push a `main`. En *Settings → Pages*, el origen debe ser **GitHub Actions**.
