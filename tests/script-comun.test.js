// script.js (ticket #33): solo lo común del sitio. Se ejecuta en un contexto aislado con un DOM mínimo,
// porque es un script clásico del navegador, no un módulo.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const codigo = readFileSync(new URL('../script.js', import.meta.url), 'utf8');

class Elemento {
  constructor(atributos = {}) {
    this.atributos = { ...atributos };
    this.clases = new Set();
    this.escuchas = {};
    this.hijos = [];
    this.enfocado = false;
    const clases = this.clases;
    this.classList = {
      add: (c) => clases.add(c),
      remove: (c) => clases.delete(c),
      contains: (c) => clases.has(c),
      toggle: (c, forzar) => { const poner = forzar ?? !clases.has(c); if (poner) clases.add(c); else clases.delete(c); return poner; },
    };
  }
  getAttribute(n) { return n in this.atributos ? this.atributos[n] : null; }
  setAttribute(n, v) { this.atributos[n] = String(v); }
  removeAttribute(n) { delete this.atributos[n]; }
  hasAttribute(n) { return n in this.atributos; }
  addEventListener(tipo, fn) { (this.escuchas[tipo] ||= []).push(fn); }
  disparar(tipo, evento = {}) { for (const fn of this.escuchas[tipo] || []) fn({ target: this, preventDefault() {}, ...evento }); }
  contains(otro) { return otro === this || this.hijos.includes(otro); }
  focus() { this.enfocado = true; }
}

function montar({ ruta = '/', conContact = false, tablas = [], ventana = {} } = {}) {
  const enlaces = [
    new Elemento({ href: '/#modulos' }), new Elemento({ href: '/precios' }),
    new Elemento({ href: '/partners' }), new Elemento({ href: '/#nosotros' }),
  ];
  const ctaPrincipal = new Elemento({ href: '/#contact', 'data-cta': 'principal' });
  const ctaFinal = new Elemento({ href: '/#contact', 'data-cta': 'final' });
  const menu = new Elemento({ id: 'menu-principal' });
  const boton = new Elemento({ 'aria-expanded': 'false', 'aria-controls': 'menu-principal' });
  const nav = new Elemento();
  nav.hijos = [menu, boton, ...enlaces];
  menu.hijos = enlaces;
  const documento = new Elemento();
  documento.documentElement = new Elemento();
  documento.readyState = 'complete';
  documento.querySelectorAll = (s) => ({ '#menu-principal a': enlaces, '[data-cta]': [ctaPrincipal, ctaFinal], '.table-wrap': tablas }[s] || []);
  documento.querySelector = (s) => ({ '.nav-toggle': boton, '.site-nav': nav }[s] || null);
  documento.getElementById = (id) => (id === 'menu-principal' ? menu : id === 'contact' && conContact ? new Elemento() : null);
  const contexto = vm.createContext({ document: documento, location: { pathname: ruta, hash: '' }, window: ventana });
  vm.runInContext(codigo, contexto);
  return { enlaces, ctaPrincipal, ctaFinal, boton, nav, menu, documento };
}

test('marca aria-current="page" solo en la liga cuya ruta coincide con la página', () => {
  const { enlaces } = montar({ ruta: '/precios' });
  assert.equal(enlaces[1].getAttribute('aria-current'), 'page');
  for (const i of [0, 2, 3]) assert.equal(enlaces[i].getAttribute('aria-current'), null, `la liga ${i} no debe marcarse`);
});

test('reconoce la ruta con barra final o con .html, y no marca las anclas del inicio', () => {
  assert.equal(montar({ ruta: '/partners/' }).enlaces[2].getAttribute('aria-current'), 'page');
  assert.equal(montar({ ruta: '/partners.html' }).enlaces[2].getAttribute('aria-current'), 'page');
  const inicio = montar({ ruta: '/' });
  for (const e of inicio.enlaces) assert.equal(e.getAttribute('aria-current'), null);
});

test('en una página sin formulario los CTA conservan /#contact', () => {
  const { ctaPrincipal, ctaFinal } = montar({ ruta: '/precios', conContact: false });
  assert.equal(ctaPrincipal.getAttribute('href'), '/#contact');
  assert.equal(ctaFinal.getAttribute('href'), '/#contact');
});

test('en una página con su propio #contact los dos CTA pasan a #contact', () => {
  const { ctaPrincipal, ctaFinal } = montar({ ruta: '/precios', conContact: true });
  assert.equal(ctaPrincipal.getAttribute('href'), '#contact');
  assert.equal(ctaFinal.getAttribute('href'), '#contact');
});

test('el botón de menú abre y cierra, y mantiene aria-expanded al día', () => {
  const { boton, nav, enlaces } = montar();
  assert.ok(nav.classList.contains('is-collapsible'), 'el script colapsa el menú');
  assert.equal(nav.classList.contains('is-open'), false);
  boton.disparar('click');
  assert.equal(boton.getAttribute('aria-expanded'), 'true');
  assert.ok(nav.classList.contains('is-open'));
  assert.ok(enlaces[0].enfocado, 'al abrir, el foco va a la primera liga');
  boton.disparar('click');
  assert.equal(boton.getAttribute('aria-expanded'), 'false');
  assert.equal(nav.classList.contains('is-open'), false);
});

test('Escape cierra el menú y devuelve el foco al botón; sin menú abierto no hace nada', () => {
  const { boton, nav, documento } = montar();
  documento.disparar('keydown', { key: 'Escape' });
  assert.equal(boton.enfocado, false, 'con el menú cerrado Escape no roba el foco');
  boton.disparar('click');
  boton.enfocado = false;
  documento.disparar('keydown', { key: 'Escape' });
  assert.equal(boton.getAttribute('aria-expanded'), 'false');
  assert.equal(nav.classList.contains('is-open'), false);
  assert.ok(boton.enfocado, 'el foco vuelve al botón');
});

test('elegir una liga del menú lo cierra', () => {
  const { boton, enlaces, nav } = montar();
  boton.disparar('click');
  enlaces[3].disparar('click');
  assert.equal(nav.classList.contains('is-open'), false);
  assert.equal(boton.getAttribute('aria-expanded'), 'false');
});

test('no falla si la página no trae menú, botón ni CTA', () => {
  const vacio = new Elemento();
  vacio.querySelectorAll = () => [];
  vacio.querySelector = () => null;
  vacio.getElementById = () => null;
  vacio.readyState = 'complete';
  const contexto = vm.createContext({ document: vacio, location: { pathname: '/x' }, window: {} });
  assert.doesNotThrow(() => vm.runInContext(codigo, contexto));
});

test('script.js ya no trae lo viejo: pestañas, contadores, calculadora de partners ni cotizador viejo', () => {
  for (const viejo of ['tab-btn', 'metric-number', 'calcClients', 'pbEmployees', 'IntersectionObserver', 'hamburger']) {
    assert.ok(!codigo.includes(viejo), `script.js todavía menciona ${viejo}`);
  }
});

// ---------------------------------------------------------------------------
// Ronda R1 (E): el menú se cierra al sacar el foco del encabezado y las tablas solo entran al teclado si desbordan
// ---------------------------------------------------------------------------
test('el menú abierto se cierra cuando el foco sale del encabezado con Tab, y no cuando se mueve dentro', () => {
  const { boton, enlaces, nav } = montar();
  boton.disparar('click');
  nav.disparar('focusout', { relatedTarget: enlaces[1] });
  assert.ok(nav.classList.contains('is-open'), 'mover el foco entre las ligas no lo cierra');
  nav.disparar('focusout', { relatedTarget: null });
  assert.ok(nav.classList.contains('is-open'), 'sin destino (salió de la ventana) no se cierra');
  nav.disparar('focusout', { relatedTarget: new Elemento({ id: 'otra-parte' }) });
  assert.equal(nav.classList.contains('is-open'), false);
  assert.equal(boton.getAttribute('aria-expanded'), 'false');
  assert.equal(boton.enfocado, false, 'al salir con Tab no se le devuelve el foco al botón');
});

test('cerrado, el menú no hace nada al perder el foco', () => {
  const { boton, nav } = montar();
  nav.disparar('focusout', { relatedTarget: new Elemento() });
  assert.equal(boton.getAttribute('aria-expanded'), 'false');
});

test('.table-wrap lleva tabindex="0" solo cuando desborda, al cargar y al cambiar el tamaño', () => {
  const ancha = new Elemento({ role: 'region' });
  Object.assign(ancha, { scrollWidth: 900, clientWidth: 400 });
  const cabe = new Elemento({ role: 'region', tabindex: '0' });
  Object.assign(cabe, { scrollWidth: 400, clientWidth: 400 });
  const escuchas = {};
  montar({ tablas: [ancha, cabe], ventana: { addEventListener: (tipo, fn) => { (escuchas[tipo] ||= []).push(fn); } } });
  assert.equal(ancha.getAttribute('tabindex'), '0');
  assert.equal(cabe.getAttribute('tabindex'), null, 'si ya no desborda se quita');
  Object.assign(ancha, { scrollWidth: 300 });
  Object.assign(cabe, { scrollWidth: 800 });
  for (const fn of escuchas.resize) fn();
  assert.equal(ancha.getAttribute('tabindex'), null);
  assert.equal(cabe.getAttribute('tabindex'), '0');
  assert.equal(ancha.getAttribute('role'), 'region', 'role="region" se queda');
});

test('en el HTML, .table-wrap ya no trae tabindex ni dice "se desplaza horizontalmente"', () => {
  // El aviso vigente (2026-12-23) no trae tablas: solo precios.html las tiene.
  for (const pagina of ['precios.html']) {
    const html = readFileSync(new URL(`../${pagina}`, import.meta.url), 'utf8');
    const contenedores = [...html.matchAll(/<div class="table-wrap"[^>]*>/g)].map((m) => m[0]);
    assert.ok(contenedores.length >= 2, pagina);
    for (const c of contenedores) {
      assert.doesNotMatch(c, /tabindex/, `${pagina}: ${c}`);
      assert.match(c, /role="region"/);
      assert.match(c, /aria-label="[^"]+"/);
      assert.doesNotMatch(c, /desplaza/);
    }
  }
});

test('404.html: el <main> lleva tabindex="-1" como las demás páginas', () => {
  assert.match(readFileSync(new URL('../404.html', import.meta.url), 'utf8'), /<main id="contenido" tabindex="-1">/);
});
