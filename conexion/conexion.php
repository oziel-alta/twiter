<?php


$servername = "localhost";
$username = "root";
$password = "";
$dbname = "twiter";

$conn = new mysqli($servername, $username, $password, $dbname);

if ($conn->connect_error){
http_response_code(500);
echo json_encode(array("message" => "Error de conexion: " . $conn->connect_error ));
exit();
}

$conn->set_charset("utf8");



?>