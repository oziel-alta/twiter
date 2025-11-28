<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST');
header('Access-Control-Allow-Headers: Content-Type');

require_once 'conexion.php';

// Obtener datos del cuerpo de la petición
$input = file_get_contents('php://input');
$data = json_decode($input, true);

// Validar que se recibió el usuario_id
if (!isset($data['usuario_id']) || empty($data['usuario_id'])) {
    http_response_code(400);
    echo json_encode(array(
        "success" => false,
        "message" => "ID de usuario requerido"
    ));
    exit();
}

$usuario_id = intval($data['usuario_id']);

// Obtener datos del usuario
$stmt = $conn->prepare("SELECT id_usuario, nombre, email, foto_perfil, fotoportada FROM usuario WHERE id_usuario = ?");
$stmt->bind_param("i", $usuario_id);
$stmt->execute();
$result = $stmt->get_result();

if ($result->num_rows === 0) {
    http_response_code(404);
    echo json_encode(array(
        "success" => false,
        "message" => "Usuario no encontrado"
    ));
    exit();
}

$usuario = $result->fetch_assoc();

// Mapear fotoportada a foto_portada para mantener consistencia en el frontend
if (isset($usuario['fotoportada'])) {
    $usuario['foto_portada'] = $usuario['fotoportada'];
}

// Obtener publicaciones del usuario
$stmt2 = $conn->prepare("SELECT 
    id_publicacion,
    contenido,
    imagen,
    fecha_publicacion
FROM publicacion
WHERE id_usuario = ?
ORDER BY fecha_publicacion DESC");

$stmt2->bind_param("i", $usuario_id);
$stmt2->execute();
$result2 = $stmt2->get_result();

$publicaciones = array();
while ($row = $result2->fetch_assoc()) {
    // Mapear fecha_publicacion a timestamp_publicacion para mantener consistencia
    $row['timestamp_publicacion'] = $row['fecha_publicacion'];
    $publicaciones[] = $row;
}

http_response_code(200);
echo json_encode(array(
    "success" => true,
    "usuario" => $usuario,
    "publicaciones" => $publicaciones
));

$stmt->close();
$stmt2->close();
$conn->close();

?>

