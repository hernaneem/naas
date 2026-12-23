// Comisiones del programa de partners. Módulo puro: sin DOM, sin `window`, sin dependencias de red.
// Spec: docs/specs/2026-12-22-rediseno-v2-y-precios.md (D25, criterio 9).
//
// Un solo lugar calcula el dinero: este módulo, apoyado en `cotizar` (js/cotizador.js). La vista
// (js/ui-partners.js) y el HTML solo muestran lo que sale de aquí.
//
// Regla de negocio: la comisión de un cliente es `nivel % x mensualidad de ese cliente antes de IVA`,
// y la mensualidad es la del plan Suite de la lista vigente (con el mínimo de 50 colaboradores y el
// descuento por volumen que ya aplica `cotizar`). La comisión de la cartera es esa cifra por el número
// de clientes. Se redondea HACIA ABAJO al peso, una sola vez, sobre el total mensual de la cartera
// (la comisión nunca se exagera); el anual es ese mensual ya redondeado por 12.

import { LISTA_PRECIOS, cotizar } from './cotizador.js';

/** Niveles del programa. `porcentaje` es entero (10 = 10 %) para que la cuenta sea exacta en centavos. */
export const NIVELES = Object.freeze([
  Object.freeze({ clave: 'referidor', nombre: 'Referidor', porcentaje: 10 }),
  Object.freeze({ clave: 'presentador', nombre: 'Presentador', porcentaje: 15 }),
  Object.freeze({ clave: 'activo', nombre: 'Partner Activo', porcentaje: 20 }),
]);

/** Límites de la calculadora y estado inicial (5 clientes de 50 colaboradores, Partner Activo). */
export const LIMITES = Object.freeze({
  clientes: Object.freeze({ min: 1, max: 30, paso: 1, inicial: 5 }),
  colaboradores: Object.freeze({ min: 10, max: 500, paso: 10, inicial: 50 }),
  nivelInicial: 'activo',
});

const esEnteroMayorA0 = (n) => typeof n === 'number' && Number.isInteger(n) && n >= 1;

/** Claves de los módulos del plan Suite de la lista (el precio de referencia del programa). */
export function modulosDeReferencia(lista = LISTA_PRECIOS) {
  const suite = lista.planes.find((p) => p.clave === 'suite');
  if (!suite) throw new RangeError('La lista de precios no trae el plan Suite.');
  return [...suite.modulos];
}

/** Mensualidad en pesos (antes de IVA) de un cliente con `colaboradores`, en el plan Suite. */
export function mensualidadCliente(colaboradores, lista = LISTA_PRECIOS) {
  return cotizar({ colaboradores, modulos: modulosDeReferencia(lista), ciclo: 'mensual' }, lista).totalMensual;
}

/**
 * Comisión de una cartera de `clientes` clientes iguales, de `colaboradores` cada uno.
 * @param {{clientes: number, colaboradores: number, porcentaje: number}} entrada
 *   `clientes` y `colaboradores`: enteros >= 1 (menos de 50 colaboradores se cobra el mínimo de 50).
 *   `porcentaje`: entero de 1 a 100.
 * @returns {{mensualidadCliente: number, aplicoMinimo: boolean, mensual: number, anual: number}}
 *   pesos enteros, redondeados hacia abajo.
 * @throws {TypeError|RangeError} si la entrada es inválida (mensaje en español).
 */
export function comisionCartera(entrada, lista = LISTA_PRECIOS) {
  if (!entrada || typeof entrada !== 'object') throw new TypeError('La entrada de la comisión es obligatoria.');
  const { clientes, colaboradores, porcentaje } = entrada;
  if (!esEnteroMayorA0(clientes)) throw new RangeError('clientes debe ser un número entero de 1 o más.');
  if (!esEnteroMayorA0(colaboradores)) throw new RangeError('colaboradores debe ser un número entero de 1 o más.');
  if (!esEnteroMayorA0(porcentaje) || porcentaje > 100) throw new RangeError('porcentaje debe ser un entero de 1 a 100.');

  const cotizacion = cotizar({ colaboradores, modulos: modulosDeReferencia(lista), ciclo: 'mensual' }, lista);
  // Todo en centavos enteros: mensualidad (centavos) x clientes x porcentaje / 100 = centavos de comisión.
  const mensualidadCentavos = Math.round(cotizacion.totalMensual * 100);
  const comisionCentavos = Math.floor((mensualidadCentavos * clientes * porcentaje) / 100);
  const mensual = Math.floor(comisionCentavos / 100);
  return {
    mensualidadCliente: cotizacion.totalMensual,
    aplicoMinimo: cotizacion.aplicoMinimo,
    mensual,
    anual: mensual * 12,
  };
}

/** Texto a número entero acotado a [min, max] y redondeado al paso; si no es número, el valor inicial. */
function acotar(valor, { min, max, paso, inicial }) {
  const n = typeof valor === 'number' ? valor : Number(String(valor ?? '').trim() === '' ? NaN : valor);
  if (!Number.isFinite(n)) return inicial;
  const enPaso = min + Math.round((n - min) / paso) * paso;
  return Math.min(max, Math.max(min, enPaso));
}

/**
 * Lo que llega de los controles (texto) a una entrada válida: acota al rango, redondea al paso y,
 * si no es número o el nivel no existe, usa el estado inicial.
 */
export function normalizarEntrada({ clientes, colaboradores, nivel } = {}) {
  return {
    clientes: acotar(clientes, LIMITES.clientes),
    colaboradores: acotar(colaboradores, LIMITES.colaboradores),
    nivel: NIVELES.some((n) => n.clave === nivel) ? nivel : LIMITES.nivelInicial,
  };
}

const NBSP = ' ';
const moneda = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 });
const entero = new Intl.NumberFormat('es-MX');

/**
 * Modelo de vista: todo el texto que pinta la calculadora, ya formateado en es-MX.
 * @returns {{clientes: number, colaboradores: number, clientesTexto: string, colaboradoresTexto: string,
 *   mensualidadCliente: string, aviso: string,
 *   niveles: {clave: string, nombre: string, porcentaje: number, porcentajeTexto: string,
 *             mensual: string, anual: string, seleccionado: boolean}[],
 *   seleccionado: object}}
 */
export function modeloVista(entrada = {}, lista = LISTA_PRECIOS) {
  const { clientes, colaboradores, nivel } = normalizarEntrada(entrada);
  const niveles = NIVELES.map((n) => {
    const c = comisionCartera({ clientes, colaboradores, porcentaje: n.porcentaje }, lista);
    return {
      clave: n.clave,
      nombre: n.nombre,
      porcentaje: n.porcentaje,
      porcentajeTexto: `${n.porcentaje}${NBSP}%`,
      mensual: moneda.format(c.mensual),
      anual: moneda.format(c.anual),
      seleccionado: n.clave === nivel,
    };
  });
  const base = comisionCartera({ clientes, colaboradores, porcentaje: NIVELES[0].porcentaje }, lista);
  return {
    clientes,
    colaboradores,
    clientesTexto: `${entero.format(clientes)} ${clientes === 1 ? 'cliente' : 'clientes'}`,
    colaboradoresTexto: `${entero.format(colaboradores)} colaboradores`,
    mensualidadCliente: moneda.format(base.mensualidadCliente),
    aviso: base.aplicoMinimo
      ? `Con menos de ${lista.minimoColaboradores} colaboradores cada cliente paga la mensualidad mínima, la de ${lista.minimoColaboradores}.`
      : '',
    niveles,
    seleccionado: niveles.find((n) => n.seleccionado),
  };
}
