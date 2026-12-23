// Partners (ticket #39): la comisión sale de la lista vigente (Suite) y la página escrita coincide con la función.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LISTA_PRECIOS } from '../js/cotizador.js';
import {
  NIVELES, LIMITES, modulosDeReferencia, mensualidadCliente, comisionCartera, normalizarEntrada, modeloVista,
} from '../js/partners.js';

const leer = (ruta) => readFileSync(new URL(`../${ruta}`, import.meta.url), 'utf8');
const html = leer('partners.html');
const sinComunes = html.replace(/<!-- comun:(\w+) -->[\s\S]*?<!-- \/comun:\1 -->/g, '');
const pesos = (n) => `$${n.toLocaleString('en-US')}`;

// ---- Función pura ----

test('5 clientes de 50 colaboradores: $2,875, $4,312 y $5,750 al mes para 10, 15 y 20 %', () => {
  const mensual = NIVELES.map((n) => comisionCartera({ clientes: 5, colaboradores: 50, porcentaje: n.porcentaje }).mensual);
  assert.deepEqual(NIVELES.map((n) => n.porcentaje), [10, 15, 20]);
  assert.deepEqual(mensual, [2875, 4312, 5750]);
});

test('el anual es el mensual ya redondeado por 12', () => {
  const c = comisionCartera({ clientes: 5, colaboradores: 50, porcentaje: 15 });
  assert.equal(c.anual, 4312 * 12);
});

test('el redondeo es hacia abajo al peso, sobre el total de la cartera', () => {
  // 15 % de 5,750 = 862.50 por cliente; 5 clientes = 4,312.50 -> 4,312 (redondear por cliente daría 4,310)
  assert.equal(comisionCartera({ clientes: 1, colaboradores: 50, porcentaje: 15 }).mensual, 862);
  assert.equal(comisionCartera({ clientes: 5, colaboradores: 50, porcentaje: 15 }).mensual, 4312);
});

test('un cliente de 10 colaboradores cobra sobre el mínimo de 50', () => {
  const c = comisionCartera({ clientes: 1, colaboradores: 10, porcentaje: 20 });
  assert.equal(c.mensualidadCliente, 5750);
  assert.equal(c.aplicoMinimo, true);
  assert.equal(c.mensual, 1150);
});

test('un cliente de 200 colaboradores usa la mensualidad escalonada de cotizar, no 200 por precio de lista', () => {
  // 150 x 115 + 50 x 115 x 0.75 = 17,250 + 4,312.50 = 21,562.50
  assert.equal(mensualidadCliente(200), 21562.5);
  assert.notEqual(mensualidadCliente(200), 200 * 115);
  const c = comisionCartera({ clientes: 1, colaboradores: 200, porcentaje: 20 });
  assert.equal(c.mensual, 4312); // 20 % de 21,562.50 = 4,312.50 -> 4,312
  assert.equal(c.aplicoMinimo, false);
});

test('el precio de referencia es el plan Suite de la lista, no un número copiado', () => {
  assert.deepEqual(modulosDeReferencia(), LISTA_PRECIOS.planes.find((p) => p.clave === 'suite').modulos);
  const alterna = JSON.parse(JSON.stringify(LISTA_PRECIOS));
  alterna.modulos.find((m) => m.clave === 'nomina').precio = 100; // Suite = 25 + 100 + 30 + 25 = 180
  assert.equal(mensualidadCliente(50, alterna), 9000);
  assert.equal(comisionCartera({ clientes: 5, colaboradores: 50, porcentaje: 10 }, alterna).mensual, 4500);
  assert.notEqual(comisionCartera({ clientes: 5, colaboradores: 50, porcentaje: 10 }).mensual, 4500);
  const sinSuite = { ...LISTA_PRECIOS, planes: LISTA_PRECIOS.planes.filter((p) => p.clave !== 'suite') };
  assert.throws(() => mensualidadCliente(50, sinSuite), /Suite/);
});

test('entradas inválidas se rechazan con un error en español', () => {
  const base = { clientes: 5, colaboradores: 50, porcentaje: 10 };
  for (const malo of [0, -1, 1.5, '5', NaN, null, undefined]) {
    assert.throws(() => comisionCartera({ ...base, clientes: malo }), RangeError, `clientes ${malo}`);
    assert.throws(() => comisionCartera({ ...base, colaboradores: malo }), RangeError, `colaboradores ${malo}`);
  }
  for (const malo of [0, -5, 10.5, '10', NaN, 101]) {
    assert.throws(() => comisionCartera({ ...base, porcentaje: malo }), RangeError, `porcentaje ${malo}`);
  }
  assert.throws(() => comisionCartera(), TypeError);
});

test('normalizarEntrada acota y redondea lo que llega de los controles', () => {
  assert.deepEqual(normalizarEntrada({ clientes: '7', colaboradores: '120', nivel: 'presentador' }),
    { clientes: 7, colaboradores: 120, nivel: 'presentador' });
  assert.deepEqual(normalizarEntrada({ clientes: '0', colaboradores: '5', nivel: 'x' }),
    { clientes: 1, colaboradores: 10, nivel: 'activo' });
  assert.deepEqual(normalizarEntrada({ clientes: 99, colaboradores: 9999 }),
    { clientes: 30, colaboradores: 500, nivel: 'activo' });
  assert.deepEqual(normalizarEntrada({ clientes: 'abc', colaboradores: '', nivel: undefined }),
    { clientes: 5, colaboradores: 50, nivel: 'activo' });
  assert.deepEqual(normalizarEntrada({ clientes: '3.6', colaboradores: '54', nivel: 'referidor' }),
    { clientes: 4, colaboradores: 50, nivel: 'referidor' });
  assert.deepEqual(normalizarEntrada(), { clientes: 5, colaboradores: 50, nivel: 'activo' });
});

test('el modelo de vista trae los textos ya formateados en es-MX', () => {
  const v = modeloVista({ clientes: 5, colaboradores: 50, nivel: 'presentador' });
  assert.deepEqual(v.niveles.map((n) => n.mensual), ['$2,875', '$4,312', '$5,750']);
  assert.deepEqual(v.niveles.map((n) => n.anual), ['$34,500', '$51,744', '$69,000']);
  assert.deepEqual(v.niveles.map((n) => n.seleccionado), [false, true, false]);
  assert.equal(v.seleccionado.clave, 'presentador');
  assert.equal(v.seleccionado.mensual, '$4,312');
  assert.equal(v.clientesTexto, '5 clientes');
  assert.equal(v.colaboradoresTexto, '50 colaboradores');
  assert.equal('mensualidadCliente' in v, false, 'la vista no trae campos que nadie pinta');
  assert.equal(v.aviso, '');
  assert.equal(modeloVista({ clientes: 1, colaboradores: 10 }).clientesTexto, '1 cliente');
  assert.match(modeloVista({ clientes: 1, colaboradores: 10 }).aviso, /50 colaboradores/);
});

test('el modelo de vista normaliza entradas fuera de rango y usa la lista que se le pase', () => {
  assert.equal(modeloVista({ clientes: '999', colaboradores: '1' }).clientesTexto, '30 clientes');
  const alterna = JSON.parse(JSON.stringify(LISTA_PRECIOS));
  alterna.modulos.find((m) => m.clave === 'nomina').precio = 100;
  assert.equal(modeloVista({ clientes: 5, colaboradores: 50 }, alterna).niveles[0].mensual, '$4,500');
});

// ---- Página ----

test('los ejemplos escritos de la página son exactamente lo que devuelve la función para 5 x 50', () => {
  for (const n of NIVELES) {
    const c = comisionCartera({ clientes: 5, colaboradores: 50, porcentaje: n.porcentaje });
    assert.ok(sinComunes.includes(`${pesos(c.mensual)}<small>/mes</small>`), `falta ${pesos(c.mensual)}/mes (${n.porcentaje} %)`);
    assert.ok(sinComunes.includes(`${pesos(c.anual)} al año`), `falta ${pesos(c.anual)} al año (${n.porcentaje} %)`);
    assert.match(sinComunes, new RegExp(`${n.porcentaje}(?:\\s|&nbsp;|\\u00a0)%`), `falta el ${n.porcentaje} %`);
  }
});

test('el estado inicial de la calculadora escrita coincide con la función', () => {
  const v = modeloVista({ clientes: 5, colaboradores: 50 });
  for (const n of v.niveles) {
    assert.ok(sinComunes.includes(`>${n.mensual}<`), `falta ${n.mensual} en la calculadora`);
    assert.ok(sinComunes.includes(`>${n.anual}<`), `falta ${n.anual} en la calculadora`);
  }
});

test('trae el perfil nuevo y ninguna mención a Aspel, NOI ni Buk ni a los importes viejos', () => {
  assert.match(sinComunes, /Distribuidores de software de nómina/);
  assert.doesNotMatch(html, /\b(?:aspel|noi|buk)\b/i);
  assert.doesNotMatch(html, /\$3,750|\$45,000|\$1,875|\$2,810|\$22,500|\$33,750/);
});

test('el texto público no conserva las faltas conocidas', () => {
  for (const falta of ['CÓmo', 'Conviertete', 'lÍmites', 'Maxima', 'escribenos', 'Mexico', 'unico', 'cuanto puedes']) {
    assert.ok(!sinComunes.includes(falta), `queda "${falta}"`);
  }
});

test('la calculadora explica su base y liga a /precios', () => {
  assert.match(sinComunes, /Calculado con el plan Suite de la lista vigente, antes de IVA\. La mensualidad mínima de cada cliente equivale a 50 colaboradores\./);
  assert.match(sinComunes, /<a href="\/precios">/);
});

test('todos los ids que usa js/ui-partners.js existen en el HTML', () => {
  const js = leer('js/ui-partners.js');
  const ids = [...js.matchAll(/\$\('([^']+)'\)/g)].map((m) => m[1]);
  assert.ok(ids.length >= 8, `pocos ids detectados: ${ids.join(', ')}`);
  for (const id of ids) assert.match(html, new RegExp(`id="${id}"`), `falta #${id}`);
});

/** Atributos de la etiqueta <input> con ese id, ya como objeto. */
function inputPorId(id) {
  const etiqueta = sinComunes.match(new RegExp(`<input\\b[^>]*\\bid="${id}"[^>]*>`))?.[0];
  assert.ok(etiqueta, `no hay <input id="${id}">`);
  return Object.fromEntries([...etiqueta.matchAll(/\b([a-z-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
}

test('la calculadora tiene deslizadores con etiqueta, grupo de niveles y región en vivo', () => {
  assert.match(sinComunes, /<label for="calc-clientes"/);
  assert.match(sinComunes, /<label for="calc-colaboradores"/);
  assert.equal((sinComunes.match(/type="radio" name="calc-nivel"/g) || []).length, 3);
  assert.match(sinComunes, /<fieldset[^>]*>\s*<legend>/);
  assert.match(sinComunes, /aria-live="polite"/);
});

test('los deslizadores traen name, rango, paso y valor inicial de LIMITES, y usan el componente .rango', () => {
  for (const [id, nombre, limites] of [['calc-clientes', 'clientes', LIMITES.clientes], ['calc-colaboradores', 'colaboradores', LIMITES.colaboradores]]) {
    const input = inputPorId(id);
    assert.equal(input.type, 'range', id);
    assert.equal(input.name, nombre, id);
    assert.equal(Number(input.min), limites.min, `${id}: min`);
    assert.equal(Number(input.max), limites.max, `${id}: max`);
    assert.equal(Number(input.step), limites.paso, `${id}: step`);
    assert.equal(Number(input.value), limites.inicial, `${id}: value`);
    assert.match(input.class, /(?:^|\s)rango(?:\s|$)/, `${id}: clase rango`);
  }
});

test('un solo aspecto de deslizador: partners.css no define uno propio y style.css trae .rango con foco visible', () => {
  assert.doesNotMatch(leer('partners.css'), /slider|type="range"|::-webkit-slider|::-moz-range/);
  assert.doesNotMatch(html, /partners-slider/);
  const sistema = leer('style.css');
  assert.match(sistema, /\.rango\s*\{[^}]*height:\s*44px/);
  assert.match(sistema, /\.rango:focus-visible\s*\{[^}]*outline:/);
});

test('el anuncio en vivo está en una región aparte (con retraso), no en el importe que cambia a cada paso', () => {
  assert.match(sinComunes, /<p class="sr-only" id="calc-resumen-vivo" aria-live="polite" aria-atomic="true"><\/p>/);
  assert.doesNotMatch(sinComunes, /class="partners-calc-principal"[^>]*aria-live/);
});

test('el formulario conserva su contrato', () => {
  assert.match(html, /<section id="contact"/);
  assert.match(html, /<form id="formulario-lead"/);
  for (const nombre of ['nombre', 'empresa', 'correo', 'whatsapp', 'colaboradores', 'mensaje', 'sitio_web']) {
    assert.match(html, new RegExp(`name="${nombre}"`), `falta name="${nombre}"`);
  }
  for (const id of ['lead-nombre', 'lead-empresa', 'lead-correo', 'lead-whatsapp', 'lead-colaboradores', 'lead-mensaje', 'lead-sitio-web']) {
    assert.match(html, new RegExp(`id="${id}"`), `falta #${id}`);
  }
  for (const opcion of ['1–50', '51–200', '201–1000', 'Más de 1000']) assert.ok(html.includes(`<option value="${opcion}">${opcion}</option>`), opcion);
  assert.match(html, /<a href="\/aviso-de-privacidad">aviso de privacidad<\/a>/);
  assert.match(html, /<div class="lead-honeypot" aria-hidden="true">/);
  assert.match(html, /<script type="module" src="\/js\/formulario-lead\.js\?v=\d+"><\/script>/);
  assert.match(html, /<link rel="stylesheet" href="\/leads\.css\?v=\d+">/);
});

test('cabecera: título y descripción propios en rango, un solo h1', () => {
  const titulo = html.match(/<title>([^<]*)<\/title>/)[1];
  const descripcion = html.match(/<meta name="description" content="([^"]*)"/)[1];
  assert.ok(titulo.length >= 10 && titulo.length <= 60, `título de ${titulo.length}`);
  assert.ok(descripcion.length >= 50 && descripcion.length <= 160, `descripción de ${descripcion.length}`);
  assert.equal((html.match(/<h1[\s>]/g) || []).length, 1);
});

test('carga su hoja y su módulo; sin data-cta propio, sin script en línea ni on…=', () => {
  assert.match(html, /<link rel="stylesheet" href="\/partners\.css(?:\?v=[^"]+)?">/);
  assert.match(html, /<script type="module" src="\/js\/ui-partners\.js(?:\?v=[^"]+)?"><\/script>/);
  assert.equal((sinComunes.match(/data-cta=/g) || []).length, 0);
  for (const s of html.match(/<script\b[^>]*>/g) || []) assert.match(s, /\bsrc=/, `script en línea: ${s}`);
  assert.doesNotMatch(html, /\son[a-z]+\s*=/i);
  assert.doesNotMatch(html, /style="/, 'estilos en línea');
});

test('partners.css solo usa tokens: sin colores escritos directo ni degradados', () => {
  const css = leer('partners.css');
  assert.doesNotMatch(css, /#[0-9a-fA-F]{3,8}\b/);
  assert.doesNotMatch(css, /rgba?\(|hsla?\(/);
  assert.doesNotMatch(css, /gradient\(/);
});
