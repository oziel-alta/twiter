<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST');
header('Access-Control-Allow-Headers: Content-Type');

require_once 'conexion.php';

// Obtener datos del cuerpo de la petición
$input = file_get_contents('php://input');
$data = json_decode($input, true);

// Validar que se recibió el email
if (!isset($data['email']) || empty($data['email'])) {
    http_response_code(400);
    echo json_encode(array(
        "success" => false,
        "message" => "Email requerido"
    ));
    exit();
}

$email = trim($data['email']);

// Verificar si el usuario existe
$stmt = $conn->prepare("SELECT id_usuario, nombre, foto_perfil, fotoportada FROM usuario WHERE email = ?");
$stmt->bind_param("s", $email);
$stmt->execute();
$result = $stmt->get_result();

if ($result->num_rows > 0) {
    $usuario = $result->fetch_assoc();
    // Mapear fotoportada a foto_portada para mantener consistencia en el frontend
    if (isset($usuario['fotoportada'])) {
        $usuario['foto_portada'] = $usuario['fotoportada'];
    }
    http_response_code(200);
    echo json_encode(array(
        "success" => true,
        "existe" => true,
        "usuario" => $usuario
    ));
} else {
    http_response_code(200);
    echo json_encode(array(
        "success" => true,
        "existe" => false
    ));
}

$stmt->close();
$conn->close();

?>

