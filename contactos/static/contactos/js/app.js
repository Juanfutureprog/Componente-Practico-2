(function () {
    'use strict';

    // ---------- Referencias del DOM ----------
    const form = document.getElementById('form-contacto');
    const campoId = document.getElementById('contacto-id');
    const campoNombre = document.getElementById('nombre');
    const campoCorreo = document.getElementById('correo');
    const campoTelefono = document.getElementById('telefono');
    const btnGuardar = document.getElementById('btn-guardar');
    const btnCancelar = document.getElementById('btn-cancelar');
    const mensajeForm = document.getElementById('mensaje-formulario');
    const buscador = document.getElementById('buscador');
    const listaEl = document.getElementById('lista-contactos');
    const estadoVacio = document.getElementById('estado-vacio');
    const contadorEl = document.getElementById('contador-contactos');
    const csrfInput = form.querySelector('input[name=csrfmiddlewaretoken]');

    const modal = document.getElementById('modal-confirmacion');
    const modalNombre = document.getElementById('modal-nombre');
    const modalConfirmar = document.getElementById('modal-confirmar');
    const modalCancelar = document.getElementById('modal-cancelar');

    // Paleta de colores para las pestañas de las fichas (según inicial del nombre)
    const PALETA_TABS = ['#2F8F84', '#E2A33D', '#5B6472', '#7C6FBA', '#C1503F', '#3E7CB1'];

    let contactoAEliminar = null; // id pendiente de confirmación
    let contactosCache = [];

    // ---------- Utilidades ----------
    function colorParaNombre(nombre) {
        const letra = (nombre || '?').trim().charAt(0).toUpperCase();
        const indice = letra ? letra.charCodeAt(0) % PALETA_TABS.length : 0;
        return PALETA_TABS[indice];
    }

    function escaparHtml(texto) {
        const div = document.createElement('div');
        div.textContent = texto;
        return div.innerHTML;
    }

    function resaltarCoincidencia(nombre, termino) {
        const nombreEscapado = escaparHtml(nombre);
        if (!termino) return nombreEscapado;
        const terminoEscapado = termino.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const regex = new RegExp('(' + terminoEscapado + ')', 'ig');
        return nombreEscapado.replace(regex, '<mark>$1</mark>');
    }

    function limpiarErrores() {
        document.querySelectorAll('.campo__error').forEach((el) => { el.textContent = ''; });
        document.querySelectorAll('.campo input').forEach((el) => el.classList.remove('campo--invalido'));
    }

    function mostrarErrores(errores) {
        limpiarErrores();
        Object.keys(errores).forEach((campo) => {
            const elError = document.querySelector(`[data-error-for="${campo}"]`);
            const elInput = document.getElementById(campo);
            if (elError) elError.textContent = errores[campo][0];
            if (elInput) elInput.classList.add('campo--invalido');
        });
    }

    function mostrarMensaje(texto, tipo) {
        mensajeForm.textContent = texto;
        mensajeForm.hidden = false;
        mensajeForm.className = 'mensaje-formulario mensaje-formulario--' + tipo;
        if (tipo === 'ok') {
            setTimeout(() => { mensajeForm.hidden = true; }, 2500);
        }
    }

    function obtenerUrlDetalle(id) {
        return window.URLS.detalleContacto.replace('__ID__', id);
    }

    // ---------- Validación en el cliente (feedback inmediato y amigable) ----------
    const REGEX_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const REGEX_TELEFONO = /^[0-9+\-\s()]+$/;

    function validarFormularioLocal() {
        const errores = {};
        const nombre = campoNombre.value.trim();
        const correo = campoCorreo.value.trim();
        const telefono = campoTelefono.value.trim();

        if (!nombre) errores.nombre = ['El nombre es obligatorio.'];
        if (!correo) {
            errores.correo = ['El correo electrónico es obligatorio.'];
        } else if (!REGEX_CORREO.test(correo)) {
            errores.correo = ['Ingresa un correo electrónico válido, ej. nombre@empresa.com'];
        }
        if (!telefono) {
            errores.telefono = ['El teléfono es obligatorio.'];
        } else if (!REGEX_TELEFONO.test(telefono)) {
            errores.telefono = ['El teléfono no puede contener letras.'];
        }
        return errores;
    }

    // ---------- Renderizado de la lista ----------
    function renderizarLista(contactos, termino) {
        listaEl.innerHTML = '';
        contadorEl.textContent = contactos.length;
        estadoVacio.hidden = contactos.length !== 0;

        contactos.forEach((contacto) => {
            const ficha = document.createElement('article');
            ficha.className = 'ficha';
            ficha.style.setProperty('--tab-color', colorParaNombre(contacto.nombre));

            const inicial = (contacto.nombre || '?').trim().charAt(0).toUpperCase();

            ficha.innerHTML = `
                <div class="ficha__inicial" aria-hidden="true">${escaparHtml(inicial)}</div>
                <div class="ficha__datos">
                    <p class="ficha__nombre">${resaltarCoincidencia(contacto.nombre, termino)}</p>
                    <p class="ficha__meta">${escaparHtml(contacto.correo)} · ${escaparHtml(contacto.telefono)}</p>
                </div>
                <div class="ficha__acciones">
                    <button type="button" class="boton boton--fantasma boton--mini" data-accion="editar">Editar</button>
                    <button type="button" class="boton boton--peligro boton--mini" data-accion="eliminar">Eliminar</button>
                </div>
            `;

            ficha.querySelector('[data-accion="editar"]').addEventListener('click', () => cargarEnFormulario(contacto));
            ficha.querySelector('[data-accion="eliminar"]').addEventListener('click', () => pedirConfirmacionEliminar(contacto));

            listaEl.appendChild(ficha);
        });
    }

    // ---------- Comunicación con la API ----------
    async function cargarContactos(termino) {
        const url = new URL(window.URLS.listaContactos, window.location.origin);
        if (termino) url.searchParams.set('q', termino);

        const respuesta = await fetch(url, { headers: { 'X-Requested-With': 'XMLHttpRequest' } });
        const datos = await respuesta.json();
        contactosCache = datos.contactos || [];
        renderizarLista(contactosCache, termino);
    }

    async function guardarContacto(evento) {
        evento.preventDefault();

        const erroresLocales = validarFormularioLocal();
        if (Object.keys(erroresLocales).length > 0) {
            mostrarErrores(erroresLocales);
            mostrarMensaje('Revisa los campos marcados antes de guardar.', 'error');
            return;
        }
        limpiarErrores();

        const id = campoId.value;
        const cuerpo = JSON.stringify({
            nombre: campoNombre.value.trim(),
            correo: campoCorreo.value.trim(),
            telefono: campoTelefono.value.trim(),
        });

        const esEdicion = Boolean(id);
        const url = esEdicion ? obtenerUrlDetalle(id) : window.URLS.listaContactos;
        const metodo = esEdicion ? 'PUT' : 'POST';

        btnGuardar.disabled = true;
        try {
            const respuesta = await fetch(url, {
                method: metodo,
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': csrfInput.value,
                },
                body: cuerpo,
            });
            const datos = await respuesta.json();

            if (!respuesta.ok || !datos.ok) {
                mostrarErrores(datos.errores || {});
                mostrarMensaje('No se pudo guardar el contacto. Revisa los datos.', 'error');
                return;
            }

            mostrarMensaje(esEdicion ? 'Contacto actualizado correctamente.' : 'Contacto registrado correctamente.', 'ok');
            reiniciarFormulario();
            await cargarContactos(buscador.value.trim());
        } catch (error) {
            mostrarMensaje('Ocurrió un error de conexión. Intenta nuevamente.', 'error');
        } finally {
            btnGuardar.disabled = false;
        }
    }

    async function eliminarContactoConfirmado() {
        if (contactoAEliminar === null) return;
        try {
            const respuesta = await fetch(obtenerUrlDetalle(contactoAEliminar), {
                method: 'DELETE',
                headers: { 'X-CSRFToken': csrfInput.value },
            });
            const datos = await respuesta.json();
            if (datos.ok) {
                await cargarContactos(buscador.value.trim());
            }
        } finally {
            cerrarModal();
        }
    }

    // ---------- Manejo del formulario (crear/editar) ----------
    function cargarEnFormulario(contacto) {
        campoId.value = contacto.id;
        campoNombre.value = contacto.nombre;
        campoCorreo.value = contacto.correo;
        campoTelefono.value = contacto.telefono;
        limpiarErrores();
        mensajeForm.hidden = true;

        btnGuardar.textContent = 'Actualizar';
        btnCancelar.hidden = false;
        campoNombre.focus();
        form.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function reiniciarFormulario() {
        form.reset();
        campoId.value = '';
        btnGuardar.textContent = 'Guardar';
        btnCancelar.hidden = true;
        limpiarErrores();
    }

    // ---------- Modal de confirmación de borrado ----------
    function pedirConfirmacionEliminar(contacto) {
        contactoAEliminar = contacto.id;
        modalNombre.textContent = contacto.nombre;
        modal.hidden = false;
        modalConfirmar.focus();
    }

    function cerrarModal() {
        contactoAEliminar = null;
        modal.hidden = true;
    }

    // ---------- Búsqueda en tiempo real (sin botón) ----------
    let temporizadorBusqueda = null;
    function alEscribirBusqueda() {
        clearTimeout(temporizadorBusqueda);
        temporizadorBusqueda = setTimeout(() => {
            cargarContactos(buscador.value.trim());
        }, 150); // pequeño debounce para no saturar peticiones mientras se escribe
    }

    // ---------- Eventos ----------
    form.addEventListener('submit', guardarContacto);
    btnCancelar.addEventListener('click', reiniciarFormulario);
    buscador.addEventListener('input', alEscribirBusqueda);
    modalCancelar.addEventListener('click', cerrarModal);
    modalConfirmar.addEventListener('click', eliminarContactoConfirmado);
    modal.addEventListener('click', (e) => { if (e.target === modal) cerrarModal(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !modal.hidden) cerrarModal(); });

    // ---------- Carga inicial ----------
    cargarContactos('');
})();
