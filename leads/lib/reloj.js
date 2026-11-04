import { siguientePaso, esPrueba } from './siguiente-paso.js';
import { calcularCorreo1Sale, fechaIsoCdmx } from './horario.js';
import { resumirErrorNotion } from './resumen-error.js';

const TOPE_PEDIDOS_MONI = 10;
const TOPE_AVISOS_ATORADOS = 5;
const MAX_ANTIGUEDAD_AVISO = 14 * 24 * 60 * 60_000;
const CABECERAS_JSON = { 'Content-Type': 'application/json; charset=utf-8' };

function respuesta(status, body) { return { status, headers: CABECERAS_JSON, body }; }
function fechaValida(valor) { return typeof valor === 'string' && valor.trim() !== '' && Number.isFinite(new Date(valor).getTime()); }
function resumirErrorMoni(error) {
  const mensaje = error instanceof Error ? error.message : '';
  const estado = mensaje.match(/moni\s+(\d{3})/i);
  if (estado) return `moni ${estado[1]}`;
  return error instanceof Error && /^[A-Za-z][A-Za-z0-9]*$/.test(error.name) ? error.name : 'Error';
}

export async function manejarReloj({ autorizacion, ahora, config }, { consultarLeads, pedirPaso, leerComentarios, comentar, hernanNotionId }) {
  if (!config.secreto || autorizacion !== `Bearer ${config.secreto}`) return respuesta(401, { ok: false, error: 'autorizacion' });
  if (!config.activa || !fechaValida(config.desde)) return respuesta(200, { ok: true, activa: false });
  if (!config.moniUrl || !config.moniClave) {
    console.error('reloj configuracion incompleta');
    return respuesta(500, { ok: false, error: 'configuracion' });
  }
  let filas;
  try { filas = await consultarLeads(); }
  catch (error) { console.error(resumirErrorNotion(error)); return respuesta(502, { ok: false, error: 'notion' }); }

  const desde = new Date(config.desde).getTime();
  const elegibles = filas.filter((fila) => Number.isFinite(new Date(fila.recibido).getTime()) && new Date(fila.recibido).getTime() >= desde && (!config.soloPrueba || esPrueba(fila.empresa)));
  const primeras = new Map();
  for (const fila of elegibles) {
    const correo = typeof fila.correo === 'string' ? fila.correo.trim().toLowerCase() : '';
    if (!correo) continue;
    const anterior = primeras.get(correo);
    if (!anterior || new Date(fila.recibido) < new Date(anterior.recibido)) primeras.set(correo, fila);
  }
  const sinDuplicados = new Set(primeras.values());
  const candidatas = elegibles.filter((fila) => typeof fila.correo !== 'string' || !fila.correo.trim() || sinDuplicados.has(fila));
  const vencidos = candidatas.map((fila) => ({ fila, siguiente: siguientePaso(fila, ahora) }))
    .filter(({ siguiente }) => siguiente !== null)
    .sort((a, b) => new Date(a.siguiente.cuando) - new Date(b.siguiente.cuando));
  const avisos = vencidos.filter(({ siguiente }) => siguiente.intento === 'atorado')
    .filter(({ fila, siguiente }) => siguiente.sinFecha || new Date(ahora).getTime() - new Date(siguiente.cuando).getTime() - 60 * 60_000 <= MAX_ANTIGUEDAD_AVISO)
    .slice(0, TOPE_AVISOS_ATORADOS);
  const pedidosMoni = vencidos.filter(({ siguiente }) => siguiente.intento !== 'atorado').slice(0, TOPE_PEDIDOS_MONI);
  let pedidos = 0;
  let fallidos = 0;
  const resultadosMoni = await Promise.allSettled(pedidosMoni.map(async ({ fila, siguiente }) => {
    const payload = siguiente.tipo === 'nuevo'
      ? { tipo: 'nuevo', url: fila.url, correo_1_sale: esPrueba(fila.empresa) ? fechaIsoCdmx(new Date(fila.recibido).getTime() + 2 * 60_000) : calcularCorreo1Sale(new Date(fila.recibido)) }
      : { tipo: 'paso', paso: siguiente.paso, url: fila.url };
    return pedirPaso(payload);
  }));
  for (const resultado of resultadosMoni) {
    if (resultado.status === 'fulfilled') pedidos++;
    else { fallidos++; console.error(resumirErrorMoni(resultado.reason)); }
  }
  let atorados = 0;
  for (const { fila, siguiente } of avisos) {
    try {
      const comentarios = await leerComentarios(fila.id);
      const prefijo = `⏰ Paso atorado: ${siguiente.paso}.`;
      if (comentarios.some((texto) => texto.startsWith(prefijo))) continue;
      const texto = `${prefijo} Lleva más de 60 minutos sin hacerse; el Reloj ya no lo va a pedir.`;
      await comentar(fila.id, texto, hernanNotionId);
      atorados++;
    } catch (error) { fallidos++; console.error(resumirErrorNotion(error)); }
  }
  const resumen = { ok: true, activa: true, pedidos, atorados, fallidos, omitidos: Math.max(0, vencidos.filter(({ siguiente }) => siguiente.intento !== 'atorado').length - pedidosMoni.length) };
  console.log(`reloj pedidos=${pedidos} atorados=${atorados} fallidos=${fallidos} omitidos=${resumen.omitidos}`);
  return respuesta(200, resumen);
}
