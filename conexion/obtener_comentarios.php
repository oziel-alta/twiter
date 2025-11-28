<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST');
header('Access-Control-Allow-Headers: Content-Type');

require_once 'conexion.php';

// Obtener datos del cuerpo de la petición
$input = file_get_contents('php://input');
$data = json_decode($input, true);

// Validar que se recibió el id_publicacion
if (!isset($data['id_publicacion']) || empty($data['id_publicacion'])) {
    http_response_code(400);
    echo json_encode(array(
        "success" => false,
        "message" => "ID de publicación requerido"
    ));
    exit();
}

$id_publicacion = intval($data['id_publicacion']);

// Obtener comentarios de la publicación con información del usuario
$stmt = $conn->prepare("SELECT 
    c.id_comentario,
    c.contenido,
    c.fecha_comentario,
    c.id_publicacion,
    c.id_usuario,
    u.nombre as nombre_usuario,
    u.foto_perfil
FROM comentario c
INNER JOIN usuario u ON c.id_usuario = u.id_usuario
WHERE c.id_publicacion = ?
ORDER BY c.fecha_comentario ASC");

$stmt->bind_param("i", $id_publicacion);
$stmt->execute();
$result = $stmt->get_result();

$comentarios = array();

while ($row = $result->fetch_assoc()) {
    $comentarios[] = array(
        "id_comentario" => $row['id_comentario'],
        "contenido" => $row['contenido'],
        "timestamp_comentario" => $row['fecha_comentario'],
        "publicacion_id" => $row['id_publicacion'],
        "usuario_id" => $row['id_usuario'],
        "nombre_usuario" => $row['nombre_usuario'],
        "foto_perfil" => $row['foto_perfil']
    );
}

http_response_code(200);
echo json_encode(array(
    "success" => true,
    "comentarios" => $comentarios
));

$stmt->close();
$conn->close();

?>

