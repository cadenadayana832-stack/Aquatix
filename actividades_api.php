<?php
include("sesion.php");
include("conexion.php");
header("Content-Type: application/json");

$accion = $_POST['accion'] ?? $_GET['accion'] ?? 'listar';

// "listar" puede usarse en formularios públicos para mostrar el detalle de un servicio
if ($accion === 'listar') {
    $res = mysqli_query($conn, "SELECT * FROM actividades WHERE estado = 'activo' ORDER BY nombre");
    $out = [];
    while ($f = mysqli_fetch_assoc($res)) { $out[] = $f; }
    echo json_encode($out);
    exit;
}

exigirSesion();
if ($_SESSION['rol'] !== 'admin') {
    http_response_code(403);
    echo json_encode(["error" => "Solo el administrador puede gestionar actividades."]);
    exit;
}

// Carpeta donde se guardan las fotos de las actividades
$carpetaImg = __DIR__ . "/img/actividades";
if (!is_dir($carpetaImg)) { mkdir($carpetaImg, 0755, true); }

// Sube la imagen recibida en $_FILES['imagen'] y devuelve la ruta relativa (img/actividades/xxx.jpg),
// o null si no se envió ninguna imagen nueva. Devuelve false si el archivo no es válido.
function subirImagenActividad($carpetaImg) {
    if (!isset($_FILES['imagen']) || $_FILES['imagen']['error'] === UPLOAD_ERR_NO_FILE) {
        return null; // no mandaron imagen nueva
    }
    if ($_FILES['imagen']['error'] !== UPLOAD_ERR_OK) {
        return false;
    }
    $permitidos = ['image/jpeg' => 'jpg', 'image/png' => 'png', 'image/webp' => 'webp'];
    $tipo = mime_content_type($_FILES['imagen']['tmp_name']);
    if (!isset($permitidos[$tipo])) return false;
    if ($_FILES['imagen']['size'] > 4 * 1024 * 1024) return false; // máx 4MB

    $nombreArchivo = 'actividad_' . time() . '_' . mt_rand(1000, 9999) . '.' . $permitidos[$tipo];
    $rutaDestino = $carpetaImg . '/' . $nombreArchivo;
    if (!move_uploaded_file($_FILES['imagen']['tmp_name'], $rutaDestino)) return false;

    return 'img/actividades/' . $nombreArchivo;
}

switch ($accion) {

    case 'listar_admin':
        $res = mysqli_query($conn, "SELECT * FROM actividades ORDER BY nombre");
        $out = [];
        while ($f = mysqli_fetch_assoc($res)) { $out[] = $f; }
        echo json_encode($out);
        break;

    case 'crear':
        $nombre      = trim($_POST['nombre'] ?? '');
        $slug        = trim($_POST['slug'] ?? '');
        $descripcion = trim($_POST['descripcion'] ?? '');

        if ($nombre === '') { echo json_encode(["error" => "El nombre es obligatorio."]); exit; }

        // Normalizar el slug: minúsculas, sin espacios ni acentos
        $slug = strtolower($slug);
        $slug = strtr($slug, 'áéíóúñ', 'aeioun');
        $slug = preg_replace('/[^a-z0-9_-]/', '-', $slug);
        if ($slug === '') { echo json_encode(["error" => "El identificador (slug) es obligatorio, ej: 'formativa'."]); exit; }

        $imagen = subirImagenActividad($carpetaImg);
        if ($imagen === false) {
            echo json_encode(["error" => "La imagen debe ser JPG, PNG o WEBP y pesar menos de 4MB."]);
            exit;
        }

        $stmt = mysqli_prepare($conn, "INSERT INTO actividades (nombre, slug, descripcion, imagen) VALUES (?, ?, ?, ?)");
        mysqli_stmt_bind_param($stmt, "ssss", $nombre, $slug, $descripcion, $imagen);
        if (mysqli_stmt_execute($stmt)) {
            echo json_encode(["exitoso" => true]);
        } else {
            echo json_encode(["error" => "Ya existe una actividad con ese identificador (slug)."]);
        }
        break;

    case 'editar':
        $id          = (int)($_POST['id'] ?? 0);
        $nombre      = trim($_POST['nombre'] ?? '');
        $descripcion = trim($_POST['descripcion'] ?? '');

        if ($nombre === '') { echo json_encode(["error" => "El nombre es obligatorio."]); exit; }

        $imagenNueva = subirImagenActividad($carpetaImg);
        if ($imagenNueva === false) {
            echo json_encode(["error" => "La imagen debe ser JPG, PNG o WEBP y pesar menos de 4MB."]);
            exit;
        }

        if ($imagenNueva !== null) {
            $stmt = mysqli_prepare($conn, "UPDATE actividades SET nombre=?, descripcion=?, imagen=? WHERE id=?");
            mysqli_stmt_bind_param($stmt, "sssi", $nombre, $descripcion, $imagenNueva, $id);
        } else {
            $stmt = mysqli_prepare($conn, "UPDATE actividades SET nombre=?, descripcion=? WHERE id=?");
            mysqli_stmt_bind_param($stmt, "ssi", $nombre, $descripcion, $id);
        }
        mysqli_stmt_execute($stmt);
        echo json_encode(["exitoso" => true]);
        break;

    case 'cambiar_estado':
        $id     = (int)($_POST['id'] ?? 0);
        $estado = $_POST['estado'] === 'activo' ? 'activo' : 'inactivo';
        $stmt = mysqli_prepare($conn, "UPDATE actividades SET estado = ? WHERE id = ?");
        mysqli_stmt_bind_param($stmt, "si", $estado, $id);
        mysqli_stmt_execute($stmt);
        echo json_encode(["exitoso" => true]);
        break;

    case 'eliminar':
        $id = (int)($_POST['id'] ?? 0);
        $check = mysqli_prepare($conn, "SELECT COUNT(*) AS n FROM horarios WHERE actividad_id = ?");
        mysqli_stmt_bind_param($check, "i", $id);
        mysqli_stmt_execute($check);
        $n = mysqli_fetch_assoc(mysqli_stmt_get_result($check))['n'];

        if ($n > 0) {
            $stmt = mysqli_prepare($conn, "UPDATE actividades SET estado = 'inactivo' WHERE id = ?");
            mysqli_stmt_bind_param($stmt, "i", $id);
            mysqli_stmt_execute($stmt);
            echo json_encode(["exitoso" => true, "info" => "Tiene horarios asignados, se desactivó en lugar de eliminarse."]);
        } else {
            $stmt = mysqli_prepare($conn, "DELETE FROM actividades WHERE id = ?");
            mysqli_stmt_bind_param($stmt, "i", $id);
            mysqli_stmt_execute($stmt);
            echo json_encode(["exitoso" => true]);
        }
        break;

    default:
        echo json_encode(["error" => "Acción no válida."]);
}
?>
