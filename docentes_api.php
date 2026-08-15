<?php
include("sesion.php");
include("conexion.php");
header("Content-Type: application/json");

exigirSesion();
if ($_SESSION['rol'] !== 'admin') {
    http_response_code(403);
    echo json_encode(["error" => "Solo el administrador puede gestionar docentes."]);
    exit;
}

$accion = $_POST['accion'] ?? $_GET['accion'] ?? 'listar';

switch ($accion) {

    case 'listar':
        $res = mysqli_query($conn, "SELECT * FROM docentes ORDER BY nombre");
        $out = [];
        while ($f = mysqli_fetch_assoc($res)) { $out[] = $f; }
        echo json_encode($out);
        break;

    case 'crear':
        $nombre       = trim($_POST['nombre'] ?? '');
        $especialidad = trim($_POST['especialidad'] ?? '');
        if ($nombre === '') { echo json_encode(["error" => "El nombre es obligatorio."]); exit; }

        $stmt = mysqli_prepare($conn, "INSERT INTO docentes (nombre, especialidad) VALUES (?, ?)");
        mysqli_stmt_bind_param($stmt, "ss", $nombre, $especialidad);
        mysqli_stmt_execute($stmt);
        echo json_encode(["exitoso" => true]);
        break;

    case 'cambiar_estado':
        $id     = (int)($_POST['id'] ?? 0);
        $estado = $_POST['estado'] === 'activo' ? 'activo' : 'inactivo';
        $stmt = mysqli_prepare($conn, "UPDATE docentes SET estado = ? WHERE id = ?");
        mysqli_stmt_bind_param($stmt, "si", $estado, $id);
        mysqli_stmt_execute($stmt);
        echo json_encode(["exitoso" => true]);
        break;

    case 'eliminar':
        $id = (int)($_POST['id'] ?? 0);
        // Si tiene horarios asociados, mejor desactivarlo que romper la integridad referencial
        $check = mysqli_prepare($conn, "SELECT COUNT(*) AS n FROM horarios WHERE docente_id = ?");
        mysqli_stmt_bind_param($check, "i", $id);
        mysqli_stmt_execute($check);
        $n = mysqli_fetch_assoc(mysqli_stmt_get_result($check))['n'];

        if ($n > 0) {
            $stmt = mysqli_prepare($conn, "UPDATE docentes SET estado = 'inactivo' WHERE id = ?");
            mysqli_stmt_bind_param($stmt, "i", $id);
            mysqli_stmt_execute($stmt);
            echo json_encode(["exitoso" => true, "info" => "Tiene horarios asignados, se desactivó en lugar de eliminarse."]);
        } else {
            $stmt = mysqli_prepare($conn, "DELETE FROM docentes WHERE id = ?");
            mysqli_stmt_bind_param($stmt, "i", $id);
            mysqli_stmt_execute($stmt);
            echo json_encode(["exitoso" => true]);
        }
        break;

    default:
        echo json_encode(["error" => "Acción no válida."]);
}
?>
