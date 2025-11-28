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
if (!isset($data['contenido']) || !isset($data['publicacion_id']) || !isset($data['usuario_id'])) {
    http_response_code(400);
    echo json_encode(array(
        "success" => false,
        "message" => "Faltan datos requeridos (contenido, publicacion_id, usuario_id)"
    ));
    exit();
}

$contenido = trim($data['contenido']);
$publicacion_id = intval($data['publicacion_id']);
$usuario_id = intval($data['usuario_id']);

// Validaciones básicas
if (empty($contenido)) {
    http_response_code(400);
    echo json_encode(array(
        "success" => false,
        "message" => "El contenido del comentario no puede estar vacío"
    ));
    exit();
}

if (strlen($contenido) > 500) {
    http_response_code(400);
    echo json_encode(array(
        "success" => false,
        "message" => "El comentario no puede exceder 500 caracteres"
    ));
    exit();
}

// Preparar la consulta SQL
$stmt = $conn->prepare("INSERT INTO comentario (contenido, id_publicacion, id_usuario) VALUES (?, ?, ?)");
$stmt->bind_param("sii", $contenido, $publicacion_id, $usuario_id);

// Ejecutar la consulta
if ($stmt->execute()) {
    // Obtener el comentario creado con información del usuario
    $id_comentario = $stmt->insert_id;
    
    $query = "SELECT 
        c.id_comentario,
        c.contenido,
        c.fecha_comentario,
        c.id_publicacion,
        c.id_usuario,
        u.nombre as nombre_usuario,
        u.foto_perfil
    FROM comentario c
    INNER JOIN usuario u ON c.id_usuario = u.id_usuario
    WHERE c.id_comentario = ?";
    
    $stmt2 = $conn->prepare($query);
    $stmt2->bind_param("i", $id_comentario);
    $stmt2->execute();
    $result = $stmt2->get_result();
    $comentario = $result->fetch_assoc();
    
    http_response_code(201);
    echo json_encode(array(
        "success" => true,
        "message" => "Comentario creado exitosamente",
        "comentario" => $comentario
    ));
    
    $stmt2->close();
} else {
    http_response_code(500);
    echo json_encode(array(
        "success" => false,
        "message" => "Error al crear el comentario: " . $conn->error
    ));
}

$stmt->close();
$conn->close();

?>

