# Checklist de pruebas — rediseño de nominaas.com (ola 1)
> Para Hernán, 2026-12-23. Cubre la ola 1 del rediseño: sistema visual, inicio, precios con cotizador, partners, calculadoras y legales con piel nueva, banner de cookies, 404 y mudanza a Vercel (spec `docs/specs/2026-12-22-rediseno-v2-y-precios.md`).
> Se corre dos veces: primero en la **vista previa de Vercel** de la rama `feature/rediseno-v2` (secciones 1 a 10) y, después de publicar, en **https://nominaas.com** (sección 11).
> En la vista previa **el formulario no envía**: la función de leads solo acepta a `nominaas.com` (decisión D19). Verás el error de envío; es lo esperado. El envío real se prueba en la sección 11.
> Legales: el aviso de privacidad lleva el **texto que ya estaba publicado**, con la piel nueva; los términos de uso son nuevos (sección 8).
> Usa una ventana normal para el recorrido y una **ventana de incógnito** para todo lo de cookies (así empiezas sin elección guardada).
> Para retomar con Claude: `claude --continue`

## 0. Preparación
- [ ] Abre la vista previa en la computadora y en tu teléfono. El recorrido completo toma unos 40 minutos.
- [ ] Si todavía no hay vista previa, puedes verlo en tu Mac: en la carpeta `.worktrees/rediseno-v2` corre `npm run servir` y abre `http://localhost:4173`.
- [ ] Ten a la mano la página "Pricing NaaS" de Notion para comparar los precios.

## 1. Encabezado, pie y menú (en cualquier página)
- [ ] Mira el encabezado → logo, Plataforma, Precios, Partners, Nosotros y el botón naranja "Solicita una demo". **No hay botón "Iniciar sesión"** (decisión D26).
- [ ] Pulsa "Precios" → abre `/precios` (la dirección no termina en `.html`) y "Precios" queda marcado en el menú.
- [ ] En el teléfono, pulsa el botón de menú → se despliegan las cuatro ligas; cada renglón completo responde al toque. Toca fuera del menú → se cierra.
- [ ] Baja al pie → columnas Producto, Herramientas, Empresa y Contacto; el correo aparece como liga y abre tu programa de correo.
- [ ] En el pie, pulsa "Términos de uso" → abre `/terminos`.

## 2. Inicio
- [ ] Abre `/` → el título dice "Recursos Humanos y nómina en una sola plataforma", con los botones "Solicita una demo" y "Ver precios" (decisión D22).
- [ ] En la primera pantalla → "+100 empresas", "+10,000 colaboradores" y "+50,000 recibos timbrados" (decisión D23).
- [ ] Recorre la página → cinco módulos (Plataforma de RH, Asistencia, Nómina, Talento y Capacitación con "Próximamente"), la IA, asistencia y jornada, nosotros y el formulario. El canal de denuncias aparece dentro de la Plataforma de RH (decisión D15).
- [ ] Busca lo que ya no debe estar → no hay logos de clientes, testimonios, "99.9 %", pestaña Beneficios, "Asistencia legal con IA" ni el comparativo con otros sistemas (decisiones D6 y D23).
- [ ] Lee el texto de cada sección → dime qué frase cambiarías. En especial la sección de la jornada de 40 horas: no trae fechas ni obligaciones legales a propósito.
- [ ] Pulsa "Solicita una demo" de la primera pantalla → baja al formulario y el cursor queda en "Nombre".

## 3. Precios y cotizador
- [ ] Abre `/precios` → cuatro planes armados (Asistencia, Nómina, Operación, Suite) con su precio por colaborador, iguales a los de Notion (decisión D12).
- [ ] Mira la tarjeta del cotizador al entrar → 200 colaboradores, plan Operación.
- [ ] Elige "Suite" y escribe 250 colaboradores → **$25,875** al mes, más IVA, y 500 créditos de IA (criterios 2 y 6).
- [ ] Escribe 30 → cobra como 50 y lo dice en una nota (decisión D10).
- [ ] Escribe 800 → el desglose muestra tres tramos con sus descuentos (decisión D9).
- [ ] Elige "Operación" → quedan agregados Nómina y Asistencia y el precio de lista dice $90 por colaborador.
- [ ] Con Talento agregado, escribe 40 → 150 créditos (decisión D11).
- [ ] Marca "Pago anual por adelantado" → aparece el descuento de 15 % y el total del año.
- [ ] Escribe 3,500 → la tarjeta dice "Hablemos" en vez de un total.
- [ ] Escribe 99999 y sal del campo → se ajusta a 20,000 y una nota lo dice; la nota sigue ahí hasta que vuelvas a escribir.
- [ ] Mira Capacitación → dice "próximamente" y no se puede agregar (decisión D5).
- [ ] Con una cotización armada, pulsa "Solicita una demo" de la tarjeta → baja al formulario y el campo Mensaje ya trae el resumen de la cotización (decisión D20).
- [ ] En el teléfono, mueve el deslizador y agrega y quita módulos → nada se sale de la pantalla y abajo aparece una barra fija con tu mensualidad, que cambia al instante.
- [ ] En esa barra, pulsa "Ver desglose" → baja a la tarjeta del total y la barra desaparece (ya no hace falta).
- [ ] En el teléfono, baja a "Compara los planes" y desliza la tabla hacia un lado → la columna con el nombre de cada módulo se queda fija.
- [ ] Revisa la tabla de paquetes de créditos y la nota de implementación contra Notion.

## 4. Partners
- [ ] Abre `/partners` → tres niveles (10 %, 15 % y 20 %) con el ejemplo de 5 clientes de 50 colaboradores: **$2,875**, **$4,312** y **$5,750** al mes (decisión D25, criterio 9).
- [ ] En la calculadora, deja 5 clientes de 50 colaboradores → los mismos tres importes.
- [ ] Mueve los controles y cambia de nivel → el importe cambia al instante. Los deslizadores se ven igual que el de precios.
- [ ] Lee "Partner ideal" → no se nombra a ningún otro software de nómina (decisión D6).

## 5. Calculadoras
- [ ] Abre `/calculadora-finiquito`, captura diario 500, antigüedad 15/03/2022, baja 23/12/2026, quincenal → neto **$17,604.12** (bruto $21,061.65, ISR $3,457.53). El cálculo no cambió; solo la piel.
- [ ] Abre `/calculadora-aguinaldo`, captura diario 500, antigüedad 15/03/2022, corte 31/12/2026, 15 días, quincenal → neto **$6,689.32**.
- [ ] Deja un campo vacío y sal de él → aparece el error con su icono.
- [ ] En el teléfono → la barra fija de abajo muestra el neto.

## 6. Cookies (en ventana de incógnito)
- [ ] Abre el inicio → aparece el banner con "Aceptar" y "Rechazar" del mismo tamaño y color, y una liga al aviso de privacidad.
- [ ] Pulsa "Rechazar" y cambia de página → el banner no vuelve a salir.
- [ ] En el pie, pulsa "Cookies" → el banner reaparece y dice tu elección actual.
- [ ] En el teléfono, abre `/precios` sin haber elegido → mientras el banner está en pantalla no aparece la barra de la mensualidad (no se enciman); al elegir, aparece.
- [ ] Nota: Google Analytics está **apagado** hasta que des el ID (decisión D7). Aceptes o rechaces, no se manda nada a Google.

## 7. Direcciones viejas y 404
- [ ] Abre `/precios.html` → te lleva a `/precios`.
- [ ] Abre `/aviso-privacidad.html` → te lleva a `/aviso-de-privacidad`.
- [ ] Abre `/terminos-teams.html` (la liga que usa la app de Teams) → te lleva a `/terminos-teams` (decisión D18).
- [ ] Abre `/una-pagina-que-no-existe` → sale la página "No encontramos esa página" con la liga "Volver al inicio".
- [ ] ⚠️ Seguridad. Abre `/docs/HANDOFF.md`, `/CLAUDE.md`, `/NaaS%20Info/precios.yaml` y `/leads/api/lead.js` → las cuatro deben dar la página 404. **Si alguna muestra contenido, detente y avísame de inmediato** (criterio 12).

## 8. Legales
- [ ] Abre `/aviso-de-privacidad` → mismo texto del aviso que ya estaba publicado, con la piel nueva; ninguna caja de borrador ni marcas entre corchetes.
- [ ] Abre `/terminos` → términos de uso del sitio, sin caja de borrador ni marcas. Léelos una vez: es texto nuevo y se publica sin revisión de abogado por decisión tuya.
- [ ] Abre `/terminos-teams` → mismo texto de siempre, con la piel nueva.
- [ ] Ojo: el banner de cookies liga al aviso, y el aviso vigente **no tiene sección de cookies**. No estorba mientras Google Analytics siga apagado; antes de encenderlo hay que publicar el aviso nuevo.

## 9. Textos que necesito que confirmes
Los escribí o los heredé del prototipo sin poder comprobarlos. Dime cuál cambias.
- [ ] Inicio, sección "Registra la jornada de 40 horas sin trabajo extra" → no trae fechas ni obligaciones legales a propósito. ¿Así, o quieres citar la reforma?
- [ ] Precios, plan Asistencia → "Cumple con el registro electrónico de jornada." Es una afirmación de cumplimiento legal: confirma que la sostienes.
- [ ] Precios, plan Nómina → "Calcula, timbra y dispersa sin hojas de cálculo." Confirma que la dispersión está disponible para quien contrate hoy.
- [ ] Partners, reglas del programa → "Pago mensual: con el ciclo de facturación", "Sin exclusividad territorial: opera en cualquier estado de México", "Comisión permanente", "Sin mínimos" y "Escalamiento libre". Son compromisos del programa: confirma cada uno.
- [ ] Partners, ejemplo de comisión → "antes de IVA". Confirma que la comisión se calcula sobre el importe sin IVA.
- [ ] Formulario, mensaje de éxito → "¡Gracias! Te contactaremos muy pronto" con el botón "Agenda tu demo ahora". No lo toqué (decisión D19).

## 10. Compartir y pestaña
- [ ] Mira la pestaña del navegador → icono con las tres figuras del logo.
- [ ] Pega la liga de la vista previa en WhatsApp (a ti mismo) → puede no mostrar tarjeta: la imagen apunta a `nominaas.com`, que aún sirve el sitio viejo. Se revisa de verdad en la sección 11.

## 11. Después de publicar (en https://nominaas.com)
- [ ] Abre `https://nominaas.com` y `https://www.nominaas.com` → las dos muestran el sitio nuevo con candado.
- [ ] Repite la prueba de seguridad de la sección 7 (las cuatro direcciones internas dan 404).
- [ ] Llena el formulario del inicio con tus datos y el mensaje "PRUEBA – borrar" → sale "¡Gracias!" y la fila aparece en Leads web de Notion con su Página y su mensaje (criterio 16). Bórrala después.
- [ ] Arma una cotización en `/precios`, pulsa "Solicita una demo" y envía → el lead llega con la cotización en el mensaje.
- [ ] Envía el formulario vacío → marca los campos obligatorios y no envía.
- [ ] Pega `https://nominaas.com` en WhatsApp → sale la tarjeta marina con el logo y el título.
- [ ] Manda y recibe un correo de `@nominaas.com` → el correo sigue funcionando tras el cambio de DNS.
- [ ] Abre la app de Teams de NaaS y pulsa su liga de términos → abre `/terminos-teams`.

## Qué NO está construido aún
- **Capturas del producto en el inicio** (decisión D24): el inicio va sin imágenes hasta tener un ambiente de V2 con datos de demostración. El lugar ya está preparado.
- **Páginas por módulo** (`/nomina`, `/asistencia`, etc.): segunda ola (decisión D27).
- **Verificación contra robots (Turnstile)**: segunda ola, cuando exista el widget (decisión D21). Hoy protege el campo trampa.
- **Google Analytics**: preparado y apagado hasta que des el ID (decisión D7).
- **Botón "Iniciar sesión"**: no va por ahora (decisión D26). Los clientes de V1 entran con su liga directa.
- **Aviso de privacidad nuevo** (cookies, proveedores, responsable y encargado): quedó como borrador en `docs/legal/`; se publicó el aviso vigente. Va antes de encender Google Analytics.
- **Envío del formulario en la vista previa**: no funciona a propósito (decisión D19).
