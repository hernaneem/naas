// Contrato de precios.html con js/ui-cotizador.js y con la lista de precios (js/cotizador.js).
// Texto sobre el HTML: la página no puede contradecir al cotizador ni perder un control que el script busca.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LISTA_PRECIOS } from '../js/cotizador.js';
import { ESTADO_INICIAL, LIMITES } from '../js/cotizador-vista.js';

const leer = (ruta) => readFileSync(new URL(`../${ruta}`, import.meta.url), 'utf8');
const html = leer('precios.html');
const inicio = leer('index.html');
const script = leer('js/ui-cotizador.js');
const css = leer('precios.css');

const sinEtiquetas = (fragmento) => fragmento.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const texto = sinEtiquetas(html.slice(html.indexOf('<main'), html.indexOf('</main>')));
const peso = (n) => `$${n}`;

/** Fragmento de HTML de la etiqueta que abre en `desde` hasta su cierre (mismo tag, sin anidar el mismo tag). */
function elemento(fuente, marca) {
  const i = fuente.indexOf(marca);
  assert.ok(i >= 0, `no se encontró ${marca}`);
  const apertura = fuente.lastIndexOf('<', i);
  const tag = fuente.slice(apertura + 1).match(/^[a-z0-9]+/i)[0];
  if (/^(?:input|br|img|meta|link|hr)$/i.test(tag)) return fuente.slice(apertura, fuente.indexOf('>', apertura) + 1);
  let profundidad = 0;
  const re = new RegExp(`<(/?)${tag}\\b[^>]*>`, 'gi');
  re.lastIndex = apertura;
  for (let m = re.exec(fuente); m; m = re.exec(fuente)) {
    profundidad += m[1] ? -1 : 1;
    if (profundidad === 0) return fuente.slice(apertura, re.lastIndex);
  }
  throw new Error(`sin cierre para ${marca}`);
}

describe('ids que busca js/ui-cotizador.js', () => {
  const ids = [...script.matchAll(/\$\(\s*['"]([^'"]+)['"]\s*\)/g)].map((m) => m[1]);
  test('el script busca controles por id (la prueba no está vacía)', () => {
    assert.ok(ids.length >= 15, `solo ${ids.length} ids encontrados`);
  });
  test('cada id existe una sola vez en precios.html', () => {
    for (const id of new Set(ids)) {
      const n = (html.match(new RegExp(`\\bid="${id}"`, 'g')) || []).length;
      assert.equal(n, 1, `#${id}: aparece ${n} veces en precios.html`);
    }
  });
  test('los ganchos por atributo existen para cada módulo y cada plan', () => {
    for (const clave of ['nomina', 'asistencia', 'talento']) {
      assert.match(html, new RegExp(`data-modulo="${clave}"`), `falta data-modulo="${clave}"`);
    }
    for (const plan of LISTA_PRECIOS.planes) {
      assert.match(html, new RegExp(`data-plan="${plan.clave}"`), `falta data-plan="${plan.clave}"`);
    }
    assert.match(script, /\[data-modulo\]/);
    assert.match(script, /\[data-plan\]/);
  });
});

describe('controles del cotizador', () => {
  test('el deslizador va de 10 a 2,000 con paso de 10 y el campo numérico de 1 a 20,000', () => {
    const deslizador = elemento(html, 'id="cot-deslizador"');
    assert.match(deslizador, /type="range"/);
    assert.match(deslizador, new RegExp(`min="${LIMITES.deslizadorMin}"`));
    assert.match(deslizador, new RegExp(`max="${LIMITES.deslizadorMax}"`));
    assert.match(deslizador, new RegExp(`step="${LIMITES.deslizadorPaso}"`));
    const campo = elemento(html, 'id="cot-colaboradores"');
    assert.match(campo, /type="number"/);
    assert.match(campo, new RegExp(`min="${LIMITES.colaboradoresMin}"`));
    assert.match(campo, new RegExp(`max="${LIMITES.colaboradoresMax}"`));
  });

  test('el HTML abre en el estado inicial del cotizador: 200, Operación, mensual', () => {
    assert.match(elemento(html, 'id="cot-colaboradores"'), new RegExp(`value="${ESTADO_INICIAL.colaboradores}"`));
    assert.match(elemento(html, 'id="cot-deslizador"'), new RegExp(`value="${ESTADO_INICIAL.colaboradores}"`));
    for (const clave of ['nomina', 'asistencia', 'talento']) {
      const activo = ESTADO_INICIAL.modulos.includes(clave);
      assert.match(elemento(html, `data-modulo="${clave}"`), new RegExp(`aria-pressed="${activo}"`), clave);
    }
    for (const plan of LISTA_PRECIOS.planes) {
      assert.match(elemento(html, `data-plan="${plan.clave}"`), new RegExp(`aria-pressed="${plan.clave === 'operacion'}"`), plan.clave);
    }
    assert.doesNotMatch(elemento(html, 'id="cot-anual"'), /\bchecked\b/);
  });

  test('cada control tiene nombre accesible: label for, aria-label, aria-labelledby o texto propio', () => {
    const seccion = html.slice(html.indexOf('id="planes"'), html.indexOf('id="volumen"'));
    const controles = [...seccion.matchAll(/<(input|button|select|textarea)\b[^>]*>/g)];
    assert.ok(controles.length >= 10, `solo ${controles.length} controles`);
    for (const [etiqueta, tag] of controles) {
      const id = etiqueta.match(/\bid="([^"]+)"/)?.[1];
      const ref = etiqueta.match(/aria-labelledby="([^"]+)"/)?.[1];
      const conLabel = id && new RegExp(`<label\\b[^>]*\\bfor="${id}"`).test(seccion);
      const conAria = /aria-label="[^"]+"/.test(etiqueta);
      const conRef = ref && ref.split(/\s+/).every((r) => new RegExp(`\\bid="${r}"`).test(seccion));
      let conTexto = false;
      if (tag === 'button') conTexto = sinEtiquetas(elemento(seccion, etiqueta)).length > 0;
      assert.ok(conLabel || conAria || conRef || conTexto, `sin nombre accesible: ${etiqueta}`);
    }
  });

  test('los interruptores y los planes son botones con aria-pressed', () => {
    for (const marca of ['data-modulo="nomina"', 'data-modulo="asistencia"', 'data-modulo="talento"', ...LISTA_PRECIOS.planes.map((p) => `data-plan="${p.clave}"`)]) {
      const e = elemento(html, marca);
      assert.match(e, /^<button\b/, marca);
      assert.match(e, /type="button"/, marca);
      assert.match(e, /aria-pressed="(?:true|false)"/, marca);
    }
  });

  test('la región de resultado se anuncia con aria-live polite en un resumen breve, no en toda la tarjeta', () => {
    const vivo = elemento(html, 'id="cot-resumen-vivo"');
    assert.match(vivo, /aria-live="polite"/);
    const tarjeta = elemento(html, 'id="cot-resultado"');
    assert.equal((tarjeta.match(/aria-live=/g) || []).length, 1, 'la tarjeta solo anuncia su resumen breve');
    assert.doesNotMatch(tarjeta.slice(0, tarjeta.indexOf('>') + 1), /aria-live/);
    assert.match(elemento(html, 'id="cot-aviso"'), /aria-live="polite"/, 'el aviso de la entrada también se lee');
  });

  test('"Solicita una demo" de la tarjeta es una liga a #contact y no lleva data-cta', () => {
    const liga = elemento(html, 'id="cot-demo"');
    assert.match(liga, /^<a\b/);
    assert.match(liga, /href="#contact"/);
    assert.doesNotMatch(liga, /data-cta/);
    assert.match(sinEtiquetas(liga), /Solicita una demo/);
  });
});

describe('precios publicados contra la lista de precios del cotizador', () => {
  test('cada módulo trae su precio de lista', () => {
    for (const m of LISTA_PRECIOS.modulos) {
      if (m.obligatorio) {
        const e = sinEtiquetas(elemento(html, `data-fijo="${m.clave}"`));
        assert.ok(e.includes(m.nombre), `${m.clave}: falta el nombre`);
        assert.ok(e.includes(`${peso(m.precio)} · siempre incluida`), `${m.clave}: falta "${peso(m.precio)} · siempre incluida" en "${e}"`);
      } else if (m.disponible) {
        const e = sinEtiquetas(elemento(html, `data-modulo="${m.clave}"`));
        assert.ok(e.includes(m.nombre), `${m.clave}: falta el nombre`);
        assert.ok(e.includes(`+${peso(m.precio)}`), `${m.clave}: falta +${peso(m.precio)} en "${e}"`);
      } else {
        const e = elemento(html, `data-proximo="${m.clave}"`);
        assert.doesNotMatch(e, /<(?:button|input|a)\b/, `${m.clave}: no es un control`);
        assert.doesNotMatch(e, /aria-pressed|tabindex/, `${m.clave}: no es interactivo`);
        const t = sinEtiquetas(e);
        assert.ok(t.includes(m.nombre), `${m.clave}: falta el nombre`);
        assert.ok(t.includes(`${peso(m.precio)} · próximamente`), `${m.clave}: falta "${peso(m.precio)} · próximamente" en "${t}"`);
      }
    }
  });

  test('cada plan trae su precio, la suma de sus módulos en la lista', () => {
    const precio = Object.fromEntries(LISTA_PRECIOS.modulos.map((m) => [m.clave, m.precio]));
    for (const plan of LISTA_PRECIOS.planes) {
      const suma = plan.modulos.reduce((s, c) => s + precio[c], 0);
      const e = sinEtiquetas(elemento(html, `data-plan="${plan.clave}"`));
      assert.ok(e.includes(plan.nombre), `${plan.clave}: falta el nombre`);
      assert.ok(e.includes(peso(suma)), `${plan.clave}: falta ${peso(suma)} en "${e}"`);
      assert.ok(e.includes('por colaborador al mes, más IVA'), `${plan.clave}: falta la unidad`);
    }
  });

  test('los cuatro paquetes de créditos con su precio', () => {
    const paquetes = [[50, 200, '4.00'], [250, 900, '3.60'], [1000, 3200, '3.20'], [5000, 14000, '2.80']];
    const tabla = sinEtiquetas(elemento(html, 'id="tabla-paquetes"'));
    for (const [creditos, total, porCredito] of paquetes) {
      const fila = `${creditos.toLocaleString('en-US')} $${total.toLocaleString('en-US')} $${porCredito}`;
      assert.ok(tabla.includes(fila), `falta la fila "${fila}" en "${tabla}"`);
    }
  });

  test('los cuatro tramos, escalonados, con el descuento de la lista', () => {
    const tabla = sinEtiquetas(elemento(html, 'id="tabla-tramos"'));
    let desde = 1;
    for (const t of LISTA_PRECIOS.tramos) {
      const menos = Math.round((1 - t.factor) * 100);
      const rango = t.hasta === null ? `${desde.toLocaleString('en-US')} en adelante` : `${desde.toLocaleString('en-US')} a ${t.hasta.toLocaleString('en-US')}`;
      assert.ok(tabla.includes(rango), `falta el tramo "${rango}" en "${tabla}"`);
      assert.ok(menos === 0 ? tabla.includes('Precio de lista') : tabla.includes(`${menos} % menos`), `falta el descuento de ${rango}`);
      desde = (t.hasta ?? desde) + 1;
    }
    assert.match(texto, /cada tramo paga su precio/i);
  });

  test('la tabla de planes trae la regla de créditos de la lista (2 por colaborador, mínimo 150)', () => {
    const { porColaborador, minimo } = LISTA_PRECIOS.creditos;
    assert.ok(texto.includes(`${porColaborador} por colaborador, mínimo ${minimo}`));
  });

  test('el mínimo, el pago anual y la implementación salen de la lista', () => {
    assert.ok(texto.includes(`equivale a ${LISTA_PRECIOS.minimoColaboradores} colaboradores`));
    assert.ok(texto.includes(`${Math.round(LISTA_PRECIOS.descuentoAnual * 100)} % de descuento`));
    assert.match(texto, /un pago único equivalente a 2 meses de servicio/);
  });
});

describe('texto que exige la spec', () => {
  test('dice "próximamente", "más IVA", "se cotizan aparte" y trae las dos tablas y la sección de IA', () => {
    assert.match(texto, /próximamente/i);
    assert.match(texto, /más IVA/);
    assert.match(texto, /se cotizan aparte/);
    assert.match(texto, /Compara los planes/);
    assert.match(texto, /La IA va incluida y tú decides cuándo usarla/);
    assert.match(texto, /Calcula tu mensualidad/);
    assert.match(texto, /Empieza con un plan armado/);
  });

  test('la tabla de comparación dice "Incluido" y "No incluido" en texto', () => {
    const tabla = sinEtiquetas(elemento(html, 'id="tabla-planes"'));
    assert.ok((tabla.match(/No incluido/g) || []).length >= 4);
    assert.ok((tabla.match(/Incluido/g) || []).length >= 4);
    for (const plan of LISTA_PRECIOS.planes) assert.ok(tabla.includes(plan.nombre), `falta la columna ${plan.nombre}`);
    for (const fila of ['Plataforma de RH', 'Asistencia', 'Nómina', 'Talento', 'Créditos de IA al mes']) assert.ok(tabla.includes(fila), `falta la fila ${fila}`);
  });

  test('no aparecen Aspel, NOI ni Buk, ni el comparativo ni el "verdadero costo"', () => {
    for (const palabra of ['aspel', 'noi', 'buk']) {
      assert.doesNotMatch(html, new RegExp(`\\b${palabra}\\b`, 'i'), `menciona ${palabra}`);
    }
    assert.doesNotMatch(html, /verdadero costo/i);
    assert.doesNotMatch(html, /id="comparison"|id="roi"/);
  });

  test('una sola h1 y cada sección del contenido tiene su encabezado, con un id al que apunta aria-labelledby', () => {
    assert.equal((html.match(/<h1\b/g) || []).length, 1);
    assert.match(elemento(html, '<h1'), /Paga solo los módulos que usas/);
    const principal = html.slice(html.indexOf('<main'), html.indexOf('</main>'));
    const secciones = [...principal.matchAll(/<section\b([^>]*)>/g)];
    assert.ok(secciones.length >= 6, `solo ${secciones.length} secciones`);
    for (const [apertura, atributos] of secciones) {
      const desde = principal.indexOf(apertura);
      const cuerpo = principal.slice(desde, principal.indexOf('</section>', desde));
      const encabezado = cuerpo.match(/<h[12]\b[^>]*>([\s\S]*?)<\/h[12]>/);
      assert.ok(encabezado, `sección sin encabezado: ${apertura}`);
      assert.ok(sinEtiquetas(encabezado[1]).length > 0, `encabezado vacío en ${apertura}`);
      const etiquetada = atributos.match(/aria-labelledby="([^"]+)"/)?.[1];
      if (etiquetada) assert.match(cuerpo, new RegExp(`<h[12]\\b[^>]*\\bid="${etiquetada}"`), `aria-labelledby="${etiquetada}" no apunta a un encabezado`);
    }
  });
});

describe('detalles de la ronda de revisión', () => {
  test('el porcentaje nunca se separa de su número (15&nbsp;%, 25&nbsp;%…) ni en el HTML ni en el texto que arma el script', () => {
    assert.doesNotMatch(html.slice(html.indexOf('<main'), html.indexOf('</main>')), /\d %/);
    assert.match(readFileSync(new URL('../js/cotizador-vista.js', import.meta.url), 'utf8'), /NBSP/);
  });
  test('el texto usa el mismo verbo que los botones: "agrega o quita módulos"', () => {
    assert.ok(texto.includes('agrega o quita módulos'));
    assert.doesNotMatch(texto, /prende|apaga/i);
  });
  test('los tres deslizadores del sitio usan el componente .rango de style.css', () => {
    assert.match(elemento(html, 'id="cot-deslizador"'), /class="rango"/);
    assert.doesNotMatch(css, /\.cot-deslizador\s*[{,:]/);
    assert.match(leer('style.css'), /\.rango\s*\{/);
  });
  test('barra fija del teléfono: total, liga "Ver desglose" a la tarjeta, oculta por defecto y sin duplicar el anuncio', () => {
    const barra = elemento(html, 'id="cot-barra"');
    assert.match(barra.slice(0, barra.indexOf('>')), /\bhidden\b/);
    assert.match(elemento(barra, 'class="cot-barra-texto"'), /aria-hidden="true"/);
    const liga = elemento(barra, 'class="cot-barra-liga"');
    assert.match(liga, /href="#cot-resultado"/);
    assert.match(sinEtiquetas(liga), /Ver desglose/);
    assert.doesNotMatch(barra, /aria-live/);
    assert.match(css, /\.cot-barra\s*\{[^}]*position:\s*fixed/);
    assert.match(css, /\.cot-barra\s*\{[^}]*env\(safe-area-inset-bottom\)/);
    assert.match(css, /@media \(min-width: 960px\)\s*\{\s*\.cot-barra\s*\{\s*display:\s*none/);
  });
  test('comparación de planes en teléfono: primera columna fija y angosta; tablas cortas con menos relleno', () => {
    const movil = css.slice(css.indexOf('@media (max-width: 639px)'));
    assert.match(movil, /\.tabla-planes tbody th\s*\{[^}]*position:\s*sticky;[^}]*left:\s*0/);
    assert.match(movil, /width:\s*9rem/);
    assert.match(movil, /\.ia-tarjeta \.tabla td\s*\{[^}]*padding-inline/);
  });
  test('las tarjetas de plan sin elegir usan el borde de control, y la fila de la etiqueta tiene la misma altura', () => {
    assert.match(css, /\.plan-card\s*\{[^}]*border-color:\s*var\(--border-control\)/);
    assert.match(css, /\.plan-etiqueta\s*\{[^}]*min-height:/);
  });
  test('los créditos de IA tienen el mismo tamaño de texto que el resto de la tarjeta (15 px)', () => {
    assert.match(css, /#cot-creditos\s*\{[^}]*font-size:\s*0\.9375rem/);
  });
});

describe('formulario', () => {
  const seccion = (fuente) => elemento(fuente, 'id="contact"');
  test('conserva su contrato: mismos ids y name que el de index.html', () => {
    const contrato = (fuente) => {
      const form = elemento(fuente, 'id="formulario-lead"');
      return [...form.matchAll(/<(input|select|textarea|button|form)\b([^>]*)>/g)].map(([, tag, atributos]) => ({
        tag,
        id: atributos.match(/\bid="([^"]+)"/)?.[1] ?? null,
        name: atributos.match(/\bname="([^"]+)"/)?.[1] ?? null,
        type: atributos.match(/\btype="([^"]+)"/)?.[1] ?? null,
      }));
    };
    assert.deepEqual(contrato(html), contrato(inicio));
    assert.ok(contrato(html).length >= 9);
  });
  test('las opciones del rango de colaboradores y el campo trampa son los mismos', () => {
    const opciones = (fuente) => [...elemento(fuente, 'id="lead-colaboradores"').matchAll(/<option[^>]*value="([^"]*)"/g)].map((m) => m[1]);
    assert.deepEqual(opciones(html), opciones(inicio));
    assert.equal(elemento(html, 'class="lead-honeypot"'), elemento(inicio, 'class="lead-honeypot"'));
    assert.equal(elemento(html, 'id="lead-mensaje"'), elemento(inicio, 'id="lead-mensaje"'));
  });
  test('la sección de contacto tiene encabezado propio de esta página', () => {
    const s = sinEtiquetas(seccion(html));
    assert.ok(s.includes('¿Listo para verlo con tus datos?'));
    assert.ok(s.includes('Te enseñamos la plataforma con un caso como el tuyo.'));
  });
  test('carga formulario-lead.js y leads.css con la misma versión que el resto del sitio', () => {
    const version = (fuente, patron) => fuente.match(patron)?.[1];
    assert.equal(version(html, /leads\.css\?v=([^"']+)/), version(inicio, /leads\.css\?v=([^"']+)/));
    assert.equal(version(html, /formulario-lead\.js\?v=([^"']+)/), version(inicio, /formulario-lead\.js\?v=([^"']+)/));
  });
});

describe('cabecera, scripts y política de contenido', () => {
  test('título de 10 a 60 caracteres y descripción de 50 a 160, propios de la página', () => {
    const titulo = html.match(/<title>([^<]*)<\/title>/)[1];
    const descripcion = html.match(/<meta name="description" content="([^"]*)"/)[1];
    assert.ok(titulo.length >= 10 && titulo.length <= 60, `título de ${titulo.length}: ${titulo}`);
    assert.ok(descripcion.length >= 50 && descripcion.length <= 160, `descripción de ${descripcion.length}: ${descripcion}`);
    assert.notEqual(titulo, inicio.match(/<title>([^<]*)<\/title>/)[1]);
    assert.notEqual(descripcion, inicio.match(/<meta name="description" content="([^"]*)"/)?.[1]);
  });

  test('ningún data-cta fuera del encabezado y el pie comunes', () => {
    const fuera = html.replace(/<!-- comun:encabezado -->[\s\S]*?<!-- \/comun:encabezado -->/, '').replace(/<!-- comun:pie -->[\s\S]*?<!-- \/comun:pie -->/, '');
    assert.doesNotMatch(fuera, /data-cta/);
  });

  test('sin <script> en línea ni atributos on…=; el cotizador se carga como módulo', () => {
    for (const [, atributos, cuerpo] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
      assert.match(atributos, /\bsrc="/, 'script en línea');
      assert.equal(cuerpo.trim(), '', 'script con cuerpo');
    }
    assert.doesNotMatch(html, /\son[a-z]+\s*=/i);
    assert.match(html, /<script type="module" src="\/js\/ui-cotizador\.js(?:\?v=[^"]+)?"><\/script>/);
    assert.match(html, /<link rel="stylesheet" href="\/precios\.css(?:\?v=[^"]+)?">/);
  });

  test('sin JavaScript queda un texto de respaldo y las tablas siguen ahí', () => {
    const apertura = elemento(html, 'id="cot-app"');
    assert.match(apertura.slice(0, apertura.indexOf('>')), /\bhidden\b/);
    assert.match(html, /<noscript>[\s\S]*?(?:JavaScript)[\s\S]*?<\/noscript>/);
    assert.ok(html.includes('id="tabla-tramos"') && html.includes('id="tabla-planes"') && html.includes('id="tabla-paquetes"'));
  });

  test('sin botón de inicio de sesión ni liga a la app anterior', () => {
    assert.doesNotMatch(html, /inicia(?:r|)\s+sesi[oó]n/i);
  });
});

describe('precios.css', () => {
  test('no escribe colores directo, sin degradados ni fuentes ajenas', () => {
    const sinRaiz = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/:root\s*\{[^}]*\}/g, '');
    const literales = sinRaiz.match(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(|(?<![-\w])(?:white|black)(?![-\w])/g) || [];
    assert.deepEqual(literales, []);
    assert.doesNotMatch(css, /gradient\(/);
    assert.doesNotMatch(css, /@import|url\(\s*["']?https?:/);
  });
  test('solo lee tokens que style.css define', () => {
    const definidas = new Set([...leer('style.css').matchAll(/(--[a-z0-9-]+)\s*:/g)].map((m) => m[1]));
    const propias = new Set([...css.matchAll(/(--[a-z0-9-]+)\s*:/g)].map((m) => m[1]));
    for (const [, usada] of css.matchAll(/var\((--[a-z0-9-]+)/g)) {
      assert.ok(definidas.has(usada) || propias.has(usada), `usa ${usada} sin definirlo`);
    }
  });
});

describe('js/ui-cotizador.js', () => {
  test('no calcula importes: importa la parte pura y no multiplica precios', () => {
    assert.match(script, /from '\.\/cotizador-vista\.js/);
    assert.doesNotMatch(script, /LISTA_PRECIOS|\.precio\b|\* *0\.\d+|toLocaleString|Intl\./);
  });
  test('arma el mensaje solo con fusionarResumen y respeta el campo existente (#lead-mensaje)', () => {
    assert.match(script, /fusionarResumen/);
    assert.match(script, /lead-mensaje/);
    assert.doesNotMatch(script, /preventDefault/, 'el clic debe seguir su camino hasta formulario-lead.js');
  });
});
