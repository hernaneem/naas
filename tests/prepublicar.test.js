// Candado de publicación (ronda R1, C): herramientas/prepublicar.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { informe, marcasDeBorrador, revisarPublicacion } from '../herramientas/prepublicar.mjs';

const raiz = new URL('..', import.meta.url).pathname;
const PARCIALES = { encabezado: '<header>E</header>', pie: '<footer>P</footer>' };
const pagina = (cuerpo = '', { encabezado = PARCIALES.encabezado, pie = PARCIALES.pie } = {}) =>
  `<html><head></head><body>\n<!-- comun:encabezado -->\n${encabezado}\n<!-- /comun:encabezado -->\n<main>${cuerpo}</main>\n<!-- comun:pie -->\n${pie}\n<!-- /comun:pie -->\n</body></html>`;
const sitemap = (...rutas) => `<urlset>${rutas.map((r) => `<url><loc>https://nominaas.com${r}</loc></url>`).join('')}</urlset>`;
const limpio = () => ({ paginas: { 'index.html': pagina(), 'precios.html': pagina(), '404.html': pagina() }, parciales: PARCIALES, sitemap: sitemap('/', '/precios') });

test('marcasDeBorrador reconoce las tres marcas y la caja, y no nombra la caja como marca', () => {
  assert.deepEqual(marcasDeBorrador('<p>Listo</p>'), []);
  const html = '<aside data-borrador-legal>x</aside> [FALTA DATO: a] [VERIFICAR: b] [VERIFICAR: c] [DECISIÓN: d]';
  assert.deepEqual(marcasDeBorrador(html), ['1 marca [FALTA DATO]', '2 marcas [VERIFICAR]', '1 marca [DECISIÓN]', 'caja de borrador (data-borrador-legal)']);
});

test('un sitio limpio no tiene problemas y el informe sale con 0 y un solo renglón', () => {
  assert.deepEqual(revisarPublicacion(limpio()), []);
  const { codigo, texto } = informe([]);
  assert.equal(codigo, 0);
  assert.equal(texto.split('\n').length, 1);
});

test('una página con marcas o caja de borrador impide publicar y se nombra la página', () => {
  const datos = limpio();
  datos.paginas['precios.html'] = pagina('[VERIFICAR: dato]');
  assert.deepEqual(revisarPublicacion(datos).map((p) => p.pagina), ['precios.html']);
  datos.paginas['index.html'] = pagina('<div data-borrador-legal></div>');
  assert.deepEqual(revisarPublicacion(datos).map((p) => p.pagina), ['index.html', 'precios.html']);
});

test('encabezado o pie desincronizados se reportan por página; la 404 no necesita data-cta', () => {
  const datos = limpio();
  datos.paginas['precios.html'] = pagina('', { encabezado: '<header>viejo</header>' });
  const problemas = revisarPublicacion(datos);
  assert.equal(problemas.length, 1);
  assert.equal(problemas[0].pagina, 'precios.html');
  assert.match(problemas[0].problema, /desincronizados/);
  datos.paginas['precios.html'] = pagina('', { pie: '<footer>viejo</footer>' });
  assert.match(revisarPublicacion(datos)[0].problema, /desincronizados/);
});

test('una página sin marcadores de bloques comunes se reporta en vez de fallar', () => {
  const datos = limpio();
  datos.paginas['precios.html'] = '<html><main></main></html>';
  const problemas = revisarPublicacion(datos);
  assert.equal(problemas[0].pagina, 'precios.html');
  assert.match(problemas[0].problema, /marcador/);
});

test('el sitemap debe corresponder a las páginas: sin direcciones de más ni de menos, sin la 404 ni las noindex', () => {
  const datos = limpio();
  datos.sitemap = sitemap('/');
  assert.match(revisarPublicacion(datos).find((p) => p.pagina === 'sitemap.xml').problema, /faltan páginas: https:\/\/nominaas\.com\/precios/);
  datos.sitemap = sitemap('/', '/precios', '/404', '/fantasma');
  assert.match(revisarPublicacion(datos).find((p) => p.pagina === 'sitemap.xml').problema, /no son páginas: .*\/404.*\/fantasma/);
  datos.paginas['gracias.html'] = pagina().replace('<head>', '<head><meta name="robots" content="noindex">');
  datos.sitemap = sitemap('/', '/precios');
  assert.deepEqual(revisarPublicacion(datos), []);
  datos.sitemap = null;
  assert.match(revisarPublicacion(datos)[0].problema, /no existe/);
});

test('el informe agrupa por página y sale con 1', () => {
  const { codigo, texto } = informe([{ pagina: 'a.html', problema: 'uno' }, { pagina: 'a.html', problema: 'dos' }, { pagina: 'b.html', problema: 'tres' }]);
  assert.equal(codigo, 1);
  assert.match(texto, /a\.html\n    - uno\n    - dos\n  b\.html\n    - tres/);
});

test('package.json trae el script prepublicar', () => {
  assert.equal(JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).scripts.prepublicar, 'node herramientas/prepublicar.mjs');
});

test('con el repo real sale con 1 y lista los borradores legales (hoy: aviso y términos de uso)', () => {
  const r = spawnSync(process.execPath, ['herramientas/prepublicar.mjs'], { cwd: raiz, encoding: 'utf8' });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /aviso-de-privacidad\.html/);
  assert.match(r.stderr, /terminos\.html/);
  assert.doesNotMatch(r.stderr, /terminos-teams|index\.html|sitemap|desincronizados/);
});
