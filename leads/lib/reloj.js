import { siguientePaso } from './siguiente-paso.js';
import { calcularCorreo1Sale, fechaIsoCdmx } from './horario.js';
import { resumirErrorNotion } from './resumen-error.js';

const CABECERAS_JSON = { 'Content-Type': 'application/json; charset=utf-8' };

function respuesta(status, body) {
  return { status, headers: CABECERAS_JSON, body };
}

function fechaValida(valor) {
  return typeof valor === 'string' && valor.trim() !== '' && Number.isFinite(new Date(valor).getTime());
}

export async function manejarReloj({ autorizacion, ahora, config }, { consultarLeads, pedirPaso, leerComentarios = async () => [], comentar = async () => {} }) {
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
  const filasSinDuplicados = new Set([...antiguas.values()]);
  const candidatas = filas.filter((fila) =>
    typeof fila.correo !== 'string' || !fila.correo.trim() || filasSinDuplicados.has(fila),
  );
  const vencidos = candidatas.map((fila) => ({ fila, siguiente: siguientePaso(fila, ahora) }))
    .filter(({ siguiente }) => siguiente !== null)
    .sort((a, b) => new Date(a.siguiente.cuando).getTime() - new Date(b.siguiente.cuando).getTime());
  const trabajosAtorados = vencidos.filter(({ siguiente }) => siguiente.intento === 'atorado');
  const paraMoni = vencidos.filter(({ siguiente }) => siguiente.intento !== 'atorado');
  const maximos = paraMoni.slice(0, 10);
  const resultados = await Promise.allSettled(maximos.map(({ fila, siguiente }) => pedirPaso(
    siguiente.tipo === 'nuevo'
      ? { tipo: 'nuevo', url: fila.url, correo_1_sale: typeof fila.empresa === 'string' && fila.empresa.trimStart().toUpperCase().startsWith('PRUEBA')
        ? fechaIsoCdmx(new Date(fila.recibido).getTime() + 2 * 60_000)
        : calcularCorreo1Sale(new Date(fila.recibido)) }
      : { tipo: 'paso', paso: siguiente.paso, url: fila.url },
  )));
  const pedidos = resultados.filter(({ status }) => status === 'fulfilled').length;
  const fallidos = resultados.length - pedidos;
  let atorados = 0;
  let fallosComentario = 0;
  await Promise.all(trabajosAtorados.map(async ({ fila, siguiente }) => {
    const prefijo = `⏰ Paso atorado: ${siguiente.paso}.`;
    try {
      const comentarios = await leerComentarios(fila.id);
      const existe = comentarios.some((comentario) => (comentario.rich_text ?? []).map((parte) => parte.plain_text ?? parte.text?.content ?? '').join('').startsWith(prefijo));
      if (!existe) {
        const mensaje = `${prefijo} Moni no lo hizo en 60 minutos; el Reloj ya no lo va a pedir.`;
        await comentar(fila.id, mensaje, '1f5d872b-594c-8192-a44e-0002e66a5e3e');
        atorados++;
      }
    } catch (error) {
      fallosComentario++;
      console.error(resumirErrorNotion(error));
    }
  }));
  const totalFallidos = fallidos + fallosComentario;
  const resumen = { ok: true, activa: true, pedidos, atorados, fallidos: totalFallidos, omitidos: paraMoni.length - maximos.length };
  console.log(`reloj pedidos=${pedidos} atorados=${atorados} fallidos=${totalFallidos} omitidos=${resumen.omitidos}`);
  return respuesta(200, resumen);
}
