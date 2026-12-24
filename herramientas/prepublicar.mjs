#!/usr/bin/env node
// Candado de publicación: dice si el sitio está listo para salir a nominaas.com.
// Sale con código 1 y lista, página por página, lo que lo impide; con 0 y un renglón si todo está listo.
// Revisa tres cosas, en cualquier .html de la raíz:
//   1. marcas de borrador: [FALTA DATO], [VERIFICAR], [DECISIÓN] o la caja data-borrador-legal
//   2. encabezado y pie desincronizados respecto de herramientas/comunes/ (se arregla con "npm run comunes")
//   3. sitemap.xml que no corresponde a las páginas (se arregla con "npm run sitemap")
// Uso: npm run prepublicar
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PARCIALES, parcialesPara, sincronizarPagina } from './sincronizar-comunes.mjs';
import { DOMINIO, rutaLimpia } from './generar-sitemap.mjs';

/** Marcas que dejan un texto como borrador: cada una con el nombre que se muestra y cómo se reconoce. */
const MARCAS_BORRADOR = [
  { nombre: 'marca [FALTA DATO]', patron: /\[FALTA DATO/g },
  { nombre: 'marca [VERIFICAR]', patron: /\[VERIFICAR/g },
  { nombre: 'marca [DECISIÓN]', patron: /\[DECISIÓN/g },
  { nombre: 'caja de borrador (data-borrador-legal)', patron: /\sdata-borrador-legal\b/g },
];

/** Lo que de borrador queda en una página: lista de textos como «3 marcas [VERIFICAR]». Vacía si no hay nada. */
export function marcasDeBorrador(html) {
  return MARCAS_BORRADOR
    .map(({ nombre, patron }) => ({ nombre, cuantas: (html.match(patron) || []).length }))
    .filter(({ cuantas }) => cuantas > 0)
    .map(({ nombre, cuantas }) => (nombre.startsWith('caja') ? nombre : `${cuantas} ${cuantas === 1 ? 'marca' : 'marcas'} ${nombre.slice('marca '.length)}`));
}

/** Direcciones que debe traer el sitemap: las .html de la raíz salvo la 404 y las marcadas noindex. */
function rutasEsperadas(paginas) {
  return Object.keys(paginas)
    .filter((n) => n !== '404.html' && !/<meta\s+name="robots"\s+content="[^"]*noindex/i.test(paginas[n]))
    .map((n) => DOMINIO + rutaLimpia(n))
    .sort();
}

/**
 * Revisa el sitio y devuelve lo que impide publicar. Es pura: recibe textos, no lee el disco.
 * @param {{paginas: Record<string,string>, parciales: {encabezado: string, pie: string}, sitemap: string|null}} datos
 *   paginas: nombre de archivo → HTML; parciales: texto de herramientas/comunes/; sitemap: texto de sitemap.xml (null si no existe)
 * @returns {{pagina: string, problema: string}[]} vacía si todo está listo; en orden de página
 */
export function revisarPublicacion({ paginas, parciales, sitemap }) {
  const problemas = [];
  for (const nombre of Object.keys(paginas).sort()) {
    const html = paginas[nombre];
    const marcas = marcasDeBorrador(html);
    if (marcas.length) problemas.push({ pagina: nombre, problema: `texto en borrador: ${marcas.join(', ')}` });
    try {
      if (sincronizarPagina(html, parcialesPara(nombre, parciales), nombre) !== html) {
        problemas.push({ pagina: nombre, problema: `encabezado o pie desincronizados de herramientas/comunes/ (corre "npm run comunes")` });
      }
    } catch (error) {
      problemas.push({ pagina: nombre, problema: error.message.replace(`${nombre}: `, '') });
    }
  }
  if (sitemap === null) {
    problemas.push({ pagina: 'sitemap.xml', problema: 'no existe (corre "npm run sitemap")' });
  } else {
    const enSitemap = [...sitemap.matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1]).sort();
    const esperadas = rutasEsperadas(paginas);
    const sobran = enSitemap.filter((r) => !esperadas.includes(r));
    const faltan = esperadas.filter((r) => !enSitemap.includes(r));
    if (sobran.length) problemas.push({ pagina: 'sitemap.xml', problema: `trae direcciones que no son páginas: ${sobran.join(', ')}` });
    if (faltan.length) problemas.push({ pagina: 'sitemap.xml', problema: `le faltan páginas: ${faltan.join(', ')} (corre "npm run sitemap")` });
  }
  return problemas;
}

/** Lee la carpeta del sitio y la revisa. */
export function revisarCarpeta(raiz) {
  const base = resolve(raiz);
  const paginas = Object.fromEntries(
    readdirSync(base).filter((a) => a.endsWith('.html')).sort().map((a) => [a, readFileSync(join(base, a), 'utf8')]),
  );
  const parciales = Object.fromEntries(
    PARCIALES.map((comun) => [comun, readFileSync(join(base, 'herramientas', 'comunes', `${comun}.html`), 'utf8')]),
  );
  const archivoSitemap = join(base, 'sitemap.xml');
  return revisarPublicacion({ paginas, parciales, sitemap: existsSync(archivoSitemap) ? readFileSync(archivoSitemap, 'utf8') : null });
}

/** Texto de salida y código de salida para una lista de problemas. */
export function informe(problemas) {
  if (!problemas.length) return { codigo: 0, texto: 'Listo para publicar: sin borradores, encabezado y pie al día y sitemap correcto.' };
  const porPagina = new Map();
  for (const { pagina, problema } of problemas) porPagina.set(pagina, [...(porPagina.get(pagina) || []), problema]);
  const lineas = [...porPagina].map(([pagina, lista]) => `  ${pagina}\n${lista.map((p) => `    - ${p}`).join('\n')}`);
  return { codigo: 1, texto: `NO se puede publicar todavía:\n${lineas.join('\n')}` };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const { codigo, texto } = informe(revisarCarpeta(raiz));
  (codigo ? console.error : console.log)(texto);
  process.exitCode = codigo;
}
