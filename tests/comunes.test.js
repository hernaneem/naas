// Sincronizador del encabezado y el pie comunes (ticket #33): la función pura y la línea de comandos.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { sincronizarPagina, quitarCta, parcialesPara } from '../herramientas/sincronizar-comunes.mjs';

const script = fileURLToPath(new URL('../herramientas/sincronizar-comunes.mjs', import.meta.url));
const parciales = { encabezado: '<header>NUEVO ENCABEZADO</header>', pie: '<footer>NUEVO PIE $& $1</footer>' };

const pagina = (encabezado, pie) => `<body>
<!-- comun:encabezado -->
${encabezado}
<!-- /comun:encabezado -->
<main id="contenido">Cuerpo propio</main>
<!-- comun:pie -->
${pie}
<!-- /comun:pie -->
</body>`;

test('sincronizarPagina reemplaza lo que hay entre los marcadores y respeta el resto', () => {
  const resultado = sincronizarPagina(pagina('<header>viejo</header>', '<footer>viejo</footer>'), parciales, 'x.html');
  assert.equal(resultado, pagina(parciales.encabezado, parciales.pie));
  assert.match(resultado, /<main id="contenido">Cuerpo propio<\/main>/);
  assert.doesNotMatch(resultado, /viejo/);
});

test('sincronizarPagina no interpreta los símbolos especiales del parcial como patrones de reemplazo', () => {
  const resultado = sincronizarPagina(pagina('a', 'b'), parciales, 'x.html');
  assert.ok(resultado.includes('NUEVO PIE $& $1'), 'el texto "$&" del parcial debe quedar literal');
});

test('sincronizarPagina es idempotente', () => {
  const una = sincronizarPagina(pagina('a', 'b'), parciales, 'x.html');
  const dos = sincronizarPagina(una, parciales, 'x.html');
  assert.equal(dos, una);
});

test('sincronizarPagina falla con un mensaje claro cuando falta un marcador', () => {
  const sinCierre = '<!-- comun:encabezado -->\nx\n<!-- comun:pie -->\ny\n<!-- /comun:pie -->';
  assert.throws(() => sincronizarPagina(sinCierre, parciales, 'precios.html'), /precios\.html.*encabezado/s);
  const sinPie = '<!-- comun:encabezado -->\nx\n<!-- /comun:encabezado -->';
  assert.throws(() => sincronizarPagina(sinPie, parciales, 'precios.html'), /precios\.html.*pie/s);
});

test('sincronizarPagina rechaza marcadores repetidos o en desorden', () => {
  const repetido = pagina('a', 'b') + '\n<!-- comun:pie -->\nz\n<!-- /comun:pie -->';
  assert.throws(() => sincronizarPagina(repetido, parciales, 'x.html'), /más de una vez/);
  const desorden = '<!-- /comun:encabezado -->\nx\n<!-- comun:encabezado -->\n<!-- comun:pie -->\n<!-- /comun:pie -->';
  assert.throws(() => sincronizarPagina(desorden, parciales, 'x.html'), /encabezado/);
});

// ---- línea de comandos, sobre una copia temporal para no tocar el repo ----

function carpetaTemporal(paginas) {
  const raiz = mkdtempSync(join(tmpdir(), 'comunes-'));
  mkdirSync(join(raiz, 'herramientas', 'comunes'), { recursive: true });
  writeFileSync(join(raiz, 'herramientas', 'comunes', 'encabezado.html'), `${parciales.encabezado}\n`);
  writeFileSync(join(raiz, 'herramientas', 'comunes', 'pie.html'), `${parciales.pie}\n`);
  for (const [nombre, texto] of Object.entries(paginas)) writeFileSync(join(raiz, nombre), texto);
  return raiz;
}
const correr = (raiz, ...args) => spawnSync(process.execPath, [script, '--raiz', raiz, ...args], { encoding: 'utf8' });

test('la línea de comandos escribe las páginas y una segunda corrida no cambia nada', () => {
  const raiz = carpetaTemporal({ 'a.html': pagina('viejo', 'viejo'), 'b.html': pagina('otro', 'otro') });
  try {
    const primera = correr(raiz);
    assert.equal(primera.status, 0, primera.stderr);
    assert.equal(readFileSync(join(raiz, 'a.html'), 'utf8'), pagina(parciales.encabezado, parciales.pie));
    const antes = readFileSync(join(raiz, 'b.html'), 'utf8');
    const segunda = correr(raiz);
    assert.equal(segunda.status, 0, segunda.stderr);
    assert.equal(readFileSync(join(raiz, 'b.html'), 'utf8'), antes);
  } finally { rmSync(raiz, { recursive: true, force: true }); }
});

test('--comprobar sale con 1, nombra la página desfasada y no escribe nada', () => {
  const alDia = pagina(parciales.encabezado, parciales.pie);
  const desfasada = pagina('<header>viejo</header>', parciales.pie);
  const raiz = carpetaTemporal({ 'alDia.html': alDia, 'desfasada.html': desfasada });
  try {
    const r = correr(raiz, '--comprobar');
    assert.equal(r.status, 1);
    assert.match(r.stderr + r.stdout, /desfasada\.html/);
    assert.doesNotMatch(r.stderr + r.stdout, /alDia\.html/);
    assert.equal(readFileSync(join(raiz, 'desfasada.html'), 'utf8'), desfasada, '--comprobar no debe escribir');
    writeFileSync(join(raiz, 'desfasada.html'), alDia);
    assert.equal(correr(raiz, '--comprobar').status, 0);
  } finally { rmSync(raiz, { recursive: true, force: true }); }
});

test('la línea de comandos falla con el nombre de la página cuando le falta un marcador', () => {
  const raiz = carpetaTemporal({ 'rota.html': '<body><main>sin marcadores</main></body>' });
  try {
    const r = correr(raiz);
    assert.equal(r.status, 1);
    assert.match(r.stderr, /rota\.html/);
    assert.match(r.stderr, /marcador/);
  } finally { rmSync(raiz, { recursive: true, force: true }); }
});

// ---- la 404 no lleva data-cta, y se puede sincronizar solo unos archivos (ticket #35) ----

test('quitarCta borra los atributos data-cta y deja el resto de la etiqueta intacto', () => {
  const antes = '<a class="btn-primary" href="/#contact" data-cta="principal">Hola</a><a href="/x" data-cta="final" class="y">Z</a>';
  assert.equal(quitarCta(antes), '<a class="btn-primary" href="/#contact">Hola</a><a href="/x" class="y">Z</a>');
  assert.equal(quitarCta('<a href="/">sin marca</a>'), '<a href="/">sin marca</a>');
});

test('parcialesPara quita los data-cta solo para 404.html', () => {
  const con = { encabezado: '<a data-cta="principal" href="/">a</a>', pie: '<a href="/" data-cta="final">b</a>' };
  assert.deepEqual(parcialesPara('404.html', con), { encabezado: '<a href="/">a</a>', pie: '<a href="/">b</a>' });
  assert.deepEqual(parcialesPara('precios.html', con), con);
});

test('la línea de comandos con nombres de archivo solo toca esos archivos, y en la 404 quita data-cta', () => {
  const conCta = { encabezado: '<header><a data-cta="principal" href="/">a</a></header>', pie: '<footer><a href="/" data-cta="final">b</a></footer>' };
  const raiz = carpetaTemporal({});
  writeFileSync(join(raiz, 'herramientas', 'comunes', 'encabezado.html'), `${conCta.encabezado}\n`);
  writeFileSync(join(raiz, 'herramientas', 'comunes', 'pie.html'), `${conCta.pie}\n`);
  const vieja = pagina('viejo', 'viejo');
  writeFileSync(join(raiz, 'a.html'), vieja);
  writeFileSync(join(raiz, '404.html'), vieja);
  try {
    const r = correr(raiz, '404.html');
    assert.equal(r.status, 0, r.stderr);
    assert.equal(readFileSync(join(raiz, 'a.html'), 'utf8'), vieja, 'a.html no se nombró: no debe cambiar');
    const nueva = readFileSync(join(raiz, '404.html'), 'utf8');
    assert.doesNotMatch(nueva, /data-cta/);
    assert.match(nueva, /<header><a href="\/">a<\/a><\/header>/);
    assert.match(nueva, /<footer><a href="\/">b<\/a><\/footer>/);
    const sinArchivo = correr(raiz, 'no-existe.html');
    assert.equal(sinArchivo.status, 1);
    assert.match(sinArchivo.stderr, /no-existe\.html/);
  } finally { rmSync(raiz, { recursive: true, force: true }); }
});
