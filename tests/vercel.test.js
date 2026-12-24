// Publicación en Vercel (ticket #35): vercel.json, .vercelignore, la 404, la política de contenido
// y el servidor local que imita lo mismo. Todo sin red y sin abrir puertos (funciones puras).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cargarConfiguracion, cabecerasPara, resolverRuta } from '../herramientas/servidor-local.mjs';

const raiz = resolve(fileURLToPath(new URL('..', import.meta.url)));
const leer = (ruta) => readFileSync(new URL(`../${ruta}`, import.meta.url), 'utf8');
const paginasRaiz = readdirSync(raiz).filter((a) => a.endsWith('.html')).sort();
const config = JSON.parse(leer('vercel.json'));

// ---------------------------------------------------------------------------
// .vercelignore (T6)
// ---------------------------------------------------------------------------
const ignorados = () => leer('.vercelignore').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));

test('.vercelignore excluye todo lo de T6 y también herramientas/', () => {
  const esperados = ['/docs/', '/tests/', '/leads/', '/herramientas/', '/NaaS Info/', '/NAASV2/', '/Propuestas/', '/.claude/', '/.worktrees/', '/.scratch/', '/*.md', '/package.json'];
  for (const e of esperados) assert.ok(ignorados().includes(e), `falta ${e}`);
});

test('el repo ya no trae CNAME ni _config.yml en la raíz (eran de GitHub Pages)', () => {
  for (const archivo of ['CNAME', '_config.yml']) {
    assert.ok(!existsSync(resolve(raiz, archivo)), `${archivo} sigue en la raíz`);
  }
});

test('.vercelignore no excluye páginas ni recursos del sitio', () => {
  for (const publico of ['html', 'css', 'js', 'imagenes', 'fuentes']) {
    assert.ok(!ignorados().some((l) => l.replace(/^\/|\/$/g, '') === publico || l.endsWith(`*.${publico}`)), `excluye ${publico}`);
  }
});

// ---------------------------------------------------------------------------
// vercel.json (T5, D18)
// ---------------------------------------------------------------------------
const redirecciones = config.redirects ?? [];
const destinoDe = (origen) => redirecciones.find((r) => r.source === origen)?.destination;
// Cada dirección vieja de D18 y a dónde debe llegar
const D18 = {
  '/index.html': '/',
  '/precios.html': '/precios',
  '/partners.html': '/partners',
  '/calculadora-finiquito.html': '/calculadora-finiquito',
  '/calculadora-aguinaldo.html': '/calculadora-aguinaldo',
  '/aviso-privacidad.html': '/aviso-de-privacidad',
  '/aviso-privacidad': '/aviso-de-privacidad',
  '/aviso-de-privacidad.html': '/aviso-de-privacidad',
  '/terminos-teams.html': '/terminos-teams',
  '/terminos.html': '/terminos',
};

test('vercel.json es JSON válido con direcciones limpias y sin diagonal final', () => {
  assert.equal(config.cleanUrls, true);
  assert.equal(config.trailingSlash, false);
});

test('vercel.json redirige cada dirección vieja de D18 con 308', () => {
  for (const [origen, destino] of Object.entries(D18)) {
    const r = redirecciones.find((x) => x.source === origen);
    assert.ok(r, `falta la redirección de ${origen}`);
    assert.equal(r.destination, destino, origen);
    assert.equal(r.permanent, true, `${origen} debe ser permanente (308)`);
  }
});

test('los destinos de las redirecciones existen como página', () => {
  for (const r of redirecciones) {
    const archivo = r.destination === '/' ? 'index.html' : `${r.destination.replace(/^\//, '')}.html`;
    assert.ok(existsSync(resolve(raiz, archivo)), `${r.source} -> ${r.destination}: no existe ${archivo}`);
  }
});

test('ninguna redirección forma un ciclo ni encadena dos saltos', () => {
  const origenes = new Set(redirecciones.map((r) => r.source));
  for (const r of redirecciones) {
    assert.notEqual(r.source, r.destination, `${r.source} se redirige a sí misma`);
    assert.ok(!origenes.has(r.destination), `${r.source} -> ${r.destination}: el destino también redirige (cadena)`);
  }
});

test('ningún origen de redirección es la dirección limpia de una página que el sitio sirve', () => {
  const servidas = new Set(['/', ...paginasRaiz.filter((p) => p !== 'index.html' && p !== '404.html').map((p) => `/${p.replace(/\.html$/, '')}`)]);
  for (const r of redirecciones) assert.ok(!servidas.has(r.source), `${r.source} es una página que el sitio sirve en esa ruta`);
});

const cabecerasGlobales = () => Object.fromEntries((config.headers.find((h) => h.source === '/(.*)')?.headers ?? []).map((h) => [h.key, h.value]));

test('vercel.json trae las seis cabeceras de seguridad para todas las rutas', () => {
  const c = cabecerasGlobales();
  for (const clave of ['Content-Security-Policy', 'Strict-Transport-Security', 'X-Frame-Options', 'X-Content-Type-Options', 'Referrer-Policy', 'Permissions-Policy']) {
    assert.ok(c[clave], `falta ${clave}`);
  }
  assert.equal(c['X-Frame-Options'], 'DENY');
  assert.equal(c['X-Content-Type-Options'], 'nosniff');
  assert.equal(c['Referrer-Policy'], 'strict-origin-when-cross-origin');
  for (const permiso of ['camera', 'microphone', 'geolocation', 'payment', 'usb']) {
    assert.match(c['Permissions-Policy'], new RegExp(`${permiso}=\\(\\)`), `Permissions-Policy no apaga ${permiso}`);
  }
});

test('HSTS dura dos años y no toca subdominios ni pide preload', () => {
  const hsts = cabecerasGlobales()['Strict-Transport-Security'];
  assert.match(hsts, /max-age=63072000/);
  assert.doesNotMatch(hsts, /includeSubDomains/i);
  assert.doesNotMatch(hsts, /preload/i);
});

const directivas = () => Object.fromEntries(cabecerasGlobales()['Content-Security-Policy'].split(';').map((d) => d.trim()).filter(Boolean).map((d) => {
  const [nombre, ...valores] = d.split(/\s+/);
  return [nombre, valores];
}));

test('la política de contenido trae las directivas acordadas', () => {
  const d = directivas();
  assert.deepEqual(d['default-src'], ["'self'"]);
  assert.deepEqual(d['script-src'], ["'self'", 'https://www.googletagmanager.com', 'https://challenges.cloudflare.com']);
  assert.deepEqual(d['style-src'], ["'self'", "'unsafe-inline'"]);
  assert.deepEqual(d['img-src'], ["'self'", 'data:', 'https://www.googletagmanager.com', 'https://*.google-analytics.com']);
  assert.deepEqual(d['font-src'], ["'self'"]);
  assert.deepEqual(d['frame-src'], ['https://challenges.cloudflare.com']);
  assert.deepEqual(d['frame-ancestors'], ["'none'"]);
  assert.deepEqual(d['base-uri'], ["'self'"]);
  assert.deepEqual(d['form-action'], ["'self'"]);
  assert.deepEqual(d['object-src'], ["'none'"]);
  assert.ok('upgrade-insecure-requests' in d, 'falta upgrade-insecure-requests');
});

test('connect-src permite la función de leads (el origen se lee de js/formulario-lead.js) y Google Analytics', () => {
  const api = leer('js/formulario-lead.js').match(/const API_LEAD = '([^']+)'/)?.[1];
  assert.ok(api, 'no se encontró API_LEAD en js/formulario-lead.js');
  const origen = new URL(api).origin;
  const conectar = directivas()['connect-src'];
  assert.ok(conectar.includes(origen), `connect-src no incluye ${origen}`);
  assert.ok(conectar.includes("'self'"));
  for (const g of ['https://*.google-analytics.com', 'https://*.analytics.google.com', 'https://*.googletagmanager.com']) assert.ok(conectar.includes(g), `connect-src no incluye ${g}`);
});

test('script-src no permite código en línea ni eval', () => {
  const scripts = directivas()['script-src'];
  assert.ok(!scripts.includes("'unsafe-inline'"));
  assert.ok(!scripts.includes("'unsafe-eval'"));
});

test('las fuentes llevan caché de un año inmutable y las imágenes 30 días sin immutable', () => {
  const cache = (fuente) => config.headers.find((h) => h.source === fuente)?.headers.find((h) => h.key === 'Cache-Control')?.value;
  assert.equal(cache('/fuentes/(.*)'), 'public, max-age=31536000, immutable');
  assert.equal(cache('/imagenes/(.*)'), 'public, max-age=2592000');
});

// ---------------------------------------------------------------------------
// La política de contenido se cumple: sin código en línea
// ---------------------------------------------------------------------------
test('ninguna página tiene <script> en línea con código ni atributos on…=', () => {
  const hallazgos = [];
  for (const pagina of paginasRaiz) {
    const html = leer(pagina);
    for (const [, atributos, cuerpo] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
      if (/\bsrc=/.test(atributos)) continue;
      if (/type="application\/ld\+json"/.test(atributos)) continue;
      if (cuerpo.trim()) hallazgos.push(`${pagina}: <script${atributos}> en línea`);
    }
    for (const etiqueta of html.match(/<[a-z][^<>]*>/gi) || []) {
      const m = etiqueta.match(/\s(on[a-z]+)\s*=/i);
      if (m) hallazgos.push(`${pagina}: atributo ${m[1]} en ${etiqueta.slice(0, 60)}`);
    }
  }
  assert.deepEqual(hallazgos, []);
});

// ---------------------------------------------------------------------------
// Páginas y 404
// ---------------------------------------------------------------------------
test('existen las páginas con sus nombres nuevos', () => {
  for (const pagina of ['index', 'precios', 'partners', 'calculadora-finiquito', 'calculadora-aguinaldo', 'aviso-de-privacidad', 'terminos', 'terminos-teams', '404']) {
    assert.ok(existsSync(resolve(raiz, `${pagina}.html`)), `falta ${pagina}.html`);
  }
});

const parcialSinCta = (nombre) => leer(`herramientas/comunes/${nombre}.html`).trimEnd().replace(/\s+data-cta="[^"]*"/g, '');
const bloque = (html, nombre) => {
  const inicio = `<!-- comun:${nombre} -->`;
  const desde = html.indexOf(inicio) + inicio.length;
  return html.slice(desde, html.indexOf(`<!-- /comun:${nombre} -->`)).replace(/^\n/, '').replace(/\n$/, '');
};

test('404.html: noindex, título, un h1, liga a / con estilo de botón, encabezado y pie comunes y ningún data-cta', () => {
  const html = leer('404.html');
  assert.match(html, /<meta name="robots" content="noindex">/);
  assert.match(html, /<title>Página no encontrada · NaaS<\/title>/);
  assert.equal((html.match(/<h1\b/g) || []).length, 1);
  assert.match(html, /<a\b[^>]*class="[^"]*btn-primary[^"]*"[^>]*href="\/"[^>]*>Volver al inicio<\/a>|<a\b[^>]*href="\/"[^>]*class="[^"]*btn-primary[^"]*"[^>]*>Volver al inicio<\/a>/);
  assert.equal(bloque(html, 'encabezado'), parcialSinCta('encabezado'));
  assert.equal(bloque(html, 'pie'), parcialSinCta('pie'));
  assert.doesNotMatch(html, /data-cta/);
  assert.match(html, /<main\b[^>]*id="contenido"/);
});

test('404.html pide todos sus recursos con ruta absoluta (se sirve a cualquier profundidad)', () => {
  const html = leer('404.html');
  for (const etiqueta of html.match(/<(?:link|script|img)\b[^>]*>/g) || []) {
    for (const [, url] of etiqueta.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
      if (/^(?:https?:|data:|#)/.test(url)) continue;
      assert.ok(url.startsWith('/'), `recurso relativo ${url}`);
    }
  }
});

// ---------------------------------------------------------------------------
// Servidor local: lo mismo que servirá Vercel, con funciones puras
// ---------------------------------------------------------------------------
const conf = cargarConfiguracion(raiz);
const ruta = (direccion, opciones = {}) => resolverRuta(raiz, direccion, { config: conf, ...opciones });
const archivoDe = (r) => r.archivo?.slice(raiz.length + 1);

test('servidor: / sirve index.html y las direcciones limpias sirven su página', () => {
  assert.deepEqual([ruta('/').tipo, archivoDe(ruta('/'))], ['archivo', 'index.html']);
  assert.deepEqual([ruta('/precios').tipo, archivoDe(ruta('/precios'))], ['archivo', 'precios.html']);
  assert.equal(archivoDe(ruta('/precios?x=1')), 'precios.html');
  assert.equal(archivoDe(ruta('/terminos-teams')), 'terminos-teams.html');
});

test('servidor: las direcciones viejas de D18 responden 308 al destino', () => {
  for (const [origen, destino] of Object.entries(D18)) {
    assert.deepEqual({ tipo: ruta(origen).tipo, estado: ruta(origen).estado, destino: ruta(origen).destino }, { tipo: 'redireccion', estado: 308, destino }, origen);
  }
  assert.equal(ruta('/precios.html?utm=1').destino, '/precios?utm=1', 'la redirección conserva la query');
});

test('servidor: una ruta inexistente da 404 con 404.html', () => {
  const r = ruta('/no-existe');
  assert.equal(r.tipo, 'no-encontrado');
  assert.equal(archivoDe(r), '404.html');
});

test('servidor: no sirve lo que .vercelignore excluye ni vercel.json', () => {
  for (const d of ['/docs/HANDOFF.md', '/docs/specs/2026-12-22-rediseno-v2-y-precios.md', '/NaaS%20Info/precios.yaml', '/NaaS Info/precios.yaml', '/leads/api/lead.js', '/CLAUDE.md', '/package.json', '/vercel.json', '/.vercelignore', '/tests/vercel.test.js', '/herramientas/servidor-local.mjs', '/_config.yml', '/CNAME']) {
    assert.equal(ruta(d).tipo, 'no-encontrado', `${d} no debe servirse`);
  }
});

test('servidor: con --con-herramientas sirve la guía de estilos y nada más de herramientas/ que no sea del sitio', () => {
  assert.equal(archivoDe(ruta('/herramientas/guia-de-estilos', { conHerramientas: true })), 'herramientas/guia-de-estilos.html');
  assert.equal(archivoDe(ruta('/herramientas/guia-de-estilos.html', { conHerramientas: true })), 'herramientas/guia-de-estilos.html');
  assert.equal(ruta('/herramientas/guia-de-estilos').tipo, 'no-encontrado');
  assert.equal(ruta('/vercel.json', { conHerramientas: true }).tipo, 'no-encontrado');
  assert.equal(ruta('/docs/HANDOFF.md', { conHerramientas: true }).tipo, 'no-encontrado');
});

test('servidor: no sale de la raíz', () => {
  for (const d of ['/../algo', '/..%2f..%2fetc/passwd', '/%2e%2e/%2e%2e/etc/passwd']) {
    const r = ruta(d);
    assert.equal(r.tipo, 'no-encontrado', d);
    assert.ok(!r.archivo || r.archivo.startsWith(raiz + sep), `${d} salió de la raíz`);
  }
});

test('servidor: cabeceras por ruta (las seis para todas, caché larga para fuentes e imágenes)', () => {
  const inicio = cabecerasPara(conf, '/');
  for (const clave of ['Content-Security-Policy', 'Strict-Transport-Security', 'X-Frame-Options', 'X-Content-Type-Options', 'Referrer-Policy', 'Permissions-Policy']) assert.ok(inicio[clave], clave);
  assert.equal(inicio['Cache-Control'], undefined);
  assert.equal(cabecerasPara(conf, '/fuentes/inter-latin.woff2')['Cache-Control'], 'public, max-age=31536000, immutable');
  assert.equal(cabecerasPara(conf, '/imagenes/logos/naas-logo.svg')['Cache-Control'], 'public, max-age=2592000');
  assert.ok(cabecerasPara(conf, '/fuentes/inter-latin.woff2?v=1')['X-Frame-Options'], 'las globales también aplican a los recursos');
  assert.equal(cabecerasPara(conf, '/fuentesx')['Cache-Control'], undefined);
});

// ---------------------------------------------------------------------------
// Ronda R1 (D1): mayúsculas y diagonal final, como Vercel
// ---------------------------------------------------------------------------
test('servidor: la ruta pedida debe coincidir con el archivo con mayúsculas y minúsculas (en macOS no se salta lo ignorado)', () => {
  for (const d of ['/DOCS/HANDOFF.md', '/Package.json', '/VERCEL.JSON', '/Precios', '/PRECIOS', '/Index.html', '/STYLE.css', '/Imagenes/logos/naas-logo.svg', '/imagenes/LOGOS/naas-logo.svg', '/Docs/HANDOFF.md', '/TESTS/vercel.test.js']) {
    assert.equal(ruta(d).tipo, 'no-encontrado', `${d} no debe servirse`);
  }
  assert.equal(archivoDe(ruta('/precios')), 'precios.html');
  assert.equal(archivoDe(ruta('/style.css')), 'style.css');
  assert.equal(archivoDe(ruta('/imagenes/logos/naas-logo.svg')), 'imagenes/logos/naas-logo.svg');
});

test('servidor: una diagonal final redirige (308) a la dirección sin ella, conservando la query; la raíz no', () => {
  assert.deepEqual({ tipo: ruta('/precios/').tipo, estado: ruta('/precios/').estado, destino: ruta('/precios/').destino }, { tipo: 'redireccion', estado: 308, destino: '/precios' });
  assert.equal(ruta('/precios/?utm_source=x').destino, '/precios?utm_source=x');
  assert.equal(ruta('/partners//').destino, '/partners');
  assert.equal(ruta('/').tipo, 'archivo');
  assert.equal(ruta('/?a=1').tipo, 'archivo');
});
