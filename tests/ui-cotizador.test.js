// Parte pura del cotizador de la página de precios: estado -> modelo de vista con los textos ya formateados.
// Los importes los calcula js/cotizador.js (cotizar); aquí se comprueba que la vista los muestra tal cual
// y que no inventa ninguno. Criterios de aceptación 2 a 7 de docs/specs/2026-12-22-rediseno-v2-y-precios.md.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { cotizar, LISTA_PRECIOS } from '../js/cotizador.js';
import {
  ESTADO_INICIAL,
  LIMITES,
  MAX_MENSAJE,
  alternarModulo,
  construirVista,
  conCiclo,
  elegirPlan,
  fusionarResumen,
  modulosEfectivos,
  normalizarColaboradores,
  resumenMensaje,
  valorDeslizador,
} from '../js/cotizador-vista.js';

const SUITE = ['plataforma', 'nomina', 'asistencia', 'talento'];
const estado = (colaboradores, modulos = SUITE, ciclo = 'mensual') => ({ colaboradores, modulos, ciclo });

describe('estado inicial', () => {
  test('200 colaboradores, Operación, mensual', () => {
    assert.equal(ESTADO_INICIAL.colaboradores, 200);
    assert.deepEqual(ESTADO_INICIAL.modulos, ['plataforma', 'nomina', 'asistencia']);
    assert.equal(ESTADO_INICIAL.ciclo, 'mensual');
    assert.equal(construirVista(ESTADO_INICIAL).planElegido, 'operacion');
  });
});

describe('criterio 2: 250 colaboradores con la Suite', () => {
  test('el total es el de cotizar, con formato es-MX', () => {
    const v = construirVista(estado(250));
    const r = cotizar({ colaboradores: 250, modulos: SUITE });
    assert.equal(r.totalMensual, 25875);
    assert.equal(v.modo, 'total');
    assert.equal(v.totalTexto, '$25,875');
    assert.match(v.totalUnidad, /MXN/);
    assert.match(v.totalUnidad, /más IVA/);
    assert.equal(v.planElegido, 'suite');
    assert.equal(v.promedioTexto, '$103.50 por colaborador, en promedio');
  });
});

describe('criterio 3: menos de 50 colaboradores', () => {
  test('30 cobra 50 y trae la nota del mínimo', () => {
    const v = construirVista(estado(30));
    assert.equal(v.notaMinimo, 'La mensualidad mínima equivale a 50 colaboradores.');
    assert.equal(v.totalTexto, '$5,750');
    assert.equal(v.filas[0].concepto.startsWith('50 colab.'), true);
  });
  test('con el mínimo no se dice un promedio por colaborador (se paga la mensualidad mínima)', () => {
    assert.equal(construirVista(estado(10)).promedioTexto, '');
    assert.equal(construirVista(estado(49)).promedioTexto, '');
    assert.match(construirVista(estado(50)).promedioTexto, /^\$\d+\.\d{2} por colaborador, en promedio$/);
  });
  test('el resumen que se anuncia incluye la nota del mínimo cuando aplica', () => {
    assert.equal(
      construirVista(estado(10)).resumenVivo,
      '10 colaboradores, plan Suite, pago mensual: $5,750 al mes, más IVA. La mensualidad mínima equivale a 50 colaboradores.',
    );
    assert.equal(construirVista(estado(250)).resumenVivo.includes('mínima'), false);
  });
  test('con 50 o más no hay nota', () => {
    assert.equal(construirVista(estado(50)).notaMinimo, '');
    assert.equal(construirVista(estado(300)).notaMinimo, '');
  });
});

describe('criterio 4: 800 colaboradores', () => {
  test('tres filas de tramo con precio por persona e importe', () => {
    const v = construirVista(estado(800));
    const tramos = v.filas.filter((f) => f.tipo === 'tramo');
    assert.equal(tramos.length, 3);
    assert.deepEqual(tramos.map((f) => f.concepto), [
      '150 colab. × $115.00 · tramo 1 a 150',
      '350 colab. × $86.25 · tramo 151 a 500, 25\u00a0% menos',
      '300 colab. × $74.75 · tramo 501 a 1,500, 35\u00a0% menos',
    ]);
    assert.deepEqual(tramos.map((f) => f.importe), ['$17,250', '$30,187.50', '$22,425']);
    assert.equal(v.totalTexto, '$69,862.50');
  });
  test('los colaboradores de cada tramo llevan separador de miles', () => {
    const tramos = construirVista(estado(2000)).filas.filter((f) => f.tipo === 'tramo');
    assert.equal(tramos[2].concepto, '1,000 colab. × $74.75 · tramo 501 a 1,500, 35\u00a0% menos');
    assert.match(tramos[3].concepto, /^500 colab\. /);
  });
  test('el último tramo dice "en adelante"', () => {
    const tramos = construirVista(estado(2000)).filas.filter((f) => f.tipo === 'tramo');
    assert.equal(tramos.length, 4);
    assert.match(tramos[3].concepto, /tramo 1,501 en adelante, 45\u00a0% menos$/);
  });
});

describe('criterio 5: elegir un plan', () => {
  test('Operación prende plataforma, nómina y asistencia, a $90 por colaborador', () => {
    const e = elegirPlan(estado(200, ['plataforma']), 'operacion');
    assert.deepEqual(e.modulos, ['plataforma', 'nomina', 'asistencia']);
    const v = construirVista(e);
    assert.equal(v.planElegido, 'operacion');
    assert.deepEqual(v.modulos, ['plataforma', 'nomina', 'asistencia']);
    assert.equal(v.listaTexto, 'Precio de lista: $90.00 por colaborador');
  });
  test('cada plan armado da los módulos de la lista de precios', () => {
    for (const plan of LISTA_PRECIOS.planes) {
      const v = construirVista(elegirPlan(ESTADO_INICIAL, plan.clave));
      assert.deepEqual(v.modulos, plan.modulos, plan.clave);
      assert.equal(v.planElegido, plan.clave);
    }
  });
  test('el plan elegido se deriva de los módulos: Operación sin Asistencia es Nómina y sin Nómina ya no hay plan', () => {
    const e = alternarModulo(ESTADO_INICIAL, 'asistencia'); // Operación sin Asistencia = plan Nómina
    assert.equal(construirVista(e).planElegido, 'nomina');
    const e2 = alternarModulo(e, 'nomina'); // solo Plataforma: ningún plan
    assert.equal(construirVista(e2).planElegido, null);
    const e3 = alternarModulo(e2, 'talento'); // Plataforma + Talento: ningún plan
    assert.equal(construirVista(e3).planElegido, null);
  });
  test('un plan desconocido no cambia nada', () => {
    assert.deepEqual(elegirPlan(ESTADO_INICIAL, 'no-existe'), ESTADO_INICIAL);
  });
});

describe('módulos como interruptores', () => {
  test('alternar prende y apaga, sin mutar el estado anterior', () => {
    const e = alternarModulo(ESTADO_INICIAL, 'talento');
    assert.deepEqual(e.modulos, ['plataforma', 'nomina', 'asistencia', 'talento']);
    assert.deepEqual(ESTADO_INICIAL.modulos, ['plataforma', 'nomina', 'asistencia']);
    assert.deepEqual(alternarModulo(e, 'talento').modulos, ['plataforma', 'nomina', 'asistencia']);
  });
  test('la Plataforma no se puede apagar', () => {
    const e = alternarModulo(ESTADO_INICIAL, 'plataforma');
    assert.ok(construirVista(e).modulos.includes('plataforma'));
  });
  test('Capacitación nunca suma aunque se pida', () => {
    const con = construirVista(estado(200, [...SUITE, 'capacitacion']));
    const sin = construirVista(estado(200, SUITE));
    assert.equal(con.totalTexto, sin.totalTexto);
    assert.ok(!con.modulos.includes('capacitacion'));
    assert.equal(con.planElegido, 'suite');
    assert.deepEqual(alternarModulo(ESTADO_INICIAL, 'capacitacion'), ESTADO_INICIAL);
  });
});

describe('criterio 6: créditos de IA', () => {
  test('Talento con 250 colaboradores: 500 créditos', () => {
    assert.equal(construirVista(estado(250)).creditosTexto, '500 créditos al mes, para analizar CVs.');
  });
  test('Talento con 40 colaboradores: 150 créditos (el mínimo)', () => {
    assert.equal(construirVista(estado(40)).creditosTexto, '150 créditos al mes, para analizar CVs.');
  });
  test('sin Talento no hay créditos y se invita a agregarlo', () => {
    const v = construirVista(estado(250, ['plataforma', 'nomina']));
    assert.equal(v.creditosTexto, 'Agrega Talento para recibir créditos de IA cada mes.');
    assert.equal(v.creditos, 0);
  });
  test('los créditos son los de cotizar', () => {
    for (const n of [10, 49, 75, 76, 250, 2000]) {
      const v = construirVista(estado(n));
      assert.equal(v.creditos, cotizar({ colaboradores: n, modulos: SUITE }).creditosIA, String(n));
    }
  });
});

describe('arriba de 2,000: Hablemos', () => {
  test('no muestra total ni desglose, sí la frase y la nota del mínimo vacía', () => {
    const v = construirVista(estado(2001));
    assert.equal(v.modo, 'hablemos');
    assert.equal(v.titulo, 'Hablemos');
    assert.equal(v.frase, 'Con más de 2,000 colaboradores armamos una propuesta a tu medida.');
    assert.equal(v.totalTexto, undefined);
    assert.equal(v.filas, undefined);
    assert.equal(v.notaMinimo, '');
  });
  test('2,000 todavía cotiza', () => {
    assert.equal(construirVista(estado(2000)).modo, 'total');
  });
  test('hasta 20,000 sigue en Hablemos', () => {
    assert.equal(construirVista(estado(20000)).modo, 'hablemos');
  });
});

describe('pago anual', () => {
  test('el total grande es la mensualidad equivalente y debajo va el total del año, ambos de cotizar', () => {
    const v = construirVista(estado(250, SUITE, 'anual'));
    const r = cotizar({ colaboradores: 250, modulos: SUITE, ciclo: 'anual' });
    assert.equal(r.totalAnual, 263925);
    assert.equal(v.totalAnualTexto, '$263,925 al año, en un solo pago, más IVA');
    assert.equal(v.totalTexto, '$21,993.75'); // totalAnual / 12
    assert.equal(v.promedioTexto, `$${r.precioEfectivoPorColaborador.toFixed(2)} por colaborador, en promedio`);
  });
  test('el desglose queda a precio de lista por tramo y suma la fila del descuento', () => {
    const v = construirVista(estado(250, SUITE, 'anual'));
    const descuento = v.filas.find((f) => f.tipo === 'descuento');
    assert.deepEqual(descuento, { tipo: 'descuento', concepto: 'Descuento por pago anual', importe: '−15\u00a0%' });
    assert.equal(v.filas.filter((f) => f.tipo === 'tramo').length, 2);
  });
  test('en mensual no hay total del año ni fila de descuento', () => {
    const v = construirVista(estado(250));
    assert.equal(v.totalAnualTexto, '');
    assert.equal(v.filas.some((f) => f.tipo === 'descuento'), false);
  });
  test('conCiclo cambia solo el ciclo', () => {
    assert.equal(conCiclo(ESTADO_INICIAL, true).ciclo, 'anual');
    assert.equal(conCiclo(ESTADO_INICIAL, false).ciclo, 'mensual');
  });
});

describe('criterio 7: resumen para el mensaje del formulario', () => {
  test('mensual con plan armado', () => {
    assert.equal(resumenMensaje(estado(250)), 'Cotización: 250 colaboradores · Suite · pago mensual · $25,875 al mes más IVA');
  });
  test('anual con plan armado: mensualidad equivalente y total del año', () => {
    assert.equal(
      resumenMensaje(estado(250, SUITE, 'anual')),
      'Cotización: 250 colaboradores · Suite · pago anual · $21,993.75 al mes más IVA ($263,925 al año)',
    );
  });
  test('combinación sin nombre: lista los módulos', () => {
    assert.equal(
      resumenMensaje(estado(120, ['plataforma', 'talento'])),
      'Cotización: 120 colaboradores · Plataforma de RH + Talento · pago mensual · $6,000 al mes más IVA',
    );
  });
  test('con el mínimo lo dice', () => {
    assert.match(resumenMensaje(estado(30)), /^Cotización: 30 colaboradores · Suite · pago mensual · \$5,750 al mes más IVA \(mínimo de 50 colaboradores\)$/);
  });
  test('más de 2,000: lleva el número real y dice a cotizar', () => {
    assert.equal(resumenMensaje(estado(3500)), 'Cotización: 3,500 colaboradores · Suite · pago mensual · a cotizar');
    assert.equal(resumenMensaje(estado(20000)), 'Cotización: 20,000 colaboradores · Suite · pago mensual · a cotizar');
  });
  test('un colaborador va en singular', () => {
    assert.match(resumenMensaje(estado(1)), /^Cotización: 1 colaborador · /);
  });
});

describe('fusionar el resumen con el mensaje que ya hay', () => {
  const R1 = 'Cotización: 250 colaboradores · Suite · pago mensual · $25,875 al mes más IVA';
  const R2 = 'Cotización: 300 colaboradores · Suite · pago anual · $26,000 al mes más IVA ($312,000 al año)';
  test('mensaje vacío o en blanco: queda solo el resumen', () => {
    assert.equal(fusionarResumen('', R1), R1);
    assert.equal(fusionarResumen('   \n ', R1), R1);
    assert.equal(fusionarResumen(undefined, R1), R1);
  });
  test('con texto previo: el resumen va antepuesto, en su propia línea, y el texto no se toca', () => {
    assert.equal(fusionarResumen('Somos una constructora con obra en tres estados.', R1), `${R1}\nSomos una constructora con obra en tres estados.`);
  });
  test('con una cotización anterior: la sustituye y conserva lo demás', () => {
    const previo = `${R1}\nSomos una constructora.`;
    assert.equal(fusionarResumen(previo, R2), `${R2}\nSomos una constructora.`);
  });
  test('si solo había una cotización anterior, queda la nueva', () => {
    assert.equal(fusionarResumen(R1, R2), R2);
  });
  test('un mensaje de la persona que empieza con "Cotización:" no es una cotización anterior: se conserva', () => {
    const suyo = 'Cotización: quiero saber si incluye el timbrado\ny también el IDSE.';
    assert.equal(fusionarResumen(suyo, R1), `${R1}\n${suyo}`);
    assert.equal(fusionarResumen('Cotización: ', R1), `${R1}\nCotización: `);
  });
  test('reconoce todas las formas de la línea que genera resumenMensaje (mínimo, anual, a cotizar)', () => {
    const nueva = 'Cotización: 120 colaboradores · Suite · pago mensual · $12,000 al mes más IVA';
    for (const e of [estado(30), estado(250, SUITE, 'anual'), estado(3500), estado(120, ['plataforma', 'talento']), estado(1)]) {
      const linea = resumenMensaje(e);
      assert.equal(fusionarResumen(`${linea}\nNota.`, nueva), `${nueva}\nNota.`, linea);
    }
  });
  test('es idempotente: aplicarlo dos veces da lo mismo', () => {
    const una = fusionarResumen('Hola', R1);
    assert.equal(fusionarResumen(una, R1), una);
  });
  test('respeta el tope de 2,000 caracteres recortando el texto de la persona, no la cotización', () => {
    const largo = 'a'.repeat(3000);
    const r = fusionarResumen(largo, R1);
    assert.equal(r.length, MAX_MENSAJE);
    assert.ok(r.startsWith(`${R1}\n`));
    const r2 = fusionarResumen(`${R1}\n${largo}`, R2);
    assert.equal(r2.length, MAX_MENSAJE);
    assert.ok(r2.startsWith(`${R2}\n`));
  });
  test('un mensaje justo en el tope sin cotización previa también cabe', () => {
    assert.equal(fusionarResumen('b'.repeat(MAX_MENSAJE), R1).length, MAX_MENSAJE);
  });
});

describe('entrada de colaboradores', () => {
  const norm = (x, anterior = 200) => normalizarColaboradores(x, anterior);
  test('un entero válido pasa tal cual', () => {
    assert.deepEqual(norm('250'), { valor: 250, valido: true, ajustado: false, aviso: '' });
    assert.equal(norm(250).valor, 250);
    assert.equal(norm(' 1,250 ').valor, 1250);
  });
  test('vacío o texto: conserva el último válido y avisa', () => {
    for (const x of ['', '   ', 'abc', '12abc', null, undefined, NaN]) {
      const r = norm(x, 340);
      assert.equal(r.valor, 340, String(x));
      assert.equal(r.valido, false, String(x));
      assert.match(r.aviso, /1 a 20,000/, String(x));
    }
  });
  test('0 y negativos se ajustan al mínimo', () => {
    for (const x of ['0', '-5', -1, 0]) {
      const r = norm(x);
      assert.equal(r.valor, 1, String(x));
      assert.equal(r.ajustado, true, String(x));
      assert.match(r.aviso, /1/);
    }
  });
  test('un decimal se redondea a entero', () => {
    const r = norm('250.6');
    assert.equal(r.valor, 251);
    assert.equal(r.ajustado, true);
    assert.notEqual(r.aviso, '');
  });
  test('arriba de 20,000 se ajusta al tope', () => {
    const r = norm('25,000');
    assert.equal(r.valor, 20000);
    assert.equal(r.ajustado, true);
    assert.match(r.aviso, /20,000/);
    assert.equal(norm('20000').ajustado, false);
  });
  test('un valor normalizado siempre se puede cotizar', () => {
    for (const x of ['', '0', '-3', '7.2', 'zzz', '99999', '1']) {
      const { valor } = norm(x);
      assert.doesNotThrow(() => cotizar({ colaboradores: valor, modulos: SUITE }), String(x));
    }
  });
});

describe('avisos del ajuste del campo de colaboradores', () => {
  test('dicen a qué número se ajustó, sin hablar del "mínimo" del cobro', () => {
    assert.equal(normalizarColaboradores('0').aviso, 'Ajustamos el número a 1.');
    assert.equal(normalizarColaboradores('-4').aviso, 'Ajustamos el número a 1.');
    assert.equal(normalizarColaboradores('99999').aviso, 'Ajustamos el número a 20,000.');
    assert.equal(normalizarColaboradores('120.6').aviso, 'Ajustamos el número a 121.');
    assert.equal(normalizarColaboradores('1,250').aviso, '');
  });
});

describe('módulos efectivos', () => {
  test('salen de lo que cotizar() cuenta: obligatorios, elegidos y disponibles, en orden de la lista', () => {
    assert.deepEqual(modulosEfectivos(['talento', 'nomina']), ['plataforma', 'nomina', 'talento']);
    assert.deepEqual(modulosEfectivos([]), ['plataforma']);
    assert.deepEqual(modulosEfectivos(['capacitacion', 'nomina', 'nomina']), ['plataforma', 'nomina']);
  });
  test('una clave desconocida o una entrada que no es lista se ignora sin error', () => {
    assert.deepEqual(modulosEfectivos(['nomina', 'no-existe']), ['plataforma', 'nomina']);
    assert.deepEqual(modulosEfectivos(undefined), ['plataforma']);
  });
});

describe('deslizador', () => {
  test('el rango es de 10 a 2,000 con paso de 10', () => {
    assert.equal(LIMITES.deslizadorMin, 10);
    assert.equal(LIMITES.deslizadorMax, 2000);
    assert.equal(LIMITES.deslizadorPaso, 10);
    assert.equal(LIMITES.colaboradoresMin, 1);
    assert.equal(LIMITES.colaboradoresMax, 20000);
  });
  test('su valor se ajusta al rango y al paso', () => {
    assert.equal(valorDeslizador(1), 10);
    assert.equal(valorDeslizador(37), 40);
    assert.equal(valorDeslizador(250), 250);
    assert.equal(valorDeslizador(2000), 2000);
    assert.equal(valorDeslizador(5000), 2000);
  });
});

describe('anuncio para lectores de pantalla', () => {
  test('resumen breve del resultado', () => {
    assert.equal(
      construirVista(estado(250)).resumenVivo,
      '250 colaboradores, plan Suite, pago mensual: $25,875 al mes, más IVA.',
    );
    assert.equal(
      construirVista(estado(3000)).resumenVivo,
      'Con más de 2,000 colaboradores armamos una propuesta a tu medida.',
    );
  });
});
