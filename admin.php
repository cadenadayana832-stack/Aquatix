<?php
include("sesion.php");
exigirAdmin();
?>
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Panel Administrador | Aquatix</title>
    <link rel="stylesheet" href="style.css">
    <script src="https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.0/chart.umd.min.js"></script>
</head>
<body>

    <nav class="navbar">
        <div class="nav-logo">Aquatix <span class="nav-tag">Admin</span></div>
        <button class="nav-toggle" id="navToggle" aria-label="Abrir menú">
            <span class="bar"></span>
            <span class="bar"></span>
            <span class="bar"></span>
        </button>
        <ul class="nav-menu" id="navMenu">
            <li class="nav-saludo">Hola, <?php echo htmlspecialchars($_SESSION['nombre']); ?></li>
            <li class="nav-notif-item">
                <button id="btnNotifCarrito" class="nav-notif-btn" aria-label="Notificaciones de solicitudes" type="button">
                    🛒
                    <span class="badge-notif" id="badgeCarrito" style="display:none">0</span>
                </button>
                <div class="notif-panel" id="notifPanel">
                    <div class="notif-panel-header">
                        <h4>Solicitudes pendientes</h4>
                        <button type="button" class="notif-panel-close" id="cerrarNotifPanel">✕</button>
                    </div>
                    <div class="notif-panel-body" id="notifPanelBody">
                        <p class="notif-vacio">Cargando...</p>
                    </div>
                </div>
            </li>
            <li><a href="index.html">Sitio Público</a></li>
            <li><a href="logout.php" class="nav-btn-login">Cerrar Sesión</a></li>
        </ul>
    </nav>

    <header class="hero-section admin-hero">
        <div class="hero-content">
            <h1>Panel de Administración</h1>
            <p>Gestiona docentes, actividades, horarios y revisa el acceso al sistema.</p>
        </div>
    </header>

    <section class="section-container">

        <div class="tabs" id="tabs">
            <button class="tab-btn active" data-tab="dashboard">Dashboard</button>
            <button class="tab-btn" data-tab="docentes">Docentes</button>
            <button class="tab-btn" data-tab="actividades">Actividades</button>
            <button class="tab-btn" data-tab="sedes">Sedes</button>
            <button class="tab-btn" data-tab="cursos">Cursos (Inicio)</button>
            <button class="tab-btn" data-tab="horarios">Horarios</button>
            <button class="tab-btn" data-tab="solicitudes">Solicitudes <span class="badge-notif" id="badgePendientes" style="display:none"></span></button>
            <button class="tab-btn" data-tab="contactos">Contactos <span class="badge-notif" id="badgeContactos" style="display:none"></span></button>
            <button class="tab-btn" data-tab="log">Log de Accesos</button>
        </div>

        <!-- ===================== DASHBOARD ===================== -->
        <div class="tab-panel active" id="panel-dashboard">

            <div class="kpi-grid">
                <div class="kpi-card kpi-blue">
                    <span class="kpi-icon">👥</span>
                    <div><span class="kpi-valor" id="kpiClientes">—</span><span class="kpi-label">Clientes registrados</span></div>
                </div>
                <div class="kpi-card kpi-green">
                    <span class="kpi-icon">📅</span>
                    <div><span class="kpi-valor" id="kpiReservas">—</span><span class="kpi-label">Reservas activas</span></div>
                </div>
                <div class="kpi-card kpi-orange">
                    <span class="kpi-icon">📋</span>
                    <div><span class="kpi-valor" id="kpiSolicitudes">—</span><span class="kpi-label">Solicitudes pendientes</span></div>
                </div>
                <div class="kpi-card kpi-teal">
                    <span class="kpi-icon">🏢</span>
                    <div><span class="kpi-valor" id="kpiSedes">—</span><span class="kpi-label">Sedes activas</span></div>
                </div>
                <div class="kpi-card kpi-purple">
                    <span class="kpi-icon">🏋️</span>
                    <div><span class="kpi-valor" id="kpiDocentes">—</span><span class="kpi-label">Docentes activos</span></div>
                </div>
                <div class="kpi-card kpi-pink">
                    <span class="kpi-icon">⏰</span>
                    <div><span class="kpi-valor" id="kpiHorarios">—</span><span class="kpi-label">Horarios activos</span></div>
                </div>
            </div>

            <div class="charts-grid">
                <div class="chart-card">
                    <h3>Reservas confirmadas por actividad</h3>
                    <canvas id="chartReservasActividad"></canvas>
                </div>
                <div class="chart-card">
                    <h3>Solicitudes por estado</h3>
                    <canvas id="chartSolicitudesEstado"></canvas>
                </div>
                <div class="chart-card">
                    <h3>Solicitudes por sede</h3>
                    <canvas id="chartSolicitudesSede"></canvas>
                </div>
                <div class="chart-card">
                    <h3>Accesos al sistema (últimos 7 días)</h3>
                    <canvas id="chartAccesos"></canvas>
                </div>
            </div>

            <div class="chart-card" style="margin-top:1.5rem;">
                <h3>Ocupación por sede</h3>
                <div class="table-wrapper">
                    <table class="data-table" id="tablaOcupacion">
                        <thead><tr><th>Sede</th><th>Cupo total</th><th>Ocupados</th><th>% Ocupación</th></tr></thead>
                        <tbody><tr><td colspan="4">Cargando...</td></tr></tbody>
                    </table>
                </div>
            </div>
        </div>

        <!-- ===================== DOCENTES ===================== -->
        <div class="tab-panel" id="panel-docentes">
            <form id="formDocente" class="inline-form">
                <input type="text" id="docNombre" placeholder="Nombre del docente" required>
                <input type="text" id="docEspecialidad" placeholder="Especialidad">
                <button type="submit" class="btn-submit btn-inline">+ Agregar Docente</button>
            </form>
            <p id="docenteMsg" class="form-msg"></p>
            <div class="table-wrapper">
                <table class="data-table" id="tablaDocentes">
                    <thead><tr><th>Nombre</th><th>Especialidad</th><th>Estado</th><th>Acciones</th></tr></thead>
                    <tbody><tr><td colspan="4">Cargando...</td></tr></tbody>
                </table>
            </div>
        </div>

        <!-- ===================== ACTIVIDADES ===================== -->
        <div class="tab-panel" id="panel-actividades">
            <form id="formActividad" class="inline-form inline-form-wrap" enctype="multipart/form-data">
                <input type="hidden" id="actId" value="">
                <input type="text" id="actNombre" placeholder="Nombre de la actividad" required style="min-width:220px">
                <input type="text" id="actSlug" placeholder="Identificador único (ej: formativa)" required pattern="[a-z0-9_-]+" title="Solo minúsculas, números, guiones">
                <input type="text" id="actDescripcion" placeholder="Descripción breve" style="min-width:220px">
                <input type="file" id="actImagen" accept="image/png,image/jpeg,image/webp">
                <button type="submit" class="btn-submit btn-inline" id="btnActividadSubmit">+ Agregar Actividad</button>
                <button type="button" class="btn-mini" id="btnActividadCancelar" style="display:none">Cancelar edición</button>
            </form>
            <p style="font-size:0.85rem;color:#64748b;margin-bottom:0.8rem;">El identificador (slug) conecta esta actividad con su página pública, ej: <code>servicio-formativa.html</code> usa el slug <code>formativa</code>. No se puede cambiar después de creada.</p>
            <p id="actividadMsg" class="form-msg"></p>

            <div class="cursos-admin-grid" id="actividadesAdminGrid">
                <p class="notif-vacio">Cargando...</p>
            </div>
        </div>

        <!-- ===================== SEDES ===================== -->
        <div class="tab-panel" id="panel-sedes">
            <form id="formSede" class="inline-form">
                <input type="text" id="sedeNombre" placeholder="Nombre de la sede (ej: San Rafael)" required>
                <input type="text" id="sedeDireccion" placeholder="Dirección (opcional)">
                <button type="submit" class="btn-submit btn-inline">+ Agregar Sede</button>
            </form>
            <p id="sedeMsg" class="form-msg"></p>
            <div class="table-wrapper">
                <table class="data-table" id="tablaSedes">
                    <thead><tr><th>Nombre</th><th>Dirección</th><th>Estado</th><th>Acciones</th></tr></thead>
                    <tbody><tr><td colspan="4">Cargando...</td></tr></tbody>
                </table>
            </div>
        </div>

        <!-- ===================== CURSOS (INICIO) ===================== -->
        <div class="tab-panel" id="panel-cursos">
            <p style="font-size:0.85rem;color:#64748b;margin-bottom:0.8rem;">
                Estas son las tarjetas que se muestran en la sección "Nuestros Cursos" de la página de inicio.
                Puedes agregar, editar, ocultar o quitar las que quieras.
            </p>

            <form id="formCurso" class="inline-form inline-form-wrap" enctype="multipart/form-data">
                <input type="hidden" id="cursoId" value="">
                <input type="text" id="cursoTitulo" placeholder="Título (ej: Natación Para Bebés)" required style="min-width:220px">
                <input type="text" id="cursoEnlace" placeholder="Enlace al hacer clic (ej: servicios.html)" style="min-width:220px">
                <input type="number" id="cursoOrden" placeholder="Orden" value="0" min="0" style="max-width:90px" title="Orden en el que aparece (menor número, más a la izquierda)">
                <textarea id="cursoDescripcion" placeholder="Descripción breve de la tarjeta" required rows="1" style="min-width:260px"></textarea>
                <input type="file" id="cursoImagen" accept="image/png,image/jpeg,image/webp">
                <button type="submit" class="btn-submit btn-inline" id="btnCursoSubmit">+ Agregar Tarjeta</button>
                <button type="button" class="btn-mini" id="btnCursoCancelar" style="display:none">Cancelar edición</button>
            </form>
            <p id="cursoMsg" class="form-msg"></p>

            <div class="cursos-admin-grid" id="cursosAdminGrid">
                <p class="notif-vacio">Cargando...</p>
            </div>
        </div>

        <!-- ===================== HORARIOS ===================== -->
        <div class="tab-panel" id="panel-horarios">
            <form id="formHorario" class="inline-form inline-form-wrap">
                <input type="date" id="horFecha" required title="Fecha de la clase">
                <input type="time" id="horInicio" required>
                <input type="time" id="horFin" required>
                <select id="horDocente" required><option value="">Docente</option></select>
                <select id="horActividad" required><option value="">Actividad</option></select>
                <select id="horSede" required><option value="">Sede</option></select>
                <input type="number" id="horCupo" min="1" value="8" style="max-width:90px" title="Cupo máximo" required>
                <button type="submit" class="btn-submit btn-inline">+ Crear Horario</button>
            </form>
            <p id="horarioMsg" class="form-msg"></p>
            <div class="table-wrapper">
                <table class="data-table" id="tablaHorarios">
                    <thead><tr><th>Sede</th><th>Fecha</th><th>Hora</th><th>Docente</th><th>Actividad</th><th>Cupo</th><th>Estado</th><th>Acciones</th></tr></thead>
                    <tbody><tr><td colspan="8">Cargando...</td></tr></tbody>
                </table>
            </div>
        </div>

        <!-- ===================== SOLICITUDES ===================== -->
        <div class="tab-panel" id="panel-solicitudes">

            <!-- Filtros de estado -->
            <div class="filtros-solicitudes">
                <button class="filtro-btn active" data-filtro="pendiente">⏳ Pendientes</button>
                <button class="filtro-btn" data-filtro="aprobado">✅ Aprobadas</button>
                <button class="filtro-btn" data-filtro="rechazado">❌ Rechazadas</button>
                <button class="filtro-btn" data-filtro="todos">📋 Todas</button>
            </div>

            <div class="table-wrapper">
                <table class="data-table" id="tablaSolicitudes">
                    <thead>
                        <tr>
                            <th>Fecha solicitud</th>
                            <th>Alumno</th>
                            <th>Edad</th>
                            <th>Representante / Contacto</th>
                            <th>Actividad</th>
                            <th>Sede · Fecha · Hora</th>
                            <th>Cupos</th>
                            <th>Método pago</th>
                            <th>Estado</th>
                            <th>Acciones</th>
                        </tr>
                    </thead>
                    <tbody><tr><td colspan="10">Cargando...</td></tr></tbody>
                </table>
            </div>
        </div>

        <!-- ===================== CONTACTOS ===================== -->
        <div class="tab-panel" id="panel-contactos">
            <p style="text-align:center;margin-bottom:1.5rem;color:#555;">Mensajes recibidos desde el formulario "Contacto y Horarios" de la página de inicio.</p>
            <div class="table-wrapper">
                <table class="data-table" id="tablaContactos">
                    <thead><tr><th>Fecha</th><th>Nombre</th><th>Correo</th><th>Mensaje</th><th>Estado</th><th>Acciones</th></tr></thead>
                    <tbody><tr><td colspan="6">Cargando...</td></tr></tbody>
                </table>
            </div>
        </div>

        <!-- ===================== LOG ===================== -->
        <div class="tab-panel" id="panel-log">
            <p style="text-align:center;margin-bottom:1.5rem;color:#555;">Historial de los últimos 20 ingresos al sistema.</p>
            <div class="table-wrapper">
                <table class="data-table" id="tablaLog">
                    <thead><tr><th>#</th><th>Usuario</th><th>Estado</th><th>IP</th><th>Fecha</th></tr></thead>
                    <tbody><tr><td colspan="5">Cargando...</td></tr></tbody>
                </table>
            </div>
        </div>

    </section>

    <footer>
        <p>&copy; 2026 Aquatix - Centro Acuático. Todos los derechos reservados. | Diseñado en Visual Studio</p>
    </footer>

    <!-- Modal de confirmación reutilizable (reemplaza confirm() del navegador) -->
    <div class="confirm-overlay" id="confirmOverlay">
        <div class="confirm-box">
            <div class="confirm-icon" id="confirmIcon">❓</div>
            <p class="confirm-msg" id="confirmMsg">¿Estás seguro?</p>
            <div class="confirm-acciones">
                <button type="button" class="confirm-btn confirm-btn-no" id="confirmNo">Cancelar</button>
                <button type="button" class="confirm-btn confirm-btn-si" id="confirmSi">Confirmar</button>
            </div>
        </div>
    </div>

    <!-- Contenedor de notificaciones tipo toast (reemplaza alert() del navegador) -->
    <div class="toast-container" id="toastContainer"></div>

    <script src="script.js"></script>
    <script src="dashboard.js"></script>
    <script src="admin.js"></script>
</body>
</html>
