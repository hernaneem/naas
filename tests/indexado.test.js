// Indexado, compartir, cookies e iconos (ticket #42): metadatos únicos por página, banner de cookies con la
// analítica apagada, imágenes de compartir e iconos, sitemap y robots. Los puntos 5 a 9 y 19 de website-creator.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import vm from 'node:vm';
import { construirSitemap, generarSitemap, paginasIndexables, rutaLimpia } from '../herramientas/generar-sitemap.mjs';

const RAIZ = new URL('..', import.meta.url).pathname;
const DOMINIO = 'https://nominaas.com';
const leer = (ruta) => readFileSync(join(RAIZ, ruta), 'utf8');
const paginas = readdirSync(RAIZ).filter((a) => a.endsWith('.html')).sort();
const indexables = paginas.filter((p) => p !== '404.html');

const cabeza = (html) => html.match(/<head>([\s\S]*?)<\/head>/)?.[1] ?? '';
const meta = (head, atributo, clave) =>
  head.match(new RegExp(`<meta\\s+${atributo}="${clave}"\\s+content="([^"]*)"`))?.[1];
const titulo = (html) => cabeza(html).match(/<title>([^<]*)<\/title>/)?.[1];
const canonica = (html) => cabeza(html).match(/<link rel="canonical" href="([^"]+)"/)?.[1];
const rutaDe = (pagina) => (pagina === 'index.html' ? '/' : `/${pagina.replace(/\.html$/, '')}`);

describe('metadatos por página', () => {
  test('hay páginas que revisar (la lista sale de la raíz, no de una constante)', () => {
    assert.ok(indexables.length >= 8, indexables.join(', '));
  });

  test('lang="es", título de 10 a 60 caracteres y descripción de 50 a 160', () => {
    for (const pagina of indexables) {
      const html = leer(pagina);
      assert.match(html, /<html lang="es">/, `${pagina}: lang`);
      const t = titulo(html);
      const d = meta(cabeza(html), 'name', 'description');
      assert.ok(t && t.length >= 10 && t.length <= 60, `${pagina}: título de ${t?.length} caracteres`);
      assert.ok(d && d.length >= 50 && d.length <= 160, `${pagina}: descripción de ${d?.length} caracteres`);
    }
  });

  test('títulos y descripciones son únicos en el sitio', () => {
    const titulos = indexables.map((p) => titulo(leer(p)));
    const descripciones = indexables.map((p) => meta(cabeza(leer(p)), 'name', 'description'));
    assert.equal(new Set(titulos).size, titulos.length, `títulos repetidos: ${titulos.join(' | ')}`);
    assert.equal(new Set(descripciones).size, descripciones.length, 'descripciones repetidas');
  });

  test('el inicio usa el título de D22', () => {
    assert.match(titulo(leer('index.html')), /^Recursos Humanos y nómina en una sola plataforma/);
  });

  test('ni el título ni la descripción mencionan precios con cifra', () => {
    for (const pagina of paginas) {
      const head = cabeza(leer(pagina));
      for (const texto of [titulo(leer(pagina)), meta(head, 'name', 'description'), meta(head, 'property', 'og:description'), meta(head, 'name', 'twitter:description')]) {
        if (!texto) continue;
        assert.doesNotMatch(texto, /\$|\bMXN\b|\bpesos\b|\d\s*%|\d+\s*(?:mil|MN)\b/i, `${pagina}: cifra de precio en «${texto}»`);
      }
    }
  });

  test('las descripciones llevan acentos (nada de «nomina» ni «Mexico» sin tilde)', () => {
    for (const pagina of paginas) {
      const head = cabeza(leer(pagina));
      for (const texto of [titulo(leer(pagina)), meta(head, 'name', 'description')]) {
        if (texto) assert.doesNotMatch(texto, /\bnomina\b|\bMexico\b|\bpagina\b|\bdemo\b.*\bsolicitala\b/i, `${pagina}: «${texto}»`);
      }
    }
  });

  test('canónica absoluta, limpia y coherente con el archivo; og:url igual', () => {
    for (const pagina of indexables) {
      const head = cabeza(leer(pagina));
      const esperada = pagina === 'index.html' ? `${DOMINIO}/` : `${DOMINIO}${rutaDe(pagina)}`;
      assert.equal(canonica(leer(pagina)), esperada, `${pagina}: canónica`);
      assert.equal((head.match(/rel="canonical"/g) || []).length, 1, `${pagina}: canónica duplicada`);
      assert.equal(meta(head, 'property', 'og:url'), esperada, `${pagina}: og:url`);
    }
  });

  test('Open Graph y X completos, sin etiquetas duplicadas y con imagen absoluta en https', () => {
    for (const pagina of indexables) {
      const head = cabeza(leer(pagina));
      // valor esperado fijo, o undefined cuando basta con que exista (título, descripción y texto alternativo)
      const og = {
        'og:type': 'website', 'og:site_name': 'NaaS', 'og:locale': 'es_MX',
        'og:title': undefined, 'og:description': undefined, 'og:image': `${DOMINIO}/og.jpg`,
        'og:image:width': '1200', 'og:image:height': '630', 'og:image:alt': undefined,
      };
      for (const [clave, valor] of Object.entries(og)) {
        const real = meta(head, 'property', clave);
        assert.ok(real, `${pagina}: falta ${clave}`);
        if (valor) assert.equal(real, valor, `${pagina}: ${clave}`);
        assert.equal((head.match(new RegExp(`property="${clave}"`, 'g')) || []).length, 1, `${pagina}: ${clave} duplicada`);
      }
      assert.equal(meta(head, 'name', 'twitter:card'), 'summary_large_image', `${pagina}: twitter:card`);
      for (const clave of ['twitter:title', 'twitter:description']) assert.ok(meta(head, 'name', clave), `${pagina}: falta ${clave}`);
      assert.equal(meta(head, 'name', 'twitter:image'), `${DOMINIO}/og.jpg`, `${pagina}: twitter:image`);
      assert.equal((head.match(/name="twitter:card"/g) || []).length, 1, `${pagina}: twitter:card duplicada`);
    }
  });

  test('la 404: título y noindex, sin canónica ni Open Graph', () => {
    const html = leer('404.html');
    const head = cabeza(html);
    assert.ok(titulo(html));
    assert.match(head, /<meta name="robots" content="noindex">/);
    assert.doesNotMatch(head, /rel="canonical"|property="og:/);
  });

  test('ninguna página raíz referencia los logos viejos en sus metadatos', () => {
    for (const pagina of paginas) assert.doesNotMatch(cabeza(leer(pagina)), /NAAS-Logo/, pagina);
  });
});

describe('banner de cookies en cada página', () => {
  test('exactamente un script del banner con data-ga4-id vacío y defer; enlace para reabrirlo; ningún script de Google', () => {
    for (const pagina of paginas) {
      const html = leer(pagina);
      const etiquetas = html.match(/<script\b[^>]*src="\/banner-cookies\.js"[^>]*>/g) || [];
      assert.equal(etiquetas.length, 1, `${pagina}: scripts del banner`);
      assert.match(etiquetas[0], /\sdata-ga4-id=""/, `${pagina}: data-ga4-id debe ir vacío (D7)`);
      assert.match(etiquetas[0], /\sdefer\b/, `${pagina}: defer`);
      assert.ok(cabeza(html).includes(etiquetas[0]), `${pagina}: el script va en el head`);
      assert.match(html, /<a href="#" data-abrir-cookies>/, `${pagina}: falta el enlace Cookies`);
      assert.doesNotMatch(html, /googletagmanager|google-analytics/, `${pagina}: pide algo a Google`);
    }
  });

  test('banner-cookies.js de la raíz es idéntico al de la pieza (se salta si la pieza no está)', (t) => {
    const pieza = join(homedir(), '.claude/skills/website-creator/piezas/banner-cookies/banner-cookies.js');
    if (!existsSync(pieza)) return t.skip('la pieza de website-creator no está en esta máquina');
    assert.equal(leer('banner-cookies.js'), readFileSync(pieza, 'utf8'));
  });

  test('los colores del banner salen de tokens: --cookies-* en :root apuntan a var(--…)', () => {
    const css = leer('style.css');
    const raiz = css.match(/:root\s*\{([^}]*)\}/)[1];
    for (const v of ['fondo', 'texto', 'acento', 'sobre-acento', 'borde', 'foco']) {
      assert.match(raiz, new RegExp(`--cookies-${v}:\\s*var\\(--[a-z0-9-]+\\)`), `--cookies-${v}`);
    }
  });
});

// DOM mínimo para correr el banner real (mismo enfoque que la pieza de website-creator).
function entorno({ id = '' } = {}) {
  class El {
    constructor(tag) { this.tag = tag; this.attrs = {}; this.children = []; this.listeners = {}; this.style = {}; this._t = ''; this.offsetHeight = 96; }
    setAttribute(k, v) { this.attrs[k] = String(v); }
    getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; }
    set className(v) { this.attrs.class = v; }
    get className() { return this.attrs.class || ''; }
    set textContent(v) { this._t = String(v); }
    get textContent() { return this._t + this.children.map((c) => c.textContent).join(''); }
    set src(v) { this.attrs.src = v; }
    get src() { return this.attrs.src; }
    appendChild(c) { c.parent = this; this.children.push(c); return c; }
    insertBefore(c, ref) { c.parent = this; const i = ref ? this.children.indexOf(ref) : -1; if (i < 0) this.children.push(c); else this.children.splice(i, 0, c); return c; }
    remove() { if (this.parent) this.parent.children = this.parent.children.filter((x) => x !== this); }
    addEventListener(t, f) { (this.listeners[t] ||= []).push(f); }
    click() { this.listeners.click?.forEach((f) => f({ target: this, preventDefault() {} })); }
    todos() { return this.children.flatMap((c) => [c, ...c.todos()]); }
    get firstChild() { return this.children[0] || null; }
  }
  const doc = { listeners: {}, jar: '' };
  Object.defineProperty(doc, 'cookie', { get: () => doc.jar, set: () => {} });
  doc.documentElement = new El('html');
  doc.createElement = (t) => new El(t);
  doc.createTextNode = (t) => { const n = new El('#text'); n.textContent = t; return n; };
  doc.head = new El('head'); doc.body = new El('body');
  doc.addEventListener = (t, f) => { (doc.listeners[t] ||= []).push(f); };
  doc.currentScript = { getAttribute: (k) => (k === 'data-ga4-id' ? id : null) };
  const datos = {};
  const localStorage = { getItem: (k) => (k in datos ? datos[k] : null), setItem: (k, v) => { datos[k] = v; } };
  const win = { localStorage, matchMedia: () => ({ matches: false }), location: { hostname: 'nominaas.com' } };
  win.window = win;
  vm.runInNewContext(leer('banner-cookies.js'), { window: win, document: doc, localStorage, console, Date, location: win.location });
  const todos = () => [...doc.head.todos(), ...doc.body.todos()];
  return {
    datos, win, doc,
    boton: (accion) => todos().find((e) => e.attrs['data-accion'] === accion),
    scripts: () => todos().filter((e) => e.tag === 'script'),
  };
}

describe('analítica apagada (D7)', () => {
  test('con data-ga4-id vacío, antes y después de Aceptar no se crea ningún script', () => {
    const a = entorno({ id: '' });
    assert.equal(a.scripts().length, 0, 'antes de elegir');
    a.boton('aceptar').click();
    assert.equal(a.datos['consentimiento-cookies'], 'aceptado');
    assert.equal(a.scripts().filter((s) => /googletagmanager/.test(s.src || '')).length, 0);
    assert.equal(a.scripts().length, 0);
  });

  test('Aceptar y Rechazar son botones de la misma clase', () => {
    const a = entorno();
    assert.equal(a.boton('aceptar').className, a.boton('rechazar').className);
  });

  test('Rechazar guarda «rechazado»', () => {
    const a = entorno();
    a.boton('rechazar').click();
    assert.equal(a.datos['consentimiento-cookies'], 'rechazado');
  });
});

describe('evento de lead', () => {
  test('formulario-lead.js despacha «formulario-enviado» en la rama 201, antes de salir', () => {
    const fuente = leer('js/formulario-lead.js');
    const rama = fuente.match(/if \(respuesta\.status === 201\) \{([\s\S]*?)\n {6}\}/)?.[1];
    assert.ok(rama, 'no se encontró la rama 201');
    const despacho = rama.indexOf("document.dispatchEvent(new CustomEvent('formulario-enviado'))");
    assert.ok(despacho >= 0, 'falta el despacho');
    assert.ok(despacho < rama.indexOf('return;'), 'el despacho va antes del return');
    assert.equal((fuente.match(/formulario-enviado/g) || []).length, 1, 'solo se despacha una vez');
  });
});

describe('iconos e imagen para compartir', () => {
  test('cada página enlaza favicon.svg, el respaldo y el icono de iPhone', () => {
    for (const pagina of paginas) {
      const head = cabeza(leer(pagina));
      assert.match(head, /<link rel="icon" href="\/favicon\.svg" type="image\/svg\+xml">/, `${pagina}: favicon.svg`);
      assert.match(head, /<link rel="icon" href="\/favicon-32\.png" sizes="32x32" type="image\/png">/, `${pagina}: respaldo`);
      assert.match(head, /<link rel="apple-touch-icon" href="\/apple-touch-icon\.png">/, `${pagina}: apple-touch-icon`);
      assert.doesNotMatch(head, /href="data:,"/, `${pagina}: queda el icono vacío provisional`);
    }
  });

  test('og.jpg: JPEG de 1200 × 630 y menos de 300 KB', () => {
    const b = readFileSync(join(RAIZ, 'og.jpg'));
    assert.deepEqual([...b.subarray(0, 3)], [0xff, 0xd8, 0xff]);
    assert.ok(b.length < 300 * 1024, `pesa ${b.length} bytes`);
    let i = 2, medidas;
    while (i < b.length) {
      assert.equal(b[i], 0xff, 'marcador JPEG');
      const m = b[i + 1];
      const largo = b.readUInt16BE(i + 2);
      if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) { medidas = { alto: b.readUInt16BE(i + 5), ancho: b.readUInt16BE(i + 7) }; break; }
      i += 2 + largo;
    }
    assert.deepEqual(medidas, { alto: 630, ancho: 1200 });
  });

  const png = (ruta) => readFileSync(join(RAIZ, ruta));
  test('apple-touch-icon.png: PNG de 180 × 180', () => {
    const b = png('apple-touch-icon.png');
    assert.equal(b.subarray(1, 4).toString(), 'PNG');
    assert.equal(b.readUInt32BE(16), 180);
    assert.equal(b.readUInt32BE(20), 180);
  });

  test('favicon-32.png: PNG de 32 × 32', () => {
    const b = png('favicon-32.png');
    assert.equal(b.subarray(1, 4).toString(), 'PNG');
    assert.equal(b.readUInt32BE(16), 32);
    assert.equal(b.readUInt32BE(20), 32);
  });

  test('favicon.svg: cuadrado, sin recursos externos, sin imágenes ni scripts', () => {
    const svg = leer('favicon.svg');
    assert.match(svg, /<svg\b[^>]*viewBox="0 0 (\d+) \1"/, 'viewBox cuadrado');
    assert.doesNotMatch(svg, /https?:\/\/(?!www\.w3\.org)|<image|<script|xlink:href|@import|url\((?!#)/i);
    for (const color of ['#fe6306', '#fd9f0c', '#481f3e']) assert.ok(svg.toLowerCase().includes(color), `falta ${color}`);
  });
});

describe('sitemap y robots', () => {
  const urls = (xml) => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);

  test('sitemap.xml lista exactamente las páginas de la raíz salvo la 404', () => {
    const esperadas = indexables.map((p) => (p === 'index.html' ? `${DOMINIO}/` : `${DOMINIO}${rutaDe(p)}`)).sort();
    assert.deepEqual(urls(leer('sitemap.xml')).sort(), esperadas);
  });

  test('todas las direcciones son absolutas, https y sin .html; cada una trae lastmod', () => {
    const xml = leer('sitemap.xml');
    for (const u of urls(xml)) assert.match(u, /^https:\/\/nominaas\.com(\/[a-z0-9-]*)?$/, u);
    assert.equal((xml.match(/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/g) || []).length, urls(xml).length);
  });

  test('robots.txt no bloquea nada y apunta al sitemap', () => {
    const robots = leer('robots.txt');
    assert.match(robots, /^User-agent: \*$/m);
    assert.match(robots, /^Allow: \/$/m);
    assert.match(robots, /^Sitemap: https:\/\/nominaas\.com\/sitemap\.xml$/m);
    assert.doesNotMatch(robots, /Disallow:\s*\//);
  });

  test('.vercelignore no excluye lo que este ticket publica', () => {
    const ignorados = leer('.vercelignore').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
    for (const archivo of ['sitemap.xml', 'robots.txt', 'og.jpg', 'favicon.svg', 'favicon-32.png', 'apple-touch-icon.png', 'banner-cookies.js']) {
      assert.ok(!ignorados.some((i) => i === `/${archivo}` || i === archivo), `${archivo} excluido`);
      assert.ok(!ignorados.some((i) => /[*]/.test(i) && new RegExp(`^${i.replace(/[.+]/g, '\\$&').replace(/\*/g, '[^/]*')}$`).test(`/${archivo}`)), `${archivo} cae en un comodín`);
    }
  });

  test('el sitemap en disco coincide con lo que genera la herramienta (no quedó desactualizado)', () => {
    const hoy = '2000-01-01';
    const generado = generarSitemap(RAIZ, { fechaDe: () => hoy, hoy });
    assert.deepEqual(urls(generado).sort(), urls(leer('sitemap.xml')).sort());
  });
});

describe('herramientas/generar-sitemap.mjs', () => {
  const sitio = (archivos) => {
    const dir = mkdtempSync(join(tmpdir(), 'sitemap-'));
    for (const [nombre, contenido] of Object.entries(archivos)) {
      mkdirSync(join(dir, nombre, '..'), { recursive: true });
      writeFileSync(join(dir, nombre), contenido);
    }
    return dir;
  };

  test('rutaLimpia: index → /, el resto sin .html y sin diagonal final', () => {
    assert.equal(rutaLimpia('index.html'), '/');
    assert.equal(rutaLimpia('precios.html'), '/precios');
    assert.equal(rutaLimpia('aviso-de-privacidad.html'), '/aviso-de-privacidad');
  });

  test('toma solo las .html de la raíz, sin 404 ni noindex ni carpetas', () => {
    const dir = sitio({
      'index.html': '<html></html>', 'precios.html': '<html></html>', '404.html': '<html></html>',
      'privada.html': '<head><meta name="robots" content="noindex"></head>',
      'docs/guia.html': '<html></html>', 'estilo.css': 'a{}',
    });
    assert.deepEqual(paginasIndexables(dir), ['index.html', 'precios.html']);
  });

  test('genera direcciones absolutas con lastmod de la fecha que da fechaDe; sin fecha usa hoy', () => {
    const dir = sitio({ 'index.html': '<html></html>', 'precios.html': '<html></html>' });
    const xml = generarSitemap(dir, { fechaDe: (a) => (a === 'precios.html' ? '2026-12-01' : null), hoy: '2026-12-23' });
    assert.match(xml, /<loc>https:\/\/nominaas\.com\/<\/loc>\s*<lastmod>2026-12-23<\/lastmod>/);
    assert.match(xml, /<loc>https:\/\/nominaas\.com\/precios<\/loc>\s*<lastmod>2026-12-01<\/lastmod>/);
    assert.match(xml, /^<\?xml version="1\.0" encoding="UTF-8"\?>/);
    assert.match(xml, /<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);
  });

  test('construirSitemap escapa los caracteres de XML', () => {
    const xml = construirSitemap([{ ruta: '/a&b', lastmod: '2026-12-23' }]);
    assert.match(xml, /<loc>https:\/\/nominaas\.com\/a&amp;b<\/loc>/);
  });

  test('package.json trae el script «sitemap»', () => {
    assert.equal(JSON.parse(leer('package.json')).scripts.sitemap, 'node herramientas/generar-sitemap.mjs');
  });
});
