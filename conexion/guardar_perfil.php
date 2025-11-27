<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST');
header('Access-Control-Allow-Headers: Content-Type');

require_once 'conexion.php';

// Obtener datos del cuerpo de la petición
$input = file_get_contents('php://input');
$data = json_decode($input, true);

// Validar que se recibieron todos los datos necesarios
if (!isset($data['nombre']) || !isset($data['email']) || !isset($data['contrasena'])) {
    http_response_code(400);
    echo json_encode(array(
        "success" => false,
        "message" => "Faltan datos requeridos (nombre, email, contraseña)"
    ));
    exit();
}

$nombre = trim($data['nombre']);
$email = trim($data['email']);
$contrasena = $data['contrasena'];
$foto_perfil = isset($data['foto_perfil']) ? $data['foto_perfil'] : null;

// Validaciones básicas
if (empty($nombre) || strlen($nombre) < 3 || strlen($nombre) > 100) {
    http_response_code(400);
    echo json_encode(array(
        "success" => false,
        "message" => "El nombre debe tener entre 3 y 100 caracteres"
    ));
    exit();
}

if (empty($email) || !filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 150) {
    http_response_code(400);
    echo json_encode(array(
        "success" => false,
        "message" => "Email inválido o muy largo"
    ));
    exit();
}

if (empty($contrasena) || strlen($contrasena) < 6 || strlen($contrasena) > 255) {
    http_response_code(400);
    echo json_encode(array(
        "success" => false,
        "message" => "La contraseña debe tener entre 6 y 255 caracteres"
    ));
    exit();
}

// Verificar si el email ya existe
$checkEmail = $conn->prepare("SELECT id_usuario FROM usuario WHERE email = ?");
$checkEmail->bind_param("s", $email);
$checkEmail->execute();
$result = $checkEmail->get_result();

if ($result->num_rows > 0) {
    http_response_code(409); // Conflict
    echo json_encode(array(
        "success" => false,
        "message" => "Este email ya está registrado"
    ));
    $checkEmail->close();
    exit();
}
$checkEmail->close();

// Hashear la contraseña
$contrasena_hash = password_hash($contrasena, PASSWORD_DEFAULT);

// Preparar la consulta SQL
$stmt = $conn->prepare("INSERT INTO usuario (nombre, email, contrasena, foto_perfil) VALUES (?, ?, ?, ?)");
$stmt->bind_param("ssss", $nombre, $email, $contrasena_hash, $foto_perfil);

// Ejecutar la consulta
if ($stmt->execute()) {
    http_response_code(201);
    echo json_encode(array(
        "success" => true,
        "message" => "Perfil creado exitosamente",
        "id_usuario" => $stmt->insert_id
    ));
} else {
    http_response_code(500);
    echo json_encode(array(
        "success" => false,
        "message" => "Error al crear el perfil: " . $conn->error
    ));
}

$stmt->close();
$conn->close();

?>

