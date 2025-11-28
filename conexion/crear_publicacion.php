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
if (!isset($data['contenido']) || !isset($data['usuario_id'])) {
    http_response_code(400);
    echo json_encode(array(
        "success" => false,
        "message" => "Faltan datos requeridos (contenido, usuario_id)"
    ));
    exit();
}

$contenido = trim($data['contenido']);
$usuario_id = intval($data['usuario_id']);
$imagen = isset($data['imagen']) ? $data['imagen'] : null;

// Validaciones básicas
if (empty($contenido)) {
    http_response_code(400);
    echo json_encode(array(
        "success" => false,
        "message" => "El contenido del post no puede estar vacío"
    ));
    exit();
}

if (strlen($contenido) > 1000) {
    http_response_code(400);
    echo json_encode(array(
        "success" => false,
        "message" => "El contenido no puede exceder 1000 caracteres"
    ));
    exit();
}

// Validar que el usuario existe
$checkUser = $conn->prepare("SELECT id_usuario FROM usuario WHERE id_usuario = ?");
$checkUser->bind_param("i", $usuario_id);
$checkUser->execute();
$result = $checkUser->get_result();

if ($result->num_rows === 0) {
    http_response_code(404);
    echo json_encode(array(
        "success" => false,
        "message" => "Usuario no encontrado"
    ));
    $checkUser->close();
    exit();
}
$checkUser->close();

// Preparar la consulta SQL
$stmt = $conn->prepare("INSERT INTO publicacion (contenido, imagen, id_usuario) VALUES (?, ?, ?)");
$stmt->bind_param("ssi", $contenido, $imagen, $usuario_id);

// Ejecutar la consulta
if ($stmt->execute()) {
    $publicacion_id = $stmt->insert_id;
    
    // Obtener la publicación creada con información del usuario
    $getPost = $conn->prepare("SELECT 
        p.id_publicacion,
        p.contenido,
        p.imagen,
        p.fecha_publicacion,
        p.id_usuario,
        u.nombre as nombre_usuario,
        u.foto_perfil
    FROM publicacion p
    INNER JOIN usuario u ON p.id_usuario = u.id_usuario
    WHERE p.id_publicacion = ?");
    
    $getPost->bind_param("i", $publicacion_id);
    $getPost->execute();
    $result = $getPost->get_result();
    $publicacion = $result->fetch_assoc();
    
    http_response_code(201);
    echo json_encode(array(
        "success" => true,
        "message" => "Publicación creada exitosamente",
        "publicacion" => array(
            "id_publicacion" => $publicacion['id_publicacion'],
            "contenido" => $publicacion['contenido'],
            "imagen" => $publicacion['imagen'],
            "timestamp_publicacion" => $publicacion['fecha_publicacion'],
            "usuario_id" => $publicacion['id_usuario'],
            "nombre_usuario" => $publicacion['nombre_usuario'],
            "foto_perfil" => $publicacion['foto_perfil']
        )
    ));
    
    $getPost->close();
} else {
    http_response_code(500);
    echo json_encode(array(
        "success" => false,
        "message" => "Error al crear la publicación: " . $conn->error
    ));
}

$stmt->close();
$conn->close();

?>
