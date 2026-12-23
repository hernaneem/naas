#!/usr/bin/env node
// Copia el encabezado y el pie comunes en cada página .html de la raíz.
//
// La fuente de verdad son herramientas/comunes/encabezado.html y herramientas/comunes/pie.html.
// Cada página los lleva entre estos marcadores, y lo que haya entre ellos se reemplaza completo:
//   <!-- comun:encabezado --> ... <!-- /comun:encabezado -->
//   <!-- comun:pie -->        ... <!-- /comun:pie -->
//
// No es compilación: el resultado se versiona y el navegador lee los .html tal cual.
//
// Uso:
//   npm run comunes                      escribe las páginas
//   node herramientas/sincronizar-comunes.mjs --comprobar   no escribe; sale con 1 si alguna está desfasada
//   node herramientas/sincronizar-comunes.mjs 404.html      solo esos archivos (por defecto, todas las páginas)
//   --raiz <carpeta>                     trabaja sobre otra carpeta (las pruebas usan una copia temporal)
//
// La 404 no lleva marcas data-cta (no es una página de conversión): al copiarle los parciales se las quita.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const PARCIALES = ['encabezado', 'pie'];

/** Cuenta cuántas veces aparece `texto` en `fuente`. */
function contar(fuente, texto) {
  return fuente.split(texto).length - 1;
}

/**
 * Pone los parciales entre los marcadores de una página.
 * Es pura: recibe texto y devuelve texto, y aplicarla dos veces da lo mismo que una.
 * @param {string} html     texto de la página
 * @param {{encabezado: string, pie: string}} parciales
 * @param {string} nombre   nombre de la página, solo para los mensajes de error
 * @returns {string} la página con los parciales al día
 */
export function sincronizarPagina(html, parciales, nombre = 'la página') {
  let resultado = html;
  for (const comun of PARCIALES) {
    const inicio = `<!-- comun:${comun} -->`;
    const fin = `<!-- /comun:${comun} -->`;
    const abiertos = contar(resultado, inicio);
    const cerrados = contar(resultado, fin);
    if (abiertos === 0) throw new Error(`${nombre}: falta el marcador ${inicio} (parcial "${comun}")`);
    if (cerrados === 0) throw new Error(`${nombre}: falta el marcador ${fin} (parcial "${comun}")`);
    if (abiertos > 1 || cerrados > 1) throw new Error(`${nombre}: el marcador del parcial "${comun}" aparece más de una vez`);
    const desde = resultado.indexOf(inicio);
    const hasta = resultado.indexOf(fin);
    if (hasta < desde) throw new Error(`${nombre}: los marcadores del parcial "${comun}" están en desorden (el de cierre va antes que el de apertura)`);
    if (typeof parciales[comun] !== 'string') throw new Error(`no hay parcial "${comun}"`);
    const cuerpo = parciales[comun].replace(/\s+$/, '');
    // Se arma con cortes de texto, no con replace(): el parcial puede traer "$&" o "$1" y no deben interpretarse.
    resultado = `${resultado.slice(0, desde)}${inicio}\n${cuerpo}\n${resultado.slice(hasta)}`;
  }
  return resultado;
}

/** Páginas que no llevan data-cta (marcas de las llamadas a la acción). */
export const SIN_CTA = ['404.html'];

/** Quita los atributos data-cta="..." de un fragmento de HTML. */
export function quitarCta(texto) {
  return texto.replace(/\s+data-cta="[^"]*"/g, '');
}

/** Los parciales que le tocan a una página: sin data-cta si es de las que no los llevan. */
export function parcialesPara(nombre, parciales) {
  if (!SIN_CTA.includes(nombre)) return parciales;
  return Object.fromEntries(Object.entries(parciales).map(([comun, texto]) => [comun, quitarCta(texto)]));
}

/**
 * Sincroniza las páginas .html de la raíz (todas, o solo las de `archivos`).
 * @returns {{cambiadas: string[], alDia: string[]}}
 */
export function sincronizarCarpeta(raiz, { comprobar = false, archivos = null } = {}) {
  const parciales = Object.fromEntries(
    PARCIALES.map((comun) => [comun, readFileSync(join(raiz, 'herramientas', 'comunes', `${comun}.html`), 'utf8')]),
  );
  const cambiadas = [];
  const alDia = [];
  const lista = archivos ?? readdirSync(raiz).filter((a) => a.endsWith('.html')).sort();
  for (const archivo of lista) {
    if (!existsSync(join(raiz, archivo))) throw new Error(`${archivo}: no existe en ${raiz}`);
    const actual = readFileSync(join(raiz, archivo), 'utf8');
    const nuevo = sincronizarPagina(actual, parcialesPara(archivo, parciales), archivo);
    if (nuevo === actual) { alDia.push(archivo); continue; }
    cambiadas.push(archivo);
    if (!comprobar) writeFileSync(join(raiz, archivo), nuevo);
  }
  return { cambiadas, alDia };
}

function principal(argv) {
  const comprobar = argv.includes('--comprobar');
  const i = argv.indexOf('--raiz');
  const raiz = i >= 0 ? resolve(argv[i + 1]) : resolve(dirname(fileURLToPath(import.meta.url)), '..');
  // Lo que no es opción ni el valor de --raiz son nombres de archivo a sincronizar.
  const nombres = argv.filter((a, j) => !a.startsWith('--') && !(i >= 0 && j === i + 1));
  try {
    const { cambiadas, alDia } = sincronizarCarpeta(raiz, { comprobar, archivos: nombres.length ? nombres : null });
    if (comprobar) {
      if (cambiadas.length) {
        console.error(`Páginas desfasadas respecto de herramientas/comunes/ (corre "npm run comunes"):\n  ${cambiadas.join('\n  ')}`);
        return 1;
      }
      console.log(`Encabezado y pie al día en ${alDia.length} páginas.`);
      return 0;
    }
    console.log(cambiadas.length ? `Actualizadas: ${cambiadas.join(', ')}` : 'Todo estaba al día.');
    return 0;
  } catch (error) {
    console.error(`Error: ${error.message}`);
    return 1;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = principal(process.argv.slice(2));
}
