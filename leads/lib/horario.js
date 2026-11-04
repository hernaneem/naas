const DESFASE_CDMX = 6 * 60 * 60 * 1000;

function fechaIsoCdmx(instante) {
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
