// Cotizador de la página de precios: parte pura (sin DOM, sin `window`, sin `document`).
// Convierte el estado de los controles en un modelo de vista con los textos ya formateados, y arma el
// resumen que viaja en el mensaje del formulario (D20). js/ui-cotizador.js solo lee controles y pinta.
//
// Regla de dinero: ningún importe se calcula aquí. Todo sale de `cotizar()` (js/cotizador.js) y la vista
// solo le da formato. La única operación es totalAnual / 12, que es la mensualidad equivalente del pago
// anual y que `cotizar()` no entrega como campo aparte.
// Spec: docs/specs/2026-12-22-rediseno-v2-y-precios.md (D5, D9 a D12, D20, T4).
import { cotizar, LISTA_PRECIOS } from './cotizador.js';

/** Límites de los controles. El deslizador llega a 2,000; el campo numérico acepta de 1 a 20,000. */
export const LIMITES = Object.freeze({
  colaboradoresMin: 1,
  colaboradoresMax: 20000,
  deslizadorMin: 10,
  deslizadorMax: 2000,
  deslizadorPaso: 10,
});

/** Arriba de este número la tarjeta de resultado no da total: "Hablemos". */
export const MAX_COTIZABLE = 2000;

/** Tope de caracteres del campo Mensaje del formulario (el mismo de `maxlength` en el HTML). */
export const MAX_MENSAJE = 2000;

/** Primera línea del mensaje cuando viaja una cotización. */
const PREFIJO_RESUMEN = 'Cotización: ';

/**
 * Reconoce la línea completa que `resumenMensaje` genera (con precio o "a cotizar"), y solo esa: un mensaje de
 * la persona que empiece con "Cotización: quiero…" no coincide y se conserva.
 */
const LINEA_RESUMEN = new RegExp(
  `^${PREFIJO_RESUMEN}[\\d,]+ colaborador(?:es)? ·[^\\n·]+ · pago (?:mensual|anual) · `
  + '(?:a cotizar|\\$[\\d,]+(?:\\.\\d{2})? al mes más IVA(?: \\(\\$[\\d,]+(?:\\.\\d{2})? al año\\))?(?: \\(mínimo de \\d+ colaboradores\\))?)$',
);

/** Estado con el que abre la página: 200 colaboradores, plan Operación, pago mensual. */
export const ESTADO_INICIAL = Object.freeze({
  colaboradores: 200,
  modulos: Object.freeze(['plataforma', 'nomina', 'asistencia']),
  ciclo: 'mensual',
});

// ---------------------------------------------------------------------------
// Formato es-MX
// ---------------------------------------------------------------------------
const entero = new Intl.NumberFormat('es-MX', { useGrouping: 'always', maximumFractionDigits: 0 });
const dosDecimales = new Intl.NumberFormat('es-MX', { useGrouping: 'always', minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Espacio sin salto: el signo % nunca se separa de su número al partir una línea. */
const NBSP = '\u00a0';

/** Número entero con separador de miles: 1500 -> "1,500". */
const num = (n) => entero.format(n);

/**
 * Total en pesos: sin decimales cuando son pesos cerrados ($25,875) y con dos cuando hay centavos
 * ($30,187.50), para que lo mostrado nunca difiera de lo que calculó `cotizar()`.
 */
const pesos = (n) => `$${Number.isInteger(n) ? num(n) : dosDecimales.format(n)}`;

/** Precio por persona: siempre con dos decimales ($115.00). */
const pesosPersona = (n) => `$${dosDecimales.format(n)}`;

/** Porcentaje de descuento de un factor: 0.75 -> 25. */
const porcentajeMenos = (factor) => Math.round((1 - factor) * 100);

const porClave = (lista = LISTA_PRECIOS) => new Map(lista.modulos.map((m) => [m.clave, m]));

// ---------------------------------------------------------------------------
// Estado: módulos, planes y ciclo
// ---------------------------------------------------------------------------

/**
 * Módulos que de verdad cuentan: los que `cotizar()` considera (los disponibles que son obligatorios o están
 * elegidos, en el orden de la lista de precios). Capacitación (no disponible) se descarta aunque venga. Las
 * claves desconocidas se ignoran aquí (`cotizar()` las rechazaría con un error).
 * @param {string[]} claves
 * @returns {string[]}
 */
export function modulosEfectivos(claves) {
  const conocidas = porClave();
  const pedidas = (Array.isArray(claves) ? claves : []).filter((c) => conocidas.has(c));
  return cotizar({ colaboradores: LISTA_PRECIOS.minimoColaboradores, modulos: pedidas }).modulos;
}

/**
 * Clave del plan armado cuyo conjunto de módulos coincide exactamente con el elegido, o null.
 * El plan elegido siempre se deriva de los módulos: no se guarda aparte.
 * @param {string[]} claves
 * @returns {string|null}
 */
export function planElegido(claves) {
  const efectivos = modulosEfectivos(claves);
  const plan = LISTA_PRECIOS.planes.find((p) => {
    const delPlan = modulosEfectivos(p.modulos);
    return delPlan.length === efectivos.length && delPlan.every((clave, i) => clave === efectivos[i]);
  });
  return plan ? plan.clave : null;
}

/** Estado nuevo con los módulos del plan armado. Un plan desconocido deja el estado como está. */
export function elegirPlan(estado, clavePlan) {
  const plan = LISTA_PRECIOS.planes.find((p) => p.clave === clavePlan);
  if (!plan) return estado;
  return { ...estado, modulos: modulosEfectivos(plan.modulos) };
}

/**
 * Estado nuevo con un módulo prendido o apagado. La Plataforma (obligatoria), Capacitación (no disponible)
 * y las claves desconocidas no son interruptores: el estado queda igual.
 */
export function alternarModulo(estado, clave) {
  const modulo = porClave().get(clave);
  if (!modulo || modulo.obligatorio || !modulo.disponible) return estado;
  const actuales = modulosEfectivos(estado.modulos);
  const nuevos = actuales.includes(clave) ? actuales.filter((c) => c !== clave) : [...actuales, clave];
  return { ...estado, modulos: modulosEfectivos(nuevos) };
}

/** Estado nuevo con el ciclo de pago: `anual` verdadero = pago anual por adelantado. */
export function conCiclo(estado, anual) {
  return { ...estado, ciclo: anual ? 'anual' : 'mensual' };
}

// ---------------------------------------------------------------------------
// Entradas
// ---------------------------------------------------------------------------

const AVISO_NUMERO = `Escribe cuántos colaboradores activos tienes, de ${LIMITES.colaboradoresMin} a ${num(LIMITES.colaboradoresMax)}.`;

/**
 * Normaliza lo que se escribe en el campo de colaboradores.
 * - Vacío, texto o no finito: conserva `anterior` (el último valor válido) y avisa.
 * - Decimal: se redondea al entero más cercano.
 * - Fuera de 1 a 20,000: se ajusta al límite.
 * En los dos últimos casos el aviso es "Ajustamos el número a N.", con el número que quedó.
 * Acepta comas como separador de miles ("1,250").
 * @param {string|number|null|undefined} entrada
 * @param {number} anterior último valor válido
 * @returns {{valor: number, valido: boolean, ajustado: boolean, aviso: string}}
 *   `valido` = la entrada era un número; `ajustado` = hubo que redondear o recortar; `aviso` = texto para
 *   anunciar al usuario (vacío si no hizo falta ajustar).
 */
export function normalizarColaboradores(entrada, anterior = ESTADO_INICIAL.colaboradores) {
  const texto = typeof entrada === 'number' ? String(entrada) : String(entrada ?? '').replace(/[\s,]/g, '');
  const numero = texto === '' ? NaN : Number(texto);
  if (!Number.isFinite(numero)) {
    return { valor: anterior, valido: false, ajustado: false, aviso: AVISO_NUMERO };
  }
  const redondeado = Math.round(numero);
  let valor = redondeado;
  let aviso = '';
  if (redondeado < LIMITES.colaboradoresMin) {
    valor = LIMITES.colaboradoresMin;
    aviso = `Ajustamos el número a ${num(valor)}.`;
  } else if (redondeado > LIMITES.colaboradoresMax) {
    valor = LIMITES.colaboradoresMax;
    aviso = `Ajustamos el número a ${num(valor)}.`;
  } else if (redondeado !== numero) {
    aviso = `Ajustamos el número a ${num(valor)}.`;
  }
  return { valor, valido: true, ajustado: valor !== numero, aviso };
}

/** Posición del deslizador para un número de colaboradores: dentro de 10 a 2,000 y en múltiplos de 10. */
export function valorDeslizador(colaboradores) {
  const { deslizadorMin: min, deslizadorMax: max, deslizadorPaso: paso } = LIMITES;
  const ajustado = Math.round(colaboradores / paso) * paso;
  return Math.min(max, Math.max(min, ajustado));
}

// ---------------------------------------------------------------------------
// Modelo de vista
// ---------------------------------------------------------------------------

const textoColaboradores = (n) => `${num(n)} ${n === 1 ? 'colaborador' : 'colaboradores'}`;

/** Nombre con el que se identifica la selección: el del plan armado o, si no hay, los módulos con "+". */
function nombreSeleccion(claves) {
  const clavePlan = planElegido(claves);
  if (clavePlan) return LISTA_PRECIOS.planes.find((p) => p.clave === clavePlan).nombre;
  const modulos = porClave();
  return modulosEfectivos(claves).map((c) => modulos.get(c).nombre).join(' + ');
}

/** Texto de un tramo del desglose: "350 colab. × $86.25 · tramo 151 a 500, 25 % menos". */
function textoTramo(tramo) {
  const rango = tramo.hasta === null ? `${num(tramo.desde)} en adelante` : `${num(tramo.desde)} a ${num(tramo.hasta)}`;
  const menos = tramo.factor < 1 ? `, ${porcentajeMenos(tramo.factor)}${NBSP}% menos` : '';
  return `${num(tramo.colaboradores)} colab. × ${pesosPersona(tramo.precioPorPersona)} · tramo ${rango}${menos}`;
}

const FRASE_HABLEMOS = `Con más de ${num(MAX_COTIZABLE)} colaboradores armamos una propuesta a tu medida.`;

/**
 * Modelo de vista del resultado: todo lo que la tarjeta pinta, ya formateado.
 * @param {{colaboradores: number, modulos: string[], ciclo: 'mensual'|'anual'}} estado
 * @returns {object} con `modo: 'hablemos'` (arriba de 2,000: `titulo`, `frase`, sin total) o
 *   `modo: 'total'` (`totalTexto`, `totalUnidad`, `totalAnualTexto`, `promedioTexto`, `listaTexto`, `filas`,
 *   `creditos`, `creditosTexto`, `notaMinimo`). En ambos: `modulos`, `planElegido`, `ciclo`, `resumenVivo`.
 */
export function construirVista(estado) {
  const modulos = modulosEfectivos(estado.modulos);
  const base = {
    colaboradores: estado.colaboradores,
    colaboradoresTexto: textoColaboradores(estado.colaboradores),
    modulos,
    planElegido: planElegido(modulos),
    ciclo: estado.ciclo,
  };

  if (estado.colaboradores > MAX_COTIZABLE) {
    return { ...base, modo: 'hablemos', titulo: 'Hablemos', frase: FRASE_HABLEMOS, notaMinimo: '', resumenVivo: FRASE_HABLEMOS };
  }

  const cot = cotizar({ colaboradores: estado.colaboradores, modulos, ciclo: estado.ciclo });
  const anual = estado.ciclo === 'anual';
  const mensualEquivalente = anual ? cot.totalAnual / 12 : cot.totalMensual;

  const filas = cot.tramos.map((t) => ({ tipo: 'tramo', concepto: textoTramo(t), importe: pesos(t.importe) }));
  if (anual) {
    filas.push({
      tipo: 'descuento',
      concepto: 'Descuento por pago anual',
      importe: `−${Math.round(LISTA_PRECIOS.descuentoAnual * 100)}${NBSP}%`,
    });
  }

  const totalTexto = pesos(mensualEquivalente);
  const notaMinimo = cot.aplicoMinimo ? `La mensualidad mínima equivale a ${LISTA_PRECIOS.minimoColaboradores} colaboradores.` : '';
  return {
    ...base,
    modo: 'total',
    totalTexto,
    totalUnidad: 'MXN al mes, más IVA',
    totalAnualTexto: anual ? `${pesos(cot.totalAnual)} al año, en un solo pago, más IVA` : '',
    // Con el mínimo aplicado el promedio sería engañoso (se paga la mensualidad mínima): no se muestra.
    promedioTexto: cot.aplicoMinimo ? '' : `${pesosPersona(cot.precioEfectivoPorColaborador)} por colaborador, en promedio`,
    listaTexto: `Precio de lista: ${pesosPersona(cot.precioListaPorPersona)} por colaborador`,
    filas,
    notaMinimo,
    creditos: cot.creditosIA,
    creditosTexto: cot.creditosIA > 0
      ? `${num(cot.creditosIA)} créditos al mes, para analizar CVs.`
      : 'Agrega Talento para recibir créditos de IA cada mes.',
    resumenVivo: `${base.colaboradoresTexto}, ${planTexto(modulos)}, pago ${estado.ciclo}: ${totalTexto} al mes, más IVA.${notaMinimo ? ` ${notaMinimo}` : ''}`,
  };
}

/** "plan Suite" si coincide con un plan armado; si no, "Plataforma de RH + Talento". */
function planTexto(modulos) {
  return planElegido(modulos) ? `plan ${nombreSeleccion(modulos)}` : nombreSeleccion(modulos);
}

// ---------------------------------------------------------------------------
// Resumen para el formulario (D20)
// ---------------------------------------------------------------------------

/**
 * Resumen de una línea de la cotización, para escribirlo en el mensaje del formulario.
 * Ej.: "Cotización: 250 colaboradores · Suite · pago mensual · $25,875 al mes más IVA".
 * Con más de 2,000 colaboradores no hay precio: "Cotización: 3,500 colaboradores · Suite · pago mensual · a cotizar".
 * @param {{colaboradores: number, modulos: string[], ciclo: 'mensual'|'anual'}} estado
 * @returns {string}
 */
export function resumenMensaje(estado) {
  const modulos = modulosEfectivos(estado.modulos);
  const seleccion = nombreSeleccion(modulos);
  const pago = `pago ${estado.ciclo}`;

  if (estado.colaboradores > MAX_COTIZABLE) {
    return `${PREFIJO_RESUMEN}${textoColaboradores(estado.colaboradores)} · ${seleccion} · ${pago} · a cotizar`;
  }

  const vista = construirVista(estado);
  const cot = cotizar({ colaboradores: estado.colaboradores, modulos, ciclo: estado.ciclo });
  const anual = estado.ciclo === 'anual';
  const precio = `${vista.totalTexto} al mes más IVA${anual ? ` (${pesos(cot.totalAnual)} al año)` : ''}`;
  const minimo = cot.aplicoMinimo ? ` (mínimo de ${LISTA_PRECIOS.minimoColaboradores} colaboradores)` : '';
  return `${PREFIJO_RESUMEN}${vista.colaboradoresTexto} · ${seleccion} · ${pago} · ${precio}${minimo}`;
}

/**
 * Mezcla el resumen con lo que la persona ya escribió en el mensaje, sin borrarle nada suyo:
 * - mensaje vacío: queda solo el resumen;
 * - su primera línea es una cotización anterior (la que genera `resumenMensaje`): se sustituye esa línea;
 * - si no: el resumen va antepuesto, en su propia línea.
 * Si no cabe en `max`, se recorta el texto de la persona, nunca la cotización.
 * @param {string|undefined} mensaje contenido actual del campo
 * @param {string} resumen salida de `resumenMensaje`
 * @param {number} [max]
 * @returns {string}
 */
export function fusionarResumen(mensaje, resumen, max = MAX_MENSAJE) {
  const actual = String(mensaje ?? '');
  let resto = actual;
  const salto = actual.indexOf('\n');
  const primera = salto === -1 ? actual : actual.slice(0, salto);
  if (LINEA_RESUMEN.test(primera)) resto = salto === -1 ? '' : actual.slice(salto + 1);
  if (resto.trim() === '') return resumen.slice(0, max);
  const cabeza = `${resumen}\n`;
  const lugar = max - cabeza.length;
  if (lugar <= 0) return resumen.slice(0, max);
  return cabeza + resto.slice(0, lugar);
}
