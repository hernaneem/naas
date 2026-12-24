> **Nota de estado (2026-12-23):** por decisión del dueño se publica sin esperar al abogado: `/aviso-de-privacidad` lleva el texto
> del aviso vigente (el de `origin/main`) con la piel nueva, y `/terminos` sale sin la caja de borrador ni las marcas.
> El aviso nuevo de 14 secciones queda en `docs/legal/2026-12-23-aviso-de-privacidad-borrador.html`; esta lista sigue vigente para cuando se retome.

# Aviso de privacidad y términos de uso del sitio: pendientes para el abogado

**Fecha:** 2026-12-23 · **Ticket:** #41 · **Estado:** borrador asistido por IA, requiere revisión de abogado.
Páginas: `aviso-de-privacidad.html` y `terminos.html`. `terminos-teams.html` no cambió de texto (ya publicado, sin marcas).
Marco: LFPDPPP publicada en el DOF el 20-mar-2025; autoridad: Secretaría Anticorrupción y Buen Gobierno. Cookies verificado el 2026-10-06 (ver `legal-mx`, `lfpdppp-2025.md`); si pasaron más de 3 meses, repetir la búsqueda de nuevo Reglamento o criterios de la Secretaría.

## 1. Marcas que siguen en las páginas

### Aviso de privacidad

| # | Tipo | Dónde | Qué falta |
|---|---|---|---|
| A1 | VERIFICAR | 1. Responsable | Si el aviso cubre también a proveedores, personal y candidatos de NaaS, o van en avisos aparte |
| A2 | VERIFICAR | 3. Datos del sitio | Datos técnicos (IP, navegador, registros) que Vercel registra y si NaaS los consulta |
| A3 | DECISIÓN | 4. Finalidades | La secuencia automática de correos y WhatsApp tras el formulario: ¿finalidad necesaria o voluntaria (con casilla sin marcar)? |
| A4 | DECISIÓN | 4. Finalidades | Describir GA4 desde ya (redacción condicional actual) o agregarlo solo al encenderlo |
| A5 | VERIFICAR | 5. Cookies (tabla) | Que guardar la elección del banner no requiera consentimiento; que el banner use la clave `consentimiento-cookies` con `aceptado`/`rechazado` |
| A6 | VERIFICAR | 5. Cookies (tabla) | Nombres y duraciones de las cookies de GA4 según la documentación vigente de Google |
| A7 | VERIFICAR | 5. Cómo deshabilitarlas | Banner con Aceptar y Rechazar del mismo peso; nada se envía a Google antes de aceptar |
| A8 | VERIFICAR | 5. Cómo deshabilitarlas | Si el deber de informar sobre cookies (Reglamento 2011, Lineamientos 2013) sigue vigente bajo la Ley 2025 |
| A9 | FALTA DATO | 6. Proveedores (tabla) | Proveedor que envía WhatsApp y la secuencia de seguimiento. Por confirmar con el dueño del negocio: el proveedor de WhatsApp, el agente automático de seguimiento y la agenda en línea que se ofrece tras enviar el formulario (cal.com). |
| A10 | VERIFICAR | 6. Proveedores | Ubicación y papel contractual de cada proveedor (encargado o tercero); transferencia internacional |
| A11 | VERIFICAR | 6. Transferencias | Que no haya otras transferencias (ver A9: la tabla debe nombrar a todos los proveedores del seguimiento); estándar vigente sobre transferencias en el aviso |
| A12 | FALTA DATO | 6. Transferencias | Proveedores que tratan datos de trabajadores por cuenta de NaaS (alojamiento, timbrado, otros) |
| A13 | VERIFICAR | 7. Trabajadores | Fuentes de los datos de las personas trabajadoras |
| A14 | VERIFICAR | 7. Trabajadores | Otros datos sensibles que trate la plataforma (p. ej. incapacidades) y deban listarse |
| A15 | VERIFICAR | 9. ARCO | Que el plazo de 5 días hábiles para turnar al patrón aplique a todos los datos de trabajadores, no solo a asistencia |
| A16 | VERIFICAR | 11. Limitación | Mecanismo de baja en los correos y mensajes de seguimiento |

### Términos de uso

| # | Tipo | Dónde | Qué falta |
|---|---|---|---|
| T1 | VERIFICAR | 2. Qué es este sitio | "Antes de IVA" coincide con cómo se publican precios y cotizador; redacción de "no constituyen oferta vinculante" |
| T2 | VERIFICAR | 2. Qué es este sitio | Redacción del alcance de las calculadoras (orientativas) |
| T3 | VERIFICAR | 4. Propiedad intelectual | Leyes citadas y su denominación vigente |
| T4 | VERIFICAR | 6. Limitación | Límites que la ley imponga a la exclusión de responsabilidad |
| T5 | DECISIÓN | 6. Limitación | Sin tope monetario; Hernán decide si se desea uno |
| T6 | VERIFICAR | 10. Jurisdicción | Renuncia a otro fuero; no opera frente a consumidores |

## 2. Cambios al aviso respecto del publicado (14-dic-2026), por sección

Para que el abogado revise solo lo que cambió. Todo el aviso se re-estructuró en 14 secciones numeradas con índice; el texto no mencionado se conservó.

- **Identidad (1):** se conserva el párrafo; ahora dice que NaaS es responsable de quien visita el sitio y encargado de los trabajadores. Se agrega la ficha con razón social, RFC, domicilio, sitio y correo de privacidad (A1).
- **Responsable y encargado (2), nueva:** explica el doble carácter (issue #27) y que la sección 8 prevalece.
- **Datos (3), nueva para el sitio:** campos reales del formulario, página de origen y UTM, calculadoras sin envío, sin datos sensibles (A2). Las categorías antes publicadas (identificación, contacto, laborales, financieros) pasan a la sección 7 como datos de trabajadores.
- **Finalidades (4):** las finalidades publicadas (contratación, nómina, obligaciones laborales, SAT, IMSS/INFONAVIT) pasan a la sección 7, como finalidades del patrón ejecutadas por NaaS. Se agregan las del sitio: contacto por correo, WhatsApp y llamada, seguimiento, seguridad del sitio; y la voluntaria de GA4 (A3, A4).
- **Cookies (5), nueva** (A5 a A8).
- **Proveedores y transferencias (6):** sustituye a "TRANSFERENCIA DE DATOS", que decía que los datos no se comparten con terceros. Ahora se listan Vercel, Notion y Microsoft 365, y se mantiene la cláusula de aceptación de transferencias (A9 a A12).
- **Trabajadores (7), nueva:** responsable el patrón, consentimiento del patrón, incluido el expreso para datos patrimoniales.
- **Control de asistencia y biométricos (8):** texto íntegro, sin cambios; solo piel, numeración, y los subtítulos pasan de h4 a h3. Sus referencias a "MEDIDAS DE SEGURIDAD" y "DERECHOS ARCO" siguen apuntando a las secciones 12 y 9.
- **ARCO (9):** párrafos publicados conservados; el correo pasa de `hernan@` a `contacto@` (único correo de privacidad); lista de requisitos ampliada (medio de notificación, representante, derecho que se ejerce); plazos de 20 y 15 días hábiles; turno al patrón (A15); autoridad: Secretaría Anticorrupción y Buen Gobierno.
- **Revocación (10):** se agrega que no tiene efectos hacia atrás.
- **Limitación (11):** el correo se unifica; se agregan baja de comunicaciones y preferencias de cookies (A16) y liga al formulario.
- **Seguridad (12):** sin cambios.
- **Cambios (13):** se agrega publicación con fecha, aviso visible si es sustancial y nuevo consentimiento si cambian finalidades.
- **Consentimiento (14):** distingue visitante (tácito para lo necesario) y trabajador (lo recaba el patrón; biométricos, expreso y por escrito).
- **Fecha:** de 14 a 23 de diciembre de 2026.

## 3. Checklist antes de publicar

- [ ] Resolver todas las marcas de la sección 1 y quitar la caja `data-borrador-legal` (la prueba marcada `todo` en `tests/legales.test.js` pasa entonces a verde: quitarle el `todo`).
- [ ] Revisión del abogado del aviso y de los términos; archivar la versión en Notion.
- [ ] El banner de cookies tiene Aceptar y Rechazar del mismo peso, guarda `consentimiento-cookies` y no envía nada a Google antes de aceptar (y con el ID de GA4 vacío, nunca).
- [ ] El pie conserva la liga "Cookies" (`data-abrir-cookies`).
- [ ] Texto simplificado junto al botón del formulario (art. 16): ver propuesta abajo; hoy el formulario solo dice "Al enviar aceptas nuestro aviso de privacidad" (archivo de inicio, fuera de este ticket).
- [ ] Si la secuencia de seguimiento resulta voluntaria (A3), agregar casilla sin marcar al formulario.
- [ ] Turnstile (Cloudflare) llega en una segunda etapa: no está declarado; al encenderlo, agregarlo a la tabla de proveedores y a las finalidades de seguridad.
- [ ] Al encender GA4, revisar A4, A6 y la tabla de proveedores (Google).
- [ ] Si cambia el tratamiento de datos biométricos que describe la sección 8, actualizarla.
- [ ] Ventana de exportación al terminar la suscripción, cuando el contrato la fije (sección 8, plazo de conservación).

### Propuesta de aviso simplificado para el formulario

> SISTEMA DE NOMINAS NAAS S. DE R.L. DE C.V. usa tu nombre, empresa, correo, WhatsApp y rango de colaboradores para contactarte sobre la demostración que pides. Puedes limitar su uso o ejercer tus derechos ARCO escribiendo al correo de privacidad. Consulta el aviso de privacidad integral.
