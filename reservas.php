<?php
include("sesion.php");
exigirSesion();
?>
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Mis Reservas | Aquatix</title>
    <link rel="stylesheet" href="style.css">
</head>
<body>

    <nav class="navbar">
        <div class="nav-logo">Aquatix</div>
        <button class="nav-toggle" id="navToggle" aria-label="Abrir menú">
            <span class="bar"></span>
            <span class="bar"></span>
            <span class="bar"></span>
        </button>
        <ul class="nav-menu" id="navMenu">
            <li class="nav-saludo">Hola, <?php echo htmlspecialchars($_SESSION['nombre']); ?></li>
            <li><a href="index.html">Inicio</a></li>
            <?php if ($_SESSION['rol'] === 'admin') { ?>
                <li><a href="admin.php">Panel Admin</a></li>
            <?php } ?>
            <li><a href="logout.php" class="nav-btn-login">Cerrar Sesión</a></li>
        </ul>
    </nav>

    <header class="hero-section admin-hero">
        <div class="hero-content">
            <h1>Agenda tu Próxima Clase</h1>
            <p>Elige el horario, la actividad y el profesor que más te convenga.</p>
        </div>
    </header>

    <section class="section-container">
        <h2>Horarios Disponibles</h2>
        <div class="table-wrapper">
            <table class="data-table" id="tablaDisponibles">
                <thead><tr><th>Sede</th><th>Fecha</th><th>Hora</th><th>Actividad</th><th>Profesor</th><th>Cupo</th><th></th></tr></thead>
                <tbody><tr><td colspan="7">Cargando...</td></tr></tbody>
            </table>
        </div>
        <p id="reservaMsg" class="form-msg"></p>
    </section>

    <section class="section-container bg-alt">
        <h2>Mis Clases Agendadas</h2>
        <div class="table-wrapper">
            <table class="data-table" id="tablaMisReservas">
                <thead><tr><th>Fecha</th><th>Hora</th><th>Actividad</th><th>Profesor</th><th>Estado</th><th></th></tr></thead>
                <tbody><tr><td colspan="6">Cargando...</td></tr></tbody>
            </table>
        </div>
    </section>

    <footer>
        <p>&copy; 2026 Aquatix - Centro Acuático. Todos los derechos reservados. | Diseñado en Visual Studio</p>
    </footer>

    <script src="script.js"></script>
    <script src="reservas.js"></script>
</body>
</html>
