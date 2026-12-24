// DOM mínimo para probar los módulos de interfaz (js/ui-*.js) en Node, sin navegador.
// No es un archivo de pruebas (no termina en .test.js): lo importan las pruebas que lo necesitan.
// Cada elemento guarda atributos, escuchas y texto; `documento.elemento(id)` devuelve el mismo
// objeto en cada llamada, así la prueba y el módulo ven lo mismo. Solo implementa lo que usan los módulos.

export class ElementoFalso {
  constructor(id = '') {
    this.id = id;
    this.atributos = {};
    this.escuchas = {};
    this.hijos = [];
    this.dataset = {};
    this.style = { setProperty: (n, v) => { this.estilos[n] = v; }, removeProperty: (n) => { delete this.estilos[n]; } };
    this.estilos = {};
    this.clases = new Set();
    this.classList = {
      add: (c) => this.clases.add(c),
      remove: (c) => this.clases.delete(c),
      contains: (c) => this.clases.has(c),
      toggle: (c, forzar) => {
        const poner = forzar ?? !this.clases.has(c);
        if (poner) this.clases.add(c); else this.clases.delete(c);
        return poner;
      },
    };
    this.textContent = '';
    this.value = '';
    this.hidden = false;
    this.checked = false;
    this.maxLength = -1;
  }
  getAttribute(n) { return n in this.atributos ? this.atributos[n] : null; }
  setAttribute(n, v) { this.atributos[n] = String(v); }
  removeAttribute(n) { delete this.atributos[n]; }
  hasAttribute(n) { return n in this.atributos; }
  toggleAttribute(n, forzar) {
    const poner = forzar ?? !(n in this.atributos);
    if (poner) this.atributos[n] = ''; else delete this.atributos[n];
    return poner;
  }
  addEventListener(tipo, fn) { (this.escuchas[tipo] ||= []).push(fn); }
  dispatchEvent(evento) { this.disparar(evento.type, evento); return true; }
  /** Dispara los escuchas de `tipo` como lo haría el navegador. */
  disparar(tipo, evento = {}) {
    for (const fn of this.escuchas[tipo] || []) fn({ type: tipo, target: this, preventDefault() {}, ...evento });
  }
  querySelector() { return null; }
  querySelectorAll() { return []; }
  append(...nodos) { this.hijos.push(...nodos); }
  replaceChildren(...nodos) { this.hijos = nodos; }
  scrollIntoView() {}
}

/**
 * Crea un `document` falso. `existentes` son los ids que sí hay en la página; el resto devuelve null,
 * como el navegador. `listas` mapea un selector de `querySelectorAll` a los elementos que devuelve.
 */
export function crearDocumento({ existentes = [], listas = {} } = {}) {
  const porId = new Map(existentes.map((id) => [id, new ElementoFalso(id)]));
  const documento = {
    body: new ElementoFalso('body'),
    getElementById: (id) => porId.get(id) ?? null,
    querySelector: () => null,
    querySelectorAll: (selector) => listas[selector] ?? [],
    createElement: () => new ElementoFalso(),
    elemento: (id) => porId.get(id),
  };
  return documento;
}
