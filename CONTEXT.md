# NaaS — Glosario

Sitio público de NaaS (nómina como servicio). Incluye herramientas gratuitas de cálculo laboral para México.

## Language

### Calculadoras laborales

**Finiquito**:
Pago que corresponde a una persona trabajadora al terminar la relación laboral por cualquier motivo: sueldo pendiente, vacaciones, prima vacacional y aguinaldo proporcional.
_Avoid_: liquidación (la liquidación añade indemnización y es otro concepto)

**Liquidación**:
Finiquito más indemnización (3 meses de salario y, en algunos casos, 20 días por año) cuando hay despido injustificado. Fuera de alcance por ahora.

**Fecha de antigüedad**:
Fecha en que empezó la relación laboral; de ella se cuentan los años de servicio.
_Avoid_: fecha de alta, fecha de contratación

**Fecha de baja**:
Último día de la relación laboral; hasta ahí se cuentan los proporcionales.

**Fecha de corte**:
Fecha hasta la que se cuenta el aguinaldo proporcional; en pantalla, "Calcular al". Por defecto, el 31 de diciembre del año en curso.
_Avoid_: fecha de baja (quien usa la calculadora de aguinaldo puede seguir trabajando)

**Salario diario**:
Sueldo base por día. Si se captura mensual, se divide entre 30.
_Avoid_: salario diario integrado (SDI), que es otra base y no se usa aquí

**Año de servicio**:
Periodo de 12 meses contado desde la fecha de antigüedad o su aniversario. Las vacaciones se generan por año de servicio, no por año calendario.

**Vacaciones proporcionales**:
Parte de los días de vacaciones del año de servicio en curso que corresponde al tiempo trabajado en él.

**Vacaciones pendientes**:
Días de vacaciones de años de servicio anteriores que no se disfrutaron.

**Aguinaldo proporcional**:
Parte del aguinaldo anual que corresponde a los días trabajados en el año calendario de la fecha de baja o de la fecha de corte.

**Faltas**:
Días no laborados sin justificación en el año calendario; se descuentan de los días trabajados para el aguinaldo proporcional.

**Sueldo pendiente**:
Salario de los días trabajados entre el fin del último periodo pagado y la fecha de baja.

**Prima vacacional**:
Porcentaje (mínimo 25 %) que se paga sobre el salario de los días de vacaciones.

**Prestaciones superiores**:
Días de aguinaldo, días de vacaciones o % de prima que la empresa otorga por encima del mínimo de ley. Nunca pueden ser inferiores a la ley.
_Avoid_: prestaciones de ley (que es el mínimo)

**Monto estimado**:
Todo resultado de las calculadoras: bruto, antes de ISR y sin carácter de asesoría legal.

### ISR de las calculadoras

**ISR estimado**:
Retención aproximada de ISR sobre lo que paga la calculadora, con la tarifa del periodo de la persona (art. 96 LISR). Sin subsidio para el empleo.
_Avoid_: impuesto, retención real

**Neto estimado**:
Monto estimado menos ISR estimado: lo que la persona recibiría. No descuenta IMSS, INFONAVIT ni otras deducciones.

**Parte exenta**:
Porción de un concepto que no paga ISR por ley (aguinaldo hasta 30 UMA diarias al año; prima vacacional hasta 15 UMA diarias al año).

**Parte gravada**:
Porción de un concepto que sí paga ISR. Sueldo pendiente y vacaciones gravan completos.

**Sueldo del periodo**:
Salario diario × días del periodo de nómina (7 semanal, 15 quincenal, 30.4 mensual). Es la base ordinaria contra la que se mide el ISR de lo extraordinario.

### Captación

**Lead**:
Persona que dejó sus datos en el formulario de nominaas.com pidiendo que NaaS la contacte. Aún no está calificada.
_Avoid_: prospecto, cliente (un prospecto ya está en CRM NaaS)

**Leads web**:
Base de Notion (NaaS → Leads) donde cae cada lead con Estado Nuevo; la bandeja que Hernán califica antes de pasar un lead a CRM NaaS.
_Avoid_: CRM

**Secuencia web**:
Serie fija de contactos que recibe un lead del formulario: Correo 1 a los 30 minutos, Correo 2, llamada, Correo 3, WhatsApp y Correo 4 de despedida, en días hábiles. Termina en Perdido si el lead nunca responde.
_Avoid_: campaña, drip, cadencia

**Paso**:
Cada contacto de la secuencia web (aviso, correo_1, correo_2, llamada, correo_3, whatsapp, correo_4). Leads web guarda el último paso hecho y cuándo; "detenida" indica que la secuencia se cortó.

**Regla de alto**:
Señal de que el lead ya está en conversación y la secuencia debe cortarse: responde por correo o WhatsApp, agenda en cal.com, rebota su correo o Hernán cambia su Estado o su Etapa. Una respuesta automática no lo es.

**Lead en secuencia**:
Lead que ya recibió el Correo 1, sigue en Etapa Nuevo y no se ha detenido ni terminado. Mientras lo está, el seguimiento es de la secuencia y no de los recordatorios de Hermes.
