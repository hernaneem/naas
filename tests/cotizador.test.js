import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cotizar, LISTA_PRECIOS } from '../js/cotizador.js';

const archivo = JSON.parse(readFileSync(new URL('./casos-cotizador.json', import.meta.url), 'utf8'));
const SUITE = ['plataforma', 'nomina', 'asistencia', 'talento'];
const cot = (colaboradores, modulos = SUITE, ciclo = 'mensual', lista) =>
  cotizar({ colaboradores, modulos, ciclo }, lista);

describe('archivo de casos (compartido con el paquete de V2)', () => {
  test('trae casos con entrada y resultado completos', () => {
    assert.ok(archivo.casos.length >= 60);
    for (const c of archivo.casos) {
      assert.ok(c.nombre && c.entrada && c.esperado, c.nombre);
      assert.ok(Array.isArray(c.esperado.tramos) && c.esperado.tramos.length > 0, c.nombre);
    }
  });

  for (const c of archivo.casos) {
    test(c.nombre, () => {
      assert.deepEqual(cotizar(c.entrada), c.esperado);
    });
  }
});

describe('anclas verificadas a mano', () => {
  test('Suite, 250 colaboradores = $25,875.00 al mes y 500 créditos', () => {
    const r = cot(250);
    assert.equal(r.precioListaPorPersona, 115);
    assert.equal(r.totalMensual, 25875);
    assert.equal(r.creditosIA, 500);
  });
  test('Suite, 30 colaboradores = $5,750.00 (cobra 50) y 150 créditos', () => {
    const r = cot(30);
    assert.equal(r.cobrables, 50);
    assert.equal(r.aplicoMinimo, true);
    assert.equal(r.totalMensual, 5750);
    assert.equal(r.creditosIA, 150);
  });
  test('Suite, 800 colaboradores = $69,862.50 al mes', () => {
    assert.equal(cot(800).totalMensual, 69862.5);
  });
  test('Suite, 40 colaboradores: 150 créditos (mínimo)', () => {
    assert.equal(cot(40).creditosIA, 150);
  });
});

describe('bordes de tramo', () => {
  const importes = (n) => cot(n).tramos.map((t) => [t.colaboradores, t.factor]);
  test('150 y 151', () => {
    assert.deepEqual(importes(150), [[150, 1]]);
    assert.deepEqual(importes(151), [[150, 1], [1, 0.75]]);
  });
  test('500 y 501', () => {
    assert.deepEqual(importes(500), [[150, 1], [350, 0.75]]);
    assert.deepEqual(importes(501), [[150, 1], [350, 0.75], [1, 0.65]]);
  });
  test('1,500 y 1,501', () => {
    assert.deepEqual(importes(1500), [[150, 1], [350, 0.75], [1000, 0.65]]);
    assert.deepEqual(importes(1501), [[150, 1], [350, 0.75], [1000, 0.65], [1, 0.55]]);
  });
  test('2,000 colaboradores', () => {
    assert.deepEqual(importes(2000), [[150, 1], [350, 0.75], [1000, 0.65], [500, 0.55]]);
  });
});

describe('mínimo de colaboradores', () => {
  test('49 cobra 50 y avisa; 50 y 51 no', () => {
    assert.equal(cot(49).cobrables, 50);
    assert.equal(cot(49).aplicoMinimo, true);
    assert.equal(cot(50).aplicoMinimo, false);
    assert.equal(cot(51).cobrables, 51);
  });
  test('1 colaborador es válido y cobra el mínimo', () => {
    assert.equal(cot(1).cobrables, 50);
  });
});

describe('módulos', () => {
  test('la Plataforma es obligatoria aunque no venga', () => {
    const r = cot(100, []);
    assert.equal(r.precioListaPorPersona, 25);
    assert.deepEqual(r.modulos, ['plataforma']);
    assert.deepEqual(cot(100, ['nomina']).modulos, ['plataforma', 'nomina']);
  });
  test('Capacitación no se vende: no suma ni da error', () => {
    const con = cot(100, ['nomina', 'capacitacion']);
    const sin = cot(100, ['nomina']);
    assert.deepEqual(con, sin);
    assert.ok(!con.modulos.includes('capacitacion'));
    const cap = LISTA_PRECIOS.modulos.find((m) => m.clave === 'capacitacion');
    assert.equal(cap.precio, 25);
    assert.equal(cap.disponible, false);
  });
  test('módulos repetidos no se cobran dos veces', () => {
    assert.equal(cot(100, ['nomina', 'nomina']).precioListaPorPersona, 60);
  });
  test('la lista vigente trae los precios y planes de D8 y D12', () => {
    const p = Object.fromEntries(LISTA_PRECIOS.modulos.map((m) => [m.clave, m.precio]));
    assert.deepEqual(p, { plataforma: 25, nomina: 35, asistencia: 30, talento: 25, capacitacion: 25 });
    const suma = (clave) => LISTA_PRECIOS.planes.find((x) => x.clave === clave).modulos
      .reduce((s, m) => s + p[m], 0);
    assert.deepEqual(
      ['asistencia', 'nomina', 'operacion', 'suite'].map(suma), [55, 60, 90, 115]);
  });
});

describe('ciclo anual', () => {
  test('anual = mensual x 12 x 0.85 y se paga el anual', () => {
    const r = cot(250, SUITE, 'anual');
    assert.equal(r.totalMensual, 25875);
    assert.equal(r.totalAnual, 263925);
    assert.equal(r.totalAPagar, 263925);
    assert.equal(r.precioEfectivoPorColaborador, 87.98);
  });
  test('mensual: se paga el mensual', () => {
    const r = cot(250);
    assert.equal(r.totalAPagar, r.totalMensual);
    assert.equal(r.precioEfectivoPorColaborador, 103.5);
  });
});

describe('consistencia', () => {
  test('la suma de tramos es exactamente el total mensual, en todo el rango', () => {
    for (let n = 1; n <= 2100; n++) {
      for (const mods of [SUITE, ['nomina'], ['asistencia', 'talento']]) {
        const r = cot(n, mods);
        const centavos = r.tramos.reduce((s, t) => s + Math.round(t.importe * 100), 0);
        assert.equal(centavos, Math.round(r.totalMensual * 100), `${n}`);
        assert.equal(r.tramos.reduce((s, t) => s + t.colaboradores, 0), r.cobrables);
      }
    }
  });
  test('los importes salen con dos decimales como máximo', () => {
    const r = cot(777, SUITE, 'anual');
    for (const v of [r.totalMensual, r.totalAnual, r.precioEfectivoPorColaborador,
      ...r.tramos.map((t) => t.importe)]) {
      assert.equal(Math.round(v * 100) / 100, v);
    }
  });
});

describe('otra lista de precios', () => {
  test('cambiar precios, tramos, mínimo y descuento cambia el resultado', () => {
    const lista = {
      ...LISTA_PRECIOS,
      modulos: LISTA_PRECIOS.modulos.map((m) => (m.clave === 'plataforma' ? { ...m, precio: 40 } : m)),
      minimoColaboradores: 10,
      descuentoAnual: 0.2,
      tramos: [{ hasta: 100, factor: 1 }, { hasta: null, factor: 0.5 }],
    };
    const r = cot(200, ['plataforma'], 'anual', lista);
    assert.equal(r.precioListaPorPersona, 40);
    assert.equal(r.totalMensual, 100 * 40 + 100 * 20);
    assert.equal(r.totalAnual, 6000 * 12 * 0.8);
    assert.equal(cot(5, ['plataforma'], 'mensual', lista).cobrables, 10);
    assert.notEqual(cot(200, ['plataforma']).totalMensual, r.totalMensual);
  });
  test('no modifica la lista vigente ni la lista recibida', () => {
    const antes = JSON.stringify(LISTA_PRECIOS);
    cot(300);
    assert.equal(JSON.stringify(LISTA_PRECIOS), antes);
    assert.ok(Object.isFrozen(LISTA_PRECIOS));
  });
});

describe('entradas inválidas (lanzan error claro)', () => {
  const malos = [0, -5, 10.5, '100', null, undefined, NaN, Infinity];
  for (const n of malos) {
    test(`colaboradores = ${String(n)}`, () => {
      assert.throws(() => cot(n), /colaboradores/);
    });
  }
  test('módulo desconocido', () => {
    assert.throws(() => cot(100, ['nomina', 'magia']), /módulo.*magia/i);
  });
  test('módulos que no es lista', () => {
    assert.throws(() => cot(100, 'nomina'), /módulos/);
  });
  test('ciclo desconocido', () => {
    assert.throws(() => cot(100, SUITE, 'semanal'), /ciclo/);
  });
  test('sin argumento', () => {
    assert.throws(() => cotizar(), /entrada/);
  });
});
