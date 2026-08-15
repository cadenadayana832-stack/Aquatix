// ===================== TABS =====================
document.querySelectorAll(".tab-btn").forEach(btn => {
    btn.addEventListener("click", () => {
        document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
        document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
        btn.classList.add("active");
        document.getElementById("panel-" + btn.dataset.tab).classList.add("active");
    });
});

function escapeHtml(str){
    if(str === null || str === undefined) return "";
    return String(str).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}

function mostrarMsg(elId, texto, ok){
    const el = document.getElementById(elId);
    el.textContent = texto;
    el.className = "form-msg " + (ok ? "exito" : "error");
    setTimeout(() => { el.textContent = ""; el.className = "form-msg"; }, 4000);
}

// ===================== MODAL DE CONFIRMACIÓN (reemplaza confirm()) =====================
const confirmOverlay = document.getElementById("confirmOverlay");
const confirmMsg     = document.getElementById("confirmMsg");
const confirmIcon    = document.getElementById("confirmIcon");
const confirmSi      = document.getElementById("confirmSi");
const confirmNo      = document.getElementById("confirmNo");
let _confirmCallback = null;

function showConfirm(mensaje, { icono = "❓", tipo = "normal" } = {}) {
    return new Promise((resolve) => {
        confirmMsg.textContent = mensaje;
        confirmIcon.textContent = icono;
        confirmSi.className = "confirm-btn " + (tipo === "peligro" ? "confirm-btn-peligro" : "confirm-btn-si");
        confirmOverlay.classList.add("abierto");
        _confirmCallback = resolve;
    });
}
confirmSi.addEventListener("click", () => {
    confirmOverlay.classList.remove("abierto");
    if (_confirmCallback) _confirmCallback(true);
});
confirmNo.addEventListener("click", () => {
    confirmOverlay.classList.remove("abierto");
    if (_confirmCallback) _confirmCallback(false);
});
confirmOverlay.addEventListener("click", (e) => {
    if (e.target === confirmOverlay) {
        confirmOverlay.classList.remove("abierto");
        if (_confirmCallback) _confirmCallback(false);
    }
});

// ===================== TOASTS (reemplaza alert()) =====================
const toastContainer = document.getElementById("toastContainer");
function showToast(mensaje, tipo = "exito") {
    const toast = document.createElement("div");
    toast.className = "toast toast-" + tipo;
    const icono = tipo === "exito" ? "✅" : tipo === "error" ? "⚠️" : "ℹ️";
    toast.innerHTML = `<span class="toast-icono">${icono}</span><span>${escapeHtml(mensaje)}</span>`;
    toastContainer.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add("mostrar"));
    setTimeout(() => {
        toast.classList.remove("mostrar");
        setTimeout(() => toast.remove(), 300);
    }, 3800);
}

// Refresca todo lo que puede cambiar al aprobar/rechazar una solicitud:
// el panel carrito, el badge, la tabla de solicitudes, la pestaña de
// horarios (cupos) y las gráficas del dashboard.
function refrescarTrasAccionSolicitud() {
    cargarNotifCarrito();
    actualizarBadge();
    if (document.getElementById("panel-solicitudes").classList.contains("active")) cargarSolicitudes();
    if (document.getElementById("panel-horarios").classList.contains("active")) cargarHorarios();
    if (document.getElementById("panel-dashboard").classList.contains("active")) cargarDashboard();
}

// ===================== DOCENTES =====================
function cargarDocentes(){
    fetch("docentes_api.php?accion=listar")
    .then(r => r.json())
    .then(data => {
        const tbody = document.querySelector("#tablaDocentes tbody");
        if(!Array.isArray(data) || !data.length){
            tbody.innerHTML = "<tr><td colspan='4'>No hay docentes registrados.</td></tr>";
            return;
        }
        tbody.innerHTML = data.map(d => `
            <tr>
                <td>${escapeHtml(d.nombre)}</td>
                <td>${escapeHtml(d.especialidad)}</td>
                <td><span class="badge badge-${d.estado}">${d.estado}</span></td>
                <td>
                    <button class="btn-mini" onclick="toggleEstadoDocente(${d.id}, '${d.estado}')">
                        ${d.estado === 'activo' ? 'Desactivar' : 'Activar'}
                    </button>
                    <button class="btn-mini btn-danger" onclick="eliminarDocente(${d.id})">Eliminar</button>
                </td>
            </tr>
        `).join("");
    });
}

document.getElementById("formDocente").addEventListener("submit", e => {
    e.preventDefault();
    const datos = new FormData();
    datos.append("accion", "crear");
    datos.append("nombre", document.getElementById("docNombre").value);
    datos.append("especialidad", document.getElementById("docEspecialidad").value);

    fetch("docentes_api.php", { method: "POST", body: datos })
    .then(r => r.json())
    .then(res => {
        if(res.exitoso){
            mostrarMsg("docenteMsg", "Docente agregado correctamente.", true);
            e.target.reset();
            cargarDocentes();
            cargarOpcionesHorario();
        } else {
            mostrarMsg("docenteMsg", res.error || "Error al guardar.", false);
        }
    });
});

function toggleEstadoDocente(id, estadoActual){
    const nuevo = estadoActual === 'activo' ? 'inactivo' : 'activo';
    const datos = new FormData();
    datos.append("accion", "cambiar_estado");
    datos.append("id", id);
    datos.append("estado", nuevo);
    fetch("docentes_api.php", { method: "POST", body: datos }).then(() => { cargarDocentes(); cargarOpcionesHorario(); });
}

function eliminarDocente(id){
    if(!confirm("¿Eliminar este docente?")) return;
    const datos = new FormData();
    datos.append("accion", "eliminar");
    datos.append("id", id);
    fetch("docentes_api.php", { method: "POST", body: datos })
    .then(r => r.json())
    .then(res => {
        if(res.info) mostrarMsg("docenteMsg", res.info, true);
        cargarDocentes();
        cargarOpcionesHorario();
    });
}

// ===================== ACTIVIDADES =====================
function cargarActividades(){
    fetch("actividades_api.php?accion=listar_admin")
    .then(r => r.json())
    .then(data => {
        const cont = document.getElementById("actividadesAdminGrid");
        if(!Array.isArray(data) || !data.length){
            cont.innerHTML = "<p class='notif-vacio'>No hay actividades registradas.</p>";
            return;
        }
        cont.innerHTML = data.map(a => `
            <div class="curso-admin-card ${a.estado === 'inactivo' ? 'curso-admin-inactivo' : ''}">
                ${a.imagen ? `<img src="${escapeHtml(a.imagen)}" alt="">` : `<div class="curso-admin-sin-foto">Sin foto</div>`}
                <div class="curso-admin-body">
                    <div class="curso-admin-orden">Slug: <code>${escapeHtml(a.slug)}</code> · <span class="badge badge-${a.estado}">${a.estado}</span></div>
                    <h4>${escapeHtml(a.nombre)}</h4>
                    <p>${escapeHtml(a.descripcion || '')}</p>
                    <div class="curso-admin-acciones">
                        <button class="btn-mini" onclick='editarActividad(${JSON.stringify(a)})'>Editar</button>
                        <button class="btn-mini" onclick="toggleEstadoActividad(${a.id}, '${a.estado}')">${a.estado === 'activo' ? 'Desactivar' : 'Activar'}</button>
                        <button class="btn-mini btn-danger" onclick="eliminarActividad(${a.id})">Eliminar</button>
                    </div>
                </div>
            </div>
        `).join("");
    });
}

const formActividad = document.getElementById("formActividad");
const btnActividadCancelar = document.getElementById("btnActividadCancelar");
const actSlugInput = document.getElementById("actSlug");

function editarActividad(a){
    document.getElementById("actId").value = a.id;
    document.getElementById("actNombre").value = a.nombre;
    document.getElementById("actDescripcion").value = a.descripcion || "";
    actSlugInput.value = a.slug;
    actSlugInput.disabled = true; // el slug no se puede cambiar tras crearse
    document.getElementById("btnActividadSubmit").textContent = "Guardar cambios";
    btnActividadCancelar.style.display = "inline-block";
    formActividad.scrollIntoView({ behavior: "smooth", block: "center" });
}

btnActividadCancelar.addEventListener("click", () => {
    formActividad.reset();
    document.getElementById("actId").value = "";
    actSlugInput.disabled = false;
    document.getElementById("btnActividadSubmit").textContent = "+ Agregar Actividad";
    btnActividadCancelar.style.display = "none";
});

formActividad.addEventListener("submit", e => {
    e.preventDefault();
    const id = document.getElementById("actId").value;
    const datos = new FormData();
    datos.append("accion", id ? "editar" : "crear");
    if (id) datos.append("id", id);
    datos.append("nombre", document.getElementById("actNombre").value);
    datos.append("slug", actSlugInput.value);
    datos.append("descripcion", document.getElementById("actDescripcion").value);
    const archivo = document.getElementById("actImagen").files[0];
    if (archivo) datos.append("imagen", archivo);

    fetch("actividades_api.php", { method: "POST", body: datos })
    .then(r => r.json())
    .then(res => {
        if(res.exitoso){
            mostrarMsg("actividadMsg", id ? "Actividad actualizada." : "Actividad agregada correctamente.", true);
            formActividad.reset();
            document.getElementById("actId").value = "";
            actSlugInput.disabled = false;
            document.getElementById("btnActividadSubmit").textContent = "+ Agregar Actividad";
            btnActividadCancelar.style.display = "none";
            cargarActividades();
            cargarOpcionesHorario();
        } else {
            mostrarMsg("actividadMsg", res.error || "Error al guardar.", false);
        }
    });
});

function toggleEstadoActividad(id, estadoActual){
    const nuevo = estadoActual === 'activo' ? 'inactivo' : 'activo';
    const datos = new FormData();
    datos.append("accion", "cambiar_estado");
    datos.append("id", id);
    datos.append("estado", nuevo);
    fetch("actividades_api.php", { method: "POST", body: datos }).then(() => { cargarActividades(); cargarOpcionesHorario(); });
}

async function eliminarActividad(id){
    const ok = await showConfirm("¿Eliminar esta actividad?", { icono: "🗑️", tipo: "peligro" });
    if (!ok) return;
    const datos = new FormData();
    datos.append("accion", "eliminar");
    datos.append("id", id);
    fetch("actividades_api.php", { method: "POST", body: datos })
    .then(r => r.json())
    .then(res => {
        if(res.info) showToast(res.info, "info"); else showToast("Actividad eliminada.", "info");
        cargarActividades();
        cargarOpcionesHorario();
    });
}

// ===================== SEDES =====================
function cargarSedes(){
    fetch("sedes_api.php?accion=listar_admin")
    .then(r => r.json())
    .then(data => {
        const tbody = document.querySelector("#tablaSedes tbody");
        if(!Array.isArray(data) || !data.length){
            tbody.innerHTML = "<tr><td colspan='4'>No hay sedes registradas.</td></tr>";
            return;
        }
        tbody.innerHTML = data.map(s => `
            <tr>
                <td>${escapeHtml(s.nombre)}</td>
                <td>${escapeHtml(s.direccion)}</td>
                <td><span class="badge badge-${s.estado}">${s.estado}</span></td>
                <td>
                    <button class="btn-mini" onclick="toggleEstadoSede(${s.id}, '${s.estado}')">
                        ${s.estado === 'activo' ? 'Desactivar' : 'Activar'}
                    </button>
                    <button class="btn-mini btn-danger" onclick="eliminarSede(${s.id})">Eliminar</button>
                </td>
            </tr>
        `).join("");
    });
}

document.getElementById("formSede").addEventListener("submit", e => {
    e.preventDefault();
    const datos = new FormData();
    datos.append("accion", "crear");
    datos.append("nombre", document.getElementById("sedeNombre").value);
    datos.append("direccion", document.getElementById("sedeDireccion").value);

    fetch("sedes_api.php", { method: "POST", body: datos })
    .then(r => r.json())
    .then(res => {
        if(res.exitoso){
            mostrarMsg("sedeMsg", "Sede agregada correctamente.", true);
            e.target.reset();
            cargarSedes();
            cargarOpcionesHorario();
        } else {
            mostrarMsg("sedeMsg", res.error || "Error al guardar.", false);
        }
    });
});

function toggleEstadoSede(id, estadoActual){
    const nuevo = estadoActual === 'activo' ? 'inactivo' : 'activo';
    const datos = new FormData();
    datos.append("accion", "cambiar_estado");
    datos.append("id", id);
    datos.append("estado", nuevo);
    fetch("sedes_api.php", { method: "POST", body: datos }).then(() => { cargarSedes(); cargarOpcionesHorario(); });
}

function eliminarSede(id){
    if(!confirm("¿Eliminar esta sede?")) return;
    const datos = new FormData();
    datos.append("accion", "eliminar");
    datos.append("id", id);
    fetch("sedes_api.php", { method: "POST", body: datos })
    .then(r => r.json())
    .then(res => {
        if(res.info) mostrarMsg("sedeMsg", res.info, true);
        cargarSedes();
        cargarOpcionesHorario();
    });
}

// ===================== CURSOS (INICIO) =====================
function cargarCursos(){
    fetch("home_cursos_api.php?accion=listar_admin")
    .then(r => r.json())
    .then(data => {
        const cont = document.getElementById("cursosAdminGrid");
        if(!Array.isArray(data) || !data.length){
            cont.innerHTML = "<p class='notif-vacio'>Todavía no hay tarjetas creadas.</p>";
            return;
        }
        cont.innerHTML = data.map(c => `
            <div class="curso-admin-card ${c.estado === 'inactivo' ? 'curso-admin-inactivo' : ''}">
                <img src="${escapeHtml(c.imagen)}" alt="">
                <div class="curso-admin-body">
                    <div class="curso-admin-orden">Orden: ${c.orden}</div>
                    <h4>${escapeHtml(c.titulo)}</h4>
                    <p>${escapeHtml(c.descripcion)}</p>
                    <small>Enlace: ${escapeHtml(c.enlace)}</small>
                    <div class="curso-admin-acciones">
                        <button class="btn-mini" onclick='editarCurso(${JSON.stringify(c)})'>Editar</button>
                        <button class="btn-mini" onclick="toggleEstadoCurso(${c.id}, '${c.estado}')">${c.estado === 'activo' ? 'Ocultar' : 'Mostrar'}</button>
                        <button class="btn-mini btn-danger" onclick="eliminarCurso(${c.id})">Eliminar</button>
                    </div>
                </div>
            </div>
        `).join("");
    });
}

const formCurso = document.getElementById("formCurso");
const btnCursoCancelar = document.getElementById("btnCursoCancelar");

function editarCurso(c){
    document.getElementById("cursoId").value = c.id;
    document.getElementById("cursoTitulo").value = c.titulo;
    document.getElementById("cursoDescripcion").value = c.descripcion;
    document.getElementById("cursoEnlace").value = c.enlace;
    document.getElementById("cursoOrden").value = c.orden;
    document.getElementById("btnCursoSubmit").textContent = "Guardar cambios";
    btnCursoCancelar.style.display = "inline-block";
    formCurso.scrollIntoView({ behavior: "smooth", block: "center" });
}

btnCursoCancelar.addEventListener("click", () => {
    formCurso.reset();
    document.getElementById("cursoId").value = "";
    document.getElementById("btnCursoSubmit").textContent = "+ Agregar Tarjeta";
    btnCursoCancelar.style.display = "none";
});

formCurso.addEventListener("submit", e => {
    e.preventDefault();
    const id = document.getElementById("cursoId").value;
    const datos = new FormData();
    datos.append("accion", id ? "editar" : "crear");
    if (id) datos.append("id", id);
    datos.append("titulo", document.getElementById("cursoTitulo").value);
    datos.append("descripcion", document.getElementById("cursoDescripcion").value);
    datos.append("enlace", document.getElementById("cursoEnlace").value);
    datos.append("orden", document.getElementById("cursoOrden").value);
    const archivo = document.getElementById("cursoImagen").files[0];
    if (archivo) datos.append("imagen", archivo);

    fetch("home_cursos_api.php", { method: "POST", body: datos })
    .then(r => r.json())
    .then(res => {
        if(res.exitoso){
            mostrarMsg("cursoMsg", id ? "Tarjeta actualizada." : "Tarjeta agregada correctamente.", true);
            formCurso.reset();
            document.getElementById("cursoId").value = "";
            document.getElementById("btnCursoSubmit").textContent = "+ Agregar Tarjeta";
            btnCursoCancelar.style.display = "none";
            cargarCursos();
        } else {
            mostrarMsg("cursoMsg", res.error || "Error al guardar.", false);
        }
    });
});

function toggleEstadoCurso(id, estadoActual){
    const nuevo = estadoActual === 'activo' ? 'inactivo' : 'activo';
    const datos = new FormData();
    datos.append("accion", "cambiar_estado");
    datos.append("id", id);
    datos.append("estado", nuevo);
    fetch("home_cursos_api.php", { method: "POST", body: datos }).then(() => cargarCursos());
}

async function eliminarCurso(id){
    const ok = await showConfirm("¿Eliminar esta tarjeta del inicio? Ya no se mostrará en el sitio.", { icono: "🗑️", tipo: "peligro" });
    if (!ok) return;
    const datos = new FormData();
    datos.append("accion", "eliminar");
    datos.append("id", id);
    fetch("home_cursos_api.php", { method: "POST", body: datos })
    .then(() => { showToast("Tarjeta eliminada.", "info"); cargarCursos(); });
}

// ===================== HORARIOS =====================
function cargarOpcionesHorario(){
    fetch("horarios_api.php?accion=opciones")
    .then(r => r.json())
    .then(data => {
        const selDoc  = document.getElementById("horDocente");
        const selAct  = document.getElementById("horActividad");
        const selSede = document.getElementById("horSede");
        selDoc.innerHTML = '<option value="">Docente</option>' +
            data.docentes.map(d => `<option value="${d.id}">${escapeHtml(d.nombre)}</option>`).join("");
        selAct.innerHTML = '<option value="">Actividad</option>' +
            data.actividades.map(a => `<option value="${a.id}">${escapeHtml(a.nombre)}</option>`).join("");
        selSede.innerHTML = '<option value="">Sede</option>' +
            data.sedes.map(s => `<option value="${s.id}">${escapeHtml(s.nombre)}</option>`).join("");
    });
}

function formatHora(h){ return h ? h.slice(0,5) : ""; }

function formatFecha(f, dia){
    if (!f) return "";
    const [anio, mes, d] = f.split("-");
    return `${d}/${mes}/${anio} (${dia})`;
}

function cargarHorarios(){
    fetch("horarios_api.php?accion=listar")
    .then(r => r.json())
    .then(data => {
        const tbody = document.querySelector("#tablaHorarios tbody");
        if(!Array.isArray(data) || !data.length){
            tbody.innerHTML = "<tr><td colspan='8'>No hay horarios creados.</td></tr>";
            return;
        }
        tbody.innerHTML = data.map(h => `
            <tr>
                <td>${escapeHtml(h.sede_nombre)}</td>
                <td>${formatFecha(h.fecha, h.dia_semana)}</td>
                <td>${formatHora(h.hora_inicio)} - ${formatHora(h.hora_fin)}</td>
                <td>${escapeHtml(h.docente_nombre)}</td>
                <td>${escapeHtml(h.actividad_nombre)}</td>
                <td>${h.ocupados} / ${h.cupo_maximo}</td>
                <td><span class="badge badge-${h.estado}">${h.estado}</span></td>
                <td>
                    <button class="btn-mini" onclick="toggleEstadoHorario(${h.id}, '${h.estado}')">
                        ${h.estado === 'activo' ? 'Desactivar' : 'Activar'}
                    </button>
                    <button class="btn-mini btn-danger" onclick="eliminarHorario(${h.id})">Eliminar</button>
                </td>
            </tr>
        `).join("");
    });
}

// La fecha mínima seleccionable en el formulario de horarios es hoy
// (no se pueden crear clases en fechas que ya pasaron).
const horFechaInput = document.getElementById("horFecha");
if (horFechaInput) {
    horFechaInput.min = new Date().toISOString().slice(0, 10);
}

document.getElementById("formHorario").addEventListener("submit", e => {
    e.preventDefault();
    const datos = new FormData();
    datos.append("accion", "crear");
    datos.append("fecha", document.getElementById("horFecha").value);
    datos.append("hora_inicio", document.getElementById("horInicio").value);
    datos.append("hora_fin", document.getElementById("horFin").value);
    datos.append("docente_id", document.getElementById("horDocente").value);
    datos.append("actividad_id", document.getElementById("horActividad").value);
    datos.append("sede_id", document.getElementById("horSede").value);
    datos.append("cupo_maximo", document.getElementById("horCupo").value);

    fetch("horarios_api.php", { method: "POST", body: datos })
    .then(r => r.json())
    .then(res => {
        if(res.exitoso){
            mostrarMsg("horarioMsg", "Horario creado correctamente.", true);
            e.target.reset();
            document.getElementById("horCupo").value = 8;
            cargarHorarios();
        } else {
            mostrarMsg("horarioMsg", res.error || "Error al guardar.", false);
        }
    });
});

function toggleEstadoHorario(id, estadoActual){
    const nuevo = estadoActual === 'activo' ? 'inactivo' : 'activo';
    const datos = new FormData();
    datos.append("accion", "cambiar_estado");
    datos.append("id", id);
    datos.append("estado", nuevo);
    fetch("horarios_api.php", { method: "POST", body: datos }).then(() => cargarHorarios());
}

function eliminarHorario(id){
    if(!confirm("¿Eliminar este horario? Si tiene reservas o solicitudes asociadas podría fallar.")) return;
    const datos = new FormData();
    datos.append("accion", "eliminar");
    datos.append("id", id);
    fetch("horarios_api.php", { method: "POST", body: datos }).then(() => cargarHorarios());
}

// ===================== SOLICITUDES — notificaciones y aprobación =====================
let filtroActual = 'pendiente';

// Badge de notificaciones en la pestaña
function actualizarBadge() {
    fetch("notificaciones_api.php?accion=contar_pendientes")
    .then(r => r.json())
    .then(data => {
        const badge = document.getElementById("badgePendientes");
        if (!badge) return;
        if (data.pendientes > 0) {
            badge.textContent = data.pendientes;
            badge.style.display = "inline-flex";
        } else {
            badge.style.display = "none";
        }
    });
}

// Filtros de solicitudes
document.querySelectorAll(".filtro-btn").forEach(btn => {
    btn.addEventListener("click", () => {
        document.querySelectorAll(".filtro-btn").forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        filtroActual = btn.dataset.filtro;
        cargarSolicitudes();
    });
});

function cuposBadge(libres, maximo) {
    if (libres <= 0) return `<span class="cupo-badge cupo-agotado">Sin cupo</span>`;
    if (libres <= 2) return `<span class="cupo-badge cupo-ultimos">${libres}/${maximo} ⚠️</span>`;
    return `<span class="cupo-badge cupo-ok">${libres}/${maximo}</span>`;
}

function metodoPagoBadge(metodo, monto) {
    if (!metodo) return '<em style="color:#94a3b8">—</em>';
    const icon = metodo === 'transferencia' ? '🏦' : '🏢';
    return `${icon} $${parseFloat(monto || 0).toFixed(2)}`;
}

function cargarSolicitudes() {
    fetch("solicitudes_api.php?accion=listar&filtro=" + filtroActual)
    .then(r => r.json())
    .then(data => {
        const tbody = document.querySelector("#tablaSolicitudes tbody");
        if (!Array.isArray(data) || !data.length) {
            tbody.innerHTML = "<tr><td colspan='10' style='text-align:center;color:#94a3b8;padding:2rem;'>No hay solicitudes en este estado.</td></tr>";
            return;
        }
        tbody.innerHTML = data.map(s => {
            const libres = Math.max(0, (parseInt(s.cupo_maximo) || 0) - (parseInt(s.cupos_ocupados) || 0));
            const esPendiente = s.estado === 'pendiente';

            return `
            <tr class="${esPendiente ? 'fila-pendiente' : ''}">
                <td>${escapeHtml(s.fecha_solicitud ? s.fecha_solicitud.slice(0,16) : '—')}</td>
                <td><strong>${escapeHtml(s.nombre_alumno)} ${escapeHtml(s.apellido_alumno)}</strong></td>
                <td>${escapeHtml(s.edad)} ${s.actividad_slug === 'estimulacion' ? 'meses' : 'años'}</td>
                <td>${escapeHtml(s.nombre_representante || '')} ${escapeHtml(s.apellido_representante || '')}<br>
                    <small>${escapeHtml(s.celular)}</small><br>
                    <small style="color:#64748b">${escapeHtml(s.correo)}</small></td>
                <td>${escapeHtml(s.actividad_nombre)}</td>
                <td>${escapeHtml(s.sede_nombre)}<br>
                    <small>${escapeHtml(s.fecha ? s.fecha : '')} ${formatHora(s.hora_inicio)}-${formatHora(s.hora_fin)}</small><br>
                    <small style="color:#64748b">Prof: ${escapeHtml(s.docente_nombre || '')}</small></td>
                <td>${cuposBadge(libres, s.cupo_maximo)}</td>
                <td>${metodoPagoBadge(s.metodo_pago, s.monto_pagado)}</td>
                <td>
                    <span class="badge badge-${s.estado === 'aprobado' ? 'activo' : s.estado === 'rechazado' ? 'inactivo' : 'pendiente-st'}">
                        ${s.estado}
                    </span>
                    ${s.aprobado_por ? `<br><small style="color:#64748b">${escapeHtml(s.aprobado_por)}</small>` : ''}
                </td>
                <td>
                    ${esPendiente ? `
                        <button class="btn-aprobar" onclick="aprobarSolicitud(${s.id})">✅ Aceptar</button>
                        <button class="btn-rechazar" onclick="rechazarSolicitud(${s.id})">❌ Rechazar</button>
                    ` : ''}
                    ${!esPendiente ? `<span style="font-size:0.8rem;color:#94a3b8">Procesada</span>` : ''}
                </td>
            </tr>`;
        }).join("");
    });
}

async function aprobarSolicitud(id) {
    const ok = await showConfirm("¿Confirmas que hay cupo y quieres aprobar esta solicitud?", { icono: "✅" });
    if (!ok) return;
    const datos = new FormData();
    datos.append("accion", "aprobar");
    datos.append("id", id);
    fetch("notificaciones_api.php", { method: "POST", body: datos })
    .then(r => r.json())
    .then(res => {
        if (res.exitoso) {
            showToast(`Solicitud aprobada. Cupos restantes en ese horario: ${res.cupos_restantes}`, "exito");
            cargarSolicitudes();
            refrescarTrasAccionSolicitud();
        } else {
            showToast(res.error || "No se pudo aprobar.", "error");
        }
    });
}

async function rechazarSolicitud(id) {
    const ok = await showConfirm("¿Confirmas que quieres rechazar esta solicitud?", { icono: "❌", tipo: "peligro" });
    if (!ok) return;
    const datos = new FormData();
    datos.append("accion", "rechazar");
    datos.append("id", id);
    fetch("notificaciones_api.php", { method: "POST", body: datos })
    .then(r => r.json())
    .then(res => {
        if (res.exitoso) {
            showToast("Solicitud rechazada.", "info");
            cargarSolicitudes();
            refrescarTrasAccionSolicitud();
        } else {
            showToast(res.error || "No se pudo rechazar.", "error");
        }
    });
}

// Actualizar badge cada 30 segundos automáticamente
actualizarBadge();
setInterval(actualizarBadge, 30000);

// ===================== PANEL CARRITO DE NOTIFICACIONES (navbar) =====================
const btnNotifCarrito = document.getElementById("btnNotifCarrito");
const notifPanel      = document.getElementById("notifPanel");
const notifPanelBody  = document.getElementById("notifPanelBody");
const badgeCarrito    = document.getElementById("badgeCarrito");
const cerrarNotifPanel = document.getElementById("cerrarNotifPanel");

function cargarNotifCarrito() {
    fetch("notificaciones_api.php?accion=pendientes_agrupados")
    .then(r => r.json())
    .then(data => {
        // Badge con el total
        if (data.total > 0) {
            badgeCarrito.textContent = data.total;
            badgeCarrito.style.display = "inline-flex";
        } else {
            badgeCarrito.style.display = "none";
        }

        if (!data.sedes || !data.sedes.length) {
            notifPanelBody.innerHTML = `<p class="notif-vacio">No hay solicitudes pendientes 🎉</p>`;
            return;
        }

        notifPanelBody.innerHTML = data.sedes.map(bloqueSede => `
            <div class="notif-sede">
                <div class="notif-sede-titulo">🏢 ${escapeHtml(bloqueSede.sede)}</div>
                ${bloqueSede.servicios.map(bloqueServ => `
                    <div class="notif-servicio">
                        <div class="notif-servicio-titulo">${escapeHtml(bloqueServ.servicio)} <span class="notif-count">${bloqueServ.solicitudes.length}</span></div>
                        ${bloqueServ.solicitudes.map(s => `
                            <div class="notif-item ${s.sin_cupo ? 'notif-item-sin-cupo' : ''}">
                                <div class="notif-item-info">
                                    <strong>${escapeHtml(s.alumno)}</strong>
                                    <small>${escapeHtml(s.fecha || '')} · ${escapeHtml(s.hora || '')}</small>
                                    <small class="${s.sin_cupo ? 'notif-cupo-agotado' : 'notif-cupo-ok'}">
                                        ${s.sin_cupo ? 'Sin cupo disponible' : s.libres + ' cupo(s) libres'}
                                    </small>
                                </div>
                                <div class="notif-item-acciones">
                                    <button class="btn-mini-aprobar" ${s.sin_cupo ? 'disabled title="Sin cupo disponible"' : ''} onclick="aprobarDesdeCarrito(${s.id})">✅</button>
                                    <button class="btn-mini-rechazar" onclick="rechazarDesdeCarrito(${s.id})">❌</button>
                                </div>
                            </div>
                        `).join("")}
                    </div>
                `).join("")}
            </div>
        `).join("");
    });
}

function aprobarDesdeCarrito(id) {
    const datos = new FormData();
    datos.append("accion", "aprobar");
    datos.append("id", id);
    fetch("notificaciones_api.php", { method: "POST", body: datos })
    .then(r => r.json())
    .then(res => {
        if (res.exitoso) {
            showToast(`Solicitud aprobada. Cupos restantes: ${res.cupos_restantes}`, "exito");
            cargarNotifCarrito();
            refrescarTrasAccionSolicitud();
        } else {
            showToast(res.error || "No se pudo aprobar.", "error");
        }
    });
}

async function rechazarDesdeCarrito(id) {
    const ok = await showConfirm("¿Rechazar esta solicitud?", { icono: "❌", tipo: "peligro" });
    if (!ok) return;
    const datos = new FormData();
    datos.append("accion", "rechazar");
    datos.append("id", id);
    fetch("notificaciones_api.php", { method: "POST", body: datos })
    .then(r => r.json())
    .then(res => {
        if (res.exitoso) {
            showToast("Solicitud rechazada.", "info");
            cargarNotifCarrito();
            refrescarTrasAccionSolicitud();
        } else {
            showToast(res.error || "No se pudo rechazar.", "error");
        }
    });
}

btnNotifCarrito.addEventListener("click", (e) => {
    e.stopPropagation();
    const abierto = notifPanel.classList.toggle("abierto");
    if (abierto) cargarNotifCarrito();
});
cerrarNotifPanel.addEventListener("click", () => notifPanel.classList.remove("abierto"));
document.addEventListener("click", (e) => {
    if (!notifPanel.contains(e.target) && e.target !== btnNotifCarrito) {
        notifPanel.classList.remove("abierto");
    }
});

// Cargar conteo del carrito al inicio y refrescar cada 30s (igual que el badge de la pestaña)
cargarNotifCarrito();
setInterval(cargarNotifCarrito, 30000);

// ===================== CONTACTOS =====================
function cargarContactos(){
    fetch("contactos_api.php?accion=listar")
    .then(r => r.json())
    .then(data => {
        const tbody = document.querySelector("#tablaContactos tbody");
        const badge = document.getElementById("badgeContactos");

        if(!Array.isArray(data) || !data.length){
            tbody.innerHTML = "<tr><td colspan='6'>Todavía no han llegado mensajes.</td></tr>";
            badge.style.display = "none";
            return;
        }

        const nuevos = data.filter(c => c.estado === 'nuevo').length;
        if (nuevos > 0) { badge.textContent = nuevos; badge.style.display = "inline-flex"; }
        else { badge.style.display = "none"; }

        tbody.innerHTML = data.map(c => `
            <tr>
                <td>${escapeHtml(c.fecha)}</td>
                <td>${escapeHtml(c.nombre)}</td>
                <td>${escapeHtml(c.correo)}</td>
                <td style="max-width:280px;white-space:normal;">${escapeHtml(c.mensaje)}</td>
                <td><span class="badge badge-${c.estado === 'nuevo' ? 'pendiente' : 'aprobado'}">${c.estado}</span></td>
                <td>
                    ${c.estado === 'nuevo' ? `<button class="btn-mini" onclick="marcarContactado(${c.id})">Marcar contactado</button>` : ''}
                    <button class="btn-mini btn-danger" onclick="eliminarContacto(${c.id})">Eliminar</button>
                </td>
            </tr>
        `).join("");
    });
}

function marcarContactado(id){
    const datos = new FormData();
    datos.append("accion", "marcar_contactado");
    datos.append("id", id);
    fetch("contactos_api.php", { method: "POST", body: datos }).then(() => cargarContactos());
}

async function eliminarContacto(id){
    const ok = await showConfirm("¿Eliminar este mensaje de contacto?", { icono: "🗑️", tipo: "peligro" });
    if (!ok) return;
    const datos = new FormData();
    datos.append("accion", "eliminar");
    datos.append("id", id);
    fetch("contactos_api.php", { method: "POST", body: datos })
    .then(() => { showToast("Mensaje eliminado.", "info"); cargarContactos(); });
}

// ===================== LOG DE ACCESOS =====================
function cargarLog(){
    fetch("log_accesos.php")
    .then(r => r.json())
    .then(data => {
        const tbody = document.querySelector("#tablaLog tbody");
        if(!Array.isArray(data) || !data.length){
            tbody.innerHTML = "<tr><td colspan='5'>Sin registros aún.</td></tr>";
            return;
        }
        tbody.innerHTML = data.map((row, i) => `
            <tr class="${row.estado === 'exitoso' ? 'log-ok' : 'log-fail'}">
                <td>${i + 1}</td>
                <td>${escapeHtml(row.usuario)}</td>
                <td><span class="badge badge-${row.estado}">${row.estado}</span></td>
                <td>${escapeHtml(row.ip)}</td>
                <td>${escapeHtml(row.fecha)}</td>
            </tr>
        `).join("");
    });
}

// ===================== INICIO =====================
cargarDocentes();
cargarActividades();
cargarSedes();
cargarCursos();
cargarOpcionesHorario();
cargarHorarios();
cargarSolicitudes();
cargarContactos();
cargarLog();
setInterval(cargarContactos, 30000);
