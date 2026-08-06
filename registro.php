<?php
include("conexion.php");

if(isset($_POST['nombre']) && isset($_POST['usuario']) && isset($_POST['correo']) && isset($_POST['clave'])){

    $nombre  = trim($_POST['nombre']);
    $usuario = trim($_POST['usuario']);
    $correo  = trim($_POST['correo']);
    $clave   = $_POST['clave'];

    // Validaciones básicas de usuario
    if(strlen($usuario) < 4){
        echo "error|El usuario debe tener al menos 4 caracteres.";
        exit;
    }
    if(!preg_match('/^[A-Za-z0-9_.]+$/', $usuario)){
        echo "error|El usuario solo puede tener letras, números, punto y guion bajo.";
        exit;
    }

    // Validaciones de contraseña en backend
    if(strlen($clave) < 8){
        echo "error|La contraseña debe tener al menos 8 caracteres.";
        exit;
    }
    if(!preg_match('/[A-Z]/', $clave)){
        echo "error|La contraseña debe tener al menos una letra mayúscula.";
        exit;
    }
    if(!preg_match('/[0-9]/', $clave)){
        echo "error|La contraseña debe tener al menos un número.";
        exit;
    }
    if(!preg_match('/[\W_]/', $clave)){
        echo "error|La contraseña debe tener al menos un símbolo especial.";
        exit;
    }

    // Verificar si el correo ya existe (consulta preparada)
    $stmt = mysqli_prepare($conn, "SELECT id FROM usuarios WHERE correo = ?");
    mysqli_stmt_bind_param($stmt, "s", $correo);
    mysqli_stmt_execute($stmt);
    mysqli_stmt_store_result($stmt);

    if(mysqli_stmt_num_rows($stmt) > 0){
        echo "error|Ese correo ya está registrado. Intenta iniciar sesión.";
        exit;
    }

    // Verificar si el usuario ya existe (comparación case sensitive por la collation de la columna)
    $stmt2 = mysqli_prepare($conn, "SELECT id FROM usuarios WHERE usuario = ?");
    mysqli_stmt_bind_param($stmt2, "s", $usuario);
    mysqli_stmt_execute($stmt2);
    mysqli_stmt_store_result($stmt2);

    if(mysqli_stmt_num_rows($stmt2) > 0){
        echo "error|Ese nombre de usuario ya está en uso. Elige otro.";
        exit;
    }

    $clave_encriptada = password_hash($clave, PASSWORD_DEFAULT);

    // El rol siempre se crea como 'usuario'. Un administrador se asigna manualmente desde la BD.
    $ins = mysqli_prepare($conn, "INSERT INTO usuarios(nombre, usuario, correo, clave, rol) VALUES (?, ?, ?, ?, 'usuario')");
    mysqli_stmt_bind_param($ins, "ssss", $nombre, $usuario, $correo, $clave_encriptada);

    if(mysqli_stmt_execute($ins)){
        echo "exitoso|Registro exitoso. Ahora puedes iniciar sesión.";
    } else {
        echo "error|Error al guardar: " . mysqli_error($conn);
    }

} else {
    echo "error|Por favor completa todos los campos.";
}
?>
