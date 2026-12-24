# HANDOFF — sitio NaaS (nominaas.com)

> Actualizado el 2026-12-23, al cierre de la ola 1 del rediseño (rama `feature/rediseno-v2`).

## Qué es

Sitio público de NaaS: HTML + CSS + JS sin compilación. Glosario en `CONTEXT.md`, specs en `docs/specs/`,
tickets en GitHub Issues (`hernaneem/naas`, repo **público**: nada de precios ni datos internos en issues,
PRs o mensajes de commit).

**Hoy en producción (`main`):** el sitio anterior, servido por GitHub Pages.
**En esta rama:** el sitio rediseñado, pensado para Vercel. No está publicado ni subido a GitHub.

## Estado del rediseño (spec `docs/specs/2026-12-22-rediseno-v2-y-precios.md`, issue #31)

| Ticket | Issue | Estado |
|---|---|---|
| 01 `.vercelignore` en `main` | #32 | Hecho. PR #45 abierto, **falta que Hernán lo fusione y conecte Vercel** |
| 02 Sistema visual, encabezado y pie | #33 | Hecho |
| 03 Cotizador como módulo puro | #34 | Hecho |
| 04 `vercel.json`, redirecciones y 404 | #35 | Hecho (probado con el servidor local; falta verlo en Vercel) |
| 05 Precios con cotizador | #36 | Hecho |
| 06 Capturas reales del producto | #37 | **Pendiente: depende de un ambiente de V2 con datos de demostración** |
| 07 Inicio nuevo | #38 | Hecho sin capturas; los huecos están preparados (`.inicio-captura` en `inicio.css`) |
| 08 Partners | #39 | Hecho |
| 09 Calculadoras con piel nueva | #40 | Hecho (la lógica no cambió) |
| 10 Aviso de privacidad y términos | #41 | **En borrador para abogado: bloquea la publicación** |
| 11 Cookies, sitemap, robots, imagen y favicon | #42 | Hecho (Google Analytics apagado: sin ID) |
| 12 Cierre de la ola 1 | #43 | Revisión en tres ejes hecha y corregida; falta la pasada contra la vista previa de Vercel |
| 13 Ola 2: páginas de módulo y Turnstile | #44 | Sin empezar |

### Qué bloquea publicar

1. **Textos legales en borrador.** `aviso-de-privacidad.html` y `terminos.html` llevan marcas `[FALTA DATO]`,
   `[VERIFICAR]`, `[DECISIÓN]` y la caja de borrador. La lista de lo que falta, para Hernán y para el
   abogado, está en `docs/legal/2026-12-23-sitio-pendientes-abogado.md`. `npm run prepublicar` falla
   mientras quede una sola marca: **no fusionar a `main` hasta que salga en verde**. Fusionar antes retira
   el aviso de privacidad vigente y publica un borrador.
2. **Capturas del producto (#37).** El criterio 1 de la spec pide capturas reales en el inicio.
3. **La pasada contra la vista previa de Vercel** (`verificar-sitio` y el checklist), que necesita el
   proyecto de Vercel conectado.

### Última verificación (2026-12-23, en local, sin Vercel)

- `npm test`: 741 pruebas, 740 pasan, 0 fallan, 1 pendiente a propósito (la que exige legales sin marcas).
- `verificar-sitio` sobre la carpeta: 15 puntos en verde; en rojo 1 y 2 (legales en borrador) y 18 (sin
  Turnstile, aceptado en amarillo por D21 hasta la ola 2); en amarillo 17 (el mensaje es opcional, a
  propósito) y 19 (Analytics sin ID); el 4 (HTTPS) solo se mide publicado. Lighthouse móvil: rendimiento
  95, accesibilidad 100, SEO 100.
- Chrome a 375 y 1280 px en las nueve páginas: sin desbordes ni errores de consola.
- Criterios de la spec: 2 a 10, 13, 14 y 17 cumplen en local; 11 y 12 cumplen en el servidor local y falta
  verlos en Vercel; 1 espera las capturas; 15 espera los legales y la vista previa; 16 se prueba al publicar.
- **No probado:** envío real del formulario (nunca se manda un lead desde pruebas), Firefox y Safari, y todo
  lo que depende de Vercel (cabeceras, redirecciones y 404 reales).

## Infra

- **Hospedaje nuevo:** Vercel, sitio estático sin compilación. `vercel.json` trae direcciones limpias
  (`cleanUrls`), las redirecciones de las direcciones viejas (D18), las cabeceras de seguridad (CSP, HSTS
  sin `includeSubDomains`, `frame-ancestors 'none'`) y la caché. `.vercelignore` deja fuera de lo publicado
  `docs/`, `tests/`, `leads/`, `herramientas/`, el material interno (`NaaS Info/`, `NAASV2/`,
  `Propuestas/`), todo `.md` de la raíz y `package.json`.
- **Hospedaje viejo:** GitHub Pages (`CNAME`, `_config.yml`). Sigue encendido hasta después de mudar el DNS;
  es la vuelta atrás.
- **Función de leads:** carpeta `leads/`, proyecto de Vercel `naas-leads` →
  `https://naas-leads.vercel.app/api/lead`. Se publica a mano (`cd leads && vercel deploy --prod`), no con
  el push a `main`. **El rediseño no la tocó.** Solo acepta envíos desde `https://nominaas.com` y
  `http://localhost:8000`; en las vistas previas de Vercel el formulario se ve pero no envía.
- **Sin secretos:** el sitio no usa ninguno.

## Cómo se trabaja en el sitio

Node 24: `export PATH=$HOME/.local/share/mise/installs/node/24/bin:$PATH`.

| Comando | Para qué |
|---|---|
| `npm test` | Toda la suite (`node --test`, sin dependencias). Corre completa antes de cada commit. |
| `npm run servir` | Servidor local que aplica `vercel.json` y `.vercelignore` (redirecciones, cabeceras, 404). `PUERTO=8000 npm run servir` para probar el formulario de verdad. `--con-herramientas` sirve también la guía de estilos. |
| `npm run comunes` | Copia el encabezado y el pie de `herramientas/comunes/` a todas las páginas. `-- --comprobar` solo avisa si alguna quedó desfasada (también lo vigila una prueba). |
| `npm run sitemap` | Regenera `sitemap.xml` a partir de las páginas. |
| `npm run prepublicar` | Candado de publicación: falla si queda una marca de borrador legal o un dato faltante. |

Reglas que conviene no romper:

- **Encabezado y pie** se editan en `herramientas/comunes/` y se sincronizan; nunca a mano en cada página.
- **Todo importe** que se ve en el sitio sale de `cotizar()` y `LISTA_PRECIOS` (`js/cotizador.js`). Las
  pruebas fallan si una página escribe un precio a mano. Cambiar un precio = cambiar la lista.
- **Hojas de estilo:** `style.css` es el sistema (tokens y componentes); cada página tiene la suya
  (`inicio.css`, `precios.css`, `partners.css`, `legal.css`, `calculadora.css`) y `leads.css` el formulario.
  Guía viva en `herramientas/guia-de-estilos.html`.
- **Caché:** los módulos y las hojas llevan `?v=AAAAMMDD`; al cambiar uno se sube la versión en todas sus
  referencias.
- **Correos y teléfonos** no van como texto legible en el HTML: `data-contacto` + `js/contacto-oculto.js`.
- **Mantenimiento anual:** cada enero o febrero se actualiza el bloque vigente de
  `js/calculos-laborales.js` (tarifas del Anexo 8, UMA, salario mínimo) y se sube `?v=`.

## Cómo publicar (pasos de Hernán, en orden)

Nada de esto lo hace un agente: fusionar a `main`, conectar Vercel y mover el DNS son de Hernán.

1. **Fusionar el PR #45** (`.vercelignore` a `main`). No cambia nada en GitHub Pages.
2. **Crear el proyecto en Vercel** conectado a `hernaneem/naas`: sin framework, sin comando de build,
   carpeta raíz. Dejar el proyecto `naas-leads` como está.
3. **Decidir cómo se sube la rama.** El repo es público y la rama trae la spec con precios y la lista de
   pendientes legales. Opciones: subirla tal cual (los precios serán públicos de todos modos al publicar;
   los pendientes legales no), o subir una rama de publicación sin esos dos documentos.
4. **Subir la rama** y revisar su vista previa con `docs/qa/checklist-rediseno-v2.md`. Pedir a Claude la
   pasada de `verificar-sitio` contra la vista previa.
5. **Cerrar los legales:** resolver las marcas con el abogado hasta que `npm run prepublicar` pase.
6. **Capturas (#37)** y colocarlas en el inicio.
7. **Mudanza, el mismo día y en este orden** (recomendado, para que ninguna dirección vieja quede rota):
   1. En Vercel, poner la rama del rediseño como rama de producción (ajustes del proyecto → Environments →
      Production → rama; confirmar el nombre exacto del ajuste en el panel) y agregar `nominaas.com` y
      `www.nominaas.com` al proyecto.
   2. Cambiar el DNS a los registros que indique Vercel, **sin tocar los de correo** (MX de Outlook, SPF,
      DKIM y DMARC).
   3. Verificar el sitio publicado: checklist, `verificar-sitio` contra `https://nominaas.com`, cada
      redirección (incluida `/aviso-privacidad.html`, que es la liga de privacidad de la app de Teams) y un
      lead de prueba que luego se descarta.
   4. Fusionar la rama a `main` y regresar la rama de producción de Vercel a `main`.

   Por qué este orden: si se fusiona antes de mover el DNS, GitHub Pages sirve el sitio nuevo **sin**
   redirecciones y las direcciones viejas dan 404 hasta que el DNS cambie. Además, mientras `main` no se
   toque, regresar el DNS devuelve el sitio anterior intacto.
8. **Después, con el dominio ya en Vercel:** quitar `CNAME` y `_config.yml` y apagar GitHub Pages.
9. **El mismo día que se publican los precios:** actualizar `NaaS Info/precios.yaml`, la página "Pricing
   NaaS" de Notion y el brief de identidad visual; avisar a los clientes actuales lo que corresponda.

**Vuelta atrás:** mientras GitHub Pages siga encendido y `main` conserve el sitio anterior, basta regresar
el DNS. HSTS no estorba: GitHub Pages también sirve por HTTPS.

## Depende de Hernán

| Qué | Estado |
|---|---|
| Fusionar PR #45 y conectar el repo a un proyecto nuevo de Vercel | pendiente |
| Decidir cómo se sube la rama a un repo público (spec con precios, pendientes legales) | pendiente |
| Datos y decisiones de los textos legales + visto bueno de abogado (`docs/legal/`) | pendiente |
| Ambiente de V2 con datos de demostración para las capturas (#37) | pendiente |
| Correr `docs/qa/checklist-rediseno-v2.md` en la vista previa y al publicar | pendiente |
| Fecha de publicación de los precios (desde cuándo aplican a contratos nuevos) | pendiente |
| Mudanza: rama de producción, dominio, DNS y fusión a `main` | pendiente |
| ID de Google Analytics (opcional; sin él, el sitio no carga nada de Google) | pendiente |
| Widget de Turnstile (ola 2; sin él, el punto 18 queda en amarillo por decisión D21) | pendiente |
| Revisar los textos que vienen del prototipo o que redacté sin poder confirmar (sección de textos del checklist) | pendiente |
| Regla de límite por IP en el firewall de `naas-leads` | pendiente (viene de antes) |

## Decisiones técnicas tomadas al construir (sin cambio de alcance)

- Encabezado y pie como parciales con sincronizador, en vez de copiarlos a mano o inyectarlos con JS (el
  sitio sigue leyéndose completo sin JS y sin compilación).
- El botón principal de cada página (`data-cta="principal"`) es "Solicita una demo" del encabezado; el del
  cierre de página es `data-cta="final"`.
- La comisión de partners se calcula con `cotizar()` sobre la lista vigente, redondeada hacia abajo; no hay
  cifras escritas a mano.
- HSTS sin `includeSubDomains`, para no comprometer subdominios que no viven en Vercel.
- Correo del pie y del formulario: el comercial; correo de derechos ARCO: `contacto@`. Ambos ocultos a
  recolectores.
- El inicio (#38) se construyó antes que las capturas (#37) para no detener la ola; faltan solo las
  imágenes.

## Historia

- Calculadora de finiquito (2026-09-29), de aguinaldo (2026-09-30) e ISR y neto (2026-09-30): specs en
  `docs/specs/`, checklists en `docs/qa/`. Todo en producción.
- Captura de leads a Notion (2026-10-20): spec `docs/specs/2026-10-20-captura-leads-notion.md`.
- Rediseño V2 y precios, ola 1 (2026-12-23): este documento.

## Cómo retomar

`claude --continue` en este repo, o leer este archivo, la spec y `docs/qa/checklist-rediseno-v2.md`.
El trabajo vive en el worktree `.worktrees/rediseno-v2`.
