<?php
include("sesion.php");
include("conexion.php");
include("generador_horarios.php");
header("Content-Type: application/json");

$accion = $_POST['accion'] ?? $_GET['accion'] ?? 'listar_disponibles';

// ------------------------------------------------------------
// Acciones PÚBLICAS (no requieren sesión): las usan tanto las
// páginas de servicio (con filtro servicio+sucursal) como la
// página de reservas de un cliente ya logueado (sin filtro).
// ------------------------------------------------------------
if ($accion === 'listar_disponibles') {
    $servicio = trim($_GET['servicio'] ?? $_POST['servicio'] ?? '');
    $sucursal = trim($_GET['sucursal'] ?? $_POST['sucursal'] ?? '');
    // Fecha exacta elegida en el calendario (formato YYYY-MM-DD).
    // Es opcional: si no viene, se devuelven todas las fechas futuras
    // disponibles (útil para construir el calendario en el front).
    $fecha    = trim($_GET['fecha'] ?? $_POST['fecha'] ?? '');

    // Antes de listar, nos aseguramos de que ya existan horarios
    // generados hacia adelante según la plantilla semanal del
    // servicio, para que el cliente pueda elegir mañana o cualquier
    // día futuro sin límite (sin que el admin tenga que crearlos).
    asegurarHorariosDisponibles($conn, $servicio, $sucursal);

    $sql = "SELECT h.id, h.fecha, h.dia_semana, h.hora_inicio, h.hora_fin, h.cupo_maximo,
                   d.nombre AS docente_nombre,
                   a.nombre AS actividad_nombre, a.slug AS actividad_slug, a.descripcion AS actividad_descripcion,
                   s.id AS sede_id, s.nombre AS sede_nombre,
                   (SELECT COUNT(*) FROM reservas r WHERE r.horario_id = h.id AND r.estado = 'confirmada') +
                   (SELECT COUNT(*) FROM solicitudes_evaluativa se WHERE se.horario_id = h.id AND se.estado = 'aprobado') AS ocupados
            FROM horarios h
            JOIN docentes d    ON d.id = h.docente_id
            JOIN actividades a ON a.id = h.actividad_id
            JOIN sedes s       ON s.id = h.sede_id
            WHERE h.estado = 'activo' AND d.estado = 'activo' AND a.estado = 'activo' AND s.estado = 'activo'
              AND h.fecha >= CURDATE()";

    $tipos = "";
    $valores = [];

    if ($servicio !== '') { $sql .= " AND a.slug = ?";   $tipos .= "s"; $valores[] = $servicio; }
    if ($sucursal !== '') { $sql .= " AND s.nombre = ?"; $tipos .= "s"; $valores[] = $sucursal; }
    if ($fecha !== '')    { $sql .= " AND h.fecha = ?";  $tipos .= "s"; $valores[] = $fecha; }

    $sql .= " ORDER BY h.fecha, h.hora_inicio";

    $stmt = mysqli_prepare($conn, $sql);
    if ($tipos !== "") { mysqli_stmt_bind_param($stmt, $tipos, ...$valores); }
    mysqli_stmt_execute($stmt);
    $res = mysqli_stmt_get_result($stmt);
    $out = [];
    while ($f = mysqli_fetch_assoc($res)) { $out[] = $f; }
    echo json_encode($out);
    exit;
}

// Combos para los formularios públicos de clase evaluativa (sedes y actividades activas)
if ($accion === 'opciones_publicas') {
    $sedes = [];
    $res = mysqli_query($conn, "SELECT id, nombre FROM sedes WHERE estado = 'activo' ORDER BY nombre");
    while ($f = mysqli_fetch_assoc($res)) { $sedes[] = $f; }
    echo json_encode(["sedes" => $sedes]);
    exit;
}

// ------------------------------------------------------------
// A partir de aquí, todas las acciones son SOLO ADMIN
// ------------------------------------------------------------
exigirSesion();
if ($_SESSION['rol'] !== 'admin') {
    http_response_code(403);
    echo json_encode(["error" => "No autorizado."]);
    exit;
}

switch ($accion) {

    // Usado por el panel de administrador: TODOS los horarios con cupo ocupado/total
    case 'listar':
        $sql = "SELECT h.id, h.fecha, h.dia_semana, h.hora_inicio, h.hora_fin, h.cupo_maximo, h.estado,
                       d.id AS docente_id, d.nombre AS docente_nombre,
                       a.id AS actividad_id, a.nombre AS actividad_nombre,
                       s.id AS sede_id, s.nombre AS sede_nombre,
                       (SELECT COUNT(*) FROM reservas r WHERE r.horario_id = h.id AND r.estado = 'confirmada') +
                       (SELECT COUNT(*) FROM solicitudes_evaluativa se WHERE se.horario_id = h.id AND se.estado = 'aprobado') AS ocupados
                FROM horarios h
                JOIN docentes d    ON d.id = h.docente_id
                JOIN actividades a ON a.id = h.actividad_id
                JOIN sedes s       ON s.id = h.sede_id
                ORDER BY h.fecha, h.hora_inicio";
        $res = mysqli_query($conn, $sql);
        $out = [];
        while ($f = mysqli_fetch_assoc($res)) { $out[] = $f; }
        echo json_encode($out);
        break;

    // Combos para el formulario de creación de horarios (admin)
    case 'opciones':
        $docentes = [];
        $res = mysqli_query($conn, "SELECT id, nombre FROM docentes WHERE estado = 'activo' ORDER BY nombre");
        while ($f = mysqli_fetch_assoc($res)) { $docentes[] = $f; }

        $actividades = [];
        $res2 = mysqli_query($conn, "SELECT id, nombre FROM actividades WHERE estado = 'activo' ORDER BY nombre");
        while ($f = mysqli_fetch_assoc($res2)) { $actividades[] = $f; }

        $sedes = [];
        $res3 = mysqli_query($conn, "SELECT id, nombre FROM sedes WHERE estado = 'activo' ORDER BY nombre");
        while ($f = mysqli_fetch_assoc($res3)) { $sedes[] = $f; }

        echo json_encode(["docentes" => $docentes, "actividades" => $actividades, "sedes" => $sedes]);
        break;

    case 'crear':
        $fecha        = $_POST['fecha'] ?? '';
        $hora_inicio  = $_POST['hora_inicio'] ?? '';
        $hora_fin     = $_POST['hora_fin'] ?? '';
        $docente_id   = (int)($_POST['docente_id'] ?? 0);
        $actividad_id = (int)($_POST['actividad_id'] ?? 0);
        $sede_id      = (int)($_POST['sede_id'] ?? 0);
        $cupo_maximo  = (int)($_POST['cupo_maximo'] ?? 8);

        // La fecha debe ser una fecha real (no se escribe el día de la
        // semana a mano: se calcula aquí mismo a partir de la fecha,
        // para que nunca queden desincronizados).
        $fechaObj = DateTime::createFromFormat('Y-m-d', $fecha);
        if (!$fechaObj || $fechaObj->format('Y-m-d') !== $fecha) {
            echo json_encode(["error" => "Elige una fecha válida en el calendario."]);
            exit;
        }
        if ($fecha < date('Y-m-d')) {
            echo json_encode(["error" => "No puedes crear un horario en una fecha que ya pasó."]);
            exit;
        }

        $diasValidos = ['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'];
        $dia = $diasValidos[(int)$fechaObj->format('N') - 1];

        if (!$hora_inicio || !$hora_fin || !$docente_id || !$actividad_id || !$sede_id || $cupo_maximo < 1) {
            echo json_encode(["error" => "Completa todos los campos correctamente, incluida la sede."]);
            exit;
        }
        if ($hora_fin <= $hora_inicio) {
            echo json_encode(["error" => "La hora de fin debe ser posterior a la hora de inicio."]);
            exit;
        }

        // Evitar que el mismo docente quede con horarios que se traslapan
        // EL MISMO DÍA (misma fecha exacta), EN LA MISMA SEDE
        $choque = mysqli_prepare($conn, "SELECT COUNT(*) AS n FROM horarios
            WHERE docente_id = ? AND sede_id = ? AND fecha = ? AND estado = 'activo'
            AND NOT (hora_fin <= ? OR hora_inicio >= ?)");
        mysqli_stmt_bind_param($choque, "iisss", $docente_id, $sede_id, $fecha, $hora_inicio, $hora_fin);
        mysqli_stmt_execute($choque);
        $n = mysqli_fetch_assoc(mysqli_stmt_get_result($choque))['n'];
        if ($n > 0) {
            echo json_encode(["error" => "El docente ya tiene otra clase que se cruza en ese horario."]);
            exit;
        }

        $stmt = mysqli_prepare($conn, "INSERT INTO horarios (fecha, dia_semana, hora_inicio, hora_fin, docente_id, actividad_id, sede_id, cupo_maximo) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
        mysqli_stmt_bind_param($stmt, "ssssiiii", $fecha, $dia, $hora_inicio, $hora_fin, $docente_id, $actividad_id, $sede_id, $cupo_maximo);
        mysqli_stmt_execute($stmt);
        echo json_encode(["exitoso" => true]);
        break;

    case 'cambiar_estado':
        $id     = (int)($_POST['id'] ?? 0);
        $estado = $_POST['estado'] === 'activo' ? 'activo' : 'inactivo';
        $stmt = mysqli_prepare($conn, "UPDATE horarios SET estado = ? WHERE id = ?");
        mysqli_stmt_bind_param($stmt, "si", $estado, $id);
        mysqli_stmt_execute($stmt);
        echo json_encode(["exitoso" => true]);
        break;

    case 'eliminar':
        $id = (int)($_POST['id'] ?? 0);
        $stmt = mysqli_prepare($conn, "DELETE FROM horarios WHERE id = ?");
        mysqli_stmt_bind_param($stmt, "i", $id);
        mysqli_stmt_execute($stmt);
        echo json_encode(["exitoso" => true]);
        break;

    default:
        echo json_encode(["error" => "Acción no válida."]);
}
?>
