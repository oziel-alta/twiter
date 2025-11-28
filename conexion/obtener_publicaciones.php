<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST');
header('Access-Control-Allow-Headers: Content-Type');

require_once 'conexion.php';

// Obtener todas las publicaciones con información del usuario
$query = "SELECT 
    p.id_publicacion,
    p.contenido,
    p.imagen,
    p.fecha_publicacion,
    p.id_usuario,
    u.nombre as nombre_usuario,
    u.foto_perfil
FROM publicacion p
INNER JOIN usuario u ON p.id_usuario = u.id_usuario
ORDER BY p.fecha_publicacion DESC";

$result = $conn->query($query);

if (!$result) {
    http_response_code(500);
    echo json_encode(array(
        "success" => false,
        "message" => "Error al obtener publicaciones: " . $conn->error
    ));
    exit();
}

$publicaciones = array();

while ($row = $result->fetch_assoc()) {
    $publicaciones[] = array(
        "id_publicacion" => $row['id_publicacion'],
        "contenido" => $row['contenido'],
        "imagen" => $row['imagen'],
        "timestamp_publicacion" => $row['fecha_publicacion'],
        "usuario_id" => $row['id_usuario'],
        "nombre_usuario" => $row['nombre_usuario'],
        "foto_perfil" => $row['foto_perfil']
    );
}

http_response_code(200);
echo json_encode(array(
    "success" => true,
    "publicaciones" => $publicaciones
));

$conn->close();

?>

