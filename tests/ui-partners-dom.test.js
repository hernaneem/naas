// js/ui-partners.js con un DOM mínimo (tests/dom-falso.js): fila elegida, aviso y anuncio con retraso.
import { test, beforeEach, afterEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { crearDocumento, ElementoFalso } from './dom-falso.js';

const IDS = [
  'calc-formulario', 'calc-clientes', 'calc-colaboradores', 'calc-clientes-valor', 'calc-colaboradores-valor',
  'calc-resumen', 'calc-nivel-nombre', 'calc-mensual', 'calc-anual', 'calc-niveles', 'calc-aviso', 'calc-resumen-vivo',
];
const CLAVES = ['referidor', 'presentador', 'activo'];

let n = 0;

/** Monta el módulo sobre un documento falso con los tres niveles y sus radios. */
async function montar() {
  const doc = crearDocumento({ existentes: IDS });
  const filas = {};
  for (const clave of CLAVES) {
    const fila = new ElementoFalso();
    const mensual = new ElementoFalso();
    const anual = new ElementoFalso();
    fila.querySelector = (selector) => (selector === '[data-mensual]' ? mensual : selector === '[data-anual]' ? anual : null);
    filas[clave] = fila;
  }
  doc.elemento('calc-niveles').querySelector = (selector) => filas[selector.match(/data-nivel="(\w+)"/)?.[1]] ?? null;
  const radios = CLAVES.map((clave) => Object.assign(new ElementoFalso(), { value: clave, checked: clave === 'activo' }));
  doc.elemento('calc-formulario').querySelectorAll = () => radios;
  doc.elemento('calc-clientes').value = '5';
  doc.elemento('calc-colaboradores').value = '50';
  globalThis.document = doc;
  await import(`../js/ui-partners.js?n=${++n}`);
  return { e: (id) => doc.elemento(id), filas, radios };
}

beforeEach(() => mock.timers.enable({ apis: ['setTimeout'] }));
afterEach(() => {
  mock.timers.reset();
  delete globalThis.document;
});

test('la fila del nivel elegido se marca con aria-current="true" además de su clase', async () => {
  const { filas, radios, e } = await montar();
  assert.equal(filas.activo.getAttribute('aria-current'), 'true');
  assert.equal(filas.referidor.hasAttribute('aria-current'), false);
  assert.equal(filas.activo.classList.contains('is-selected'), true);
  radios[0].checked = true;
  radios[2].checked = false;
  e('calc-formulario').disparar('change');
  assert.equal(filas.referidor.getAttribute('aria-current'), 'true');
  assert.equal(filas.activo.hasAttribute('aria-current'), false);
  assert.equal(filas.activo.classList.contains('is-selected'), false);
});

test('los importes de 5 clientes de 50 colaboradores no cambian', async () => {
  const { filas, e } = await montar();
  assert.equal(filas.referidor.querySelector('[data-mensual]').textContent, '$2,875');
  assert.equal(filas.presentador.querySelector('[data-mensual]').textContent, '$4,312');
  assert.equal(filas.activo.querySelector('[data-mensual]').textContent, '$5,750');
  assert.equal(e('calc-mensual').textContent, '$5,750');
  assert.equal(e('calc-anual').textContent, '$69,000');
});

test('la región viva anuncia con retraso, una sola vez tras el último paso del deslizador', async () => {
  const { e } = await montar();
  const vivo = e('calc-resumen-vivo');
  mock.timers.tick(600);
  const inicial = vivo.textContent;
  assert.match(inicial, /Partner Activo/);
  assert.match(inicial, /\$5,750 al mes/);
  for (const valor of ['6', '7', '8']) {
    e('calc-clientes').value = valor;
    e('calc-formulario').disparar('input');
    mock.timers.tick(200);
  }
  assert.equal(vivo.textContent, inicial, 'mientras se mueve el control no se anuncia nada');
  mock.timers.tick(400);
  assert.notEqual(vivo.textContent, inicial);
  assert.match(vivo.textContent, /8 clientes/);
});

test('el resumen visible dice cuántos clientes y de cuántos colaboradores', async () => {
  const { e } = await montar();
  assert.equal(e('calc-resumen').textContent, '5 clientes de 50 colaboradores cada uno');
});
