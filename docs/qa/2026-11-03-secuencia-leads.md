# Checklist de pruebas: secuencia automática de leads web
> Para Hernán, preparada el 3 nov 2026. Cubre los tickets #21 a #24; la prueba en sí es el ticket #25.
> Se corre en PRODUCCIÓN (nominaas.com, Vercel `naas-leads`, Notion NaaS, tu Outlook), con `SECUENCIA_SOLO_PRUEBA` = 1, así que solo se mueven las filas de prueba.
> Una fila es de prueba si su Empresa empieza con la palabra **PRUEBA** en mayúsculas ("PRUEBA 1 Acme"). En modo prueba, la secuencia completa tarda poco más de una hora y no respeta horario ni días hábiles.
> Ten abiertos Leads web y CRM NaaS en Notion, tu Outlook y Todoist (proyecto NaaS).
> Para retomar con Claude: `claude --continue`

## 0. Preparación (una sola vez)
- [ ] Crea a Moni con el prompt `docs/grok/2026-11-03-prompt-moni.md` y conéctale Notion NaaS, tu Notion personal, Outlook y Todoist → Moni contesta que tiene acceso a todo.
- [ ] Pídele a Moni que cree la rutina "Secuencia leads web" con webhook, y a Lumi que borre su rutina de prueba → la URL y la llave las ves en la configuración de la rutina, nunca en el chat.
- [ ] Genera la llave del Reloj con `! openssl rand -hex 32 | pbcopy`. En Vercel → `naas-leads` → Settings → Environment Variables (solo Production) pega:
  - `CRON_SECRET`: lo que copiaste. Márcala Sensitive.
  - `GROK_WEBHOOK_URL` y `GROK_WEBHOOK_KEY`: las de la rutina de Moni. Marca la llave Sensitive.
- [ ] Dile a Claude "va con el deploy". Claude hace tres cosas:
  1. Te da el comando del merge a `main` del sitio.
  2. Despliega `naas-leads` a producción.
  3. Pone `SECUENCIA_ACTIVA` = 1, `SECUENCIA_SOLO_PRUEBA` = 1 y `SECUENCIA_DESDE` = la hora de ese momento.

  → En Vercel → Cron Jobs aparece `/api/reloj` cada 5 minutos.
- [ ] Despliega Hermes (comando abajo) → el contenedor arranca y Claude revisa los logs.

## 1. Aviso y Correo 1
- [ ] Llena el formulario de nominaas.com con Empresa `PRUEBA 1 Acme`, tu correo `hernan+prueba1@nominaas.com` y tu WhatsApp → aparece la fila en Leads web.
- [ ] En menos de 5 minutos te llega "Lead nuevo: PRUEBA 1 Acme (…)" con la liga y la hora del Correo 1; en la fila, Paso = aviso.
- [ ] Unos 2 minutos después de que Paso pasa a aviso, te llega el Correo 1 con asunto "PRUEBA 1 Acme - NomiNaaS" y tu firma → en Leads web: Paso = correo_1, Estado = Pasó a CRM y Fila CRM con liga. En CRM NaaS hay una fila nueva en Etapa Nuevo con su comentario.

## 2. La secuencia completa (cada paso unos 10 minutos después del anterior)
- [ ] Correo 2 en el mismo hilo (RE:) → Paso = correo_2.
- [ ] Tarea "Llamar a … (PRUEBA 1 Acme) · lead web" en Todoist NaaS → Paso = llamada. **Ciérrala.**
- [ ] Correo 3 **con** el párrafo de la llamada (porque cerraste la tarea) → Paso = correo_3.
- [ ] Tarea "Mandar WhatsApp a …" → Paso = whatsapp.
- [ ] Correo 4 de despedida → Paso = correo_4 y la fila del CRM pasa a Perdido. Después de eso ya no llega nada.

## 3. Correo 3 sin llamada
- [ ] Repite con `PRUEBA 2 Beta` (correo `hernan+prueba2@nominaas.com`) y esta vez **no cierres** la tarea de llamada → el Correo 3 llega sin "Te traté de llamar".

## 4. Detenerse cuando el lead contesta
- [ ] Con `PRUEBA 3 Gamma`, usa un correo tuyo desde el que puedas contestar (por ejemplo tu Gmail personal). Contesta el Correo 1 desde ahí → en el siguiente paso, Paso = detenida, te llega el aviso con la razón y no sale nada más.

## 5. Descartar antes del Correo 1
- [ ] Con `PRUEBA 4 Delta`, en cuanto llegue el aviso marca la fila como Descartado → no sale el Correo 1 y no aparece en el CRM.

## 6. Duplicado
- [ ] Llena dos veces el formulario con el mismo correo (`hernan+prueba5@nominaas.com`, Empresa `PRUEBA 5 Eco`) → solo una de las dos filas avanza; la otra se queda sin Paso.

## 7. Hermes
- [ ] En el brief del día siguiente aparece "Leads en secuencia" con los que sigan en curso. Las filas PRUEBA no salen ahí; están filtradas a propósito (D12).
- [ ] Ese día no hay "Contactar a PRUEBA…" en Todoist por los correos de la secuencia.

## 8. Apagar al terminar
- [ ] Dile a Claude que apague la prueba → `SECUENCIA_ACTIVA` = 0. En los logs de Vercel, `/api/reloj` responde `activa: false`.
- [ ] Borra o descarta las filas PRUEBA de Leads web y del CRM.

## Encendido real (Ola 2, cuando quieras)
- [ ] Quita el aviso de BORRADOR en "Secuencia leads web: correos" (esa es tu aprobación de los textos).
- [ ] `SECUENCIA_DESDE` = la hora de encender, `SECUENCIA_SOLO_PRUEBA` = 0 y `SECUENCIA_ACTIVA` = 1.

## Comandos
Merge del sitio (después de "va"):
```
! git -C ~/Documents/NaaS merge --no-edit feature/secuencia-leads && git -C ~/Documents/NaaS push origin main
```
Despliegue de Hermes:
```
! ssh mini 'export PATH="$HOME/opt/node/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"; cd ~/hermes-instalador && git merge --ff-only feat/secuencia-leads && python3 desplegar.py crm.py mapa.py mapa_brief.py enviar_brief.py && docker --context colima-hermes restart hermes && git worktree remove ~/hermes-wt-secuencia && git branch -d feat/secuencia-leads'
```

## Qué NO está construido aún
- **WhatsApp:** Moni no lo manda; solo crea la tarea para que lo mandes tú.
- **Respuestas del lead:** Moni nunca contesta; la conversación es tuya.
- **WhatsApp del lead:** se detecta hasta que Wasapi lo copia a Notion (como a las 3:00 del día siguiente).
- **Caída general del Reloj:** si se cae del todo, no te llega aviso (#17); solo te avisa de pasos atorados lead por lead.
- **Métricas:** no hay métricas de aperturas ni de clics.
