#!/usr/bin/env node
// Genera sitemap.xml con las páginas de la raíz del sitio (punto 9 de website-creator).
// Entran las .html de la raíz (no las carpetas) salvo 404.html y las que traen <meta name="robots" content="noindex">.
// Las direcciones son absolutas y limpias (index.html → /); lastmod es la fecha del último commit del archivo
// y, si el archivo aún no tiene commits, la de hoy. Sin dependencias.
// Uso: npm run sitemap    (vuelve a correrlo antes de cada despliegue y cuando se agregue una página)
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const DOMINIO = 'https://nominaas.com';
const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');

/** Dirección limpia que sirve Vercel para un archivo de la raíz: index.html → /, precios.html → /precios. */
export function rutaLimpia(archivo) {
  return archivo === 'index.html' ? '/' : `/${archivo.replace(/\.html$/, '')}`;
}

/** Nombres de las .html de la raíz que deben ir al sitemap, en orden alfabético. */
export function paginasIndexables(raiz) {
  return readdirSync(raiz, { withFileTypes: true })
    .filter((e) => e.isFile() && e.name.endsWith('.html') && e.name !== '404.html')
    .map((e) => e.name)
    .filter((n) => !/<meta\s+name="robots"\s+content="[^"]*noindex/i.test(readFileSync(join(raiz, n), 'utf8')))
    .sort();
}

const escapar = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** XML del sitemap a partir de [{ ruta, lastmod }]. */
export function construirSitemap(entradas) {
  const urls = entradas.map((e) => `  <url>\n    <loc>${escapar(DOMINIO + e.ruta)}</loc>\n    <lastmod>${e.lastmod}</lastmod>\n  </url>`);
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`;
}

/** Fecha (AAAA-MM-DD) del último commit que tocó el archivo, o null si no tiene commits. */
export function fechaDeGit(raiz, archivo) {
  try {
    return execFileSync('git', ['log', '-1', '--format=%cs', '--', archivo], { cwd: raiz, encoding: 'utf8' }).trim() || null;
  } catch {
    return null;
  }
}

/**
 * Arma el sitemap de una carpeta.
 * @param {string} raiz carpeta del sitio
 * @param {{ fechaDe?: (archivo: string) => string|null, hoy?: string }} [opciones] fechaDe y hoy se inyectan en las pruebas
 */
export function generarSitemap(raiz, { fechaDe = (a) => fechaDeGit(raiz, a), hoy = new Date().toISOString().slice(0, 10) } = {}) {
  return construirSitemap(paginasIndexables(raiz).map((a) => ({ ruta: rutaLimpia(a), lastmod: fechaDe(a) || hoy })));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  writeFileSync(join(RAIZ, 'sitemap.xml'), generarSitemap(RAIZ));
  console.log(`sitemap.xml: ${paginasIndexables(RAIZ).length} páginas`);
}
