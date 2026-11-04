import { siguientePaso } from './siguiente-paso.js';
import { calcularCorreo1Sale } from './horario.js';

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
    const mensaje = error instanceof Error ? error.message : String(error);
    const resumen = mensaje.match(/notion\s+(\d{3})(?:\s+([a-z_]+))?/i);
    const nombreError = error instanceof Error && /^[A-Za-z][A-Za-z0-9]*$/.test(error.name) ? error.name : 'Error';
    console.error(resumen ? `notion ${resumen[1]}${resumen[2] ? ` ${resumen[2]}` : ''}` : nombreError);
    return respuesta(502, { ok: false, error: 'notion' });
  }

  const vencidos = filas.map((fila) => ({ fila, siguiente: siguientePaso(fila, ahora) }))
    .filter(({ siguiente }) => siguiente !== null)
    .sort((a, b) => new Date(a.siguiente.cuando).getTime() - new Date(b.siguiente.cuando).getTime());
  const maximos = vencidos.slice(0, 10);
  let pedidos = 0;
  let fallidos = 0;
  for (const { fila, siguiente } of maximos) {
    try {
      await pedirPaso({
        tipo: siguiente.tipo,
        url: fila.url,
        correo_1_sale: calcularCorreo1Sale(new Date(fila.recibido)),
      });
      pedidos++;
    } catch {
      fallidos++;
    }
  }
  const resumen = { ok: true, activa: true, pedidos, fallidos, omitidos: vencidos.length - maximos.length };
  console.log(`reloj pedidos=${pedidos} fallidos=${fallidos} omitidos=${resumen.omitidos}`);
  return respuesta(200, resumen);
}
