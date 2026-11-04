export const DESFASE_CDMX = 6 * 60 * 60 * 1000;

function fechaLocal(instante) {
  if (typeof instante === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(instante)) {
    const [anio, mes, dia] = instante.split('-').map(Number);
    return new Date(Date.UTC(anio, mes - 1, dia));
  }
  const local = new Date(new Date(instante).getTime() - DESFASE_CDMX);
  return new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()));
}

function lunesDelMes(anio, mes, ordinal) {
  const primero = new Date(Date.UTC(anio, mes, 1));
  return 1 + ((8 - primero.getUTCDay()) % 7) + (ordinal - 1) * 7;
}

export function esHabil(fecha) {
  const local = fechaLocal(fecha);
  if (!Number.isFinite(local.getTime())) return false;
  const anio = local.getUTCFullYear();
  const mes = local.getUTCMonth() + 1;
  const dia = local.getUTCDate();
  const semana = local.getUTCDay();
  if (semana === 0 || semana === 6) return false;
  if ((mes === 1 && dia === 1) || (mes === 2 && dia === lunesDelMes(anio, 1, 1)) ||
    (mes === 3 && dia === lunesDelMes(anio, 2, 3)) || (mes === 5 && dia === 1) ||
    (mes === 9 && dia === 16) || (mes === 10 && dia === 1 && (anio - 2024) % 6 === 0) ||
    (mes === 11 && dia === lunesDelMes(anio, 10, 3)) || (mes === 12 && dia === 25)) return false;
  return true;
}

export function sumarHabiles(fecha, n) {
  if (!Number.isInteger(n) || n < 1) throw new RangeError('n debe ser entero positivo');
  const dia = fechaLocal(fecha);
  if (!Number.isFinite(dia.getTime())) throw new TypeError('fecha inválida');
  let contados = 0;
  while (contados < n) {
    dia.setUTCDate(dia.getUTCDate() + 1);
    if (esHabil(new Date(dia.getTime() + DESFASE_CDMX))) contados++;
  }
  return dia.toISOString().slice(0, 10);
}

export function fechaIsoCdmx(instante) {
  const partes = new Date(instante - DESFASE_CDMX).toISOString().slice(0, 19);
  return `${partes}-06:00`;
}

export function calcularCorreo1Sale(recibido) {
  const fecha = recibido instanceof Date ? recibido : new Date(recibido);
  if (!Number.isFinite(fecha.getTime())) throw new TypeError('fecha recibida inválida');
  let instante = fecha.getTime() + 30 * 60 * 1000;
  const local = new Date(instante - DESFASE_CDMX);
  const minutos = local.getUTCHours() * 60 + local.getUTCMinutes();
  if (minutos < 8 * 60) {
    instante += (8 * 60 - minutos) * 60 * 1000;
  } else if (minutos > 21 * 60) {
    instante += (24 * 60 - minutos + 8 * 60) * 60 * 1000;
  }
  return fechaIsoCdmx(instante);
}
