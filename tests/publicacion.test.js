// Qué publica GitHub Pages: nada interno (brief, precios internos, tokens) llega a nominaas.com.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const config = readFileSync(new URL('../_config.yml', import.meta.url), 'utf8');
const excluidos = config.split('\n').filter((l) => /^\s*-\s/.test(l)).map((l) => l.replace(/^\s*-\s*/, '').replace(/\s+#.*$/, '').trim().replace(/^["']|["']$/g, ''));

test('_config.yml excluye la carpeta interna "NaaS Info" (precios.yaml, brief, tokens)', () => {
  assert.ok(excluidos.some((e) => e.replace(/\/$/, '') === 'NaaS Info'), `excluidos: ${excluidos.join(', ')}`);
});

test('.gitignore deja fuera del repo la carpeta Propuestas (precios de clientes)', () => {
  const ignorados = readFileSync(new URL('../.gitignore', import.meta.url), 'utf8').split('\n').map((l) => l.trim());
  assert.ok(ignorados.includes('/Propuestas/'), `ignorados: ${ignorados.filter(Boolean).join(', ')}`);
});

test('_config.yml sigue excluyendo docs, pruebas y archivos del repo', () => {
  for (const e of ['docs/', 'tests/', 'leads/', 'CLAUDE.md', 'CONTEXT.md', 'README.md', 'package.json']) {
    assert.ok(excluidos.includes(e), `falta ${e}`);
  }
});

const paginasFormulario = ['index.html', 'precios.html', 'partners.html', 'calculadora-finiquito.html', 'calculadora-aguinaldo.html'];

test('inicio, precios, partners y calculadoras publican el formulario de leads y el aviso', () => {
  for (const pagina of paginasFormulario) {
    const html = readFileSync(new URL(`../${pagina}`, import.meta.url), 'utf8');
    assert.match(html, /id="formulario-lead"/, `${pagina}: falta formulario`);
    assert.match(html, /id="contact"/, `${pagina}: falta sección de contacto`);
    assert.match(html, /name="sitio_web"/, `${pagina}: falta honeypot`);
    assert.match(html, /href="aviso-privacidad\.html"/, `${pagina}: falta enlace al aviso`);
  }
});

test('cal.com solo aparece en el script de confirmación y en ningún HTML raíz', () => {
  const archivosRaiz = readdirSync(new URL('..', import.meta.url));
  const htmlRaiz = archivosRaiz.filter((archivo) => archivo.endsWith('.html'));
  for (const pagina of htmlRaiz) {
    assert.doesNotMatch(readFileSync(new URL(`../${pagina}`, import.meta.url), 'utf8'), /cal\.com/, `${pagina}: conserva un enlace a cal.com`);
  }
  const recursosRaiz = archivosRaiz.filter((archivo) => /\.(?:js|css)$/.test(archivo));
  const scripts = readdirSync(new URL('../js', import.meta.url)).filter((archivo) => archivo.endsWith('.js')).map((archivo) => `js/${archivo}`);
  const archivosSitio = [...htmlRaiz, ...recursosRaiz, ...scripts];
  const menciones = archivosSitio.filter((archivo) => /cal\.com/.test(readFileSync(new URL(`../${archivo}`, import.meta.url), 'utf8')));
  assert.deepEqual(menciones, ['js/formulario-lead.js']);
});

test('las páginas con formulario usan una sola versión de caché para JS, CSS e import', () => {
  const script = readFileSync(new URL('../js/formulario-lead.js', import.meta.url), 'utf8');
  const versionImport = script.match(/from ['"]\.\/lead-validacion\.js\?v=([^'"]+)['"]/ )?.[1];
  assert.ok(versionImport, 'falta versión en el import de lead-validacion.js');
  for (const pagina of paginasFormulario) {
    const html = readFileSync(new URL(`../${pagina}`, import.meta.url), 'utf8');
    const versionCss = html.match(/leads\.css\?v=([^"']+)/)?.[1];
    const versionJs = html.match(/js\/formulario-lead\.js\?v=([^"']+)/)?.[1];
    assert.ok(versionCss, `${pagina}: falta leads.css?v=`);
    assert.ok(versionJs, `${pagina}: falta formulario-lead.js?v=`);
    assert.equal(versionCss, versionJs, `${pagina}: CSS y JS usan versiones distintas`);
    assert.equal(versionJs, versionImport, `${pagina}: la página y el import usan versiones distintas`);
  }
});

test('el aviso de privacidad dirige al formulario de contacto', () => {
  const html = readFileSync(new URL('../aviso-privacidad.html', import.meta.url), 'utf8');
  assert.match(html, /href="index\.html#contact"/);
});

// Vercel (issue #32): mientras el sitio se muda de GitHub Pages, lo interno tampoco se publica ahí.
test('.vercelignore deja fuera de Vercel lo que no es el sitio', () => {
  const ignorados = readFileSync(new URL('../.vercelignore', import.meta.url), 'utf8')
    .split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
  const esperados = ['/docs/', '/tests/', '/leads/', '/NaaS Info/', '/NAASV2/', '/Propuestas/', '/.claude/', '/*.md', '/package.json', '/_config.yml', '/CNAME'];
  for (const e of esperados) assert.ok(ignorados.includes(e), `falta ${e}`);
});

test('.vercelignore no excluye ninguna página ni recurso del sitio', () => {
  const ignorados = readFileSync(new URL('../.vercelignore', import.meta.url), 'utf8')
    .split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
  for (const publico of ['html', 'css', 'js', 'imagenes']) {
    assert.ok(!ignorados.some((l) => l.replace(/^\/|\/$/g, '') === publico || l.endsWith(`*.${publico}`)), `excluye ${publico}`);
  }
});
