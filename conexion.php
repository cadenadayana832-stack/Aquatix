<?php
$servidor  = "localhost";
$usuario   = "root";
$password  = "";
$baseDatos = "aquatix";

$conn = mysqli_connect($servidor, $usuario, $password, $baseDatos, 3307);

if(!$conn){
    die("Error de conexión: " . mysqli_connect_error());
}

mysqli_set_charset($conn, "utf8mb4");
?>