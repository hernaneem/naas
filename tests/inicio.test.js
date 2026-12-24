// Inicio nuevo (ticket #38): mensaje de la primera pantalla, módulos, cifras confirmadas y lo que ya no va.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const raiz = new URL('..', import.meta.url);
const html = readFileSync(new URL('index.html', raiz), 'utf8');
const css = readFileSync(new URL('inicio.css', raiz), 'utf8');

const main = html.slice(html.indexOf('<main'), html.indexOf('</main>'));
const texto = (fragmento) => fragmento.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const textoMain = texto(main);

/** El HTML de una sección de <main> por su id. */
function seccion(id) {
  const inicio = main.indexOf(`id="${id}"`);
  assert.ok(inicio > 0, `falta la sección ${id}`);
  const abre = main.lastIndexOf('<section', inicio);
  return main.slice(abre, main.indexOf('</section>', inicio));
}

// Nombres de los controles del formulario tal como estaban antes de rehacer el inicio (contrato con la función de leads).
const CAMPOS = ['colaboradores', 'correo', 'empresa', 'mensaje', 'nombre', 'sitio_web', 'whatsapp'];

test('la primera pantalla trae el título y el texto aprobados (D22), con un solo <h1>', () => {
  assert.equal((html.match(/<h1[\s>]/g) || []).length, 1);
  assert.match(texto(html.match(/<h1[\s\S]*?<\/h1>/)[0]), /^Recursos Humanos y nómina en una sola plataforma$/);
  assert.ok(textoMain.includes('Expediente, asistencia, nómina, reclutamiento y canal de denuncias para empresas en México. Con IA donde ahorra horas y con expertos en nómina cuando los necesitas.'));
});

test('los dos botones de la primera pantalla llevan al formulario y a precios, sin data-cta', () => {
  const hero = main.slice(0, main.indexOf('id="modulos"'));
  assert.match(hero, /<a class="btn-primary[^"]*" href="#contact">Solicita una demo<\/a>/);
  assert.match(hero, /<a class="btn-secondary[^"]*" href="\/precios">Ver precios<\/a>/);
  assert.doesNotMatch(hero, /data-cta/);
});

test('data-cta aparece exactamente dos veces en la página (encabezado y pie)', () => {
  assert.equal((html.match(/data-cta=/g) || []).length, 2);
});

test('existen las secciones modulos, nosotros y contact, cada una con su título', () => {
  for (const id of ['modulos', 'nosotros', 'contact']) {
    assert.match(seccion(id), /aria-labelledby="[^"]+"/, `${id}: falta aria-labelledby`);
  }
});

test('los cinco módulos aparecen por nombre; el canal de denuncias va dentro de la Plataforma de RH; Capacitación es Próximamente', () => {
  const modulos = seccion('modulos');
  for (const nombre of ['Plataforma de RH', 'Asistencia', 'Nómina', 'Talento', 'Capacitación']) {
    assert.match(texto(modulos), new RegExp(nombre), nombre);
  }
  const bloqueRH = modulos.slice(modulos.indexOf('id="modulo-rh"'), modulos.indexOf('id="modulo-asistencia"'));
  assert.ok(bloqueRH.length > 0, 'falta el bloque id="modulo-rh" antes de id="modulo-asistencia"');
  assert.match(texto(bloqueRH), /[Cc]anal de denuncias/);
  const bloqueCap = modulos.slice(modulos.indexOf('id="modulo-capacitacion"'));
  assert.match(bloqueCap, /<span class="badge[^"]*">Próximamente<\/span>/);
  assert.match(modulos, /href="\/precios"[^>]*>[^<]*Ver precios/);
  assert.ok(texto(modulos).includes('Paga solo los módulos que usas.'));
});

test('hay una sección sobre la IA y otra sobre asistencia y la jornada de 40 horas', () => {
  assert.match(textoMain, /créditos/);
  assert.match(textoMain, /jornada de 40 horas/i);
});

test('las tres cifras confirmadas aparecen como texto estático', () => {
  for (const cifra of ['+100 empresas', '+10,000 colaboradores', '+50,000 recibos timbrados']) {
    assert.ok(textoMain.includes(cifra), cifra);
  }
});

test('no aparece nada de lo que se quitó del inicio (D6, D23, D26)', () => {
  for (const prohibido of ['99.9', 'Aspel', 'NOI', 'Buk', 'Iniciar sesión', 'app.nominaas.com', 'cal.com', 'Vales', 'Adelanto de nómina', 'Asistencia legal', 'dashboard-mockup', 'testimonial', 'garantizad', 'definitiva', 'milimétrica', 'líderes', 'Firma digital']) {
    assert.ok(!html.includes(prohibido), `aparece "${prohibido}"`);
  }
});

test('el inicio no publica cifras de precio', () => {
  assert.doesNotMatch(main, /\$\s?\d/);
});

test('el formulario conserva sus campos', () => {
  const formulario = main.match(/<form[\s\S]*?<\/form>/)[0];
  const nombres = [...formulario.matchAll(/<(?:input|select|textarea)\b[^>]*\bname="([^"]+)"/g)].map((m) => m[1]).sort();
  assert.deepEqual(nombres, CAMPOS);
  assert.match(formulario, /id="formulario-lead"/);
});

test('sin JavaScript propio ni dominios ajenos en el cuerpo', () => {
  assert.doesNotMatch(main, /<script|\son[a-z]+=/);
  assert.doesNotMatch(main, /(?:src|href)="https?:/);
  assert.match(html, /<link rel="stylesheet" href="\/inicio\.css/);
});

test('inicio.css no escribe colores ni degradados directo', () => {
  assert.doesNotMatch(css, /#[0-9a-fA-F]{3,8}\b/);
  assert.doesNotMatch(css, /\brgba?\(|\bhsla?\(/);
  assert.doesNotMatch(css, /gradient/);
  assert.match(css, /\.inicio-captura\b/);
});

// Ronda R1 (F): el título de módulos no fija un número y la IA dice lo mismo que /precios
test('el título de módulos no cuenta módulos y la sección de IA dice que lo gratis no gasta créditos', () => {
  assert.match(texto(seccion('modulos')), /Una base de RH y los módulos que necesites/);
  assert.doesNotMatch(texto(seccion('modulos')), /Cinco módulos/);
  assert.ok(textoMain.includes('Redactar vacantes, cargar a tu plantilla y leer tu constancia fiscal no gastan créditos.'));
  assert.doesNotMatch(textoMain, /no tienen costo adicional/);
});

test('las listas de funciones de los módulos no se estiran a la altura del encabezado', () => {
  assert.match(css, /\.inicio-funciones\s*\{[^}]*align-content:\s*start/);
});
