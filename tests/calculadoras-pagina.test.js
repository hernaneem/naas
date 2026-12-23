// Páginas de las calculadoras (#40): una sola versión de cada recurso, contrato HTML ↔ scripts,
// estructura mínima de cada página y hoja sin colores de marca escritos directo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const leer = (ruta) => readFileSync(new URL(`../${ruta}`, import.meta.url), 'utf8');

const PAGINAS = {
  'calculadora-finiquito.html': 'js/calculadora-finiquito.js',
  'calculadora-aguinaldo.html': 'js/calculadora-aguinaldo.js',
};
const SCRIPTS_JS = readdirSync(new URL('../js', import.meta.url)).filter((f) => f.endsWith('.js')).map((f) => `js/${f}`);

/** Todas las versiones (?v=…) con las que se pide un recurso en js/*.js y en las dos páginas. */
function versionesDe(recurso) {
  const patron = new RegExp(`${recurso.replace(/[.]/g, '\\.')}\\?v=([\\w.-]+)`, 'g');
  const versiones = new Set();
  for (const archivo of [...SCRIPTS_JS, ...Object.keys(PAGINAS)]) {
    for (const [, v] of leer(archivo).matchAll(patron)) versiones.add(v);
  }
  return [...versiones];
}

for (const recurso of ['calculos-laborales.js', 'ui-calculadoras.js', 'calculadora.css']) {
  test(`${recurso} se pide con una sola versión en todo el sitio (el navegador no lo evalúa dos veces)`, () => {
    const versiones = versionesDe(recurso);
    assert.equal(versiones.length, 1, `versiones encontradas de ${recurso}: ${versiones.join(', ') || 'ninguna'}`);
  });
}

test('las dos páginas y los módulos usan la misma cadena de versión para sus recursos de calculadora', () => {
  const todas = new Set([
    ...versionesDe('calculos-laborales.js'), ...versionesDe('ui-calculadoras.js'), ...versionesDe('calculadora.css'),
    ...versionesDe('calculadora-finiquito.js'), ...versionesDe('calculadora-aguinaldo.js'),
  ]);
  assert.equal(todas.size, 1, `cadenas de versión distintas: ${[...todas].join(', ')}`);
});

/** Ids que un script busca de forma estática: $('id'), getElementById('id'), querySelector('#id'). */
function idsQueBusca(script) {
  const js = leer(script);
  const ids = new Set();
  for (const [, id] of js.matchAll(/(?:\$|getElementById)\(\s*['"]([A-Za-z][\w-]*)['"]\s*\)/g)) ids.add(id);
  for (const [, id] of js.matchAll(/querySelector\(\s*['"]#([A-Za-z][\w-]*)['"]\s*\)/g)) ids.add(id);
  return ids;
}

// Los scripts también arman ids de forma dinámica (`err-${campo}`): se cubren aparte con los campos del motor.
for (const [pagina, script] of Object.entries(PAGINAS)) {
  test(`${pagina}: cada id estático que buscan ${script} y ui-calculadoras.js existe en la página`, () => {
    const html = leer(pagina);
    const buscados = new Set([...idsQueBusca(script), ...idsQueBusca('js/ui-calculadoras.js')]);
    assert.ok(buscados.size > 15, `se esperaban muchos ids, salieron ${buscados.size}`);
    for (const id of buscados) {
      assert.match(html, new RegExp(`\\sid="${id}"`), `${pagina}: falta id="${id}" que buscan los scripts`);
    }
  });

  test(`${pagina}: existe una caja #err-<campo> por cada campo que pinta errores`, () => {
    const html = leer(pagina);
    const js = leer(script);
    const campos = [...js.matchAll(/^\s{2}([A-Za-z]+): (?:campos\.|form\.querySelector)/gm)].map((m) => m[1]);
    assert.ok(campos.length >= 4, `no se encontraron los campos del motor en ${script}`);
    for (const campo of campos) {
      assert.match(html, new RegExp(`id="err-${campo}"`), `${pagina}: falta id="err-${campo}"`);
    }
  });

  test(`${pagina}: trae el formulario, las clases de resultado y los radios que exige ui-calculadoras.js`, () => {
    const html = leer(pagina);
    for (const nodo of ['class="calc-result', 'class="calc-result-top"', 'name="tipoSueldo"', 'name="periodicidad"', 'fieldset class="calc-group" data-campo="periodicidad"']) {
      assert.ok(html.includes(nodo), `${pagina}: falta ${nodo}`);
    }
    assert.match(html, /<details class="calc-how" id="comoSeCalculo"/);
  });
}

for (const pagina of Object.keys(PAGINAS)) {
  test(`${pagina}: un solo h1, título y descripción en rango, sin script en línea ni on…=`, () => {
    const html = leer(pagina);
    assert.equal((html.match(/<h1[\s>]/g) || []).length, 1, 'debe haber un solo <h1>');
    const titulo = html.match(/<title>([^<]*)<\/title>/)?.[1] ?? '';
    assert.ok(titulo.length >= 10 && titulo.length <= 60, `título de ${titulo.length} caracteres`);
    const descripcion = html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? '';
    assert.ok(descripcion.length >= 50 && descripcion.length <= 160, `descripción de ${descripcion.length} caracteres`);
    const enLinea = [...html.matchAll(/<script\b([^>]*)>/g)].filter(([, atributos]) => !/\bsrc=/.test(atributos) && !/type="application\/ld\+json"/.test(atributos));
    assert.equal(enLinea.length, 0, 'hay un <script> en línea que no es JSON-LD');
    assert.doesNotMatch(html, /\son[a-z]+\s*=\s*["']/i, 'hay un atributo on…=');
  });

  test(`${pagina}: el formulario de contacto conserva su contrato y no hay más data-cta que el del encabezado y el pie`, () => {
    const html = leer(pagina);
    assert.match(html, /<section id="contact"/);
    assert.match(html, /<form id="formulario-lead"/);
    const ctas = [...html.matchAll(/data-cta="([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(ctas.sort(), ['final', 'principal']);
  });

  test(`${pagina}: ninguna hoja ni script viene de otro dominio`, () => {
    const html = leer(pagina);
    // La liga canónica y las metaetiquetas og: apuntan al propio dominio y no cargan nada: solo se revisan hojas, fuentes y scripts.
    const recursos = [...html.matchAll(/<link\b[^>]*\brel="(?:stylesheet|preload|icon|modulepreload)"[^>]*>|<script\b[^>]*\bsrc="[^"]+"[^>]*>/g)];
    assert.ok(recursos.length >= 5, 'se esperaban hojas y scripts');
    for (const [etiqueta] of recursos) {
      const url = etiqueta.match(/\b(?:href|src)="([^"]+)"/)?.[1] ?? '';
      assert.ok(!/^(?:https?:)?\/\//.test(url), `${pagina}: recurso externo ${url}`);
    }
  });
}

test('calculadora.css no escribe colores de marca directo: solo en definiciones de variables', () => {
  const css = leer('calculadora.css');
  const reglas = css.split('\n').filter((l) => !/^\s*--[\w-]+\s*:/.test(l));
  const marca = reglas.filter((l) => /#(?:142441|FF6B35|0F1B33)\b/i.test(l));
  assert.deepEqual(marca, [], `colores de marca escritos directo: ${marca.join(' | ')}`);
});

test('calculadora.css no usa degradados', () => {
  assert.doesNotMatch(leer('calculadora.css'), /gradient\(/);
});

test('calculadora.css: los objetivos táctiles de las opciones y del interruptor miden al menos 44 px', () => {
  const css = leer('calculadora.css');
  const reglas = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)];
  const cuerpo = (selector) => reglas.filter(([, s]) => s.split(',').some((p) => p.trim() === selector)).map(([, , c]) => c).join('\n');
  assert.match(cuerpo('.calc-seg-option span'), /min-height:\s*44px/, 'la opción de segmento mide menos de 44 px');
  const interruptor = cuerpo('.calc-switch');
  assert.match(interruptor, /min-height:\s*44px/, 'la fila del interruptor mide menos de 44 px');
});

test('calculadora.css conserva las máscaras de los iconos que inserta ui-calculadoras.js', () => {
  const css = leer('calculadora.css');
  const usados = [...leer('js/ui-calculadoras.js').matchAll(/'(bx-[a-z-]+)'/g)].map((m) => m[1]);
  assert.ok(usados.length >= 3);
  for (const icono of new Set(usados)) {
    assert.match(css, new RegExp(`\\.${icono}\\s*\\{[^}]*--icono-bx`), `falta la máscara de .${icono}`);
  }
});
