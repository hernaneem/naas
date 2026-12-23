#!/usr/bin/env node
// Servidor estático local que imita a Vercel para revisar el sitio antes de publicar.
//   /          sirve index.html
//   /precios   sirve precios.html (direcciones limpias)
//   inexistente -> 404.html con estado 404 si existe; si no, un 404 simple
// No sale de la raíz del repo ni sirve archivos ocultos (.git, .vercelignore...). Sin dependencias.
// Uso: npm run servir   (puerto 4173, o el de la variable PUERTO)
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, resolve, sep, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const TIPOS = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.webmanifest': 'application/manifest+json',
};

const esArchivo = (ruta) => existsSync(ruta) && statSync(ruta).isFile();

/**
 * Decide qué archivo sirve una dirección, o null si no hay.
 * @param {string} raiz carpeta del sitio
 * @param {string} direccion lo que llega en la petición (con o sin query)
 * @returns {string|null} ruta absoluta de un archivo dentro de la raíz
 */
export function resolverArchivo(raiz, direccion) {
  let ruta;
  try {
    ruta = decodeURIComponent(direccion.split(/[?#]/)[0]);
  } catch {
    return null;
  }
  if (ruta.includes('\0')) return null;
  const base = resolve(raiz);
  const destino = resolve(base, `.${ruta.startsWith('/') ? ruta : `/${ruta}`}`);
  if (destino !== base && !destino.startsWith(base + sep)) return null; // no salir de la raíz
  if (destino.slice(base.length).split(sep).some((parte) => parte.startsWith('.'))) return null; // archivos ocultos
  if (destino === base) return esArchivo(join(base, 'index.html')) ? join(base, 'index.html') : null;
  if (esArchivo(destino)) return destino;
  if (esArchivo(`${destino}.html`)) return `${destino}.html`; // dirección limpia
  if (existsSync(destino) && statSync(destino).isDirectory() && esArchivo(join(destino, 'index.html'))) return join(destino, 'index.html');
  return null;
}

/** Crea el servidor sin ponerlo a escuchar. */
export function crearServidor(raiz) {
  return createServer((peticion, respuesta) => {
    const archivo = peticion.method === 'GET' || peticion.method === 'HEAD' ? resolverArchivo(raiz, peticion.url || '/') : null;
    let estado = 200;
    let contenido;
    let tipo;
    if (archivo) {
      contenido = readFileSync(archivo);
      tipo = TIPOS[extname(archivo).toLowerCase()] || 'application/octet-stream';
    } else {
      estado = peticion.method === 'GET' || peticion.method === 'HEAD' ? 404 : 405;
      const pagina404 = join(resolve(raiz), '404.html');
      if (estado === 404 && esArchivo(pagina404)) {
        contenido = readFileSync(pagina404);
        tipo = TIPOS['.html'];
      } else {
        contenido = Buffer.from(estado === 404 ? 'No encontrado' : 'Método no permitido');
        tipo = TIPOS['.txt'];
      }
    }
    respuesta.writeHead(estado, { 'Content-Type': tipo, 'Content-Length': contenido.length, 'Cache-Control': 'no-cache' });
    respuesta.end(peticion.method === 'HEAD' ? undefined : contenido);
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const puerto = Number(process.env.PUERTO) || 4173;
  crearServidor(raiz).listen(puerto, '127.0.0.1', () => {
    console.log(`Sitio en http://127.0.0.1:${puerto}  (Ctrl+C para detenerlo)`);
  });
}
