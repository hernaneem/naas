// Páginas legales del sitio (ticket #41): aviso de privacidad, términos de uso y términos de Teams.
// Las dos primeras son borradores para revisión de abogado (legal-mx): el estado de borrador queda declarado aquí,
// no escondido. La tercera es un texto ya publicado y registrado con Microsoft: su texto no puede cambiar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';

const raiz = new URL('..', import.meta.url);
const leer = (ruta) => readFileSync(new URL(ruta, raiz), 'utf8');
const PAGINAS = ['aviso-de-privacidad.html', 'terminos.html', 'terminos-teams.html'];
const BORRADOR = ['aviso-de-privacidad.html', 'terminos.html'];

// Datos del playbook de legal-mx (sección NAAS), confirmados por Hernán el 2026-12-03.
const RAZON_SOCIAL = 'SISTEMA DE NOMINAS NAAS S. DE R.L. DE C.V.';
const RFC = 'SNN210901T18';
const DOMICILIO = 'Montes Urales 755, Piso 5 Of. 5656, Lomas de Chapultepec, Miguel Hidalgo, CDMX, CP. 11000';
const CORREO_PRIVACIDAD = { u: 'contacto', d: 'nominaas.com' };

/** El cuerpo de la página: lo que queda entre el pie y el encabezado comunes. */
function cuerpo(html) {
  const antes = html.indexOf('<!-- /comun:encabezado -->');
  const despues = html.indexOf('<!-- comun:pie -->');
  assert.ok(antes > 0 && despues > antes, 'faltan los marcadores de los bloques comunes');
  return html.slice(antes + '<!-- /comun:encabezado -->'.length, despues);
}

/** Texto visible de <main>: sin etiquetas, con las entidades decodificadas y los espacios normalizados. */
function textoDeMain(html) {
  const m = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/);
  assert.ok(m, 'no hay <main>');
  const decodificado = m[1].replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]*>/g, '')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
  return decodificado.replace(/\s+/g, ' ').trim();
}

test('existen el aviso y los términos, y el nombre viejo del aviso no existe', () => {
  assert.ok(existsSync(new URL('aviso-de-privacidad.html', raiz)));
  assert.ok(existsSync(new URL('terminos.html', raiz)));
  assert.ok(!existsSync(new URL('aviso-privacidad.html', raiz)));
  assert.ok(existsSync(new URL('legal.css', raiz)));
});

for (const pagina of PAGINAS) {
  test(`${pagina}: un solo h1, título de 10 a 60, descripción de 50 a 160, main y hoja legal`, () => {
    const html = leer(pagina);
    assert.equal((html.match(/<h1\b/g) || []).length, 1, 'debe haber un solo <h1>');
    const titulo = html.match(/<title>([^<]*)<\/title>/)?.[1] ?? '';
    assert.ok(titulo.length >= 10 && titulo.length <= 60, `título de ${titulo.length} caracteres: ${titulo}`);
    const descripcion = html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? '';
    assert.ok(descripcion.length >= 50 && descripcion.length <= 160, `descripción de ${descripcion.length} caracteres`);
    assert.equal((html.match(/<main\b[^>]*id="contenido"/g) || []).length, 1);
    assert.match(html, /<link rel="stylesheet" href="\/legal\.css(?:\?v=[^"]+)?">/, 'falta /legal.css');
    assert.match(html, /<link rel="stylesheet" href="\/style\.css/, 'falta /style.css');
  });

  test(`${pagina}: sin <script> en línea, sin on…=, sin mailto:, sin direcciones escritas y sin ligas a .html`, () => {
    const html = leer(pagina);
    for (const [, atributos, contenido] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
      assert.match(atributos, /\bsrc=/, 'script en línea');
      assert.equal(contenido.trim(), '', 'script en línea');
    }
    assert.doesNotMatch(html, /<[^>]+\son[a-z]+\s*=/i, 'atributo on…=');
    assert.doesNotMatch(html, /mailto:/i);
    assert.doesNotMatch(html, /[A-Za-z0-9._+-]+@[A-Za-z0-9.-]+\.[a-z]{2,}/i, 'dirección de correo escrita');
    for (const [, href] of html.matchAll(/<a\b[^>]*?\bhref="([^"]*)"/g)) {
      if (/^(?:https?:|#)/.test(href)) continue;
      assert.ok(href.startsWith('/'), `liga relativa ${href}`);
      assert.doesNotMatch(href.replace(/[?#].*$/, ''), /\.html$/, `liga con .html ${href}`);
    }
  });

  test(`${pagina}: no lleva data-cta fuera de los bloques comunes ni colores escritos en el marcado`, () => {
    const html = leer(pagina);
    assert.equal((cuerpo(html).match(/data-cta=/g) || []).length, 0);
    assert.doesNotMatch(cuerpo(html), /style="|#[0-9a-fA-F]{3,8}\b/, 'estilos en línea o colores escritos');
  });
}

test('legal.css usa solo los tokens: ningún color escrito directo, sin degradados ni recursos externos', () => {
  const css = leer('legal.css').replace(/\/\*[\s\S]*?\*\//g, '');
  const literales = css.match(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(|(?<![-\w])(?:white|black)(?![-\w])/g) || [];
  assert.deepEqual(literales, []);
  assert.doesNotMatch(css, /gradient\(|@import|https?:\/\//);
  const definidas = new Set([...leer('style.css').matchAll(/(--[a-z0-9-]+)\s*:/g)].map((m) => m[1]));
  const propias = new Set([...css.matchAll(/(--[a-z0-9-]+)\s*:/g)].map((m) => m[1]));
  for (const [, usada] of css.matchAll(/var\((--[a-z0-9-]+)/g)) {
    assert.ok(definidas.has(usada) || propias.has(usada), `usa ${usada} sin definirlo`);
  }
});

test('el aviso nombra al responsable con los datos del playbook y trae una sección de cookies', () => {
  const html = cuerpo(leer('aviso-de-privacidad.html'));
  assert.ok(html.includes(RAZON_SOCIAL), 'falta la razón social');
  assert.ok(html.includes(RFC), 'falta el RFC');
  assert.ok(html.includes(DOMICILIO), 'falta el domicilio');
  const encabezados = [...html.matchAll(/<h[2-4]\b[^>]*>([\s\S]*?)<\/h[2-4]>/g)].map((m) => m[1].replace(/<[^>]*>/g, ''));
  assert.ok(encabezados.some((e) => /cookies/i.test(e)), `ningún encabezado habla de cookies: ${encabezados.join(' | ')}`);
});

test('el aviso usa un solo correo de privacidad, escrito con el contacto oculto', () => {
  const html = cuerpo(leer('aviso-de-privacidad.html'));
  const correos = [...html.matchAll(/<a\b[^>]*data-contacto="correo"[^>]*>/g)].map((m) => m[0]);
  assert.ok(correos.length >= 1, 'el aviso no trae el correo de privacidad');
  const pares = new Set(correos.map((c) => `${c.match(/data-u="([^"]*)"/)?.[1]}@${c.match(/data-d="([^"]*)"/)?.[1]}`));
  assert.deepEqual([...pares], [`${CORREO_PRIVACIDAD.u}@${CORREO_PRIVACIDAD.d}`]);
});

test('el aviso distingue responsable y encargado y conserva la sección de control de asistencia y biométricos', () => {
  const html = cuerpo(leer('aviso-de-privacidad.html'));
  assert.match(html, /responsable/i);
  assert.match(html, /encargado/i);
  assert.match(html, /id="control-asistencia"/);
  assert.match(html, /Control de asistencia y datos biométricos/i);
  assert.match(html, /los datos biométricos son datos personales sensibles/i);
  assert.match(html, /5 días hábiles/);
});

test('el aviso y los términos no citan al INAI ni la ley de 2010 como vigentes', () => {
  for (const pagina of BORRADOR) {
    const html = leer(pagina);
    assert.doesNotMatch(html, /\bINAI\b/, `${pagina}: cita al INAI`);
    assert.doesNotMatch(html, /\b2010\b/, `${pagina}: cita la ley de 2010`);
  }
  assert.match(leer('aviso-de-privacidad.html'), /Secretaría Anticorrupción y Buen Gobierno/);
});

test('los términos de uso nombran la razón social, la jurisdicción del playbook y ligan al aviso y al formulario', () => {
  const html = cuerpo(leer('terminos.html'));
  assert.ok(html.includes(RAZON_SOCIAL));
  assert.match(html, /tribunales competentes de la Ciudad de México/);
  assert.match(html, /href="\/aviso-de-privacidad"/);
  assert.match(html, /href="\/#contact"/);
  assert.match(html, /antes de IVA/);
});

test('el aviso dirige al formulario de contacto y el correo del contacto es el mismo en los términos', () => {
  assert.match(cuerpo(leer('aviso-de-privacidad.html')), /href="\/#contact"/);
  const correos = [...cuerpo(leer('terminos.html')).matchAll(/<a\b[^>]*data-contacto="correo"[^>]*>/g)].map((m) => m[0]);
  assert.ok(correos.length >= 1);
  for (const c of correos) {
    assert.match(c, /data-u="contacto"/);
    assert.match(c, /data-d="nominaas\.com"/);
  }
});

// ---------------------------------------------------------------------------
// Términos de Teams: el texto no cambia ni una palabra
// ---------------------------------------------------------------------------
// SHA-256 del texto visible del <main> de terminos-teams.html tal como está publicado en nominaas.com
// (git show origin/main:terminos-teams.html, entidades decodificadas y espacios normalizados), calculado una sola vez
// el 2026-12-23. No se recalcula desde el texto nuevo: si esta prueba falla, el texto publicado cambió.
const HUELLA_TEXTO_PUBLICADO_TEAMS = '27c82366f5266397189ae059dc741db0040ed96fff2d48b307c185bac79a6faa';

test('terminos-teams conserva el texto visible de su <main> respecto del publicado', () => {
  const actual = textoDeMain(leer('terminos-teams.html'));
  assert.equal(createHash('sha256').update(actual).digest('hex'), HUELLA_TEXTO_PUBLICADO_TEAMS, 'el texto de Teams cambió');
});

test('terminos-teams no lleva caja de borrador ni marcas: su texto ya está publicado', () => {
  const html = leer('terminos-teams.html');
  assert.doesNotMatch(html, /data-borrador-legal|\[FALTA DATO|\[VERIFICAR|\[DECISIÓN/);
});

test('terminos-teams usa el contacto oculto y el título de sección sin mayúsculas sostenidas en el marcado nuevo', () => {
  const html = leer('terminos-teams.html');
  assert.match(html, /<a\b[^>]*data-contacto="correo"[^>]*data-u="contacto"[^>]*data-d="nominaas\.com"/);
  assert.doesNotMatch(html, /text-transform/);
});

// ---------------------------------------------------------------------------
// Estado de borrador: declarado, no escondido
// ---------------------------------------------------------------------------
test('el aviso y los términos siguen en borrador: caja visible y marcas literales', () => {
  for (const pagina of BORRADOR) {
    const html = leer(pagina);
    assert.match(html, /<[a-z]+\b[^>]*\sdata-borrador-legal\b/, `${pagina}: falta la caja de borrador`);
    assert.match(html, /\[VERIFICAR: /, `${pagina}: sin marcas [VERIFICAR]`);
  }
  // Los términos no dependen de datos que falten (la jurisdicción viene del playbook); el aviso sí.
  assert.match(leer('aviso-de-privacidad.html'), /\[FALTA DATO: /);
  assert.match(leer('aviso-de-privacidad.html'), /\[DECISIÓN: /);
});

test('la caja de borrador es visible: trae texto que dice que requiere revisión de abogado', () => {
  for (const pagina of BORRADOR) {
    const caja = leer(pagina).match(/<[a-z]+\b[^>]*\sdata-borrador-legal\b[^>]*>([\s\S]*?)<\/(?:p|div|aside)>/);
    assert.ok(caja, `${pagina}: no se encontró la caja`);
    assert.match(caja[1].replace(/<[^>]*>/g, ''), /Borrador asistido por IA\. Requiere revisión de abogado/);
  }
});

test('ninguna página legal publicable trae marcas ni caja de borrador', { todo: 'requiere visto bueno de abogado' }, () => {
  for (const pagina of PAGINAS) {
    const html = leer(pagina);
    assert.doesNotMatch(html, /\[FALTA DATO|\[VERIFICAR|\[DECISIÓN|data-borrador-legal/, `${pagina}: quedan marcas o la caja de borrador`);
  }
});

test('el botón de regreso dice «Volver al inicio» en el aviso y los términos; en Teams conserva su texto publicado', () => {
  for (const pagina of BORRADOR) assert.match(leer(pagina), /class="legal-volver"><a href="\/" class="btn-secondary">Volver al inicio<\/a>/, pagina);
  assert.match(leer('terminos-teams.html'), /class="legal-volver"><a href="\/" class="btn-secondary">Regresar al Inicio<\/a>/);
});
