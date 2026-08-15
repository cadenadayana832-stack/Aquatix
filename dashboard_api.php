<?php
include("sesion.php");
include("conexion.php");
header("Content-Type: application/json");

exigirSesion();
if ($_SESSION['rol'] !== 'admin') {
    http_response_code(403);
    echo json_encode(["error" => "No autorizado."]);
    exit;
}

function contar($conn, $sql) {
    $res = mysqli_query($conn, $sql);
    if (!$res) return 0;
    $fila = mysqli_fetch_assoc($res);
    return (int) reset($fila);
}

// ---------- KPIs ----------
$kpis = [
    "clientes"            => contar($conn, "SELECT COUNT(*) FROM usuarios WHERE rol = 'usuario'"),
    "reservas_activas"    => contar($conn, "SELECT COUNT(*) FROM reservas WHERE estado = 'confirmada'"),
    "solicitudes_pendientes" => contar($conn, "SELECT COUNT(*) FROM solicitudes_evaluativa WHERE estado = 'pendiente'"),
    "sedes_activas"       => contar($conn, "SELECT COUNT(*) FROM sedes WHERE estado = 'activo'"),
    "docentes_activos"    => contar($conn, "SELECT COUNT(*) FROM docentes WHERE estado = 'activo'"),
    "horarios_activos"    => contar($conn, "SELECT COUNT(*) FROM horarios WHERE estado = 'activo'"),
];

// ---------- Reservas confirmadas por actividad ----------
$reservasPorActividad = [];
$sql = "SELECT a.nombre, COUNT(r.id) AS total
        FROM actividades a
        LEFT JOIN horarios h ON h.actividad_id = a.id
        LEFT JOIN reservas r ON r.horario_id = h.id AND r.estado = 'confirmada'
        GROUP BY a.id, a.nombre
        ORDER BY a.nombre";
$res = mysqli_query($conn, $sql);
while ($f = mysqli_fetch_assoc($res)) { $reservasPorActividad[] = $f; }

// ---------- Solicitudes por sede ----------
$solicitudesPorSede = [];
$sql = "SELECT s.nombre, COUNT(sol.id) AS total
        FROM sedes s
        LEFT JOIN solicitudes_evaluativa sol ON sol.sede_id = s.id
        GROUP BY s.id, s.nombre
        ORDER BY s.nombre";
$res = mysqli_query($conn, $sql);
while ($f = mysqli_fetch_assoc($res)) { $solicitudesPorSede[] = $f; }

// ---------- Solicitudes por estado ----------
$solicitudesPorEstado = [];
$sql = "SELECT estado, COUNT(*) AS total FROM solicitudes_evaluativa GROUP BY estado";
$res = mysqli_query($conn, $sql);
while ($f = mysqli_fetch_assoc($res)) { $solicitudesPorEstado[] = $f; }

// ---------- Accesos (últimos 7 días): exitosos vs fallidos ----------
$accesos7dias = [];
$sql = "SELECT DATE(fecha) AS dia,
               SUM(estado = 'exitoso') AS exitosos,
               SUM(estado = 'fallido') AS fallidos
        FROM log_accesos
        WHERE fecha >= (CURDATE() - INTERVAL 6 DAY)
        GROUP BY DATE(fecha)
        ORDER BY dia";
$res = mysqli_query($conn, $sql);
while ($f = mysqli_fetch_assoc($res)) { $accesos7dias[] = $f; }

// ---------- Ocupación promedio por sede (reservas confirmadas / cupo total) ----------
$ocupacionPorSede = [];
$sql = "SELECT s.nombre,
               COALESCE(SUM(h.cupo_maximo), 0) AS cupo_total,
               COALESCE((SELECT COUNT(*) FROM reservas r
                         JOIN horarios h2 ON h2.id = r.horario_id
                         WHERE h2.sede_id = s.id AND r.estado = 'confirmada'), 0) AS ocupados
        FROM sedes s
        LEFT JOIN horarios h ON h.sede_id = s.id AND h.estado = 'activo'
        GROUP BY s.id, s.nombre
        ORDER BY s.nombre";
$res = mysqli_query($conn, $sql);
while ($f = mysqli_fetch_assoc($res)) {
    $f['porcentaje'] = $f['cupo_total'] > 0 ? round(($f['ocupados'] / $f['cupo_total']) * 100, 1) : 0;
    $ocupacionPorSede[] = $f;
}

echo json_encode([
    "kpis" => $kpis,
    "reservas_por_actividad" => $reservasPorActividad,
    "solicitudes_por_sede" => $solicitudesPorSede,
    "solicitudes_por_estado" => $solicitudesPorEstado,
    "accesos_7_dias" => $accesos7dias,
    "ocupacion_por_sede" => $ocupacionPorSede,
]);
?>
