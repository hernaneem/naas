// "NaaS Info/precios.yaml" (catálogo para propuestas comerciales) contra la lista publicada en el sitio
// (LISTA_PRECIOS de js/cotizador.js y los paquetes de créditos de precios.html).
// Si falla: el precio se cambia en los dos lados, en el mismo commit.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cotizar, LISTA_PRECIOS } from '../js/cotizador.js';

const leer = (ruta) => readFileSync(new URL(`../${ruta}`, import.meta.url), 'utf8');

/**
 * Lector mínimo del subconjunto de YAML que usa precios.yaml: mapas y listas con sangría de 2
 * espacios, escalares con o sin comillas, `null`, `true`/`false`, enteros, listas en línea `[a, b]`
 * y comentarios en línea propia. Todo lo demás es un error: nada se ignora en silencio.
 */
function leerYaml(fuente) {
  const fallar = (n, motivo, texto) => {
    throw new Error(`precios.yaml, línea ${n}: ${motivo}: "${texto}"`);
  };

  const lineas = [];
  fuente.split(/\r?\n/).forEach((cruda, i) => {
    if (/^\s*(?:#.*)?$/.test(cruda)) return;
    const [, sangria, texto] = cruda.match(/^( *)(.*?)\s*$/);
    if (texto.startsWith('\t') || sangria.length % 2 !== 0) fallar(i + 1, 'sangría que no es de 2 espacios', cruda);
    lineas.push({ n: i + 1, sangria: sangria.length, texto });
  });

  function escalar(valor, n) {
    const comillas = valor.match(/^"([^"\\]*)"$/) || valor.match(/^'([^']*)'$/);
    if (comillas) return comillas[1];
    if (valor.startsWith('[')) {
      if (!valor.endsWith(']')) fallar(n, 'lista en línea sin cerrar', valor);
      const dentro = valor.slice(1, -1).trim();
      return dentro === '' ? [] : dentro.split(',').map((v) => escalar(v.trim(), n));
    }
    if (valor === '' || /^["'\]{}&*!|>%@`,?:-]/.test(valor) || /["[\]{}]| #|: |:$/.test(valor)) {
      fallar(n, 'valor que el lector no entiende', valor);
    }
    if (valor === 'null') return null;
    if (valor === 'true' || valor === 'false') return valor === 'true';
    if (/^\d+$/.test(valor)) return Number(valor);
    if (/^\d*\.\d+$/.test(valor)) fallar(n, 'decimal sin comillas', valor);
    return valor;
  }

  let i = 0;
  const CLAVE = /^([A-Za-z_]\w*):(?: +(.+))?$/;
  const esElemento = (texto) => texto === '-' || texto.startsWith('- ');

  // Lee el mapa o la lista que empieza en la línea `i`, con la sangría dada.
  function bloque(sangria) {
    const esLista = esElemento(lineas[i].texto);
    const salida = esLista ? [] : {};
    while (i < lineas.length && lineas[i].sangria >= sangria) {
      const { n, sangria: actual, texto } = lineas[i];
      if (actual !== sangria) fallar(n, 'sangría inesperada', texto);
      if (esElemento(texto) !== esLista) fallar(n, 'mezcla de lista y mapa', texto);
      if (esLista) {
        const resto = texto.slice(2);
        if (CLAVE.test(resto)) {
          // "- clave: x" abre un mapa cuyas claves siguientes van 2 espacios más adentro.
          lineas[i] = { n, sangria: sangria + 2, texto: resto };
          salida.push(bloque(sangria + 2));
        } else {
          salida.push(escalar(resto, n));
          i += 1;
        }
        continue;
      }
      const m = texto.match(CLAVE);
      if (!m) fallar(n, 'línea que el lector no entiende', texto);
      const [, clave, valor] = m;
      if (Object.hasOwn(salida, clave)) fallar(n, 'clave repetida', texto);
      i += 1;
      if (valor !== undefined) {
        salida[clave] = escalar(valor, n);
      } else if (i < lineas.length && lineas[i].sangria === sangria + 2) {
        salida[clave] = bloque(sangria + 2);
      } else {
        fallar(n, 'clave sin valor ni bloque', texto);
      }
    }
    return salida;
  }

  if (lineas.length === 0) throw new Error('precios.yaml está vacío.');
  if (lineas[0].sangria !== 0) fallar(lineas[0].n, 'sangría inesperada', lineas[0].texto);
  return bloque(0);
}

const catalogo = leerYaml(leer('NaaS Info/precios.yaml'));
const porCiento = (fraccion) => Math.round(Number(fraccion) * 100);

describe('precios.yaml contra LISTA_PRECIOS (js/cotizador.js)', () => {
  test('módulos: claves en orden, nombre, precio, obligatorio y disponible; todos dicen qué incluyen', () => {
    assert.deepEqual(
      catalogo.modulos.map((m) => ({ clave: m.clave, nombre: m.nombre, precio: Number(m.precio), obligatorio: m.base, disponible: m.disponible })),
      LISTA_PRECIOS.modulos.map((m) => ({ ...m })),
    );
    for (const m of catalogo.modulos) {
      assert.ok(Array.isArray(m.incluye) && m.incluye.length > 0, `${m.clave}: "incluye" está vacío`);
    }
  });

  test('descuento por volumen: mismos tramos, mismo descuento y sin huecos', () => {
    const { tramos } = catalogo.descuento_volumen;
    assert.deepEqual(
      tramos.map((t) => ({ hasta: t.hasta, descuento: porCiento(t.descuento) })),
      LISTA_PRECIOS.tramos.map((t) => ({ hasta: t.hasta, descuento: porCiento(1 - t.factor) })),
    );
    tramos.forEach((t, i) => {
      assert.equal(t.desde, i === 0 ? 1 : tramos[i - 1].hasta + 1, `tramo ${i + 1}: "desde"`);
    });
  });

  test('mínimo de colaboradores', () => {
    assert.equal(catalogo.minimo_colaboradores, LISTA_PRECIOS.minimoColaboradores);
  });

  test('esquemas: el anual trae el descuento de la lista y el mensual ninguno', () => {
    const descuento = (clave) => {
      const esquema = catalogo.esquemas.find((e) => e.clave === clave);
      assert.ok(esquema, `falta el esquema "${clave}"`);
      return porCiento(esquema.descuento);
    };
    assert.equal(descuento('anual'), porCiento(LISTA_PRECIOS.descuentoAnual));
    assert.equal(descuento('mensual'), 0);
  });

  test('créditos de IA: módulo, créditos por colaborador y mínimo', () => {
    const c = catalogo.creditos_ia;
    assert.deepEqual(
      { modulo: c.modulo, porColaborador: c.por_colaborador_al_mes, minimo: c.minimo_al_mes },
      { ...LISTA_PRECIOS.creditos },
    );
  });

  test('planes: claves en orden, nombre, módulos y el precio que da el cotizador', () => {
    assert.deepEqual(
      catalogo.planes.map((p) => ({ clave: p.clave, nombre: p.nombre, modulos: p.modulos, precio: Number(p.precio) })),
      LISTA_PRECIOS.planes.map((p) => ({
        clave: p.clave,
        nombre: p.nombre,
        modulos: [...p.modulos],
        precio: cotizar({ colaboradores: 100, modulos: p.modulos }).precioListaPorPersona,
      })),
    );
  });
});

describe('precios.yaml contra precios.html', () => {
  test('paquetes de créditos: los mismos créditos y precios que la tabla publicada', () => {
    const tabla = leer('precios.html').match(/<table\b[^>]*\bid="tabla-paquetes"[\s\S]*?<tbody>([\s\S]*?)<\/tbody>/);
    assert.ok(tabla, 'no se encontró la tabla #tabla-paquetes en precios.html');
    const filas = [...tabla[1].matchAll(/<tr><td class="num">([\d,]+)<\/td><td class="num">\$([\d,]+)<\/td>/g)];
    assert.equal(filas.length, (tabla[1].match(/<tr\b/g) || []).length, 'hay filas de la tabla que no se pudieron leer');
    const numero = (s) => Number(s.replaceAll(',', ''));
    assert.deepEqual(
      catalogo.creditos_ia.paquetes.opciones.map((o) => ({ creditos: o.creditos, precio: Number(o.precio) })),
      filas.map(([, creditos, precio]) => ({ creditos: numero(creditos), precio: numero(precio) })),
    );
  });
});

describe('forma del archivo y del lector', () => {
  test('version es una fecha AAAA-MM-DD y la moneda es MXN', () => {
    assert.match(catalogo.version, /^\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/);
    assert.equal(catalogo.moneda, 'MXN');
  });

  test('el lector entiende el subconjunto y rechaza las líneas mal formadas', () => {
    assert.deepEqual(
      leerYaml('# nota\na: "1"\nb:\n  - clave: x\n    lista: [y, z]\n    nada: null\n  - texto suelto\nc: true\nd: 7\n'),
      { a: '1', b: [{ clave: 'x', lista: ['y', 'z'], nada: null }, 'texto suelto'], c: true, d: 7 },
    );
    const malas = [
      'a: 1\nesto no es yaml',
      'a: "sin cerrar',
      'a: [x, y',
      'a: 1 # comentario al final',
      'a:\n   b: 1',
      'a: 1\n  b: 2',
      'a: 1\na: 2',
      'a:\nb: 1',
      'a:\n  - x\n  b: 1',
    ];
    for (const mala of malas) {
      assert.throws(() => leerYaml(mala), /precios\.yaml, línea \d+/, JSON.stringify(mala));
    }
  });
});
