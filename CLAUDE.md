# NaaS (nominaas.com)

Sitio estático (HTML + CSS + JS, sin build). Push o merge a `main` = producción, y es compuerta de Hernán,
nunca del agente. El repo es **público**: nada de precios ni datos internos en issues, PRs o commits.

El sitio se sirve desde Vercel (proyecto `naas`, producción desde `main`) desde el 2026-12-24: estado,
cómo publicar un cambio y pendientes en `docs/HANDOFF.md`. Léelo antes de tocar nada.

## Reglas del sitio

- Node 24 (`export PATH=$HOME/.local/share/mise/installs/node/24/bin:$PATH`). `npm test` completo antes de
  cada commit; `npm run servir` para verlo en local con las redirecciones y cabeceras de `vercel.json`.
- Encabezado y pie se editan en `herramientas/comunes/` y se copian con `npm run comunes`; nunca a mano en
  cada página.
- Ningún precio se escribe a mano: todo importe sale de `cotizar()` y `LISTA_PRECIOS` en `js/cotizador.js`.
- `style.css` es el sistema visual (tokens y componentes); cada página tiene su hoja. Guía en
  `herramientas/guia-de-estilos.html`.
- Las ligas internas son absolutas y sin `.html` (`/precios`). Sin botón "Iniciar sesión" ni ligas a la app.
- Página nueva: agregarla a `tests/publicacion.test.js`, correr `npm run comunes` y `npm run sitemap`.
- Al cambiar un módulo o una hoja, subir su `?v=AAAAMMDD` en todas las referencias.
- El texto legal no se edita sin instrucción expresa: el aviso publicado tiene su huella fijada en una prueba.
  `npm run prepublicar` es el candado antes de fusionar a `main` (marcas de borrador, parciales, sitemap).
- La función de leads (`leads/`) vive en otro proyecto de Vercel y no se despliega con el sitio. Nunca
  enviar un lead real en pruebas.

## Agent skills

### Issue tracker

GitHub Issues del repo `hernaneem/naas` vía `gh`. See `docs/agents/issue-tracker.md`.

### Triage labels

`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context (`CONTEXT.md` y `docs/adr/` en la raíz). See `docs/agents/domain.md`.
