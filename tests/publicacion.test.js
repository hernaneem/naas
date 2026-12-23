// Qué publica el sitio: nada interno (brief, precios internos, tokens) llega a nominaas.com.
// Lo de Vercel (vercel.json, .vercelignore, la 404, la política de contenido y el servidor local)
// está en tests/vercel.test.js. Aquí quedan _config.yml (GitHub Pages sigue sirviendo main hasta
// el cambio de DNS), el contrato del formulario, el encabezado y el pie, y el sistema visual.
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
  for (const e of ['docs/', 'tests/', 'leads/', 'herramientas/', 'CLAUDE.md', 'CONTEXT.md', 'README.md', 'package.json', 'vercel.json', '.vercelignore']) {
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
    assert.match(html, /<a href="\/aviso-de-privacidad">aviso de privacidad<\/a>/, `${pagina}: falta enlace al aviso en el formulario`);
  }
});

test('el formulario de leads conserva sus seis campos y los cuatro rangos de colaboradores', () => {
  const rangos = ['1–50', '51–200', '201–1000', 'Más de 1000'];
  for (const pagina of paginasFormulario) {
    const html = readFileSync(new URL(`../${pagina}`, import.meta.url), 'utf8');
    for (const campo of ['nombre', 'empresa', 'correo', 'whatsapp', 'colaboradores', 'mensaje']) {
      assert.match(html, new RegExp(`\\bname="${campo}"`), `${pagina}: falta el campo ${campo}`);
    }
    const select = html.match(/<select\b[^>]*name="colaboradores"[^>]*>([\s\S]*?)<\/select>/)?.[1] ?? '';
    const valores = [...select.matchAll(/<option\s+value="([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(valores, rangos, `${pagina}: opciones de colaboradores`);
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
  const html = readFileSync(new URL('../aviso-de-privacidad.html', import.meta.url), 'utf8');
  assert.match(html, /href="\/#contact"/);
});

// ---------------------------------------------------------------------------
// Sistema visual, encabezado y pie comunes (ticket #33)
// ---------------------------------------------------------------------------
const leer = (ruta) => readFileSync(new URL(`../${ruta}`, import.meta.url), 'utf8');
const paginasRaiz = readdirSync(new URL('..', import.meta.url)).filter((a) => a.endsWith('.html')).sort();
const scriptsSitio = readdirSync(new URL('../js', import.meta.url)).filter((a) => a.endsWith('.js')).map((a) => `js/${a}`);
const hojasSitio = readdirSync(new URL('..', import.meta.url)).filter((a) => a.endsWith('.css'));
const parcial = (nombre) => leer(`herramientas/comunes/${nombre}.html`).trimEnd();
// La 404 no es una página de conversión: lleva los mismos parciales, sin las marcas data-cta
const parcialPara = (pagina, nombre) => (pagina === '404.html' ? parcial(nombre).replace(/\s+data-cta="[^"]*"/g, '') : parcial(nombre));

function bloqueComun(html, nombre) {
  const inicio = `<!-- comun:${nombre} -->`;
  const fin = `<!-- /comun:${nombre} -->`;
  assert.equal(html.split(inicio).length - 1, 1, `${nombre}: el marcador de apertura debe aparecer una vez`);
  assert.equal(html.split(fin).length - 1, 1, `${nombre}: el marcador de cierre debe aparecer una vez`);
  const desde = html.indexOf(inicio) + inicio.length;
  return html.slice(desde, html.indexOf(fin)).replace(/^\n/, '').replace(/\n$/, '');
}

test('el sitio tiene las nueve páginas esperadas con sus nombres limpios', () => {
  assert.deepEqual(paginasRaiz, [
    '404.html', 'aviso-de-privacidad.html', 'calculadora-aguinaldo.html', 'calculadora-finiquito.html',
    'index.html', 'partners.html', 'precios.html', 'terminos-teams.html', 'terminos.html',
  ]);
});

test('cada página de la raíz trae el encabezado y el pie idénticos a los parciales', () => {
  for (const pagina of paginasRaiz) {
    const html = leer(pagina);
    assert.equal(bloqueComun(html, 'encabezado'), parcialPara(pagina, 'encabezado'), `${pagina}: encabezado desfasado (corre npm run comunes)`);
    assert.equal(bloqueComun(html, 'pie'), parcialPara(pagina, 'pie'), `${pagina}: pie desfasado (corre npm run comunes)`);
    assert.ok(html.indexOf('<!-- comun:encabezado -->') < html.indexOf('<main'), `${pagina}: el encabezado va antes del <main>`);
    assert.ok(html.indexOf('<!-- /comun:pie -->') > html.indexOf('</main>'), `${pagina}: el pie va después del </main>`);
  }
});

test('cada página tiene <main id="contenido"> y la liga de salto es lo primero del cuerpo', () => {
  for (const pagina of paginasRaiz) {
    const html = leer(pagina);
    assert.equal((html.match(/<main\b[^>]*id="contenido"/g) || []).length, 1, `${pagina}: falta <main id="contenido">`);
    const cuerpo = html.slice(html.indexOf('<body'));
    const primera = cuerpo.match(/<a\b[^>]*>/)[0];
    assert.match(primera, /class="[^"]*skip-link[^"]*"/, `${pagina}: la primera liga debe ser la de salto`);
    assert.match(primera, /href="#contenido"/);
  }
  assert.match(parcial('encabezado'), />Saltar al contenido</);
});

test('ninguna página carga fuentes, estilos, scripts ni imágenes de otro dominio', () => {
  // Todo lo que pide el navegador sale del propio sitio. nominaas.com (canonical, og:url) es el propio dominio.
  const propio = (url) => /^https?:\/\/(?:www\.)?nominaas\.com(?:[/?#]|$)/.test(url);
  const hallazgos = [];
  for (const pagina of paginasRaiz) {
    const html = leer(pagina);
    for (const etiqueta of html.match(/<(?:link|script|img|source|iframe)\b[^>]*>/g) || []) {
      for (const [, url] of etiqueta.matchAll(/\b(?:href|src|srcset)=["']([^"']+)["']/g)) {
        if (/^(?:https?:)?\/\//.test(url) && !propio(url)) {
          // las ligas <a> externas (cal.com) no entran: aquí solo lo que el navegador descarga
          if (/^<a\b/.test(etiqueta)) continue;
          hallazgos.push(`${pagina}: ${etiqueta.slice(0, 90)}`);
        }
      }
    }
    for (const [, url] of html.matchAll(/(?:@import\s+(?:url\()?|url\()\s*["']?(https?:[^"')\s]+)/g)) hallazgos.push(`${pagina}: url(${url})`);
  }
  for (const hoja of hojasSitio) {
    const css = leer(hoja);
    for (const [, url] of css.matchAll(/(?:@import\s+(?:url\()?|url\()\s*["']?(https?:[^"')\s]+)/g)) hallazgos.push(`${hoja}: ${url}`);
    for (const [, url] of css.matchAll(/@import\s+["']([^"']+)["']/g)) if (/^(?:https?:)?\/\//.test(url)) hallazgos.push(`${hoja}: @import ${url}`);
  }
  for (const archivo of ['script.js', ...scriptsSitio]) {
    if (archivo === 'js/formulario-lead.js') continue; // habla con la función de leads y agenda en cal.com: no cambia
    const js = leer(archivo);
    for (const m of js.matchAll(/(?:import\s*\(\s*|from\s+|import\s+)["'](https?:[^"']+)["']/g)) hallazgos.push(`${archivo}: import ${m[1]}`);
    for (const m of js.matchAll(/\.(?:src|href)\s*=\s*["'](https?:[^"']+)["']/g)) hallazgos.push(`${archivo}: ${m[0]}`);
    for (const m of js.matchAll(/(?:@import|url\()\s*["']?(https?:[^"')\s]+)/g)) hallazgos.push(`${archivo}: ${m[0]}`);
  }
  assert.deepEqual(hallazgos, []);
});

test('ninguna página de terceros aparece en los estilos: sin Fontshare, unpkg, Google Fonts ni Boxicons', () => {
  const textos = [...paginasRaiz, ...hojasSitio, 'script.js'].map((a) => [a, leer(a)]);
  for (const [archivo, texto] of textos) {
    assert.doesNotMatch(texto, /fontshare|unpkg|googleapis|gstatic|boxicons/i, `${archivo}: referencia a un servicio externo de fuentes o iconos`);
  }
});

test('ninguna página tiene inicio de sesión ni liga a la aplicación anterior', () => {
  for (const pagina of paginasRaiz) {
    const html = leer(pagina);
    assert.doesNotMatch(html, /inicia(?:r|)\s+sesi[oó]n/i, `${pagina}: trae "Iniciar sesión"`);
    assert.doesNotMatch(html, /naas-client-prod/i, `${pagina}: liga a la app anterior`);
    assert.doesNotMatch(html, /amazonaws\.com/i, `${pagina}: liga a amazonaws.com`);
  }
});

test('ninguna página trae el correo escrito ni mailto: (lo arma contacto-oculto.js)', () => {
  for (const pagina of paginasRaiz) {
    const html = leer(pagina);
    assert.doesNotMatch(html, /mailto:/i, `${pagina}: trae mailto:`);
    assert.doesNotMatch(html, /[A-Za-z0-9._+-]+@nominaas\.com/i, `${pagina}: trae una dirección @nominaas.com en el HTML`);
  }
  assert.match(parcial('pie'), /<a\b[^>]*data-contacto="correo"[^>]*data-u="hernan"[^>]*data-d="nominaas\.com"/);
  const pieza = leer('js/contacto-oculto.js');
  assert.match(pieza, /\[data-contacto\]/);
  assert.match(pieza, /'mailto:' \+ texto/);
});

test('las ligas internas son absolutas, sin .html, y los recursos locales parten de la raíz', () => {
  for (const pagina of paginasRaiz) {
    const html = leer(pagina);
    for (const [, href] of html.matchAll(/<a\b[^>]*?\bhref="([^"]*)"/g)) {
      if (/^(?:https?:|mailto:|tel:|#)/.test(href)) continue;
      assert.ok(href.startsWith('/'), `${pagina}: liga relativa ${href}`);
      assert.doesNotMatch(href.replace(/[?#].*$/, ''), /\.html$/, `${pagina}: liga con .html ${href}`);
    }
    for (const etiqueta of html.match(/<(?:link|script|img)\b[^>]*>/g) || []) {
      for (const [, url] of etiqueta.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
        if (/^(?:https?:|data:|#|mailto:)/.test(url) || etiqueta.startsWith('<link rel="canonical"')) continue;
        assert.ok(url.startsWith('/'), `${pagina}: recurso relativo ${url}`);
      }
    }
  }
});

test('el pie liga al aviso y a los términos; el encabezado y el pie traen un solo CTA cada uno', () => {
  const pie = parcial('pie');
  assert.match(pie, /href="\/aviso-de-privacidad"/);
  assert.match(pie, /href="\/terminos"/);
  assert.match(pie, /href="\/terminos-teams"/);
  assert.match(pie, /<a href="#" data-abrir-cookies>Cookies<\/a>/);
  assert.match(pie, /© 2026 Sistema de Nóminas NaaS, S\. de R\.L\. de C\.V\./);
  const encabezado = parcial('encabezado');
  assert.equal((encabezado.match(/data-cta="principal"/g) || []).length, 1);
  assert.equal((pie.match(/data-cta="final"/g) || []).length, 1);
  assert.match(encabezado, /<a\b[^>]*href="\/#contact"[^>]*data-cta="principal"|<a\b[^>]*data-cta="principal"[^>]*href="\/#contact"/);
  assert.match(pie, /<a\b[^>]*href="\/#contact"[^>]*data-cta="final"|<a\b[^>]*data-cta="final"[^>]*href="\/#contact"/);
  for (const pagina of paginasRaiz) {
    const esperadas = pagina === '404.html' ? 0 : 2;
    assert.equal((leer(pagina).match(/data-cta=/g) || []).length, esperadas, `${pagina}: data-cta solo en el encabezado y el pie (la 404 no lleva ninguno)`);
  }
});

test('el menú trae las cinco ligas del brief y un botón accesible para el teléfono', () => {
  const encabezado = parcial('encabezado');
  for (const href of ['/', '/#modulos', '/precios', '/partners', '/#nosotros']) {
    assert.ok(encabezado.includes(`href="${href}"`), `falta ${href} en el encabezado`);
  }
  assert.match(encabezado, /<button\b[^>]*type="button"[^>]*aria-expanded="false"[^>]*aria-controls="menu-principal"|<button\b[^>]*aria-controls="menu-principal"[^>]*aria-expanded="false"/);
  assert.match(encabezado, /id="menu-principal"/);
  assert.match(encabezado, /<img\b[^>]*src="\/imagenes\/logos\/naas-logo\.svg"[^>]*alt="NaaS"/);
});

test('el pie termina con los scripts comunes y las páginas cargan Inter precargada', () => {
  assert.match(parcial('pie'), /<script src="\/script\.js" defer><\/script>\s*<script src="\/js\/contacto-oculto\.js" defer><\/script>$/);
  for (const pagina of paginasRaiz) {
    assert.match(leer(pagina), /<link rel="preload" href="\/fuentes\/inter-latin\.woff2" as="font" type="font\/woff2" crossorigin>/, `${pagina}: falta precarga de Inter`);
  }
});

test('las páginas cargan /style.css y ninguna menciona el nombre viejo del aviso ni los logos viejos', () => {
  for (const pagina of paginasRaiz) {
    const html = leer(pagina);
    assert.match(html, /<link rel="stylesheet" href="\/style\.css(?:\?v=[^"]+)?">/, `${pagina}: falta /style.css`);
    assert.doesNotMatch(html, /aviso-privacidad/, `${pagina}: nombre viejo del aviso`);
    assert.doesNotMatch(html, /<img\b[^>]*NAAS-Logo/, `${pagina}: logo viejo en el marcado`);
  }
});

function bloqueRaiz(css) {
  const m = css.match(/:root\s*\{([^}]*)\}/);
  assert.ok(m, 'falta :root');
  return m[1];
}

test('style.css define en :root los tokens de la dirección A con sus valores exactos', () => {
  const raiz = bloqueRaiz(leer('style.css'));
  const esperados = {
    '--bg-page': '#FAFAFB', '--bg-white': '#FFFFFF', '--bg-light': '#F3F6FB', '--bg-subtle': '#EEF1F6',
    '--text-primary': '#0F1B33', '--text-secondary': '#4A5568', '--text-light': '#FFFFFF',
    '--primary': '#142441', '--accent': '#FF6B35', '--accent-text': '#B93F0A', '--on-accent': '#101E38',
    '--focus': '#2F6FED', '--success': '#0F7A3D', '--bg-highlight': '#FFF1E8',
    '--border': '#E3E7EE', '--border-strong': '#B8C1CF',
    '--radius-sm': '10px', '--radius': '12px', '--radius-lg': '12px',
  };
  for (const [nombre, valor] of Object.entries(esperados)) {
    const m = raiz.match(new RegExp(`${nombre}\\s*:\\s*([^;]+);`));
    assert.ok(m, `falta ${nombre}`);
    assert.equal(m[1].trim().toUpperCase(), valor.toUpperCase(), `${nombre}`);
  }
  for (const nombre of ['--text-muted', '--font-sans', '--font-display', '--radius-pill', '--shadow-sm', '--shadow-md', '--shadow-lg', '--primary-light', '--primary-300', '--accent-hover']) {
    assert.match(raiz, new RegExp(`${nombre}\\s*:`), `falta ${nombre}`);
  }
  assert.match(raiz.match(/--font-display\s*:\s*([^;]+);/)[1], /Inter/);
  assert.match(raiz.match(/--font-sans\s*:\s*([^;]+);/)[1], /Inter/);
});

test('style.css declara @font-face de Inter con el archivo local, swap y pesos 400 a 700', () => {
  const css = leer('style.css');
  const bloque = css.match(/@font-face\s*\{[^}]*\}/)?.[0] ?? '';
  assert.match(bloque, /font-family:\s*['"]?Inter['"]?/);
  assert.match(bloque, /url\(['"]?\/fuentes\/inter-latin\.woff2['"]?\)\s*format\(['"]woff2['"]\)/);
  assert.match(bloque, /font-display:\s*swap/);
  assert.match(bloque, /font-weight:\s*400\s+700/);
  assert.match(bloque, /unicode-range:/);
  assert.ok(readFileSync(new URL('../fuentes/inter-latin.woff2', import.meta.url)).length > 10000, 'el archivo de la fuente no está');
});

test('style.css y leads.css no escriben colores directo fuera de :root', () => {
  for (const hoja of ['style.css', 'leads.css']) {
    const sinRaiz = leer(hoja).replace(/\/\*[\s\S]*?\*\//g, '').replace(/:root\s*\{[^}]*\}/g, '');
    const literales = sinRaiz.match(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(|(?<![-\w])(?:white|black)(?![-\w])/g) || [];
    assert.deepEqual(literales, [], `${hoja}: colores escritos directo (usa un token): ${literales.join(', ')}`);
  }
});

test('style.css no usa degradados, Boxicons ni fuentes de Fontshare', () => {
  const css = leer('style.css') + leer('leads.css');
  assert.doesNotMatch(css, /gradient\(/);
  assert.doesNotMatch(css, /Clash Display|Satoshi/);
});

test('las hojas del sitio leen los tokens: calculadora.css y leads.css no inventan variables sin definir', () => {
  const definidas = new Set([...leer('style.css').matchAll(/(--[a-z0-9-]+)\s*:/g)].map((m) => m[1]));
  for (const hoja of ['leads.css', 'calculadora.css']) {
    const css = leer(hoja);
    const propias = new Set([...css.matchAll(/(--[a-z0-9-]+)\s*:/g)].map((m) => m[1]));
    for (const [, usada] of css.matchAll(/var\((--[a-z0-9-]+)/g)) {
      assert.ok(definidas.has(usada) || propias.has(usada), `${hoja}: usa ${usada} sin definirlo`);
    }
  }
});

test('las calculadoras, el aviso y los términos de Teams ya no usan clases de Boxicons en su marcado', () => {
  for (const pagina of ['calculadora-finiquito.html', 'calculadora-aguinaldo.html', 'aviso-de-privacidad.html', 'terminos-teams.html']) {
    assert.doesNotMatch(leer(pagina), /class=["'][^"']*\bbx\b/, `${pagina}: queda un icono de Boxicons`);
  }
});

test('style.css define los encabezados alineados a la izquierda y el botón del pie no se parte', () => {
  const css = leer('style.css');
  assert.match(css, /\.section-header-start\s*[{,]/);
  assert.match(css, /\.page-hero-start\s*[{,]/);
  const reglas = [...css.matchAll(/([^{}]+)\{([^}]*)\}/g)];
  const nowrapEnBoton = reglas.some(([, selector, cuerpo]) => /\.btn-primary/.test(selector) && /white-space:\s*nowrap/.test(cuerpo));
  assert.ok(nowrapEnBoton, 'ninguna regla de .btn-primary declara white-space: nowrap');
});
