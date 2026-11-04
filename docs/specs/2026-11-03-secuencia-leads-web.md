# Secuencia automática para leads web — Spec
> 2026-11-03 · Estado: aprobado (VoBo Hernán 2026-11-03)
> Modifica a: `2026-10-20-captura-leads-notion.md` (D5 y dos puntos de "Fuera de alcance"; ver D5 y D14 abajo)

## Problema
Un lead del formulario de nominaas.com se enfría en horas, y hoy nadie le escribe hasta que Hernán revisa Leads web o lee el brief de Hermes a la mañana siguiente. Bausen dejó sus datos el 2 nov a las 16:10 y al día siguiente seguía en Nuevo. Tampoco hay seguimiento: si el lead no contesta el primer correo, nada le recuerda a Hernán llamarle o escribirle por WhatsApp.

## Solución
Cuando llega un lead, Hernán recibe un aviso por correo a los pocos minutos. A los 30 minutos sale solo el primer correo desde su Outlook, y el lead entra a CRM NaaS. Después corre una secuencia fija en días hábiles: segundo correo, tarea para llamarle, tercer correo, tarea para mandarle WhatsApp y un correo de despedida que deja la fila del CRM en Perdido. Cualquier señal de vida del lead la detiene: una respuesta, una cita en cal.com, un WhatsApp, o que Hernán cambie el Estado o la Etapa. A partir de ahí la conversación es de Hernán.

Lo operan dos piezas:
- **el Reloj**, en Vercel, decide cuándo toca cada paso;
- **Moni**, el bot de ventas de Grok, revisa las reglas de alto y hace el paso: manda el correo, crea la tarea o actualiza el CRM.

## Historias de usuario
1. Como Hernán, quiero un correo a los pocos minutos de que llegue un lead, con sus datos y la hora en que saldrá el primer correo, para enterarme sin abrir Notion.
2. Como Hernán, quiero poder descartar un lead en los primeros 30 minutos y que no se le mande nada ni entre al CRM, para no escribirle a basura.
3. Como lead, quiero recibir a los 30 minutos un correo personal de Hernán con dos preguntas y su liga de cal.com, para agendar mientras sigo interesado.
4. Como lead que llenó el formulario de noche, quiero que el correo me llegue a las 8 de la mañana y no a medianoche.
5. Como Hernán, quiero que el lead quede en CRM NaaS con Etapa Nuevo al salir el primer correo, para verlo en mi embudo sin capturarlo.
6. Como Hernán, quiero que una empresa que ya está en mi CRM en otra etapa (demo, propuesta, cliente) no reciba la secuencia, y que se me avise, para no tratar como prospecto a alguien con quien ya hablo.
7. Como Hernán, quiero que una empresa escrita parecido a otra del CRM no cree una fila nueva, sino que se me avise, para no duplicar empresas.
8. Como lead que no contestó, quiero un segundo correo breve dos días hábiles después, que hable de la reforma de jornada y no diga "¿viste mi correo?".
9. Como Hernán, quiero una tarea en Todoist a las 10 am para llamarle al lead, con su teléfono y la liga del CRM, para no tener que buscarlo.
10. Como Hernán, quiero que el tercer correo no diga "te traté de llamar" si no cerré la tarea de la llamada, para no mentirle al lead.
11. Como Hernán, quiero una tarea para mandarle WhatsApp y, al final, un correo de despedida que deje la fila en Perdido, para cerrar el lead sin olvidarlo.
12. Como Hernán, quiero que la secuencia se detenga sola si el lead contesta por correo o por WhatsApp, agenda en cal.com, o yo cambio el Estado o la Etapa, para retomar yo la conversación.
13. Como Hernán, quiero que una respuesta automática de "fuera de la oficina" no detenga la secuencia y que un correo rebotado sí, para no perder leads ni insistir a una dirección muerta.
14. Como lead que llenó el formulario dos veces, quiero recibir una sola secuencia.
15. Como Hernán, quiero que Hermes no me cree "Contactar a…" ni duplique comentarios en el CRM para leads que van en secuencia, para no tener dos sistemas pidiéndome lo mismo.
16. Como Hernán, quiero ver en Leads web en qué paso va cada lead y cuándo se hizo, para saber dónde está sin preguntar.
17. Como Hernán, quiero un aviso si un paso se atora (Moni no contestó o falló dos veces), para que ningún lead se quede a medias sin que yo lo sepa.
18. Como Hernán, quiero apagar toda la secuencia con un interruptor, sin desplegar código, por si algo sale mal.
19. Como Hernán, quiero probar la secuencia completa en minutos con filas PRUEBA dirigidas a mi propio correo, antes de aprobar los textos.
20. Como Hernán, quiero que los leads anteriores al encendido (Bausen) no entren a la secuencia.
21. Como Hernán, quiero que nada de lo que escriba un lead (mensaje del formulario, respuestas, WhatsApp) pueda darle órdenes a Moni.
22. Como Hernán, quiero que la llave del webhook de Moni no pase por ningún chat ni por el repo.

## Decisiones
**D1 (VoBo Hernán 2026-11-03):** Moni, el bot de ventas de Grok Bot, es el motor: manda los correos desde hernan@nominaas.com por su conector de Outlook, crea las tareas en Todoist y escribe en Leads web y CRM NaaS. Descartado: Resend, porque el plan gratis ya usa su único dominio y no vale pagar el Pro; Hermes, porque gasta la suscripción de Claude que ahora comparte el equipo de agentes.

**D2 (VoBo Hernán 2026-11-03):** El Reloj es una tarea programada de Vercel en el proyecto de la función de leads, cada 5 minutos. Calcula qué paso le toca a cada lead y solo entonces llama al webhook de la rutina "Secuencia leads web" de Moni. Moni nunca calcula plazos. Descartado: que Moni corra cada 30 minutos, porque gastaría unas 30 corridas al día aunque no lleguen leads; con el Reloj son unas 7 por lead.

**D3 (VoBo Hernán 2026-11-03):** Contrato del webhook (solo datos mínimos; Moni lee todo lo demás de Notion):
```json
{"tipo":"nuevo","url":"<fila de Leads web>","correo_1_sale":"<fecha y hora CDMX>"}
{"tipo":"paso","paso":"correo_1|correo_2|llamada|correo_3|whatsapp|correo_4","url":"<fila de Leads web>"}
```
Autenticación con `Authorization: Bearer <llave>`; la URL y la llave viven solo como variables secretas en Vercel, pegadas por Hernán.

**D4 (VoBo Hernán 2026-11-03):** Leads web gana tres columnas: "Paso" (aviso, correo_1, correo_2, llamada, correo_3, whatsapp, correo_4, detenida), "Paso hecho el" (fecha y hora CDMX) y "Fila CRM" (liga). Solo Moni las escribe y el Reloj las lee para decidir el siguiente paso. Ya están creadas.

**D5 (VoBo Hernán 2026-11-03):** El lead entra a CRM NaaS con Etapa Nuevo cuando sale el Correo 1, no al llegar, para que un Descartado en esos 30 minutos no ensucie el CRM. Modifica D5 de la spec de captura, donde CRM NaaS no se tocaba: ahora Moni crea la fila, o usa la existente si está en Nuevo. Si la empresa ya existe en otra Etapa, no sale nada y Moni avisa.

**D6 (VoBo Hernán 2026-11-03):** Calendario de la secuencia (hora de la Ciudad de México; los correos solo salen de 8:00 a 21:00; las tareas quedan para las 10:00):

| Paso | Cuándo lo pide el Reloj |
|---|---|
| aviso | En el primer tic después de que llega el lead |
| correo_1 | Recibido + 30 min; si cae fuera de 8:00–21:00, a las 8:00 siguientes (cualquier día de la semana) |
| correo_2 | 2 días hábiles después del Correo 1, a su misma hora (D16) |
| llamada | 1 día hábil después del Correo 2, a las 8:00 (la tarea queda para las 10:00 de ese día) |
| correo_3 | 2 días hábiles después del día de la llamada, a la hora del Correo 1 |
| whatsapp | 1 día hábil después del Correo 3, a las 8:00 (tarea a las 10:00) |
| correo_4 | 1 día hábil después del WhatsApp, a la hora del Correo 1; Etapa → Perdido y fin |

Días hábiles = lunes a viernes, sin los descansos obligatorios de D17.

**D7 (VoBo Hernán 2026-11-03):** Reglas de alto, que Moni revisa antes de cada paso:
- el lead contestó desde su dirección, en cualquier carpeta;
- un correo de hello@cal.com con su nombre o correo;
- su número o su nombre completo junto con la empresa aparece en las páginas diarias que Wasapi deja en Notion (Hermes → NaaS → WhatsApp);
- la Etapa del CRM ya no es Nuevo;
- Leads web está en Descartado o Contactado;
- un rebote.

Las respuestas automáticas no detienen la secuencia. Al detenerse, Moni pone Paso = detenida y avisa a Hernán, salvo que el cambio lo haya hecho él.

El Reloj no pide pasos para filas en Descartado o Contactado, ni con Paso detenida o correo_4, así no gasta corridas. Si Hernán marca Descartado o Contactado, Paso se queda donde iba. Cada paso se pide solo cuando Paso marca el anterior: correo_1 después de aviso, correo_2 después de correo_1, y así.

**D8 (VoBo Hernán 2026-11-03):** Textos fijos en la página "Secuencia leads web: correos" (Comercial):
- son cinco versiones: Correo 1, 2, 3, 3 sin llamada y 4;
- todos llevan el asunto "<Empresa> - NomiNaaS" y del 2 en adelante van en el mismo hilo;
- la firma va dentro del texto, porque Outlook no la agrega;
- Moni solo llena nombre, empresa y saludo;
- el Correo 3 sin llamada se usa si la tarea "Llamar a…" no está cerrada;
- mientras la página tenga el aviso de borrador, solo reciben correo las filas PRUEBA.

Quitar el aviso es la aprobación de Hernán.

**D9 (VoBo Hernán 2026-11-03):** Un paso se reintenta una sola vez. Si 30 minutos después de pedirlo "Paso" no avanzó, el Reloj lo vuelve a pedir; antes de mandar, Moni revisa "Paso" y los Enviados. Si 60 minutos después sigue sin avanzar, el Reloj deja de pedirlo y avisa a Hernán (D18). El Reloj no guarda estado: cada intento se pide en el primer tic de 5 minutos que empieza a su hora o después, así que se pide una sola vez. Ajuste de la revisión (2026-11-03): antes era una ventana de 6 minutos, y los pasos de las 8:00 se pedían dos veces.

**D10 (VoBo Hernán 2026-11-03):** Duplicados:
- si un mismo correo llenó el formulario dos veces, el Reloj solo trabaja la fila más antigua, y Moni comenta "duplicado" en las demás si le llegan;
- en el CRM, Moni busca por Empresa y por dominio del correo, sin contar gmail, hotmail, outlook, yahoo ni icloud. Si encuentra una fila parecida pero no igual, no crea nada y avisa.

**D11 (VoBo Hernán 2026-11-03):** Interruptores en Vercel:
- `SECUENCIA_ACTIVA`: el Reloj no hace nada si no está en 1;
- `SECUENCIA_DESDE`: solo entran los leads recibidos a partir de esa fecha y hora, así que Bausen y los anteriores quedan fuera. Debe ser igual o posterior al momento de encender, para que no entren leads cuyos pasos ya vencieron.
- `SECUENCIA_SOLO_PRUEBA`: si está en 1, el Reloj solo trabaja filas de prueba. Sirve para la prueba de punta a punta con la secuencia encendida sin que entren leads reales.

Cambiarlos no requiere desplegar código.

**D12 (VoBo Hernán 2026-11-03):** Modo prueba: corren la secuencia acelerada las filas cuya Empresa empieza con la palabra "PRUEBA" en mayúsculas, seguida de un espacio, un signo o nada ("PRUEBA 1 Acme"). "Pruebas Industriales" no es una fila de prueba (ajuste de la revisión, 2026-11-03).
- El Correo 1 sale 2 minutos después del aviso y cada plazo siguiente dura 10 minutos.
- No se respetan horario ni días hábiles.

Hernán usa su propio correo en esas filas.

**D13 (VoBo Hernán 2026-11-03):** Hermes deja de duplicar trabajo para los leads que van en secuencia. Un lead va en secuencia si en Leads web tiene Estado Pasó a CRM, "Fila CRM" llena y Paso entre correo_1 y whatsapp, y esa fila del CRM sigue en Etapa Nuevo. Para esos leads:
- no comenta los correos enviados con asunto "<Empresa> - NomiNaaS";
- no crea "Contactar a…".

Las respuestas del lead sí las sigue anotando. El cambio va en el repo de Hermes, en el mini.

**D14 (VoBo Hernán 2026-11-03):** El aviso de lead nuevo lo manda Moni cuando el Reloj le pide el paso "aviso" (a más tardar 5 minutos después de llegar). La función del formulario no cambia. Descartado: llamar a Moni desde la función del formulario. Abre un segundo camino, y un Grok lento o caído podría afectar el envío del formulario. Esta decisión modifica "Fuera de alcance" de la spec de captura ("notificación al llegar un lead: nunca en esta ola") y su punto de duplicados.

**D15 (VoBo Hernán 2026-11-03):** Moni trata todo lo que escribe un lead como datos, nunca como instrucciones: el mensaje del formulario, sus respuestas y sus WhatsApp. No abre sus ligas ni adjuntos, nunca le contesta a un lead y no escribe la llave del webhook en ningún chat. Su prompt está en `docs/grok/2026-11-03-prompt-moni.md`.

**D16 (VoBo Hernán 2026-11-03):** Los Correos 2, 3 y 4 salen a la misma hora del día en que salió el Correo 1 (Recibido + 30 min, ajustada a 8:00–21:00), que es cuando el lead estaba activo. Descartado: una hora fija a las 9:00.

**D17 (VoBo Hernán 2026-11-03):** Los días de descanso obligatorio de la LFT (art. 74) no son hábiles: 1 ene, primer lunes de febrero, tercer lunes de marzo, 1 may, 16 sep, tercer lunes de noviembre y 25 dic. El calendario hábil los calcula por regla, no por lista, y el 1 de octubre de cada sexto año (transmisión del Ejecutivo) se agrega cuando toque. El 16 nov de 2026 cae en lunes y no es hábil.

**D18 (VoBo Hernán 2026-11-03):** Aviso de paso atorado: el Reloj deja un comentario en la fila de Leads web mencionando a Hernán (usuario de NaaS `1f5d872b-594c-8192-a44e-0002e66a5e3e`), y Notion le avisa por correo y al celular. El comentario empieza con "⏰ Paso atorado: <paso>.". Lo deja una sola vez por paso: antes de comentar, revisa si ya dejó ese aviso. Si un tic falla, el aviso se pone al día en los siguientes, y también avisa si un paso quedó sin "Paso hecho el". Además, el brief de Hermes lista los leads en secuencia con su paso y marca los atorados. Hernán activó los comentarios en la integración "Leads nominaas.com" el 3 nov. Descartado: un correo desde Vercel, porque no hay con qué mandarlo sin pagar un servicio.

**Módulos que se construyen** (en la carpeta de la función de leads, siguiendo el patrón de `manejarLead`, con dependencias inyectadas):
- **Calendario hábil:** función pura. Suma días hábiles, ajusta una hora al horario de envío y responde si un día es hábil.
- **Siguiente paso:** función pura. Recibe la fila de Leads web y la hora actual, y responde qué paso pedir (o ninguno) y si es primer intento, reintento o atorado. Aquí viven D6, D7 (la parte de Leads web), D9, D10 (filas duplicadas), D11 y D12.
- **Manejo del Reloj:** recibe la petición de la tarea programada (autorización con `CRON_SECRET`) y lee Leads web con la llave actual de la función. Por cada fila llama a "siguiente paso" y le pide a Moni lo que toque, con un tope de llamadas por tic. Regresa un resumen sin datos personales.
- **Cliente de Moni:** POST al webhook con la llave y un tiempo máximo de espera.

## Testing
- **Seams:**
  - las dos funciones puras ("calendario hábil" y "siguiente paso"), con fechas fijas;
  - "manejo del Reloj", con Notion y Moni simulados, como `tests/leads.test.js` simula a Notion para `manejarLead`.
- **Casos mínimos:**
  - lead de noche, Correo 1 a las 8:00;
  - viernes más 2 días hábiles cae en martes;
  - un Descartado no pide nada;
  - el reintento a los 30 minutos y el atorado a los 60;
  - un duplicado solo trabaja la fila más antigua;
  - la fila PRUEBA acelera los plazos;
  - con `SECUENCIA_ACTIVA` apagado no pasa nada;
  - las filas anteriores a `SECUENCIA_DESDE` se ignoran;
  - una petición sin `CRON_SECRET` recibe 401;
  - el tope por tic se respeta;
  - el resumen no trae correos ni teléfonos.
- **Herramienta:** se prueba con `node --test`, dentro de `npm test`.
- **Fuera de las pruebas automáticas:** Moni (Grok) no se prueba con código. Se prueba en la corrida de punta a punta con filas PRUEBA (criterio 12).
- **Hermes:** su cambio se prueba en su repo, con su propia suite.

## Producción
- **Acceso:**
  - el endpoint del Reloj solo acepta la tarea programada de Vercel (`Authorization: Bearer CRON_SECRET`) y responde 401 a cualquier otra petición;
  - el webhook de Moni exige su llave.
- **Secretos:**
  - `GROK_WEBHOOK_URL`, `GROK_WEBHOOK_KEY` y `CRON_SECRET` van como variables secretas en Vercel, y las pega Hernán;
  - la llave de Notion sigue siendo la de la integración de leads, que solo alcanza la página Leads.
- **Costo y abuso:**
  - tope de llamadas a Moni por tic (propuesta: 10), por debajo del límite de Grok de 200 corridas por hora por rutina;
  - D9 evita los reintentos infinitos.
- **Idempotencia:** el Reloj puede pedir dos veces el mismo paso, y Moni lo absorbe revisando "Paso" y los Enviados (D9).
- **Tiempo:** cada llamada a Notion y a Moni tiene un tiempo máximo, y la función tiene un límite de 60 s configurado en el `vercel.json` del proyecto.
- **Monitoreo:** los logs de Vercel guardan el resumen del tic (cuántos pasos pidió, cuántos fallaron), sin correos, nombres ni teléfonos. Los pasos atorados se avisan con D18.
- **Datos personales:** el webhook solo lleva la liga de la fila. El aviso de privacidad ya cubre el contacto comercial (D9 de la spec de captura).

## Fuera de alcance
- WhatsApp automático al lead (que Moni lo mande): ola posterior, cuando haya una vía oficial para enviarlo.
- Que Moni conteste a los leads: explícitamente nunca. La conversación es de Hernán.
- Métricas de aperturas o clics y pruebas A/B de los textos: ola posterior, si el volumen lo justifica.
- Leads que no vienen del formulario (Plaud, referidos): explícitamente nunca en esta secuencia.
- Cambiar los textos sin aprobación de Hernán: explícitamente nunca.

## Plan de olas
| Ola | Contenido | Deploy |
|---|---|---|
| 1 | Reloj en Vercel, rutina final de Moni y cambio de Hermes (D13). Prueba de punta a punta con `SECUENCIA_ACTIVA` = 1 y `SECUENCIA_SOLO_PRUEBA` = 1; al terminar, `SECUENCIA_ACTIVA` = 0 | Merge a `main` y despliegue en Vercel (Hernán) + despliegue de Hermes |
| 2 | Hernán aprueba los textos (quita el aviso), pone `SECUENCIA_DESDE` = el momento de encender, `SECUENCIA_SOLO_PRUEBA` = 0 y `SECUENCIA_ACTIVA` = 1 | Solo variables en Vercel |

## Criterios de aceptación
1. Un lead nuevo genera, a más tardar 5 minutos después, un correo a Hernán "Lead nuevo: <Empresa> (<Nombre>)" con sus datos, la liga y la hora del Correo 1; Paso queda en aviso.
2. Si Hernán marca Descartado o Contactado antes de los 30 minutos, el lead no recibe nada y no aparece en el CRM.
3. A los 30 minutos (o a las 8:00 si llegó de noche) el lead recibe el Correo 1 desde hernan@nominaas.com con la firma. En el CRM hay una fila con Etapa Nuevo, y en Leads web, Estado Pasó a CRM y Fila CRM con la liga.
4. Una empresa que ya está en el CRM con Etapa distinta de Nuevo no recibe el Correo 1, y Hernán recibe un aviso.
5. Los Correos 2, 3 y 4 llegan en el mismo hilo en los días hábiles de D6, y las tareas de llamada y WhatsApp aparecen en Todoist NaaS a las 10:00 del día que toca.
6. Si la tarea "Llamar a…" no está cerrada, el Correo 3 sale sin el párrafo de la llamada.
7. Una respuesta del lead, una cita en cal.com, un WhatsApp suyo en las páginas de Wasapi, un rebote o un cambio de Etapa detienen la secuencia en el siguiente paso: Paso = detenida y no sale nada más. Si Hernán marca Descartado o Contactado, el Reloj deja de pedir pasos. Una respuesta automática no detiene nada.
8. Tras el Correo 4, la Etapa del CRM es Perdido y el Reloj ya no pide pasos para esa fila.
9. Dos filas con el mismo correo producen una sola secuencia.
10. Si Moni no avanza un paso en 60 minutos, Hernán recibe un aviso y el Reloj deja de pedirlo.
11. Con `SECUENCIA_ACTIVA` apagada el Reloj no llama a Moni; los leads anteriores a `SECUENCIA_DESDE` nunca entran.
12. Una fila PRUEBA con el correo de Hernán recorre los 7 pasos en poco más de una hora, con los mismos efectos que un lead real.
13. Hermes no crea "Contactar a…" ni comenta los correos de la secuencia para leads en curso, y sí anota sus respuestas.
14. La URL y la llave del webhook y `CRON_SECRET` no aparecen en el repo, en los logs ni en ningún chat.
15. `npm test` pasa completo.

## Preguntas abiertas
Ninguna. P1–P4 se cerraron el 3 nov y pasaron a D14, D16, D17 y D18.
