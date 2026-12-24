// Ronda R1: textos de partners fuera de la calculadora, avisos sin JavaScript de las calculadoras y versión de caché única.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';

const raiz = new URL('..', import.meta.url);
const leer = (ruta) => readFileSync(new URL(ruta, raiz), 'utf8');
const texto = (fragmento) => fragmento.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

test('partners: usa «RH», la tarjeta de distribuidores no repite su título y las reglas se quedan en hechos', () => {
  const html = leer('partners.html');
  assert.doesNotMatch(html, /RRHH/);
  const tarjeta = html.match(/<h3>Distribuidores de software de nómina<\/h3>\s*<p>([^<]*)<\/p>/)?.[1] ?? '';
  assert.ok(tarjeta, 'falta la tarjeta');
  assert.doesNotMatch(tarjeta, /Distribuidores de software de nómina/);
  assert.match(tarjeta, /CONTPAQi, SAP Business One, Odoo/);
  assert.doesNotMatch(html, /sin retrasos ni complicaciones|100 % en la nube/);
  assert.ok(html.includes('<p>Con el ciclo de facturación.</p>'));
  assert.ok(html.includes('<p>Opera en cualquier estado de México.</p>'));
});

for (const pagina of ['calculadora-finiquito.html', 'calculadora-aguinaldo.html']) {
  test(`${pagina}: avisa sin JavaScript que el cálculo lo necesita`, () => {
    const html = leer(pagina);
    const form = html.match(/<form class="calc-form" id="calcForm"[\s\S]*?<\/form>/)[0];
    assert.ok(form.includes('<noscript><p class="note">Esta calculadora necesita JavaScript para hacer el cálculo.</p></noscript>'));
  });
}

test('toda referencia ?v= de recursos propios usa la versión 20261223 (HTML raíz y módulos) y no queda la anterior', () => {
  const archivos = [...readdirSync(raiz).filter((a) => a.endsWith('.html')), ...readdirSync(new URL('js/', raiz)).filter((a) => a.endsWith('.js')).map((a) => `js/${a}`)];
  let referencias = 0;
  for (const archivo of archivos) {
    const contenido = leer(archivo);
    assert.doesNotMatch(contenido, /\?v=20261025/, `${archivo}: queda la versión vieja`);
    for (const [, version] of contenido.matchAll(/\.(?:js|css)\?v=([\w.-]+)/g)) {
      referencias += 1;
      assert.equal(version, '20261223', `${archivo}: versión ${version}`);
    }
  }
  assert.ok(referencias >= 20, `solo ${referencias} referencias`);
});

test('imagenes/logos conserva solo los dos logos de NaaS (los de clientes no confirmados se quitaron)', () => {
  assert.deepEqual(readdirSync(new URL('imagenes/logos/', raiz)).sort(), ['naas-logo-blanco.svg', 'naas-logo.svg']);
  assert.ok(existsSync(new URL('imagenes/logos/naas-logo.svg', raiz)));
});
