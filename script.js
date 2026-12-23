// Lo común del sitio: menú móvil accesible, página actual en el menú y destino de los botones de demo.
// Es un script clásico (sin módulos) que cada página carga con defer desde el pie común.
// Sin dependencias, y sin errores si algún elemento no existe en la página.
(function () {
    'use strict';

    // ------------------------------------------------------------
    // Página actual: aria-current="page" en la liga del menú que apunta a esta ruta.
    // Las ligas con ancla (/#modulos) se dejan fuera: en el inicio no hay una sola "actual".
    // ------------------------------------------------------------
    function normalizarRuta(ruta) {
        return String(ruta || '/')
            .replace(/[?#].*$/, '')
            .replace(/\/index(?:\.html)?$/, '/')
            .replace(/\.html$/, '')
            .replace(/(.)\/+$/, '$1') || '/';
    }

    function marcarPaginaActual() {
        var actual = normalizarRuta(location.pathname);
        var ligas = document.querySelectorAll('#menu-principal a');
        for (var i = 0; i < ligas.length; i++) {
            var href = ligas[i].getAttribute('href') || '';
            if (href.indexOf('#') !== -1) continue;
            if (normalizarRuta(href) === actual) ligas[i].setAttribute('aria-current', 'page');
            else ligas[i].removeAttribute('aria-current');
        }
    }

    // ------------------------------------------------------------
    // Botones "Solicita una demo": si la página tiene su propio formulario (#contact),
    // llevan a él sin recargar; si no, conservan /#contact (el del inicio).
    // ------------------------------------------------------------
    function ajustarCta() {
        if (!document.getElementById('contact')) return;
        var botones = document.querySelectorAll('[data-cta]');
        for (var i = 0; i < botones.length; i++) botones[i].setAttribute('href', '#contact');
    }

    // ------------------------------------------------------------
    // Menú móvil. Sin JS las ligas quedan visibles; aquí se colapsan (clase is-collapsible)
    // y el botón las abre. Escape cierra y devuelve el foco al botón.
    // ------------------------------------------------------------
    function iniciarMenu() {
        var boton = document.querySelector('.nav-toggle');
        var nav = document.querySelector('.site-nav');
        if (!boton || !nav) return;
        var menu = document.getElementById(boton.getAttribute('aria-controls') || 'menu-principal');
        if (!menu) return;

        nav.classList.add('is-collapsible');

        function abierto() {
            return nav.classList.contains('is-open');
        }

        function cerrar(devolverFoco) {
            nav.classList.remove('is-open');
            boton.setAttribute('aria-expanded', 'false');
            if (devolverFoco) boton.focus();
        }

        function abrir() {
            nav.classList.add('is-open');
            boton.setAttribute('aria-expanded', 'true');
            // El menú va antes del botón en el documento: se lleva el foco a su primera liga
            // para que quien navega con teclado no tenga que volver atrás.
            var primera = menu.querySelector ? menu.querySelector('a') : null;
            if (!primera) {
                var ligas = document.querySelectorAll('#menu-principal a');
                primera = ligas.length ? ligas[0] : null;
            }
            if (primera) primera.focus();
        }

        boton.addEventListener('click', function () {
            if (abierto()) cerrar(false);
            else abrir();
        });

        document.addEventListener('keydown', function (evento) {
            if (evento.key === 'Escape' && abierto()) cerrar(true);
        });

        // Elegir una liga (por ejemplo /#nosotros, que no recarga la página) cierra el menú.
        var ligasMenu = document.querySelectorAll('#menu-principal a');
        for (var i = 0; i < ligasMenu.length; i++) {
            ligasMenu[i].addEventListener('click', function () {
                if (abierto()) cerrar(false);
            });
        }

        // Un toque fuera del encabezado también lo cierra.
        document.addEventListener('click', function (evento) {
            if (abierto() && !nav.contains(evento.target) && !boton.contains(evento.target)) cerrar(false);
        });
    }

    marcarPaginaActual();
    ajustarCta();
    iniciarMenu();
})();
