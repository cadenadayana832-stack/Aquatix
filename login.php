<?php
include("sesion.php");   // ya hace session_start()
include("conexion.php");

if(isset($_POST['usuario']) && isset($_POST['clave'])){

    $usuario = trim($_POST['usuario']);
    $clave   = $_POST['clave'];
    $ip      = $_SERVER['REMOTE_ADDR'];

    // Búsqueda CASE SENSITIVE: la columna "usuario" tiene collation utf8mb4_bin,
    // así que "Daniel" y "daniel" se consideran usuarios distintos.
    $stmt = mysqli_prepare($conn, "SELECT * FROM usuarios WHERE usuario = ?");
    mysqli_stmt_bind_param($stmt, "s", $usuario);
    mysqli_stmt_execute($stmt);
    $resultado = mysqli_stmt_get_result($stmt);

    if(mysqli_num_rows($resultado) == 1){
        $fila = mysqli_fetch_assoc($resultado);

        if(password_verify($clave, $fila['clave'])){
            // Login correcto: registrar log y crear sesión
            $log = mysqli_prepare($conn, "INSERT INTO log_accesos (usuario, estado, ip) VALUES (?, 'exitoso', ?)");
            mysqli_stmt_bind_param($log, "ss", $usuario, $ip);
            mysqli_stmt_execute($log);

            $_SESSION['usuario_id'] = $fila['id'];
            $_SESSION['usuario']    = $fila['usuario'];
            $_SESSION['nombre']     = $fila['nombre'];
            $_SESSION['rol']        = $fila['rol'];

            echo "exitoso|" . $fila['nombre'] . "|" . $fila['rol'];
        } else {
            $log = mysqli_prepare($conn, "INSERT INTO log_accesos (usuario, estado, ip) VALUES (?, 'fallido', ?)");
            mysqli_stmt_bind_param($log, "ss", $usuario, $ip);
            mysqli_stmt_execute($log);

            echo "error|Contraseña incorrecta.";
        }
    } else {
        $log = mysqli_prepare($conn, "INSERT INTO log_accesos (usuario, estado, ip) VALUES (?, 'fallido', ?)");
        mysqli_stmt_bind_param($log, "ss", $usuario, $ip);
        mysqli_stmt_execute($log);

        echo "error|No existe una cuenta con ese usuario.";
    }

} else {
    echo "error|Por favor completa todos los campos.";
}
?>
