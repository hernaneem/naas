import { calcularCorreo1Sale, sumarHabiles, fechaIsoCdmx, DESFASE_CDMX } from './horario.js';
import { esPrueba } from './prueba.js';

const CINCO_MINUTOS = 5 * 60_000;
const SIGUIENTES = {
  aviso: { siguiente: 'correo_1', diasHabiles: 0, hora: 'correo1' },
  correo_1: { siguiente: 'correo_2', diasHabiles: 2, hora: 'correo1' },
  correo_2: { siguiente: 'llamada', diasHabiles: 1, hora: '08:00' },
  llamada: { siguiente: 'correo_3', diasHabiles: 2, hora: 'correo1' },
  correo_3: { siguiente: 'whatsapp', diasHabiles: 1, hora: '08:00' },
  whatsapp: { siguiente: 'correo_4', diasHabiles: 1, hora: 'correo1' },
};

function instanteDeFecha(valor) {
  if (valor == null || valor === '') return NaN;
  if (typeof valor === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(valor)) return new Date(`${valor}T00:00:00-06:00`).getTime();
  return new Date(valor).getTime();
}

function conHora(fecha, hora) {
  const [anio, mes, dia] = fecha.split('-').map(Number);
  const [horas, minutos] = hora.split(':').map(Number);
  return Date.UTC(anio, mes - 1, dia, horas, minutos) + DESFASE_CDMX;
}

function proximo(fila, prueba) {
  if (!fila.paso) return instanteDeFecha(fila.recibido);
  if (fila.paso === 'aviso') {
    const hecho = instanteDeFecha(fila.pasoHechoEl);
    return prueba ? (Number.isFinite(hecho) ? hecho : instanteDeFecha(fila.recibido)) + 2 * 60_000 : new Date(calcularCorreo1Sale(fila.recibido)).getTime();
  }
  const hecho = instanteDeFecha(fila.pasoHechoEl);
  if (!Number.isFinite(hecho)) return NaN;
  if (prueba) return hecho + 10 * 60_000;
  const regla = SIGUIENTES[fila.paso];
  const diaSiguiente = sumarHabiles(hecho, regla.diasHabiles);
  let hora = regla.hora;
  if (hora === 'correo1') {
    const correo1 = new Date(calcularCorreo1Sale(fila.recibido));
    const local = new Date(correo1.getTime() - DESFASE_CDMX);
    hora = `${String(local.getUTCHours()).padStart(2, '0')}:${String(local.getUTCMinutes()).padStart(2, '0')}`;
  }
  return conHora(diaSiguiente, hora);
}

export { esPrueba };

export function siguientePaso(fila, ahora) {
  if (fila.estado === 'Descartado' || fila.estado === 'Contactado' || !fila.recibido) return null;
  if (!Number.isFinite(new Date(fila.recibido).getTime())) return null;
  const actual = ahora instanceof Date ? ahora.getTime() : new Date(ahora).getTime();
  if (!Number.isFinite(actual)) return null;
  const prueba = esPrueba(fila.empresa);
  let paso;
  if (!fila.paso) paso = 'aviso';
  else if (Object.hasOwn(SIGUIENTES, fila.paso)) paso = SIGUIENTES[fila.paso].siguiente;
  else return null;
  const base = { paso, tipo: paso === 'aviso' ? 'nuevo' : 'paso' };
  if (fila.paso && fila.paso !== 'aviso' && !Number.isFinite(instanteDeFecha(fila.pasoHechoEl))) {
    return { ...base, cuando: fechaIsoCdmx(actual), intento: 'atorado', sinFecha: true };
  }
  const instante = proximo(fila, prueba);
  if (!Number.isFinite(instante)) return null;
  const ranuraActual = Math.floor(actual / CINCO_MINUTOS);
  for (const [desfase, intento] of [[0, 'primero'], [30 * 60_000, 'reintento']]) {
    const solicitado = instante + desfase;
    if (ranuraActual === Math.ceil(solicitado / CINCO_MINUTOS)) {
      return { ...base, cuando: fechaIsoCdmx(instante), intento };
    }
  }
  if (actual >= instante + 60 * 60_000) return { ...base, cuando: fechaIsoCdmx(instante), intento: 'atorado' };
  return null;
}
