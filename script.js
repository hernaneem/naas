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

        // Si el foco sale del encabezado con Tab (relatedTarget vacío = salió de la ventana: no se cierra), el menú se cierra.
        var encabezado = (nav.closest && nav.closest('header')) || nav;
        encabezado.addEventListener('focusout', function (evento) {
            var destino = evento.relatedTarget;
            if (abierto() && destino && !encabezado.contains(destino)) cerrar(false);
        });

        // Un toque fuera del encabezado también lo cierra.
        document.addEventListener('click', function (evento) {
            if (abierto() && !nav.contains(evento.target) && !boton.contains(evento.target)) cerrar(false);
        });
    }

    // ------------------------------------------------------------
    // Tablas con desplazamiento: solo entran al orden del teclado (tabindex="0") cuando de verdad desbordan,
    // para que quien navega con teclado pueda moverlas. Se revisa al cargar y al cambiar el tamaño.
    // ------------------------------------------------------------
    function iniciarTablas() {
        var contenedores = document.querySelectorAll('.table-wrap');
        if (!contenedores.length) return;

        function revisar() {
            for (var i = 0; i < contenedores.length; i++) {
                var c = contenedores[i];
                if (c.scrollWidth > c.clientWidth) c.setAttribute('tabindex', '0');
                else c.removeAttribute('tabindex');
            }
        }

        revisar();
        if (window.addEventListener) window.addEventListener('resize', revisar);
        if (window.addEventListener) window.addEventListener('load', revisar);
    }

    marcarPaginaActual();
    ajustarCta();
    iniciarMenu();
    iniciarTablas();
})();
