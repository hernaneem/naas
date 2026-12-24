#!/usr/bin/env node
// Servidor estático local que imita a Vercel para revisar el sitio antes de publicar.
//   /          sirve index.html
//   /precios   sirve precios.html (direcciones limpias)
//   /precios/  redirige (308) a /precios, como Vercel con trailingSlash: false
//   Las rutas distinguen mayúsculas y minúsculas aunque el disco no (macOS): /Precios y /DOCS/... dan 404
//   inexistente -> 404.html con estado 404 si existe; si no, un 404 simple
// Aplica lo mismo que vercel.json: las redirecciones (308) y las cabeceras (seguridad y caché).
// No sirve vercel.json ni lo que .vercelignore excluye (responden 404), igual que Vercel.
// Con --con-herramientas sí sirve herramientas/ (la guía de estilos).
// No sale de la raíz del repo ni sirve archivos ocultos (.git, .vercelignore...). Sin dependencias.
// Uso: npm run servir   (puerto 4173, o el de la variable PUERTO); npm run servir -- --con-herramientas
import { createServer } from 'node:http';
import { existsSync, readFileSync, realpathSync, statSync } from 'node:fs';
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
 * ¿La ruta pedida es el archivo con sus mayúsculas y minúsculas exactas? En macOS (y Windows) el disco no distingue
 * mayúsculas: sin esta comprobación "/DOCS/HANDOFF.md" encontraría docs/HANDOFF.md y saltaría la lista de ignorados,
 * y "/Precios" serviría la página que Vercel (Linux) no encuentra. Solo rechaza cuando la ruta real difiere en
 * mayúsculas; un enlace simbólico con otro nombre no se toca.
 * @param {string} base raíz del sitio, absoluta
 * @param {string} candidato archivo o carpeta absoluta dentro de la raíz
 */
function mismaMayuscula(base, candidato) {
  try {
    const esperada = join(realpathSync.native(base), candidato.slice(base.length));
    const real = realpathSync.native(candidato);
    return real === esperada || real.toLowerCase() !== esperada.toLowerCase();
  } catch {
    return false;
  }
}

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
  const candidatos = [
    destino,
    `${destino}.html`, // dirección limpia
    existsSync(destino) && statSync(destino).isDirectory() ? join(destino, 'index.html') : null,
  ];
  for (const candidato of candidatos) {
    if (candidato && esArchivo(candidato) && mismaMayuscula(base, candidato)) return candidato;
  }
  return null;
}

/** Lee vercel.json de la raíz; sin él, una configuración vacía. */
export function cargarConfiguracion(raiz) {
  const archivo = join(resolve(raiz), 'vercel.json');
  return esArchivo(archivo) ? JSON.parse(readFileSync(archivo, 'utf8')) : {};
}

/** Separa una dirección en ruta (sin query ni ancla) y query (con el "?" inicial, o vacía). */
function partir(direccion) {
  const sinAncla = direccion.split('#')[0];
  const i = sinAncla.indexOf('?');
  return i < 0 ? { ruta: sinAncla, query: '' } : { ruta: sinAncla.slice(0, i), query: sinAncla.slice(i) };
}

/**
 * ¿La ruta cae en el `source` de vercel.json? Solo se soportan los orígenes que usa el sitio:
 * exactos ("/precios"), "/(.*)" (todo) y "/carpeta/(.*)" (lo que cuelga de la carpeta).
 */
function coincide(source, ruta) {
  if (source === '/(.*)') return true;
  if (source.endsWith('/(.*)')) return ruta.startsWith(source.slice(0, -'(.*)'.length));
  return source === ruta;
}

/**
 * Cabeceras que Vercel pondría a una ruta: se juntan las de todos los `headers` que coinciden,
 * y si dos traen la misma clave gana la última.
 * @param {object} config contenido de vercel.json
 * @param {string} direccion ruta, con o sin query
 * @returns {Record<string, string>}
 */
export function cabecerasPara(config, direccion) {
  const { ruta } = partir(direccion);
  const resultado = {};
  for (const regla of config.headers ?? []) {
    if (!coincide(regla.source, ruta)) continue;
    for (const { key, value } of regla.headers) resultado[key] = value;
  }
  return resultado;
}

/** Líneas útiles de .vercelignore (sin comentarios ni vacías). */
function leerIgnorados(raiz) {
  const archivo = join(resolve(raiz), '.vercelignore');
  if (!esArchivo(archivo)) return [];
  return readFileSync(archivo, 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
}

/** Convierte un patrón de .vercelignore (subconjunto de gitignore: "/", "*", carpeta/) en expresión regular. */
function patronARegex(patron) {
  const ancla = patron.startsWith('/');
  const esCarpeta = patron.endsWith('/');
  const cuerpo = patron.replace(/^\//, '').replace(/\/$/, '')
    .replace(/[.+^${}()|[\]\\?]/g, '\\$&').replace(/\*/g, '[^/]*');
  const inicio = ancla || cuerpo.includes('/') ? '^' : '(?:^|.*/)';
  return new RegExp(`${inicio}${cuerpo}${esCarpeta ? '/.*' : '(?:/.*)?'}$`);
}

/** ¿Vercel no publicaría este archivo (ruta relativa a la raíz, con "/" como separador)? */
function estaIgnorado(raiz, relativa, conHerramientas) {
  if (relativa === 'vercel.json') return true; // Vercel lo lee, pero no hay por qué servirlo
  return leerIgnorados(raiz)
    .filter((patron) => !(conHerramientas && patron === '/herramientas/'))
    .some((patron) => patronARegex(patron).test(relativa));
}

/**
 * Decide qué responde el sitio a una dirección, igual que Vercel con el vercel.json del repo.
 *   { tipo: 'redireccion', estado: 308, destino }  si la dirección está en `redirects`
 *   { tipo: 'archivo', archivo }                   página o recurso del sitio
 *   { tipo: 'no-encontrado', archivo }             404; `archivo` es la 404.html (o null si no hay)
 * @param {string} raiz carpeta del sitio
 * @param {string} direccion lo que llega en la petición (con o sin query)
 * @param {{config?: object, conHerramientas?: boolean}} opciones
 */
export function resolverRuta(raiz, direccion, { config = cargarConfiguracion(raiz), conHerramientas = false } = {}) {
  const base = resolve(raiz);
  const { ruta, query } = partir(direccion);
  // trailingSlash: false en vercel.json: una diagonal final se quita con un 308 (la raíz "/" no)
  if (ruta.length > 1 && ruta.endsWith('/')) return { tipo: 'redireccion', estado: 308, destino: `${ruta.replace(/\/+$/, '') || '/'}${query}` };
  const regla = (config.redirects ?? []).find((r) => r.source === ruta);
  if (regla) return { tipo: 'redireccion', estado: regla.permanent === false ? 307 : 308, destino: `${regla.destination}${query}` };
  const pagina404 = join(base, '404.html');
  const noEncontrado = { tipo: 'no-encontrado', archivo: esArchivo(pagina404) ? pagina404 : null };
  const archivo = resolverArchivo(base, direccion);
  if (!archivo) return noEncontrado;
  const relativa = archivo.slice(base.length + 1).split(sep).join('/');
  if (estaIgnorado(base, relativa, conHerramientas)) return noEncontrado;
  return { tipo: 'archivo', archivo };
}

/**
 * Crea el servidor sin ponerlo a escuchar.
 * @param {string} raiz carpeta del sitio
 * @param {{conHerramientas?: boolean}} opciones con `conHerramientas`, sirve también herramientas/ (la guía de estilos)
 */
export function crearServidor(raiz, { conHerramientas = false } = {}) {
  const config = cargarConfiguracion(raiz);
  return createServer((peticion, respuesta) => {
    const direccion = peticion.url || '/';
    const lectura = peticion.method === 'GET' || peticion.method === 'HEAD';
    const cabeceras = { 'Cache-Control': 'no-cache', ...cabecerasPara(config, direccion) };
    if (!lectura) {
      const texto = Buffer.from('Método no permitido');
      respuesta.writeHead(405, { ...cabeceras, 'Content-Type': TIPOS['.txt'], 'Content-Length': texto.length });
      return respuesta.end(texto);
    }
    const r = resolverRuta(raiz, direccion, { config, conHerramientas });
    if (r.tipo === 'redireccion') {
      respuesta.writeHead(r.estado, { ...cabeceras, Location: r.destino, 'Content-Length': 0 });
      return respuesta.end();
    }
    let estado = 200;
    let contenido;
    let tipo;
    if (r.archivo) {
      estado = r.tipo === 'archivo' ? 200 : 404;
      contenido = readFileSync(r.archivo);
      tipo = TIPOS[extname(r.archivo).toLowerCase()] || 'application/octet-stream';
    } else {
      estado = 404;
      contenido = Buffer.from('No encontrado');
      tipo = TIPOS['.txt'];
    }
    respuesta.writeHead(estado, { ...cabeceras, 'Content-Type': tipo, 'Content-Length': contenido.length });
    respuesta.end(peticion.method === 'HEAD' ? undefined : contenido);
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const puerto = Number(process.env.PUERTO) || 4173;
  const conHerramientas = process.argv.includes('--con-herramientas');
  crearServidor(raiz, { conHerramientas }).listen(puerto, '127.0.0.1', () => {
    console.log(`Sitio en http://127.0.0.1:${puerto}  (Ctrl+C para detenerlo)`);
  });
}
