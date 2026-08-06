<?php
include("sesion.php");
$_SESSION = [];
session_destroy();
header("Location: login.html");
exit;
?>
