<?php
include("sesion.php");
include("conexion.php");
header("Content-Type: application/json");

$accion = $_POST['accion'] ?? $_GET['accion'] ?? 'listar';

// "listar" puede usarse en formularios públicos (sin sesión) para llenar el combo de sucursales
if ($accion === 'listar') {
    $res = mysqli_query($conn, "SELECT * FROM sedes WHERE estado = 'activo' ORDER BY nombre");
    $out = [];
    while ($f = mysqli_fetch_assoc($res)) { $out[] = $f; }
    echo json_encode($out);
    exit;
}

// El resto de acciones son solo para el administrador
exigirSesion();
if ($_SESSION['rol'] !== 'admin') {
    http_response_code(403);
    echo json_encode(["error" => "Solo el administrador puede gestionar sedes."]);
    exit;
}

switch ($accion) {

    case 'listar_admin':
        $res = mysqli_query($conn, "SELECT * FROM sedes ORDER BY nombre");
        $out = [];
        while ($f = mysqli_fetch_assoc($res)) { $out[] = $f; }
        echo json_encode($out);
        break;

    case 'crear':
        $nombre    = trim($_POST['nombre'] ?? '');
        $direccion = trim($_POST['direccion'] ?? '');
        if ($nombre === '') { echo json_encode(["error" => "El nombre de la sede es obligatorio."]); exit; }

        $stmt = mysqli_prepare($conn, "INSERT INTO sedes (nombre, direccion) VALUES (?, ?)");
        mysqli_stmt_bind_param($stmt, "ss", $nombre, $direccion);
        if (mysqli_stmt_execute($stmt)) {
            echo json_encode(["exitoso" => true]);
        } else {
            echo json_encode(["error" => "Ya existe una sede con ese nombre."]);
        }
        break;

    case 'cambiar_estado':
        $id     = (int)($_POST['id'] ?? 0);
        $estado = $_POST['estado'] === 'activo' ? 'activo' : 'inactivo';
        $stmt = mysqli_prepare($conn, "UPDATE sedes SET estado = ? WHERE id = ?");
        mysqli_stmt_bind_param($stmt, "si", $estado, $id);
        mysqli_stmt_execute($stmt);
        echo json_encode(["exitoso" => true]);
        break;

    case 'eliminar':
        $id = (int)($_POST['id'] ?? 0);
        $check = mysqli_prepare($conn, "SELECT COUNT(*) AS n FROM horarios WHERE sede_id = ?");
        mysqli_stmt_bind_param($check, "i", $id);
        mysqli_stmt_execute($check);
        $n = mysqli_fetch_assoc(mysqli_stmt_get_result($check))['n'];

        if ($n > 0) {
            $stmt = mysqli_prepare($conn, "UPDATE sedes SET estado = 'inactivo' WHERE id = ?");
            mysqli_stmt_bind_param($stmt, "i", $id);
            mysqli_stmt_execute($stmt);
            echo json_encode(["exitoso" => true, "info" => "Tiene horarios asignados, se desactivó en lugar de eliminarse."]);
        } else {
            $stmt = mysqli_prepare($conn, "DELETE FROM sedes WHERE id = ?");
            mysqli_stmt_bind_param($stmt, "i", $id);
            mysqli_stmt_execute($stmt);
            echo json_encode(["exitoso" => true]);
        }
        break;

    default:
        echo json_encode(["error" => "Acción no válida."]);
}
?>
