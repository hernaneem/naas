// Páginas legales del sitio (ticket #41): aviso de privacidad, términos de uso y términos de Teams.
// El 2026-12-23 el dueño decidió publicar sin esperar al abogado: el aviso lleva el texto VIGENTE (el de
// origin/main:aviso-privacidad.html) con el marcado nuevo, y los términos salen sin la caja de borrador ni las marcas.
// El aviso nuevo de 14 secciones queda en docs/legal/2026-12-23-aviso-de-privacidad-borrador.html para retomarlo.
// Los términos de Teams son un texto ya publicado y registrado con Microsoft: su texto no puede cambiar.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';

const raiz = new URL('..', import.meta.url);
const leer = (ruta) => readFileSync(new URL(ruta, raiz), 'utf8');
const PAGINAS = ['aviso-de-privacidad.html', 'terminos.html', 'terminos-teams.html'];

// Datos del playbook de legal-mx (sección NAAS), confirmados por Hernán el 2026-12-03.
const RAZON_SOCIAL = 'SISTEMA DE NOMINAS NAAS S. DE R.L. DE C.V.';
const RFC = 'SNN210901T18';
const DOMICILIO = 'Montes Urales 755, Piso 5 Of. 5656, Lomas de Chapultepec, Miguel Hidalgo, CDMX, CP. 11000';
// El aviso vigente pide los derechos ARCO a un correo y la limitación de uso a otro; se conservan tal cual.
const CORREOS_AVISO = ['contacto@nominaas.com', 'hernan@nominaas.com'];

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

test('el aviso nombra al responsable con los datos del playbook', () => {
  const html = cuerpo(leer('aviso-de-privacidad.html'));
  assert.ok(html.includes(RAZON_SOCIAL), 'falta la razón social');
  assert.ok(html.includes(RFC), 'falta el RFC');
  assert.ok(html.includes(DOMICILIO), 'falta el domicilio');
});

test('el aviso escribe sus correos con el contacto oculto: los dos del texto vigente', () => {
  const html = cuerpo(leer('aviso-de-privacidad.html'));
  const correos = [...html.matchAll(/<a\b[^>]*data-contacto="correo"[^>]*>/g)].map((m) => m[0]);
  assert.ok(correos.length >= 1, 'el aviso no trae correos');
  const pares = new Set(correos.map((c) => `${c.match(/data-u="([^"]*)"/)?.[1]}@${c.match(/data-d="([^"]*)"/)?.[1]}`));
  assert.deepEqual([...pares].sort(), CORREOS_AVISO);
});

test('el aviso conserva la sección de control de asistencia y biométricos del texto vigente', () => {
  const html = cuerpo(leer('aviso-de-privacidad.html'));
  assert.match(html, /id="control-asistencia"/);
  assert.match(html, /CONTROL DE ASISTENCIA Y DATOS BIOMÉTRICOS/);
  assert.match(html, /Los datos biométricos son datos personales sensibles/i);
  assert.match(html, /5 días hábiles/);
  assert.match(html, /encargado/i);
});

// Diferencias conocidas del aviso vigente frente al borrador nuevo (no se fuerzan en el texto): no trae sección de
// cookies, no distingue responsable y encargado fuera del control de asistencia, no cita a la autoridad (Secretaría
// Anticorrupción y Buen Gobierno), no liga al formulario de contacto, usa dos correos (ARCO y limitación de uso) y no
// trae índice. Esas aserciones quedan para los términos o se retoman cuando se publique el aviso nuevo.
test('los términos no citan al INAI ni la ley de 2010 como vigentes', () => {
  const html = leer('terminos.html');
  assert.doesNotMatch(html, /\bINAI\b/, 'terminos.html: cita al INAI');
  assert.doesNotMatch(html, /\b2010\b/, 'terminos.html: cita la ley de 2010');
});

test('los términos de uso nombran la razón social, la jurisdicción del playbook y ligan al aviso y al formulario', () => {
  const html = cuerpo(leer('terminos.html'));
  assert.ok(html.includes(RAZON_SOCIAL));
  assert.match(html, /tribunales competentes de la Ciudad de México/);
  assert.match(html, /href="\/aviso-de-privacidad"/);
  assert.match(html, /href="\/#contact"/);
  assert.match(html, /antes de IVA/);
});

test('el correo del contacto en los términos es el de privacidad', () => {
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
// Aviso de privacidad: el texto vigente no cambia ni una palabra
// ---------------------------------------------------------------------------
/** Texto visible normalizado de un fragmento de HTML. */
function textoVisible(fragmento) {
  return fragmento.replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]*>/g, '')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ').trim();
}

// SHA-256 del texto legal visible de origin/main:aviso-privacidad.html, desde la razón social (<h2>) hasta la firma,
// sin el h1 «Aviso de Privacidad» ni la liga «Regresar al Inicio» (son del encabezado y del pie de la página, no del texto
// legal). Calculado una sola vez el 2026-12-23. No se recalcula desde el texto nuevo.
const HUELLA_TEXTO_PUBLICADO_AVISO = 'd2ce353a1098b38e976e07b6e5209937b54731c5f2299103270d3076154b0cbe';

test('el aviso conserva el texto legal visible del aviso publicado, de la razón social a la firma', () => {
  const html = leer('aviso-de-privacidad.html');
  const desde = html.indexOf('<div class="legal-entidad">');
  const hasta = html.indexOf('<p class="legal-volver">');
  assert.ok(desde > 0 && hasta > desde, 'no se encontró la región legal');
  const actual = textoVisible(html.slice(desde, hasta));
  assert.equal(createHash('sha256').update(actual).digest('hex'), HUELLA_TEXTO_PUBLICADO_AVISO, 'el texto del aviso cambió');
});

test('el borrador del aviso nuevo se guarda fuera de lo publicado', () => {
  const ruta = new URL('docs/legal/2026-12-23-aviso-de-privacidad-borrador.html', raiz);
  assert.ok(existsSync(ruta));
  assert.match(readFileSync(ruta, 'utf8'), /data-borrador-legal/);
  // Las pruebas y el sitio solo recorren la raíz: el borrador no se publica ni se recoge.
  for (const ignorado of ['.vercelignore', '_config.yml']) {
    if (existsSync(new URL(ignorado, raiz))) assert.match(leer(ignorado), /docs/, `${ignorado} no excluye docs/`);
  }
});

test('ninguna página legal publicable trae marcas ni caja de borrador', () => {
  for (const pagina of PAGINAS) {
    const html = leer(pagina);
    assert.doesNotMatch(html, /\[FALTA DATO|\[VERIFICAR|\[DECISIÓN|data-borrador-legal|<mark\b/, `${pagina}: quedan marcas o la caja de borrador`);
  }
});

test('el botón de regreso dice «Volver al inicio» en el aviso y los términos; en Teams conserva su texto publicado', () => {
  for (const pagina of ['aviso-de-privacidad.html', 'terminos.html']) assert.match(leer(pagina), /class="legal-volver"><a href="\/" class="btn-secondary">Volver al inicio<\/a>/, pagina);
  assert.match(leer('terminos-teams.html'), /class="legal-volver"><a href="\/" class="btn-secondary">Regresar al Inicio<\/a>/);
});
