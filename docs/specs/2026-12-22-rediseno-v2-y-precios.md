# Rediseño de nominaas.com con la imagen de V2 y precios nuevos — Spec
> 2026-12-22 · Estado: **aprobada (VoBo Hernán 2026-12-23)**. D1 a D16 se aprobaron el 2026-12-22; D17 a D27, al revisar esta spec el 2026-12-23.
> Rama: `feature/rediseno-v2` (sale de `origin/main` en `e3802bd`)
> Prototipo aprobado de la página de precios (dirección A, la clara): artefacto "NaaS V2: prototipo de la página de precios".
> Registro comercial: página "Pricing NaaS" en Decisiones NaaS (Notion).
> Cierra los issues #5, #6, #7, #19, #26 y #27. No toca #13, #16, #17 ni #18.

## Problema

- El sitio vende un producto que ya no es el que se va a vender. Dice "plataforma de nómina", tres módulos a
  $45, $25 y $35, y V2 son cinco módulos de Recursos Humanos con precios, escalonado y créditos de IA nuevos.
- Se ve distinto a la app. V2 usa Inter y superficies claras; el sitio usa Clash Display, Satoshi y fondos
  marinos. Quien pasa de la página a la demo ve dos marcas.
- La página de precios se compara contra Aspel NOI, que ya no es el rival, y su cotizador no sabe de mínimos,
  tramos ni créditos.
- Partners enseña comisiones calculadas con dos precios viejos distintos ($75 en los ejemplos y $105 en la
  calculadora).
- De los 20 puntos de `website-creator`, 7 no se cumplen y 7 se cumplen a medias: no hay banner de cookies,
  favicon, imagen al compartir, sitemap, robots, página 404 ni términos del sitio.
- GitHub Pages no deja ver una rama antes de publicarla ni mandar encabezados de seguridad.

## Solución

Se rehace el sitio en la misma tecnología (HTML, CSS y JS, sin compilación), con la imagen de V2 y publicado
en Vercel:

1. **Sistema visual nuevo** en `style.css`: Inter, fondo claro, marino y naranja de siempre, mismos radios y
   tono que la app. Un solo encabezado y un solo pie para todas las páginas.
2. **Inicio** que presenta los cinco módulos de V2 con capturas reales de la app.
3. **Precios** con el cotizador: deslizador de colaboradores, módulos, planes armados, mensual o anual,
   desglose por tramo, créditos de IA incluidos, tabla de paquetes y Capacitación como "próximamente".
4. **Partners** con las comisiones recalculadas con la lista nueva.
5. **Calculadoras y páginas legales** con el mismo contenido y la piel nueva.
6. **Lo que pide `website-creator`:** banner de cookies con analítica apagada, favicon, imagen al compartir,
   sitemap, robots, 404, términos del sitio, aviso de privacidad con sección de cookies, protección del
   formulario y encabezados de seguridad.
7. **Mudanza a Vercel**, con una dirección de vista previa por rama. La captura de leads no cambia.

## Historias de usuario

1. Como director de RH que llega al sitio, quiero entender en la primera pantalla que NaaS es una plataforma
   de Recursos Humanos con nómina, y no solo un sistema de nómina.
2. Como visitante, quiero ver la app real, para confiar en que existe y se ve actual.
3. Como visitante, quiero mover un deslizador con mi número de colaboradores, prender los módulos que me
   interesan y ver cuánto pagaría al mes, sin hablar con nadie.
4. Como visitante con 30 colaboradores, quiero que el cotizador me diga que se factura un mínimo de 50, para
   no enterarme en la propuesta.
5. Como visitante con 800 colaboradores, quiero ver cómo baja el precio por tramo, para entender mi descuento.
6. Como visitante, quiero elegir un plan ya armado (Asistencia, Nómina, Operación, Suite) o armar el mío.
7. Como visitante, quiero saber cuántos análisis de IA incluye mi plan y cuánto cuesta un paquete extra.
8. Como visitante que ya cotizó, quiero que al pedir la demo mi cotización viaje en el formulario, para no
   repetirla.
9. Como posible partner, quiero ver cuánto ganaría con los precios actuales.
10. Como persona que busca una calculadora de finiquito o aguinaldo, quiero que funcione igual que hoy.
11. Como visitante, quiero aceptar o rechazar las cookies con la misma facilidad.
12. Como Hernán, quiero ver el sitio completo en una dirección de vista previa antes de publicarlo.
13. Como Hernán, quiero que cada lead siga cayendo en Leads web de Notion con su secuencia.
14. Como empleado de un cliente con el bot de Teams, quiero que la liga de términos que trae la app de Teams
    siga abriendo.

## Decisiones

### Aprobadas (VoBo Hernán 2026-12-22)

**D1:** el negocio dueño es NaaS. El formulario sigue cayendo en Leads web de Notion con su secuencia. El
CTA principal es "Solicita una demo".

**D2:** se conservan el logo, el naranja `#FF6B35` y el marino `#142441`. Cambia el estilo: Inter y
superficies claras, como la app de V2. Dirección visual A del prototipo.

**D3:** se rehacen inicio, precios y partners. Las calculadoras y las páginas legales conservan su contenido
y su lógica; solo cambian de piel.

**D4:** el sitio se publica en Vercel Pro en vez de GitHub Pages. El cambio de DNS y la publicación los hace
Hernán.

**D5:** la página de precios publica todo: los cinco módulos con precio, el cotizador con el escalonado y el
mínimo de 50, los créditos incluidos, la tabla de paquetes y Capacitación como "próximamente". Los eventos
de terceros (firma NOM-151, antecedentes, psicometría) aparecen como "se cotiza aparte".

**D6:** se quita el comparativo contra Aspel NOI y la sección "El verdadero costo de tu nómina", que
dependía de él. A Buk no se le nombra en el sitio.

**D7:** Google Analytics queda preparado y apagado hasta que Hernán dé el ID.

**D8:** módulos y precios de lista por colaborador activo al mes, más IVA: Plataforma de RH $25
(obligatoria), Nómina +$35, Asistencia +$30, Talento +$25 y Capacitación +$25.

**D9:** descuento por volumen por tramos: primeros 150 a precio de lista; 151 a 500, 25 % menos; 501 a
1,500, 35 % menos; 1,501 en adelante, 45 % menos.

**D10:** mínimo de 50 colaboradores por los módulos contratados. Pago anual por adelantado, 15 % menos.
Implementación: dos meses de servicio.

**D11:** con Talento, 2 créditos de IA por colaborador al mes, con mínimo de 150. Un crédito es un análisis
de CV. Paquetes: 50 por $200, 250 por $900, 1,000 por $3,200 y 5,000 por $14,000, con vigencia de 12 meses.

**D12:** planes armados, al mismo precio que sus módulos sueltos: Asistencia ($55), Nómina ($60), Operación
($90) y Suite ($115).

**D13:** la lista nueva aplica a contratos nuevos desde que se publique.

**D14:** el sitio no depende de que los planes estén construidos en V2, solo de los precios.

**D15:** el canal de denuncias se anuncia dentro de la Plataforma de RH.

**D16:** la fórmula del cotizador del prototipo es la aprobada:

```
cobrables = max(colaboradores, 50)
por_persona = suma de los precios de los módulos elegidos
mensual = suma, por tramo, de (colaboradores del tramo × por_persona × factor del tramo)
          factores: 1, 0.75, 0.65 y 0.55
anual = mensual × 12 × 0.85
créditos = Talento ? max(150, 2 × colaboradores) : 0
```

### Aprobadas al revisar la spec (VoBo Hernán 2026-12-23)

Salieron como propuestas de esta spec. Hernán las aprobó todas menos una: D26 se cambió a petición suya.

**D17 — Sin compilación.** El sitio sigue siendo HTML, CSS y JS que el navegador lee tal cual, ahora servido
por Vercel con direcciones limpias (`/precios` en vez de `/precios.html`).
Motivo: las calculadoras tienen 302 pruebas y un contrato con su HTML; pasarlas a Next.js es reescribirlas
sin ganar nada. El costo es que el encabezado y el pie se repiten en cada página; lo cubre una prueba que
falla si alguna página los tiene distintos.
Alternativa descartada: Next.js. Da componentes compartidos, pero obliga a migrar las calculadoras.

**D18 — Direcciones.** Cada dirección vieja redirige a la nueva y ninguna deja de abrir:

| Hoy | Queda |
|---|---|
| `/index.html` | `/` |
| `/precios.html`, `/partners.html` | `/precios`, `/partners` |
| `/calculadora-finiquito.html`, `/calculadora-aguinaldo.html` | `/calculadora-finiquito`, `/calculadora-aguinaldo` |
| `/aviso-privacidad.html` | `/aviso-de-privacidad` |
| `/terminos-teams.html` | `/terminos-teams` |
| no existe | `/terminos` y la página 404 |

La app de Teams trae guardada la liga `/terminos-teams.html`: se prueba que la redirección abre.

**D19 — La función de leads no se toca.** Sigue en su proyecto aparte de Vercel (`naas-leads`), con su
dirección, su reloj y sus variables. El formulario conserva sus campos, sus cuatro rangos de colaboradores y
su respaldo por correo.
Motivo: es lo único del sitio que genera dinero; no se mezcla un cambio de imagen con un cambio en la
captura. Consecuencia: en las vistas previas el formulario no envía (la función solo acepta a
`nominaas.com`); se prueba en local, como hoy, y otra vez al publicar.
El issue #18 (publicar la función desde `main`) sigue abierto y aparte.

**D20 — La cotización viaja en el mensaje.** El botón "Solicita una demo" del cotizador llena el campo
Mensaje del formulario con el resumen ("250 colaboradores · Suite · mensual · $X al mes"). No se agrega
ningún campo ni se cambia la función ni la base de Notion.

**D21 — Verificación contra robots.** Se agrega Turnstile de Cloudflare al formulario y su verificación en la
función de leads. Es la única excepción a D19 y va en su propio ticket, con sus pruebas.
Motivo: es el punto 18 de `website-creator`. Hoy solo hay un campo trampa.
Requiere que Hernán cree el widget en Cloudflare y cargue la llave secreta en Vercel. Mientras no exista,
el punto queda en amarillo y no bloquea.

**D22 — Mensaje del inicio.** Primera pantalla:
- Título: "Recursos Humanos y nómina en una sola plataforma".
- Texto: "Expediente, asistencia, nómina, reclutamiento y canal de denuncias para empresas en México. Con IA
  donde ahorra horas y con expertos en nómina cuando los necesitas."
- Botones: "Solicita una demo" y "Ver precios".
Después: logos de clientes, los cinco módulos, la IA y cómo se cobra, asistencia y la reforma de 40 horas,
cifras, testimonios, quiénes somos y el formulario.

**D23 — Contenido vigente.** Se conserva solo lo que Hernán confirme como vigente; lo no confirmado se
quita, no se publica con una marca de pendiente.
- Confirmado el 2026-12-23, con cifras nuevas: "+100 empresas", "+10,000 colaboradores" y "+50,000 recibos
  timbrados".
- Sin confirmar todavía, así que quedan fuera salvo que Hernán diga lo contrario antes de construir el
  inicio: "99.9 % de disponibilidad", los tres testimonios, los seis logos de clientes, la pestaña
  Beneficios (seguros, vales flexibles, adelanto de nómina) y "Asistencia legal con IA".

**D24 — Capturas de V2.** Las imágenes de producto se toman de la app de V2 con datos de demostración, no de
maquetas. Reemplazan a la maqueta dibujada en HTML del inicio actual. Se necesitan unas ocho: tablero,
expediente, asistencia en vivo, nómina, reclutamiento con análisis de CV, organigrama, canal de denuncias y
portal del colaborador.

**D25 — Partners con la lista nueva.** Se conservan los tres niveles (10 %, 15 % y 20 %). Los ejemplos y la
calculadora usan un solo precio: la Suite a $115. Con 5 clientes de 50 colaboradores: $2,875, $4,312 y
$5,750 al mes. El perfil "Distribuidores ASPEL NOI" pasa a "Distribuidores de software de nómina".

**D26 — Sin botón "Iniciar sesión".** El menú no lleva botón de inicio de sesión por ahora, y ninguna
página liga a la app de V1. Hoy las siete páginas lo traen, apuntando a V1.
Motivo: NaaS ya decidió pasar a V2 y no mandar a nadie más a V1 (Hernán, 2026-12-23). El botón vuelve
cuando V2 tenga su dirección definitiva, apuntando solo a V2.
Consecuencia: los clientes que siguen en V1 y entraban desde el sitio necesitan la liga directa; hay que
avisarles antes de publicar.
Alternativa descartada: conservar el botón hacia V1 mientras haya clientes ahí (era la propuesta original).

**D27 — Una página por módulo, en la segunda ola.** Cinco páginas (`/plataforma-rh`, `/nomina`,
`/asistencia`, `/talento`, `/capacitacion`) con lo que hace cada módulo, sus capturas y su precio. En la
primera ola cada módulo es una sección del inicio.
Motivo: son las páginas que encuentra quien busca "reloj checador" o "canal de denuncias", pero no deben
retrasar la publicación de los precios.

### Decisiones técnicas

**T1 — Tokens de la dirección A** en `:root` de `style.css`: página `#FAFAFB`, tinta `#0F1B33`, cuerpo
`#4A5568`, marino `#142441`, naranja `#FF6B35`, naranja para texto sobre claro `#B93F0A`, radios de 10 y
12 px. El botón naranja lleva texto marino `#101E38`: blanco sobre ese naranja no alcanza el contraste AA.
`calculadora.css` y `leads.css` siguen leyendo los tokens de `style.css`. `leads.css` se reescribe, porque
hoy trae colores para fondo oscuro escritos directo.

**T2 — Sin dependencias de terceros en el navegador.** Inter se sirve desde el propio sitio en WOFF2. Los
iconos pasan de la hoja de Boxicons en unpkg a SVG en línea. Quedan fuera Fontshare y unpkg: mejora la
velocidad y permite una política de contenido estricta.

**T3 — El cotizador es un módulo puro.** `js/cotizador.js` exporta la función de D16, sin tocar el DOM, y
`js/ui-cotizador.js` la conecta a la página. Se prueba con `node --test` contra un archivo de casos, que es
el mismo que usará el paquete de precios de V2 para que el sitio y el sistema nunca den montos distintos.

**T4 — El cotizador, en detalle.**
- Deslizador de 10 a 2,000 colaboradores, con campo numérico al lado. Arriba de 2,000: "Hablemos".
- Módulos como interruptores; la Plataforma de RH está fija. Capacitación se ve, marcada "próximamente", y
  no suma.
- Planes armados como atajos que prenden sus módulos.
- Mensual o anual.
- Resultado: total al mes, precio efectivo por colaborador, desglose por tramo, créditos de IA incluidos y
  la nota del mínimo cuando aplica. Todo dice "+ IVA".
- Accesible con teclado y con lector de pantalla, como el cotizador actual.

**T5 — `vercel.json`** con direcciones limpias, las redirecciones de D18, encabezados de seguridad (política
de contenido, HSTS, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`) y caché larga para fuentes
e imágenes.

**T6 — `.vercelignore` va a `main` antes de conectar el proyecto.** Excluye `docs/`, `tests/`, `leads/`,
`NaaS Info/`, los `.md` de la raíz, `package.json`, `_config.yml`, `CNAME`, `NAASV2/`, `Propuestas/` y
`.claude/`. Sin él, Vercel publicaría los precios internos y los prompts de Moni en una dirección pública.

**T7 — Piezas de `website-creator`:** banner de cookies (con `data-ga4-id=""`), página 404, sitemap y
robots generados, imagen al compartir de 1200×630, favicon e icono de iPhone, contacto oculto a los
recolectores de correos y las marcas `data-cta`. Del formulario de la skill solo se toma Turnstile (D21); el
receptor sigue siendo el de NaaS.

**T8 — Páginas legales con `legal-mx`.** Aviso de privacidad con sección de cookies, correo ARCO y el doble
papel de NaaS (issue #27), y términos de uso del sitio. Se usan el RFC y el domicilio que ya publica el
sitio. Son borradores para abogado: mientras tengan marcas de pendiente, el punto queda en rojo y no se
publica.

**T9 — Pruebas de publicación reescritas.** `tests/publicacion.test.js` deja de revisar `_config.yml` y
revisa `.vercelignore`, `vercel.json`, las páginas con sus nombres nuevos, el contrato del formulario y que
el encabezado y el pie sean iguales en todas las páginas. Las 302 pruebas actuales siguen pasando.

**T10 — Se corrige de paso** la versión desalineada de `calculos-laborales.js` en `js/ui-calculadoras.js`
(`?v=20260930c` contra `?v=20261025` del resto), que hace que el navegador cargue el módulo dos veces.

## Testing

- **Cotizador:** pruebas puras con el archivo de casos (10, 30, 50, 100, 150, 151, 250, 500, 501, 1,000,
  1,500, 1,501 y 2,000 colaboradores; cada plan armado; mensual y anual; con y sin Talento).
- **Calculadoras, leads y reloj:** las pruebas que ya existen, sin cambios en su lógica.
- **Publicación:** las pruebas reescritas de T9.
- **Los 20 puntos:** `verificar-sitio` contra la carpeta mientras se construye y contra la vista previa de
  Vercel al cerrar, más las revisiones a mano de la skill con el navegador (banner, formulario, 375 px,
  CTA y textos legales).
- **Recorrido completo en la vista previa:** cada página, el cotizador en teléfono y en escritorio, cada
  redirección de D18 y la liga de Teams.
- **Formulario:** envío real en local y otro al publicar, con un lead marcado como prueba que Hernán
  descarta.

## Producción

- **Orden de publicación:**
  1. `.vercelignore` a `main` (no cambia nada en GitHub Pages).
  2. Hernán conecta el repo a un proyecto nuevo de Vercel. Desde ahí cada rama tiene vista previa.
  3. Se construye y se revisa todo en la vista previa.
  4. Hernán fusiona a `main` y cambia el DNS a Vercel, conservando los registros de correo (MX de Outlook,
     SPF, DKIM y DMARC).
  5. Con el dominio ya en Vercel se quitan `CNAME` y `_config.yml` y se apaga GitHub Pages.
- **Vuelta atrás:** mientras GitHub Pages siga encendido, regresar es volver a apuntar el DNS.
- **Secretos:** el sitio no usa ninguno. La llave de Turnstile vive en el proyecto `naas-leads`.
- **Privacidad:** nada se manda a Google antes de aceptar cookies, y con el ID vacío, nunca.
- **`www`:** hoy `https://www.nominaas.com` falla por certificado. En Vercel redirige a la raíz.
- **El mismo día que se publican los precios** se actualizan `NaaS Info/precios.yaml` (la fuente de las
  propuestas comerciales), la página "Pricing NaaS" de Notion y el brief de identidad visual, que hoy pide
  Clash Display y Satoshi.
- **`docs/HANDOFF.md`** se reescribe: hoy describe GitHub Pages y versiones que ya no existen.

## Fuera de alcance

- Cambios en la captura de leads, su secuencia o Moni, salvo Turnstile (D21).
- Publicar la función de leads desde `main` (issue #18) y su alerta de fallos (issue #17).
- Blog, casos de éxito y versión en inglés.
- Contratar o pagar desde el sitio.
- Calculadoras nuevas.
- Activar Google Analytics (D7).

## Plan de olas

Las olas son orden de construcción, no recortes.

| Ola | Entrega |
|---|---|
| 0 | `.vercelignore` en `main` y proyecto de Vercel conectado. |
| 1 | Sistema visual, encabezado y pie, inicio, precios con cotizador, partners, calculadoras y legales con piel nueva, piezas de `website-creator`, `vercel.json` y pruebas. Se publica al terminar. |
| 2 | Las cinco páginas de módulo (D27) y Turnstile si para entonces existe el widget (D21). |

## Criterios de aceptación

1. El inicio dice en su primera pantalla que NaaS es Recursos Humanos y nómina, y muestra capturas reales.
2. En precios, 250 colaboradores con la Suite dan el mismo monto que el prototipo aprobado.
3. Con 30 colaboradores el cotizador cobra 50 y lo dice.
4. Con 800 colaboradores el desglose muestra tres tramos y sus descuentos.
5. Elegir "Operación" prende Plataforma de RH, Nómina y Asistencia y marca $90 por colaborador.
6. Con Talento prendido y 250 colaboradores se muestran 500 créditos; con 40, 150.
7. "Solicita una demo" desde el cotizador lleva al formulario con la cotización escrita en el mensaje.
8. Ninguna página menciona a Aspel NOI ni a Buk.
9. Partners muestra $2,875, $4,312 y $5,750 al mes para 5 clientes de 50 colaboradores, y su calculadora
   da los mismos números.
10. Las dos calculadoras dan los mismos resultados que antes; `npm test` pasa completo.
11. Cada dirección vieja de D18 abre la página nueva, incluida la liga de Teams.
12. `/docs/HANDOFF.md`, `/NaaS%20Info/precios.yaml`, `/leads/api/lead.js` y `/CLAUDE.md` responden 404 en
    la vista previa.
13. Antes de aceptar cookies no hay ninguna petición a Google.
14. Una dirección que no existe muestra la 404 del sitio, con liga al inicio.
15. `verificar-sitio` contra la vista previa no deja ningún punto en rojo.
16. Un lead enviado desde el sitio publicado aparece en Leads web con su Página y su mensaje.
17. Ninguna página tiene botón "Iniciar sesión" ni liga a la app de V1.

## Preguntas abiertas

- Contenido por confirmar (D23): la disponibilidad de 99.9 %, los testimonios, los logos, la pestaña
  Beneficios y "Asistencia legal con IA". Las tres cifras ya están confirmadas.
- Datos que solo tiene Hernán: el ID de Google Analytics (D7), el widget de Turnstile (D21) y el visto bueno
  de un abogado a los textos legales (T8).
- Fecha de publicación de los precios, que es la fecha desde la que aplican a contratos nuevos (D13).

## Tickets

Issues de GitHub, con la etiqueta `ready-for-agent`. La spec es el #31.

| Ticket | Issue | Bloqueado por |
|---|---|---|
| 01 `.vercelignore` en `main` y Vercel conectado | #32 | nada |
| 02 Sistema visual, encabezado y pie | #33 | nada |
| 03 Cotizador como módulo puro | #34 | nada |
| 04 `vercel.json`, redirecciones y 404 | #35 | #33 |
| 05 Página de precios con cotizador | #36 | #33, #34 |
| 06 Capturas reales del producto | #37 | nada |
| 07 Inicio nuevo | #38 | #33, #37 |
| 08 Partners con la lista nueva | #39 | #33 |
| 09 Calculadoras con piel nueva | #40 | #33 |
| 10 Aviso de privacidad y términos | #41 | #33 |
| 11 Cookies, sitemap, robots, imagen y favicon | #42 | #33, #35 |
| 12 Cierre de la ola 1 | #43 | #32 a #42 |
| 13 Segunda ola: páginas de módulo y Turnstile | #44 | #38, #43 |

El repo es público: los issues no llevan precios ni datos internos, remiten a las decisiones de esta spec.
