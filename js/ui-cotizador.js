// Cotizador de la página de precios: conecta los controles de precios.html con la parte pura
// (js/cotizador-vista.js), que a su vez usa js/cotizador.js para todo importe. Este archivo solo lee
// controles, pide el modelo de vista y pinta; no calcula ni formatea dinero.
// Se carga como módulo: <script type="module" src="/js/ui-cotizador.js">.
import {
  ESTADO_INICIAL,
  alternarModulo,
  conCiclo,
  construirVista,
  elegirPlan,
  fusionarResumen,
  normalizarColaboradores,
  resumenMensaje,
  valorDeslizador,
} from './cotizador-vista.js';

const $ = (id) => document.getElementById(id);

const app = $('cot-app');

if (app) {
  const campo = $('cot-colaboradores');
  const deslizador = $('cot-deslizador');
  const aviso = $('cot-aviso');
  const notaMinimo = $('cot-nota-minimo');
  const anual = $('cot-anual');
  const detalle = $('cot-detalle');
  const hablemos = $('cot-hablemos');
  const resumenVivo = $('cot-resumen-vivo');
  const promedio = $('cot-promedio');
  const barra = $('cot-barra');
  const botonesModulo = [...document.querySelectorAll('[data-modulo]')];
  const botonesPlan = [...document.querySelectorAll('[data-plan]')];

  // Estado de los controles. Todo lo demás se deriva de él.
  let estado = { ...ESTADO_INICIAL, modulos: [...ESTADO_INICIAL.modulos] };
  let temporizadorVivo = null;

  /** Cambia el texto de un elemento solo si cambió (no repinta ni reanuncia sin necesidad). */
  function poner(elemento, texto) {
    if (elemento.textContent !== texto) elemento.textContent = texto;
  }

  /** Muestra u oculta un elemento con el atributo `hidden`. */
  function mostrar(elemento, visible) {
    elemento.hidden = !visible;
  }

  /** Pinta las filas del desglose ("Cómo se calcula") con nodos de texto, nunca con HTML. */
  function pintarFilas(filas) {
    const nodos = filas.map((fila) => {
      const item = document.createElement('li');
      item.className = `cot-fila cot-fila-${fila.tipo}`;
      const concepto = document.createElement('span');
      concepto.textContent = fila.concepto;
      const importe = document.createElement('span');
      importe.className = 'cot-fila-importe num';
      importe.textContent = fila.importe;
      item.append(concepto, importe);
      return item;
    });
    $('cot-filas').replaceChildren(...nodos);
  }

  /** Anuncia el resumen a lectores de pantalla sin ruido: espera a que se deje de mover el control. */
  function anunciar(texto) {
    clearTimeout(temporizadorVivo);
    temporizadorVivo = setTimeout(() => poner(resumenVivo, texto), 500);
  }

  function pintar() {
    const vista = construirVista(estado);

    // Módulos y planes: el estado elegido sale de los módulos, no se guarda aparte.
    for (const boton of botonesModulo) {
      const prendido = vista.modulos.includes(boton.dataset.modulo);
      boton.setAttribute('aria-pressed', String(prendido));
      const etiqueta = boton.querySelector('[data-estado]');
      if (etiqueta) poner(etiqueta, prendido ? 'agregado' : 'agregar');
    }
    for (const boton of botonesPlan) {
      boton.setAttribute('aria-pressed', String(boton.dataset.plan === vista.planElegido));
    }

    // Colaboradores y ciclo
    deslizador.value = String(valorDeslizador(estado.colaboradores));
    deslizador.setAttribute('aria-valuetext', vista.colaboradoresTexto);
    anual.checked = estado.ciclo === 'anual';

    // Resultado
    const modoTotal = vista.modo === 'total';
    mostrar(detalle, modoTotal);
    mostrar(hablemos, !modoTotal);
    mostrar(notaMinimo, Boolean(vista.notaMinimo));
    poner(notaMinimo, vista.notaMinimo);
    if (modoTotal) {
      poner($('cot-total'), vista.totalTexto);
      poner($('cot-total-unidad'), vista.totalUnidad);
      poner($('cot-anual-total'), vista.totalAnualTexto);
      mostrar($('cot-anual-total'), Boolean(vista.totalAnualTexto));
      poner(promedio, vista.promedioTexto);
      mostrar(promedio, Boolean(vista.promedioTexto)); // con el mínimo no hay promedio que mostrar
      poner($('cot-lista'), vista.listaTexto);
      pintarFilas(vista.filas);
      poner($('cot-creditos'), vista.creditosTexto);
    } else {
      poner($('cot-hablemos-titulo'), vista.titulo);
      poner($('cot-hablemos-frase'), vista.frase);
    }
    // Barra fija del teléfono: repite el total, o "Hablemos" arriba de 2,000
    poner($('cot-barra-monto'), modoTotal ? vista.totalTexto : vista.titulo);
    mostrar($('cot-barra-unidad'), modoTotal);
    anunciar(vista.resumenVivo);
  }

  // --- Colaboradores: el campo y el deslizador se mantienen sincronizados ---
  campo.addEventListener('input', () => {
    poner(aviso, '');
    campo.removeAttribute('aria-invalid');
    // Mientras se escribe solo se aceptan números ya válidos; lo demás se resuelve al salir del campo.
    const { valor, valido, ajustado } = normalizarColaboradores(campo.value, estado.colaboradores);
    if (!valido || ajustado) return;
    estado = { ...estado, colaboradores: valor };
    pintar();
  });

  /**
   * Al salir del campo el navegador dispara `change` (si se editó) y luego `blur`. Corrige el valor y, solo si
   * hubo algo que decir, pone el aviso. Un `blur` que ya encuentra el valor corregido no trae aviso y NO lo
   * borra: el aviso se quita cuando la persona vuelve a escribir o mueve el deslizador. El valor que queda
   * siempre es válido, así que el campo nunca se marca como inválido.
   */
  function alSalirDelCampo() {
    const { valor, aviso: texto } = normalizarColaboradores(campo.value, estado.colaboradores);
    estado = { ...estado, colaboradores: valor };
    campo.value = String(valor);
    if (texto) poner(aviso, texto);
    campo.removeAttribute('aria-invalid');
    pintar();
  }
  campo.addEventListener('change', alSalirDelCampo);
  campo.addEventListener('blur', alSalirDelCampo);

  deslizador.addEventListener('input', () => {
    estado = { ...estado, colaboradores: Number(deslizador.value) };
    campo.value = deslizador.value;
    poner(aviso, '');
    campo.removeAttribute('aria-invalid');
    pintar();
  });

  // --- Módulos, planes y ciclo ---
  for (const boton of botonesModulo) {
    boton.addEventListener('click', () => {
      estado = alternarModulo(estado, boton.dataset.modulo);
      pintar();
    });
  }
  for (const boton of botonesPlan) {
    boton.addEventListener('click', () => {
      estado = elegirPlan(estado, boton.dataset.plan);
      pintar();
    });
  }
  anual.addEventListener('change', () => {
    estado = conCiclo(estado, anual.checked);
    pintar();
  });

  // --- Barra fija con el total (teléfono) ---
  // Visible solo si: la pantalla es angosta (la tarjeta del total no acompaña el desplazamiento), la sección del
  // cotizador está en pantalla, la tarjeta del total no se ve y no hay banner de cookies (se encimarían).
  // Sin IntersectionObserver (navegadores muy viejos) la barra simplemente no aparece.
  function conectarBarra() {
    if (!barra || typeof window === 'undefined' || !window.matchMedia || typeof IntersectionObserver === 'undefined') return;
    const angosto = window.matchMedia('(max-width: 959px)');
    const estadoBarra = { seccion: false, tarjeta: true };
    const hayBanner = () => Boolean(document.querySelector('[data-banner-cookies]'));
    function actualizar() {
      mostrar(barra, angosto.matches && estadoBarra.seccion && !estadoBarra.tarjeta && !hayBanner());
    }
    // 64 px de arriba: encabezado fijo; 76 px de abajo: lo que ocupa la propia barra.
    const margen = '-64px 0px -76px 0px';
    const observar = (id, clave, opciones) => {
      const nodo = $(id);
      if (!nodo) return;
      new IntersectionObserver(([entrada]) => {
        estadoBarra[clave] = entrada.isIntersecting;
        actualizar();
      }, opciones).observe(nodo);
    };
    observar('cotizador', 'seccion', { rootMargin: margen });
    observar('cot-resultado', 'tarjeta', { rootMargin: margen });
    angosto.addEventListener('change', actualizar);
    // El banner de cookies se agrega y se quita del <body>: la barra cede el lugar mientras esté.
    if (typeof MutationObserver !== 'undefined') new MutationObserver(actualizar).observe(document.body, { childList: true });
  }

  // --- D20: "Solicita una demo" escribe la cotización en el mensaje del formulario ---
  // El clic sigue su camino: formulario-lead.js (a nivel de documento) lo lleva al formulario y lo enfoca.
  $('cot-demo').addEventListener('click', () => {
    const mensaje = $('lead-mensaje');
    if (!mensaje) return;
    const tope = mensaje.maxLength > 0 ? mensaje.maxLength : undefined;
    mensaje.value = fusionarResumen(mensaje.value, resumenMensaje(estado), tope);
    mensaje.dispatchEvent(new Event('input', { bubbles: true }));
  });

  conectarBarra();

  // Los atajos de plan (otra sección) y el cotizador existen solo con JavaScript: sin él queda el aviso del <noscript>.
  for (const elemento of document.querySelectorAll('[data-requiere-js]')) elemento.hidden = false;
  mostrar(app, true);
  campo.value = String(estado.colaboradores);
  pintar();
  // El primer anuncio no espera: el resumen inicial queda listo para quien llegue con lector de pantalla.
  clearTimeout(temporizadorVivo);
  poner(resumenVivo, construirVista(estado).resumenVivo);
}
