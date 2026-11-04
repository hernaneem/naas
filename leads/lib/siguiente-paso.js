const SEIS_MINUTOS = 6 * 60 * 1000;

export function siguientePaso(fila, ahora) {
  if (fila.estado === 'Descartado' || fila.estado === 'Contactado' || fila.paso) return null;
  if (!fila.recibido) return null;
  const instante = new Date(fila.recibido).getTime();
  const actual = ahora instanceof Date ? ahora.getTime() : new Date(ahora).getTime();
  if (!Number.isFinite(instante) || !Number.isFinite(actual)) return null;
  if (instante > actual || actual >= instante + SEIS_MINUTOS) return null;
  return { paso: 'aviso', tipo: 'nuevo', cuando: fila.recibido };
}
