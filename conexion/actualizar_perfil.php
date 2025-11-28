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
$nombre = isset($data['nombre']) ? trim($data['nombre']) : null;
$foto_perfil = isset($data['foto_perfil']) ? $data['foto_perfil'] : null;
$fotoportada = isset($data['foto_portada']) ? $data['foto_portada'] : null;

// Validar nombre si se proporciona
if ($nombre !== null) {
    if (empty($nombre) || strlen($nombre) < 3 || strlen($nombre) > 100) {
        http_response_code(400);
        echo json_encode(array(
            "success" => false,
            "message" => "El nombre debe tener entre 3 y 100 caracteres"
        ));
        exit();
    }
}

// Construir la consulta dinámicamente según los campos proporcionados
$updates = array();
$params = array();
$types = "";

if ($nombre !== null) {
    $updates[] = "nombre = ?";
    $params[] = $nombre;
    $types .= "s";
}

if ($foto_perfil !== null) {
    $updates[] = "foto_perfil = ?";
    $params[] = $foto_perfil;
    $types .= "s";
}

if ($fotoportada !== null) {
    $updates[] = "fotoportada = ?";
    $params[] = $fotoportada;
    $types .= "s";
}

if (empty($updates)) {
    http_response_code(400);
    echo json_encode(array(
        "success" => false,
        "message" => "No se proporcionaron datos para actualizar"
    ));
    exit();
}

$types .= "i"; // Para el usuario_id
$params[] = $usuario_id;

$query = "UPDATE usuario SET " . implode(", ", $updates) . " WHERE id_usuario = ?";
$stmt = $conn->prepare($query);
$stmt->bind_param($types, ...$params);

// Ejecutar la consulta
if ($stmt->execute()) {
    // Obtener el usuario actualizado
    $stmt2 = $conn->prepare("SELECT id_usuario, nombre, email, foto_perfil, fotoportada FROM usuario WHERE id_usuario = ?");
    $stmt2->bind_param("i", $usuario_id);
    $stmt2->execute();
    $result = $stmt2->get_result();
    $usuario = $result->fetch_assoc();
    
    // Mapear fotoportada a foto_portada para mantener consistencia en el frontend
    if (isset($usuario['fotoportada'])) {
        $usuario['foto_portada'] = $usuario['fotoportada'];
    }
    
    http_response_code(200);
    echo json_encode(array(
        "success" => true,
        "message" => "Perfil actualizado exitosamente",
        "usuario" => $usuario
    ));
    
    $stmt2->close();
} else {
    http_response_code(500);
    echo json_encode(array(
        "success" => false,
        "message" => "Error al actualizar el perfil: " . $conn->error
    ));
}

$stmt->close();
$conn->close();

?>

