<?php
// Helper de sesión. Incluir SIEMPRE antes de cualquier salida HTML.
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

/**
 * Exige que haya una sesión activa. Si no, redirige a login.
 */
function exigirSesion() {
    if (!isset($_SESSION['usuario_id'])) {
        header("Location: login.html");
        exit;
    }
}

/**
 * Exige que la sesión activa sea de un administrador.
 * Si no, redirige a la página de reservas (zona de usuario normal).
 */
function exigirAdmin() {
    exigirSesion();
    if ($_SESSION['rol'] !== 'admin') {
        header("Location: reservas.php");
        exit;
    }
}
?>
