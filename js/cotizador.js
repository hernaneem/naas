// Cotizador de precios de NaaS. Módulo puro: sin DOM, sin `window` ni `document`, sin dependencias.
// Spec: docs/specs/2026-12-22-rediseno-v2-y-precios.md (D8 a D12, D16, T3 y T4).
// Los casos de prueba viven en tests/casos-cotizador.json y los comparte el paquete de precios de V2.
//
// Todos los importes son pesos MXN ANTES de IVA.
//
// Regla de redondeo: todo el cálculo interno es en centavos enteros. Cada importe de tramo se
// redondea al centavo (mitad hacia arriba) y el total mensual es la SUMA de esos importes ya
// redondeados, así el desglose siempre suma exactamente el total. El total anual se redondea una
// sola vez (mensual x 12 x (1 - descuento)), y el precio efectivo se redondea al final.

function congelar(o) {
  Object.values(o).forEach((v) => { if (v && typeof v === 'object') congelar(v); });
  return Object.freeze(o);
}

// Lista de precios vigente (datos, no código). Precio por colaborador activo al mes.
export const LISTA_PRECIOS = congelar({
  // `obligatorio`: siempre cuenta. `disponible: false`: se muestra pero no se vende ni suma.
  modulos: [
    { clave: 'plataforma', nombre: 'Plataforma de RH', precio: 25, obligatorio: true, disponible: true },
    { clave: 'nomina', nombre: 'Nómina', precio: 35, obligatorio: false, disponible: true },
    { clave: 'asistencia', nombre: 'Asistencia', precio: 30, obligatorio: false, disponible: true },
    { clave: 'talento', nombre: 'Talento', precio: 25, obligatorio: false, disponible: true },
    { clave: 'capacitacion', nombre: 'Capacitación', precio: 25, obligatorio: false, disponible: false },
  ],
  // Descuento por volumen escalonado (D9). `hasta` es el último colaborador del tramo (null = sin tope).
  tramos: [
    { hasta: 150, factor: 1 },
    { hasta: 500, factor: 0.75 },
    { hasta: 1500, factor: 0.65 },
    { hasta: null, factor: 0.55 },
  ],
  minimoColaboradores: 50, // D10
  descuentoAnual: 0.15, // D10: pago anual por adelantado
  // D11: con el módulo `modulo`, `porColaborador` créditos de IA al mes por colaborador, con `minimo`.
  creditos: { modulo: 'talento', porColaborador: 2, minimo: 150 },
  // D12: planes armados, al mismo precio que sus módulos sueltos (Asistencia 55, Nómina 60, Operación 90, Suite 115).
  planes: [
    { clave: 'asistencia', nombre: 'Asistencia', modulos: ['plataforma', 'asistencia'] },
    { clave: 'nomina', nombre: 'Nómina', modulos: ['plataforma', 'nomina'] },
    { clave: 'operacion', nombre: 'Operación', modulos: ['plataforma', 'nomina', 'asistencia'] },
    { clave: 'suite', nombre: 'Suite', modulos: ['plataforma', 'nomina', 'asistencia', 'talento'] },
  ],
});

const CICLOS = ['mensual', 'anual'];
const aPesos = (centavos) => centavos / 100;

/**
 * Cotiza antes de IVA.
 *
 * @param {{colaboradores: number, modulos: string[], ciclo?: 'mensual'|'anual'}} entrada
 *   `colaboradores`: entero >= 1 (menos del mínimo se cobra el mínimo). Sin tope superior aquí:
 *   el "Hablemos" arriba de 2,000 es decisión de la página.
 *   `modulos`: claves elegidas. La Plataforma siempre cuenta (aunque no venga); repetidas se
 *   cuentan una vez; un módulo con `disponible: false` (Capacitación) se ignora sin error.
 *   `ciclo`: 'mensual' (por omisión) o 'anual'.
 * @param {typeof LISTA_PRECIOS} [lista] lista de precios; por omisión la vigente.
 * @returns {{modulos: string[], colaboradores: number, cobrables: number, aplicoMinimo: boolean,
 *   precioListaPorPersona: number,
 *   tramos: {desde: number, hasta: number|null, colaboradores: number, factor: number,
 *            precioPorPersona: number, importe: number}[],
 *   totalMensual: number, totalAnual: number, ciclo: string, totalAPagar: number,
 *   precioEfectivoPorColaborador: number, creditosIA: number}}
 *   `tramos` solo trae los que tienen colaboradores. `precioEfectivoPorColaborador` es lo pagado al
 *   mes dividido entre los colaboradores cobrables (con descuento anual si el ciclo es anual).
 * @throws {TypeError|RangeError} si la entrada es inválida (mensaje en español).
 */
export function cotizar(entrada, lista = LISTA_PRECIOS) {
  if (!entrada || typeof entrada !== 'object') {
    throw new TypeError('La entrada del cotizador es obligatoria.');
  }
  const { colaboradores, modulos, ciclo = 'mensual' } = entrada;
  if (typeof colaboradores !== 'number' || !Number.isInteger(colaboradores) || colaboradores < 1) {
    throw new RangeError('colaboradores debe ser un número entero de 1 o más.');
  }
  if (!Array.isArray(modulos)) throw new TypeError('módulos debe ser una lista de claves.');
  if (!CICLOS.includes(ciclo)) throw new RangeError(`ciclo inválido: "${ciclo}" (mensual o anual).`);

  const porClave = new Map(lista.modulos.map((m) => [m.clave, m]));
  for (const clave of modulos) {
    if (!porClave.has(clave)) throw new RangeError(`módulo desconocido: "${clave}".`);
  }
  // Orden de la lista de precios; obligatorios siempre; no disponibles nunca.
  const elegidos = lista.modulos.filter(
    (m) => m.disponible && (m.obligatorio || modulos.includes(m.clave)),
  );

  const centavosPorPersona = elegidos.reduce((s, m) => s + Math.round(m.precio * 100), 0);
  const cobrables = Math.max(colaboradores, lista.minimoColaboradores);

  const tramos = [];
  let desde = 1;
  let totalMensualC = 0;
  for (const t of lista.tramos) {
    if (desde > cobrables) break;
    const ultimo = t.hasta === null ? cobrables : Math.min(t.hasta, cobrables);
    const n = ultimo - desde + 1;
    const importeC = Math.round(n * centavosPorPersona * t.factor);
    totalMensualC += importeC;
    tramos.push({
      desde,
      hasta: t.hasta,
      colaboradores: n,
      factor: t.factor,
      precioPorPersona: aPesos(Math.round(centavosPorPersona * t.factor)),
      importe: aPesos(importeC),
    });
    desde = ultimo + 1;
  }

  const totalAnualC = Math.round(totalMensualC * 12 * (1 - lista.descuentoAnual));
  const anual = ciclo === 'anual';
  const mensualEquivalenteC = anual ? totalAnualC / 12 : totalMensualC;
  const { modulo, porColaborador, minimo } = lista.creditos;
  const conCreditos = elegidos.some((m) => m.clave === modulo);

  return {
    modulos: elegidos.map((m) => m.clave),
    colaboradores,
    cobrables,
    aplicoMinimo: colaboradores < lista.minimoColaboradores,
    precioListaPorPersona: aPesos(centavosPorPersona),
    tramos,
    totalMensual: aPesos(totalMensualC),
    totalAnual: aPesos(totalAnualC),
    ciclo,
    totalAPagar: aPesos(anual ? totalAnualC : totalMensualC),
    precioEfectivoPorColaborador: aPesos(Math.round(mensualEquivalenteC / cobrables)),
    creditosIA: conCreditos ? Math.max(minimo, porColaborador * colaboradores) : 0,
  };
}
