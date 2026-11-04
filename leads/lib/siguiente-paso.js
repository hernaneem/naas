import { calcularCorreo1Sale, sumarHabiles, fechaIsoCdmx, DESFASE_CDMX } from './horario.js';

const SEIS_MINUTOS = 6 * 60 * 1000;
const SIGUIENTES = {
  aviso: ['correo_1', 0, 'correo1'],
  correo_1: ['correo_2', 2, 'correo1'],
  correo_2: ['llamada', 1, '08:00'],
  llamada: ['correo_3', 2, 'correo1'],
  correo_3: ['whatsapp', 1, '08:00'],
  whatsapp: ['correo_4', 1, 'correo1'],
};

function conHora(fecha, hora) {
  const [anio, mes, dia] = fecha.split('-').map(Number);
  const [horas, minutos] = hora.split(':').map(Number);
  return Date.UTC(anio, mes - 1, dia, horas + 6, minutos);
}

function proximo(fila, paso, prueba) {
  if (!paso) return new Date(fila.recibido).getTime();
  if (paso === 'aviso') {
    return prueba ? new Date(fila.recibido).getTime() + 2 * 60_000 : new Date(calcularCorreo1Sale(fila.recibido)).getTime();
  }
  const hecho = new Date(fila.pasoHechoEl);
  if (!Number.isFinite(hecho.getTime())) return NaN;
  if (prueba) return hecho.getTime() + 10 * 60_000;
  const diaSiguiente = sumarHabiles(hecho, SIGUIENTES[fila.paso][1]);
  let hora;
  if (SIGUIENTES[fila.paso][2] === '08:00') hora = '08:00';
  else {
    const correo1 = new Date(calcularCorreo1Sale(fila.recibido));
    const local = new Date(correo1.getTime() - DESFASE_CDMX);
    hora = `${String(local.getUTCHours()).padStart(2, '0')}:${String(local.getUTCMinutes()).padStart(2, '0')}`;
  }
  return conHora(diaSiguiente, hora);
}

export function siguientePaso(fila, ahora) {
  if (fila.estado === 'Descartado' || fila.estado === 'Contactado' || !fila.recibido) return null;
  if (!Number.isFinite(new Date(fila.recibido).getTime())) return null;
  const actual = ahora instanceof Date ? ahora.getTime() : new Date(ahora).getTime();
  if (!Number.isFinite(actual)) return null;
  const prueba = typeof fila.empresa === 'string' && fila.empresa.trimStart().toUpperCase().startsWith('PRUEBA');
  let paso;
  if (!fila.paso) paso = 'aviso';
  else if (Object.hasOwn(SIGUIENTES, fila.paso)) paso = SIGUIENTES[fila.paso][0];
  else return null;
  if (fila.paso && !(fila.pasoHechoEl && Number.isFinite(new Date(fila.pasoHechoEl).getTime()))) return null;
  const instante = proximo(fila, fila.paso, prueba);
  if (!Number.isFinite(instante)) return null;
  let intento = null;
  for (const [minutos, nombre] of [[0,'primero'],[30,'reintento'],[60,'atorado']]) {
    const inicio = instante + minutos * 60_000;
    if (actual >= inicio && actual < inicio + SEIS_MINUTOS) { intento = nombre; break; }
  }
  if (!intento) return null;
  return { paso, tipo: paso === 'aviso' ? 'nuevo' : 'paso', cuando: fechaIsoCdmx(instante), intento };
}
