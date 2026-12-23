// Ronda R1, puntos A, B y G: el formulario de leads sin JavaScript, el correo visible sin JavaScript
// y la sección de contacto con una sola composición del sistema.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const raiz = new URL('..', import.meta.url);
const leer = (ruta) => readFileSync(new URL(ruta, raiz), 'utf8');
const PAGINAS_FORMULARIO = ['index.html', 'precios.html', 'partners.html', 'calculadora-finiquito.html', 'calculadora-aguinaldo.html'];
const PAGINAS = readdirSync(raiz).filter((a) => a.endsWith('.html')).sort();
const NOSCRIPT = '<noscript><p class="lead-nota-sin-js">Este formulario necesita JavaScript para enviarse. Actívalo o escríbenos a hernan&#64;nominaas&#46;com.</p></noscript>';

/** El <form id="formulario-lead"> completo de una página. */
const formulario = (html) => html.match(/<form id="formulario-lead"[\s\S]*?<\/form>/)?.[0].replace(/\s+/g, ' ') ?? '';

for (const pagina of PAGINAS_FORMULARIO) {
  test(`${pagina}: el botón de envío viene deshabilitado y hay una nota <noscript> justo antes`, () => {
    const form = formulario(leer(pagina));
    assert.ok(form, 'no hay formulario');
    const boton = form.match(/<button\b[^>]*type="submit"[^>]*>/)?.[0] ?? '';
    assert.match(boton, /\sdisabled(?=[\s>])/, 'el botón de envío debe traer disabled');
    const envoltura = form.match(/<div class="lead-submit-wrap">([\s\S]*?)<\/div>/)?.[1] ?? '';
    assert.ok(envoltura.includes(NOSCRIPT), 'falta la nota <noscript> con el texto exacto');
    assert.ok(envoltura.indexOf(NOSCRIPT) < envoltura.indexOf('<button'), 'la nota va antes del botón');
  });

  test(`${pagina}: el formulario no declara action ni method (el envío es solo con el módulo)`, () => {
    const abre = leer(pagina).match(/<form id="formulario-lead"[^>]*>/)[0];
    assert.doesNotMatch(abre, /\saction=|\smethod=/);
  });
}

test('las cinco páginas traen el mismo formulario, palabra por palabra', () => {
  const [primero, ...demas] = PAGINAS_FORMULARIO.map((p) => formulario(leer(p)));
  for (const otro of demas) assert.equal(otro, primero);
});

const modulo = leer('js/formulario-lead.js');

test('el módulo habilita el botón al iniciar, antes que cualquier otra cosa del formulario', () => {
  const inicio = modulo.indexOf('if (formulario) {');
  const habilita = modulo.indexOf('boton.disabled = false', inicio);
  assert.ok(habilita > inicio, 'no habilita el botón');
  assert.ok(habilita < modulo.indexOf('function enfocarFormulario', inicio), 'debe ser lo primero que hace');
  assert.match(modulo.slice(inicio, habilita), /const boton = formulario\.querySelector\('\[type="submit"\]'\)/);
});

test('el manejador de submit hace preventDefault antes de cualquier otra instrucción', () => {
  const cuerpo = modulo.slice(modulo.indexOf("formulario.addEventListener('submit'"));
  const primera = cuerpo.split('\n')[1].trim();
  assert.equal(primera, 'evento.preventDefault();');
});

test('el fetch lleva un tiempo máximo de 15 s y el catch muestra el respaldo por correo y deja el botón usable', () => {
  assert.match(modulo, /signal: [^\n]*AbortSignal\.timeout\(15000\)/);
  const trasCatch = modulo.slice(modulo.indexOf('} catch {'));
  assert.match(trasCatch, /^} catch \{\s*mostrarFalla\(datos\);/);
  assert.match(trasCatch, /finally \{[\s\S]*boton\.disabled = false;/);
});

test('ningún .js publicado trae una dirección @nominaas.com escrita completa', () => {
  const archivos = ['script.js', 'banner-cookies.js', ...readdirSync(new URL('js/', raiz)).map((a) => `js/${a}`)].filter((a) => a.endsWith('.js'));
  for (const archivo of archivos) assert.doesNotMatch(leer(archivo), /@nominaas\.com/, `${archivo} trae el correo literal`);
});

test('leads.css conserva el borde de error cuando el campo inválido tiene foco', () => {
  const css = leer('leads.css');
  assert.match(css, /\.lead-field input\[aria-invalid="true"\]:focus-visible[\s\S]*?\{[^}]*border-color: var\(--danger\)/);
});

test('leads.css trae el estilo de la nota sin JavaScript, con tokens', () => {
  const regla = leer('leads.css').match(/\.lead-nota-sin-js\s*\{([^}]*)\}/)?.[1] ?? '';
  assert.ok(regla, 'falta .lead-nota-sin-js');
  assert.match(regla, /var\(--/);
  assert.doesNotMatch(regla, /#[0-9a-fA-F]{3,8}\b/);
});

// ---------------------------------------------------------------------------
// B. Correo visible sin JavaScript
// ---------------------------------------------------------------------------
test('toda ancla data-contacto="correo" trae la dirección como texto de respaldo, igual a su data-u y data-d', () => {
  let total = 0;
  for (const pagina of [...PAGINAS, 'herramientas/comunes/pie.html']) {
    for (const [, atributos, contenido] of leer(pagina).matchAll(/<a\b([^>]*\bdata-contacto="correo"[^>]*)>([\s\S]*?)<\/a>/g)) {
      total += 1;
      const u = atributos.match(/data-u="([^"]*)"/)?.[1];
      const d = atributos.match(/data-d="([^"]*)"/)?.[1];
      assert.ok(u && d, `${pagina}: falta data-u o data-d`);
      assert.equal(contenido, `${u}&#64;${d.replace(/\./g, '&#46;')}`, `${pagina}: texto de respaldo de ${u}@${d}`);
    }
  }
  assert.ok(total >= 20, `solo se revisaron ${total} anclas`);
});

// ---------------------------------------------------------------------------
// G. Sección de contacto coherente
// ---------------------------------------------------------------------------
const EYEBROWS = { 'index.html': 'Solicita una demo', 'precios.html': 'Solicita una demo', 'partners.html': 'Programa de partners' };
for (const [pagina, eyebrow] of Object.entries(EYEBROWS)) {
  test(`${pagina}: la sección de contacto usa la variante de dos columnas, con antetítulo, h2, correo y formulario`, () => {
    const html = leer(pagina);
    const seccion = html.match(/<section id="contact"[\s\S]*?<\/section>/)[0];
    assert.match(seccion.match(/<section[^>]*>/)[0], /\bcta-section-columnas\b/);
    const texto = seccion.match(/<div class="cta-texto">([\s\S]*?)<\/div>\s*<div class="cta-formulario">/)?.[1] ?? '';
    assert.ok(texto, 'falta la columna de texto');
    assert.ok(texto.includes(`<span class="eyebrow">${eyebrow}</span>`), 'falta el antetítulo');
    assert.match(texto, /<h2\b/);
    assert.match(texto, /O escríbenos a <a data-contacto="correo"/);
    const columnaForm = seccion.match(/<div class="cta-formulario">([\s\S]*?)<\/div>\s*<\/div>\s*<\/section>/)?.[1] ?? '';
    assert.match(columnaForm, /^\s*<form id="formulario-lead"/);
  });
}

test('las calculadoras conservan la sección centrada', () => {
  for (const pagina of ['calculadora-finiquito.html', 'calculadora-aguinaldo.html']) {
    assert.doesNotMatch(leer(pagina), /cta-section-columnas/);
  }
});

test('leads.css define la variante en columnas y inicio.css ya no maneja #contact', () => {
  const css = leer('leads.css');
  assert.match(css, /\.cta-section-columnas/);
  assert.match(css, /@media \(min-width: 960px\)[\s\S]*?\.cta-section-columnas \.container\s*\{[^}]*grid-template-columns/);
  assert.doesNotMatch(leer('inicio.css'), /#contact/);
});

test('la confirmación del envío ocupa el lugar del formulario en la variante de columnas', () => {
  const css = leer('leads.css');
  assert.match(css, /\.cta-section-columnas \.lead-confirmacion/);
});
