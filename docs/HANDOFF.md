# HANDOFF — sitio NaaS (nominaas.com)

> Actualizado el 2026-12-24, con el rediseño publicado y el dominio ya en Vercel.

## Qué es

Sitio público de NaaS: HTML + CSS + JS sin compilación. Glosario en `CONTEXT.md`, specs en `docs/specs/`,
tickets en GitHub Issues (`hernaneem/naas`, repo **público**: nada de precios ni datos internos en issues,
PRs o mensajes de commit).

**En producción (`main`):** el sitio rediseñado (ola 1), servido por Vercel en `https://nominaas.com`
desde el 2026-12-24. Cada fusión a `main` se publica sola.

## Estado del rediseño (spec `docs/specs/2026-12-22-rediseno-v2-y-precios.md`, issue #31)

| Ticket | Issue | Estado |
|---|---|---|
| 01 `.vercelignore` en `main` | #32 | Hecho |
| 02 Sistema visual, encabezado y pie | #33 | Hecho |
| 03 Cotizador como módulo puro | #34 | Hecho |
| 04 `vercel.json`, redirecciones y 404 | #35 | Hecho y verificado en producción |
| 05 Precios con cotizador | #36 | Hecho |
| 06 Capturas reales del producto | #37 | **Pendiente: depende de un ambiente de V2 con datos de demostración** |
| 07 Inicio nuevo | #38 | Hecho sin capturas; los huecos están preparados (`.inicio-captura` en `inicio.css`) |
| 08 Partners | #39 | Hecho |
| 09 Calculadoras con piel nueva | #40 | Hecho (la lógica no cambió) |
| 10 Aviso de privacidad y términos | #41 | Publicado por decisión de Hernán (2026-12-23): el aviso lleva el **texto vigente** con piel nueva y los términos van sin marcas. El aviso nuevo quedó como borrador en `docs/legal/` |
| 11 Cookies, sitemap, robots, imagen y favicon | #42 | Hecho (Google Analytics apagado: sin ID) |
| 12 Cierre de la ola 1 | #43 | Publicado y verificado contra `https://nominaas.com` |
| 13 Ola 2: páginas de módulo y Turnstile | #44 | Sin empezar |

### Publicación (2026-12-23 y 24)

- 2026-12-23: PR #45 (`.vercelignore`) y PR #46 (rediseño) fusionados a `main`; proyecto de Vercel `naas`
  creado y conectado al repo, con `nominaas.com` y `www.nominaas.com`.
- 2026-12-24: el DNS pasó a Vercel (lo maneja el proveedor de Microsoft 365 de Hernán; los registros de
  correo no se tocaron). El certificado no se emitió solo: hubo que pedirlo en Vercel. `nominaas.com` es
  el dominio principal y `www` redirige a él.
- 2026-12-24: se quitaron `CNAME` y `_config.yml`, que solo servían a GitHub Pages.

### Textos legales: qué se publicó y qué quedó pendiente

Decisión de Hernán del 2026-12-23: publicar sin esperar al abogado.

- `/aviso-de-privacidad` lleva, palabra por palabra, el aviso que ya estaba publicado (una prueba compara
  su huella). **No tiene sección de cookies ni tabla de proveedores**, aunque el banner de cookies liga a
  él; mientras Google Analytics siga apagado el sitio no pone cookies de medición.
- `/terminos` se publica con el texto redactado en esta ola, sin la caja de borrador ni las marcas. No fija
  tope de responsabilidad.
- El aviso nuevo (14 secciones: cookies, proveedores, responsable y encargado) está en
  `docs/legal/2026-12-23-aviso-de-privacidad-borrador.html`, con sus marcas, y la lista de lo que falta en
  `docs/legal/2026-12-23-sitio-pendientes-abogado.md`. **Hay que publicarlo antes de encender Analytics.**

### Última verificación (2026-12-24, contra `https://nominaas.com`)

- `verificar-sitio`: 17 puntos en verde; en rojo solo el 18 (sin Turnstile, aceptado por D21 hasta la
  ola 2); en amarillo el 17 (el mensaje es opcional, a propósito) y el 19 (Analytics sin ID). Lighthouse
  móvil: rendimiento 98, accesibilidad 100, buenas prácticas 100, SEO 100.
- El punto 1 pasa la medición automática, pero **a mano no cumple** el criterio de la skill (aviso con
  sección de cookies): se publicó así por decisión de Hernán.
- Las ocho páginas responden; la 404 propia funciona; las diez redirecciones de las direcciones viejas
  funcionan, incluida `/aviso-privacidad.html` (la liga de privacidad de la app de Teams).
- Cabeceras de seguridad activas (HSTS, CSP y las demás) y HTTPS forzado.
- Ningún archivo interno publicado: se probó cada archivo versionado del repo.
- La función de leads acepta el dominio con y sin `www`.
- **No probado:** envío real del formulario (nunca se manda un lead desde pruebas; lo prueba Hernán),
  Firefox y Safari.
- **Detalle menor:** `www.nominaas.com` redirige con 307 (temporal). Conviene 308 (permanente): en Vercel,
  Settings → Domains → `www.nominaas.com` → Edit.

## Infra

- **Hospedaje:** Vercel, proyecto `naas`, sitio estático sin compilación, producción desde `main`.
  `vercel.json` trae direcciones limpias (`cleanUrls`), las redirecciones de las direcciones viejas (D18),
  las cabeceras de seguridad (CSP, HSTS sin `includeSubDomains`, `frame-ancestors 'none'`) y la caché.
  `.vercelignore` deja fuera de lo publicado `docs/`, `tests/`, `leads/`, `herramientas/`, el material
  interno (`NaaS Info/`, `NAASV2/`, `Propuestas/`), todo `.md` de la raíz y `package.json`.
- **Vistas previas:** cada rama que se sube a GitHub tiene la suya, protegida con la sesión de Vercel.
- **DNS:** zona de `nominaas.com` fuera de Vercel, administrada por el proveedor de Microsoft 365. La raíz
  usa un registro A y `www` un CNAME hacia Vercel; el correo (MX, SPF, DKIM, DMARC) vive en la misma zona.
- **GitHub Pages:** ya no sirve el dominio. Falta apagarlo en los ajustes del repo (ver "Depende de
  Hernán"); mientras siga encendido publica el repo en la dirección `github.io`, ya sin lista de exclusión.
- **Función de leads:** carpeta `leads/`, proyecto de Vercel `naas-leads` →
  `https://naas-leads.vercel.app/api/lead`. Se publica a mano (`cd leads && vercel deploy --prod`), no con
  el push a `main`. **El rediseño no la tocó.** Acepta envíos desde `https://nominaas.com`,
  `https://www.nominaas.com` y `http://localhost:8000`; en las vistas previas el formulario se ve pero no
  envía.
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
  pruebas fallan si una página escribe un precio a mano. Cambiar un precio = cambiar la lista **y**
  `NaaS Info/precios.yaml` (el catálogo de las propuestas) en el mismo commit: una prueba compara los dos.
- **Hojas de estilo:** `style.css` es el sistema (tokens y componentes); cada página tiene la suya
  (`inicio.css`, `precios.css`, `partners.css`, `legal.css`, `calculadora.css`) y `leads.css` el formulario.
  Guía viva en `herramientas/guia-de-estilos.html`.
- **Caché:** los módulos y las hojas llevan `?v=AAAAMMDD`; al cambiar uno se sube la versión en todas sus
  referencias.
- **Correos y teléfonos** no van como texto legible en el HTML: `data-contacto` + `js/contacto-oculto.js`.
- **El texto legal no se edita sin instrucción expresa:** el aviso publicado tiene su huella fijada en una
  prueba.
- **Mantenimiento anual:** cada enero o febrero se actualiza el bloque vigente de
  `js/calculos-laborales.js` (tarifas del Anexo 8, UMA, salario mínimo) y se sube `?v=`.

## Cómo publicar un cambio

1. Rama desde `main`, cambio, `npm test` completo y `npm run prepublicar`.
2. Subir la rama: Vercel arma su vista previa. Revisarla (para leerla desde un agente hace falta el enlace
   compartido de Vercel; ver la skill `website-creator`).
3. PR a `main`. **Fusionar es compuerta de Hernán**, nunca del agente: la fusión publica en producción.
4. Verificar en `https://nominaas.com`.

**Vuelta atrás:** en Vercel, Deployments → el despliegue anterior → Promote to Production (o revertir el
commit en `main`). Ya no hay vuelta atrás por DNS: GitHub Pages dejó de ser respaldo.

## Depende de Hernán

| Qué | Estado |
|---|---|
| Apagar GitHub Pages (repo → Settings → Pages → Unpublish site) | pendiente; hacerlo junto con la fusión del PR que quita `CNAME` y `_config.yml` |
| Mandar un lead de prueba desde `https://nominaas.com` y borrarlo de Notion | pendiente |
| Redirección de `www` a 308 en Vercel (hoy 307) | pendiente, menor |
| Poner al día `NaaS Info/BRIEF_IDENTIDAD_VISUAL_NAAS.md` con la dirección visual nueva del sitio | pendiente (`precios.yaml` y la página "Pricing NaaS" de Notion se actualizaron el 2026-12-24) |
| Fecha desde la que los precios aplican a contratos nuevos y aviso a clientes actuales | pendiente |
| Aviso de privacidad nuevo (cookies, proveedores): datos, decisiones y abogado (`docs/legal/`) | pendiente; se publicó el vigente |
| Ambiente de V2 con datos de demostración para las capturas (#37) | pendiente |
| Correr `docs/qa/checklist-rediseno-v2.md` en el sitio publicado | pendiente |
| ID de Google Analytics (opcional; sin él, el sitio no carga nada de Google; antes va el aviso nuevo) | pendiente |
| Widget de Turnstile (ola 2; sin él, el punto 18 queda en rojo, aceptado por D21) | pendiente |
| Revisar los textos que vienen del prototipo o que se redactaron sin poder confirmar (sección de textos del checklist) | pendiente |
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
- `nominaas.com` sin `www` es la dirección canónica (canónicas, sitemap, imagen para compartir y ligas de
  la app de Teams); por eso es el dominio principal en Vercel.

## Historia

- Calculadora de finiquito (2026-09-29), de aguinaldo (2026-09-30) e ISR y neto (2026-09-30): specs en
  `docs/specs/`, checklists en `docs/qa/`. Todo en producción.
- Captura de leads a Notion (2026-10-20): spec `docs/specs/2026-10-20-captura-leads-notion.md`.
- Rediseño V2 y precios, ola 1: construido el 2026-12-23, publicado en Vercel el 2026-12-24.

## Cómo retomar

`claude --continue` en este repo, o leer este archivo, la spec y `docs/qa/checklist-rediseno-v2.md`.
Lo siguiente es la ola 2 (#44) y las capturas (#37).
