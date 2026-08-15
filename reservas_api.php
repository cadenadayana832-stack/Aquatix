<?php
include("sesion.php");
include("conexion.php");
header("Content-Type: application/json");

exigirSesion();
$usuario_id = (int)$_SESSION['usuario_id'];
$accion = $_POST['accion'] ?? $_GET['accion'] ?? 'mis_reservas';

switch ($accion) {

    // Clases que el usuario logueado ya agendó, con su profesor y actividad
    case 'mis_reservas':
        $sql = "SELECT r.id AS reserva_id, r.estado AS estado_reserva, r.fecha_reserva,
                       h.fecha, h.dia_semana, h.hora_inicio, h.hora_fin,
                       d.nombre AS docente_nombre,
                       a.nombre AS actividad_nombre
                FROM reservas r
                JOIN horarios h    ON h.id = r.horario_id
                JOIN docentes d    ON d.id = h.docente_id
                JOIN actividades a ON a.id = h.actividad_id
                WHERE r.usuario_id = ?
                ORDER BY r.estado = 'confirmada' DESC, h.fecha, h.hora_inicio";
        $stmt = mysqli_prepare($conn, $sql);
        mysqli_stmt_bind_param($stmt, "i", $usuario_id);
        mysqli_stmt_execute($stmt);
        $res = mysqli_stmt_get_result($stmt);
        $out = [];
        while ($f = mysqli_fetch_assoc($res)) { $out[] = $f; }
        echo json_encode($out);
        break;

    case 'crear':
        $horario_id = (int)($_POST['horario_id'] ?? 0);
        if (!$horario_id) { echo json_encode(["error" => "Horario inválido."]); exit; }

        // Verificar que el horario exista, esté activo, tenga fecha futura y obtener su cupo
        $h = mysqli_prepare($conn, "SELECT cupo_maximo, estado, fecha FROM horarios WHERE id = ?");
        mysqli_stmt_bind_param($h, "i", $horario_id);
        mysqli_stmt_execute($h);
        $horario = mysqli_fetch_assoc(mysqli_stmt_get_result($h));

        if (!$horario || $horario['estado'] !== 'activo') {
            echo json_encode(["error" => "Ese horario ya no está disponible."]);
            exit;
        }
        if ($horario['fecha'] < date('Y-m-d')) {
            echo json_encode(["error" => "Ese horario ya pasó, elige una fecha próxima."]);
            exit;
        }

        // Contar cupos ocupados
        $c = mysqli_prepare($conn, "SELECT COUNT(*) AS n FROM reservas WHERE horario_id = ? AND estado = 'confirmada'");
        mysqli_stmt_bind_param($c, "i", $horario_id);
        mysqli_stmt_execute($c);
        $ocupados = mysqli_fetch_assoc(mysqli_stmt_get_result($c))['n'];

        if ($ocupados >= $horario['cupo_maximo']) {
            echo json_encode(["error" => "Ese horario ya alcanzó el aforo máximo permitido."]);
            exit;
        }

        // ¿Ya existe una fila (quizá cancelada) para este usuario + horario?
        $ex = mysqli_prepare($conn, "SELECT id, estado FROM reservas WHERE usuario_id = ? AND horario_id = ?");
        mysqli_stmt_bind_param($ex, "ii", $usuario_id, $horario_id);
        mysqli_stmt_execute($ex);
        $existente = mysqli_fetch_assoc(mysqli_stmt_get_result($ex));

        if ($existente) {
            if ($existente['estado'] === 'confirmada') {
                echo json_encode(["error" => "Ya tienes una reserva activa en ese horario."]);
                exit;
            }
            $up = mysqli_prepare($conn, "UPDATE reservas SET estado = 'confirmada', fecha_reserva = NOW() WHERE id = ?");
            mysqli_stmt_bind_param($up, "i", $existente['id']);
            mysqli_stmt_execute($up);
        } else {
            $ins = mysqli_prepare($conn, "INSERT INTO reservas (usuario_id, horario_id) VALUES (?, ?)");
            mysqli_stmt_bind_param($ins, "ii", $usuario_id, $horario_id);
            mysqli_stmt_execute($ins);
        }

        echo json_encode(["exitoso" => true, "mensaje" => "¡Clase agendada con éxito!"]);
        break;

    case 'cancelar':
        $reserva_id = (int)($_POST['reserva_id'] ?? 0);
        // Solo se puede cancelar una reserva propia
        $stmt = mysqli_prepare($conn, "UPDATE reservas SET estado = 'cancelada' WHERE id = ? AND usuario_id = ?");
        mysqli_stmt_bind_param($stmt, "ii", $reserva_id, $usuario_id);
        mysqli_stmt_execute($stmt);
        echo json_encode(["exitoso" => true]);
        break;

    default:
        echo json_encode(["error" => "Acción no válida."]);
}
?>
