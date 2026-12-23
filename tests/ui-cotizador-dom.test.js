// js/ui-cotizador.js con un DOM mínimo (tests/dom-falso.js): el comportamiento de los controles que no
// se ve en el HTML ni en la parte pura. Cada prueba carga el módulo de nuevo (consulta ?n= distinta).
import { test, describe, beforeEach, afterEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { crearDocumento } from './dom-falso.js';

const IDS = [
  'cot-app', 'cot-colaboradores', 'cot-deslizador', 'cot-aviso', 'cot-nota-minimo', 'cot-anual', 'cot-detalle',
  'cot-hablemos', 'cot-resumen-vivo', 'cot-filas', 'cot-total', 'cot-total-unidad', 'cot-anual-total',
  'cot-promedio', 'cot-lista', 'cot-creditos', 'cot-hablemos-titulo', 'cot-hablemos-frase', 'cot-demo',
  'cot-resultado', 'cot-barra', 'cot-barra-monto', 'cot-barra-unidad', 'lead-mensaje',
];

let n = 0;
let doc;

/** Carga una instancia nueva del módulo sobre un documento falso y devuelve los elementos. */
async function montar() {
  doc = crearDocumento({ existentes: IDS });
  globalThis.document = doc;
  await import(`../js/ui-cotizador.js?n=${++n}`);
  const e = (id) => doc.elemento(id);
  return { campo: e('cot-colaboradores'), deslizador: e('cot-deslizador'), aviso: e('cot-aviso'), e };
}

/** Lo que hace el navegador al teclear un valor y salir del campo con Tab: input, change y blur. */
function teclearYSalir(campo, valor) {
  campo.value = valor;
  campo.disparar('input');
  campo.disparar('change');
  campo.disparar('blur');
}

beforeEach(() => mock.timers.enable({ apis: ['setTimeout'] }));
afterEach(() => {
  mock.timers.reset();
  delete globalThis.document;
});

describe('aviso del campo de colaboradores', () => {
  test('99999 + Tab: el aviso permanece tras change y blur, sin aria-invalid', async () => {
    const { campo, aviso } = await montar();
    teclearYSalir(campo, '99999');
    assert.equal(campo.value, '20000');
    assert.equal(aviso.textContent, 'Ajustamos el número a 20,000.');
    assert.equal(campo.hasAttribute('aria-invalid'), false);
  });

  test('0 + Tab: ajusta a 1 y lo dice con las palabras del ajuste, no del mínimo del cobro', async () => {
    const { campo, aviso } = await montar();
    teclearYSalir(campo, '0');
    assert.equal(campo.value, '1');
    assert.equal(aviso.textContent, 'Ajustamos el número a 1.');
    assert.equal(campo.hasAttribute('aria-invalid'), false);
  });

  test('decimal + Tab: 120.6 queda en 121 con su aviso', async () => {
    const { campo, aviso } = await montar();
    teclearYSalir(campo, '120.6');
    assert.equal(campo.value, '121');
    assert.equal(aviso.textContent, 'Ajustamos el número a 121.');
    assert.equal(campo.hasAttribute('aria-invalid'), false);
  });

  test('campo vacío + Tab: vuelve al último valor y el aviso sigue', async () => {
    const { campo, aviso } = await montar();
    teclearYSalir(campo, '');
    assert.equal(campo.value, '200');
    assert.match(aviso.textContent, /de 1 a 20,000/);
    assert.equal(campo.hasAttribute('aria-invalid'), false);
  });

  test('solo blur, sin change (no se editó): no inventa ni borra nada', async () => {
    const { campo, aviso } = await montar();
    campo.disparar('blur');
    assert.equal(aviso.textContent, '');
    assert.equal(campo.value, '200');
  });

  test('el aviso se quita cuando la persona vuelve a escribir', async () => {
    const { campo, aviso } = await montar();
    teclearYSalir(campo, '99999');
    assert.notEqual(aviso.textContent, '');
    campo.value = '3';
    campo.disparar('input');
    assert.equal(aviso.textContent, '');
  });

  test('el aviso se quita cuando se mueve el deslizador', async () => {
    const { campo, deslizador, aviso } = await montar();
    teclearYSalir(campo, '0');
    assert.notEqual(aviso.textContent, '');
    deslizador.value = '300';
    deslizador.disparar('input');
    assert.equal(aviso.textContent, '');
    assert.equal(campo.value, '300');
  });
});

describe('resultado y barra fija', () => {
  test('con el mínimo aplicado no se muestra el promedio (la nota del mínimo ya lo explica)', async () => {
    const { campo, e } = await montar();
    assert.equal(e('cot-promedio').hidden, false, 'con 200 colaboradores sí hay promedio');
    assert.match(e('cot-promedio').textContent, /por colaborador, en promedio/);
    teclearYSalir(campo, '10');
    assert.equal(e('cot-promedio').hidden, true);
    assert.equal(e('cot-nota-minimo').hidden, false);
  });

  test('la barra repite el total de la tarjeta y cambia con los módulos', async () => {
    const { e } = await montar();
    const total = e('cot-total').textContent;
    assert.ok(total.startsWith('$'), total);
    assert.equal(e('cot-barra-monto').textContent, total);
    assert.equal(e('cot-barra-unidad').hidden, false);
  });

  test('arriba de 2,000 la barra dice Hablemos y no la unidad', async () => {
    const { campo, e } = await montar();
    teclearYSalir(campo, '3500');
    assert.equal(e('cot-barra-monto').textContent, 'Hablemos');
    assert.equal(e('cot-barra-unidad').hidden, true);
  });

  test('el resumen anunciado trae la nota del mínimo cuando aplica', async () => {
    const { campo, e } = await montar();
    teclearYSalir(campo, '10');
    mock.timers.tick(600);
    assert.match(e('cot-resumen-vivo').textContent, /La mensualidad mínima equivale a 50 colaboradores\.$/);
  });
});
