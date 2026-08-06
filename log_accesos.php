<?php
include("sesion.php");
include("conexion.php");
header("Content-Type: application/json");

if (!isset($_SESSION['usuario_id']) || $_SESSION['rol'] !== 'admin') {
    http_response_code(403);
    echo json_encode(["error" => "Acceso restringido al administrador."]);
    exit;
}

$sql = "SELECT usuario, estado, ip, fecha FROM log_accesos ORDER BY fecha DESC LIMIT 20";
$resultado = mysqli_query($conn, $sql);

$logs = [];
while($fila = mysqli_fetch_assoc($resultado)){
    $logs[] = $fila;
}

echo json_encode($logs);
?>
