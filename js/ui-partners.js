// Calculadora de comisiones de la página de partners: lee los controles y pinta el resultado.
// Solo DOM y textos; el dinero lo calcula js/partners.js (que usa cotizar, de js/cotizador.js).
// Regla: los datos se pintan con textContent; nunca con innerHTML.
//
// Contrato con partners.html (ids): calc-formulario (oculto hasta que este módulo corre, así sin JS
// solo se ve el ejemplo escrito), calc-clientes, calc-colaboradores (deslizadores),
// calc-clientes-valor, calc-colaboradores-valor (su valor en texto), radios name="calc-nivel",
// calc-resumen, calc-nivel-nombre, calc-mensual, calc-anual, calc-resumen-vivo (la región aria-live: se
// actualiza con retraso), calc-niveles (lista con un <li data-nivel> por nivel y [data-mensual] /
// [data-anual] dentro), calc-aviso.
//
// Caché entre deploys: este módulo y partners.js se versionan juntos con ?v=AAAAMMDD
// (en partners.html y en el import de abajo). Si cambias uno, sube la versión en los dos lugares.

import { modeloVista, normalizarEntrada } from './partners.js?v=20261223';

const $ = (id) => document.getElementById(id);

const formulario = $('calc-formulario');
const clientes = $('calc-clientes');
const colaboradores = $('calc-colaboradores');
const radios = formulario ? [...formulario.querySelectorAll('input[name="calc-nivel"]')] : [];

/** Lee los controles y los normaliza (nunca llega un valor fuera de rango al cálculo). */
function leer() {
  const marcado = radios.find((r) => r.checked);
  return normalizarEntrada({
    clientes: clientes.value,
    colaboradores: colaboradores.value,
    nivel: marcado ? marcado.value : undefined,
  });
}

let temporizadorVivo = null;

/**
 * Anuncia el resultado a lectores de pantalla sin ruido: espera ~500 ms tras el último cambio (igual que el
 * cotizador de precios), así arrastrar un deslizador no lee cada paso. La región viva es aparte del importe.
 */
function anunciar(texto) {
  clearTimeout(temporizadorVivo);
  temporizadorVivo = setTimeout(() => { $('calc-resumen-vivo').textContent = texto; }, 500);
}

function pintar() {
  const v = modeloVista(leer());
  $('calc-clientes-valor').textContent = v.clientesTexto;
  $('calc-colaboradores-valor').textContent = v.colaboradoresTexto;
  // Los lectores de pantalla anuncian el valor con unidad, no el número suelto.
  clientes.setAttribute('aria-valuetext', v.clientesTexto);
  colaboradores.setAttribute('aria-valuetext', v.colaboradoresTexto);

  $('calc-resumen').textContent = `${v.clientesTexto} de ${v.colaboradores} colaboradores cada uno`;
  $('calc-nivel-nombre').textContent = `${v.seleccionado.nombre} · ${v.seleccionado.porcentajeTexto}`;
  $('calc-mensual').textContent = v.seleccionado.mensual;
  $('calc-anual').textContent = v.seleccionado.anual;

  for (const n of v.niveles) {
    const fila = $('calc-niveles').querySelector(`[data-nivel="${n.clave}"]`);
    if (!fila) continue;
    fila.querySelector('[data-mensual]').textContent = n.mensual;
    fila.querySelector('[data-anual]').textContent = n.anual;
    fila.classList.toggle('is-selected', n.seleccionado);
    // La fila elegida no depende solo del fondo: también se marca para tecnologías de apoyo.
    if (n.seleccionado) fila.setAttribute('aria-current', 'true');
    else fila.removeAttribute('aria-current');
  }

  const aviso = $('calc-aviso');
  aviso.textContent = v.aviso;
  aviso.hidden = v.aviso === '';

  anunciar(`${v.seleccionado.nombre}, ${v.seleccionado.porcentajeTexto}: ${v.seleccionado.mensual} al mes y ${v.seleccionado.anual} al año, con ${v.clientesTexto} de ${v.colaboradores} colaboradores cada uno.`);
}

if (formulario && clientes && colaboradores) {
  formulario.hidden = false;
  formulario.addEventListener('input', pintar);
  formulario.addEventListener('change', pintar);
  // Enter dentro del formulario no debe recargar la página.
  formulario.addEventListener('submit', (e) => e.preventDefault());
  pintar();
}
