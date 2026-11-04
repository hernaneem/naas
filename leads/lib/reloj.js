import { siguientePaso } from './siguiente-paso.js';
import { calcularCorreo1Sale } from './horario.js';
import { resumirErrorNotion } from './resumen-error.js';

const CABECERAS_JSON = { 'Content-Type': 'application/json; charset=utf-8' };

function respuesta(status, body) {
  return { status, headers: CABECERAS_JSON, body };
}

function fechaValida(valor) {
  return typeof valor === 'string' && valor.trim() !== '' && Number.isFinite(new Date(valor).getTime());
}

export async function manejarReloj({ autorizacion, ahora, config }, { consultarLeads, pedirPaso }) {
  const secreto = config?.CRON_SECRET;
  if (!secreto || autorizacion !== `Bearer ${secreto}`) return respuesta(401, { ok: false, error: 'autorizacion' });
  if (config.SECUENCIA_ACTIVA !== '1' || !fechaValida(config.SECUENCIA_DESDE)) {
    return respuesta(200, { ok: true, activa: false });
  }

  let filas;
  try {
    filas = await consultarLeads();
  } catch (error) {
    console.error(resumirErrorNotion(error));
    return respuesta(502, { ok: false, error: 'notion' });
  }

  const antiguas = new Map();
  for (const fila of filas) {
    const correo = typeof fila.correo === 'string' ? fila.correo.trim().toLowerCase() : '';
    if (!correo) continue;
    const previo = antiguas.get(correo);
    if (!previo || new Date(fila.recibido).getTime() < new Date(previo.recibido).getTime()) antiguas.set(correo, fila);
  }
  const duplicadas = new Set([...antiguas.values()]);
  const candidatas = filas.filter((fila) =>
    typeof fila.correo !== 'string' || !fila.correo.trim() || duplicadas.has(fila),
  );
  const vencidos = candidatas.map((fila) => ({ fila, siguiente: siguientePaso(fila, ahora) }))
    .filter(({ siguiente }) => siguiente !== null)
    .sort((a, b) => new Date(a.siguiente.cuando).getTime() - new Date(b.siguiente.cuando).getTime());
  const maximos = vencidos.slice(0, 10);
  const resultados = await Promise.allSettled(maximos.map(({ fila, siguiente }) => pedirPaso(
    siguiente.tipo === 'nuevo'
      ? { tipo: 'nuevo', url: fila.url, correo_1_sale: calcularCorreo1Sale(new Date(fila.recibido)) }
      : { tipo: 'paso', paso: siguiente.paso, url: fila.url },
  )));
  const pedidos = resultados.filter(({ status }) => status === 'fulfilled').length;
  const fallidos = resultados.length - pedidos;
  const resumen = { ok: true, activa: true, pedidos, fallidos, omitidos: vencidos.length - maximos.length };
  console.log(`reloj pedidos=${pedidos} fallidos=${fallidos} omitidos=${resumen.omitidos}`);
  return respuesta(200, resumen);
}
