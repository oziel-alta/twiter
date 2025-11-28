import { auth, onAuthStateChanged, signOut } from '../app.js';

let currentUser = null;
let currentUserId = null;

// Función para calcular tiempo relativo
function tiempoRelativo(timestamp) {
    const ahora = new Date();
    const fecha = new Date(timestamp);
    const segundos = Math.floor((ahora - fecha) / 1000);
    
    if (segundos < 60) {
        return 'hace unos segundos';
    }
    
    const minutos = Math.floor(segundos / 60);
    if (minutos < 60) {
        return `hace ${minutos} ${minutos === 1 ? 'minuto' : 'minutos'}`;
    }
    
    const horas = Math.floor(minutos / 60);
    if (horas < 24) {
        return `hace ${horas} ${horas === 1 ? 'hora' : 'horas'}`;
    }
    
    const dias = Math.floor(horas / 24);
    if (dias < 30) {
        return `hace ${dias} ${dias === 1 ? 'día' : 'días'}`;
    }
    
    const meses = Math.floor(dias / 30);
    if (meses < 12) {
        return `hace ${meses} ${meses === 1 ? 'mes' : 'meses'}`;
    }
    
    const años = Math.floor(meses / 12);
    return `hace ${años} ${años === 1 ? 'año' : 'años'}`;
}

// Función para convertir imagen a base64
function convertImageToBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = error => reject(error);
        reader.readAsDataURL(file);
    });
}

// Obtener usuario de la base de datos por email
async function obtenerUsuarioPorEmail(email) {
    try {
        const response = await fetch('../conexion/verificar_usuario.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ email: email })
        });
        
        const result = await response.json();
        if (result.success && result.existe) {
            return result.usuario;
        }
        return null;
    } catch (error) {
        console.error('Error al obtener usuario:', error);
        return null;
    }
}

// Cargar publicaciones del muro
async function cargarPublicaciones() {
    const loadingContainer = document.getElementById('loading-posts');
    const postsContainer = document.getElementById('posts-container');
    const noPosts = document.getElementById('no-posts');
    
    try {
        loadingContainer.style.display = 'flex';
        postsContainer.innerHTML = '';
        noPosts.style.display = 'none';
        
        const response = await fetch('../conexion/obtener_publicaciones.php');
        const result = await response.json();
        
        loadingContainer.style.display = 'none';
        
        if (result.success && result.publicaciones.length > 0) {
            result.publicaciones.forEach(post => {
                const postElement = crearPostElement(post);
                postsContainer.appendChild(postElement);
                // Cargar comentarios del post
                cargarComentarios(post.id_publicacion);
            });
        } else {
            noPosts.style.display = 'flex';
        }
    } catch (error) {
        console.error('Error al cargar publicaciones:', error);
        loadingContainer.style.display = 'none';
        postsContainer.innerHTML = '<div class="error-message">Error al cargar las publicaciones</div>';
    }
}

// Crear elemento HTML de un post
function crearPostElement(post) {
    const postDiv = document.createElement('div');
    postDiv.className = 'post';
    postDiv.dataset.postId = post.id_publicacion;
    
    const fotoPerfil = post.foto_perfil || 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDgiIGhlaWdodD0iNDgiIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjOTk5IiBzdHJva2Utd2lkdGg9IjIiPjxwYXRoIGQ9Ik0yMCAyMXYtMmE0IDQgMCAwIDAtNC00SDhhNCA0IDAgMCAwLTQgNHYyIj48L3BhdGg+PGNpcmNsZSBjeD0iMTIiIGN5PSI3IiByPSI0Ij48L2NpcmNsZT48L3N2Zz4=';
    
    let imagenHTML = '';
    if (post.imagen) {
        imagenHTML = `<div class="post-image"><img src="${post.imagen}" alt="Imagen del post"></div>`;
    }
    
    postDiv.innerHTML = `
        <div class="post-header">
            <div class="post-avatar">
                <img src="${fotoPerfil}" alt="${post.nombre_usuario}">
            </div>
            <div class="post-info">
                <div class="post-author">${post.nombre_usuario}</div>
                <div class="post-time">${tiempoRelativo(post.timestamp_publicacion)}</div>
            </div>
        </div>
        <div class="post-content">${post.contenido}</div>
        ${imagenHTML}
        <div class="post-comments-section">
            <div class="comments-header">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                </svg>
                <span>Comentarios</span>
            </div>
            <div class="comments-list" id="comments-${post.id_publicacion}"></div>
            <div class="comment-form">
                <div class="comment-input-wrapper">
                    <input type="text" 
                           class="comment-input" 
                           placeholder="Escribe un comentario..." 
                           id="comment-input-${post.id_publicacion}">
                    <button class="comment-submit-btn" onclick="enviarComentario(${post.id_publicacion})">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <line x1="22" y1="2" x2="11" y2="13"></line>
                            <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
                        </svg>
                    </button>
                </div>
            </div>
        </div>
    `;
    
    return postDiv;
}

// Cargar comentarios de un post
async function cargarComentarios(publicacionId) {
    const commentsList = document.getElementById(`comments-${publicacionId}`);
    if (!commentsList) return;
    
    try {
        const response = await fetch('../conexion/obtener_comentarios.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ id_publicacion: publicacionId })
        });
        
        const result = await response.json();
        
        if (result.success && result.comentarios.length > 0) {
            commentsList.innerHTML = result.comentarios.map(comentario => {
                const fotoPerfil = comentario.foto_perfil || 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDgiIGhlaWdodD0iNDgiIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjOTk5IiBzdHJva2Utd2lkdGg9IjIiPjxwYXRoIGQ9Ik0yMCAyMXYtMmE0IDQgMCAwIDAtNC00SDhhNCA0IDAgMCAwLTQgNHYyIj48L3BhdGg+PGNpcmNsZSBjeD0iMTIiIGN5PSI3IiByPSI0Ij48L2NpcmNsZT48L3N2Zz4=';
                return `
                    <div class="comment-item">
                        <div class="comment-avatar">
                            <img src="${fotoPerfil}" alt="${comentario.nombre_usuario}">
                        </div>
                        <div class="comment-content-wrapper">
                            <div class="comment-header">
                                <span class="comment-author">${comentario.nombre_usuario}</span>
                                <span class="comment-time">${tiempoRelativo(comentario.timestamp_comentario)}</span>
                            </div>
                            <div class="comment-text">${comentario.contenido}</div>
                        </div>
                    </div>
                `;
            }).join('');
        } else {
            commentsList.innerHTML = '<div class="no-comments">No hay comentarios aún</div>';
        }
    } catch (error) {
        console.error('Error al cargar comentarios:', error);
        commentsList.innerHTML = '<div class="error-comment">Error al cargar comentarios</div>';
    }
}

// Enviar comentario
window.enviarComentario = async function(publicacionId) {
    if (!currentUserId) {
        alert('Debes iniciar sesión para comentar');
        return;
    }
    
    const input = document.getElementById(`comment-input-${publicacionId}`);
    const contenido = input.value.trim();
    
    if (!contenido) {
        return;
    }
    
    try {
        const response = await fetch('../conexion/crear_comentario.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                contenido: contenido,
                publicacion_id: publicacionId,
                usuario_id: currentUserId
            })
        });
        
        const result = await response.json();
        
        if (result.success) {
            input.value = '';
            // Recargar comentarios
            cargarComentarios(publicacionId);
        } else {
            alert('Error al crear el comentario: ' + result.message);
        }
    } catch (error) {
        console.error('Error al enviar comentario:', error);
        alert('Error al enviar el comentario');
    }
};

// Permitir enviar comentario con Enter
document.addEventListener('keypress', function(e) {
    if (e.target.classList.contains('comment-input') && e.key === 'Enter') {
        const postId = e.target.id.replace('comment-input-', '');
        enviarComentario(parseInt(postId));
    }
});

// Cargar perfil de usuario
async function cargarPerfil() {
    if (!currentUserId) return;
    
    const loadingContainer = document.getElementById('loading-profile-posts');
    const postsContainer = document.getElementById('profile-posts-container');
    const noPosts = document.getElementById('no-profile-posts');
    
    try {
        loadingContainer.style.display = 'flex';
        postsContainer.innerHTML = '';
        noPosts.style.display = 'none';
        
        const response = await fetch('../conexion/obtener_perfil.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ usuario_id: currentUserId })
        });
        
        const result = await response.json();
        loadingContainer.style.display = 'none';
        
        if (result.success) {
            // Actualizar información del perfil
            document.getElementById('profile-name-display').textContent = result.usuario.nombre;
            
            // Actualizar foto de perfil
            const avatarLarge = document.getElementById('profile-avatar-large');
            if (result.usuario.foto_perfil) {
                avatarLarge.innerHTML = `<img src="${result.usuario.foto_perfil}" alt="${result.usuario.nombre}">`;
            }
            
            // Actualizar foto de portada
            const coverPhoto = document.getElementById('cover-photo');
            if (result.usuario.foto_portada) {
                coverPhoto.innerHTML = `<img src="${result.usuario.foto_portada}" alt="Portada">`;
            }
            
            // Cargar publicaciones del perfil
            if (result.publicaciones && result.publicaciones.length > 0) {
                result.publicaciones.forEach(post => {
                    const postElement = crearPostElement(post);
                    postsContainer.appendChild(postElement);
                    cargarComentarios(post.id_publicacion);
                });
            } else {
                noPosts.style.display = 'flex';
            }
        }
    } catch (error) {
        console.error('Error al cargar perfil:', error);
        loadingContainer.style.display = 'none';
        postsContainer.innerHTML = '<div class="error-message">Error al cargar el perfil</div>';
    }
}

// Mostrar modal de edición de perfil
async function mostrarModalEdicion() {
    const modal = document.getElementById('edit-profile-modal');
    modal.style.display = 'flex';
    
    // Cargar datos actuales del perfil
    if (currentUserId) {
        try {
            const response = await fetch('../conexion/obtener_perfil.php', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ usuario_id: currentUserId })
            });
            
            const result = await response.json();
            if (result.success) {
                currentUser = result.usuario;
                document.getElementById('edit-nombre').value = result.usuario.nombre || '';
            }
        } catch (error) {
            console.error('Error al cargar datos del perfil:', error);
        }
    }
}

// Cerrar modal de edición
function cerrarModalEdicion() {
    const modal = document.getElementById('edit-profile-modal');
    modal.style.display = 'none';
    document.getElementById('edit-error-message').textContent = '';
    document.getElementById('edit-success-message').textContent = '';
    document.getElementById('edit-profile-form').reset();
    document.getElementById('preview-foto-perfil').innerHTML = '';
    document.getElementById('preview-foto-portada').innerHTML = '';
}

// Guardar cambios del perfil
async function guardarPerfil(e) {
    e.preventDefault();
    
    if (!currentUserId) return;
    
    const saveBtn = document.getElementById('save-profile-btn');
    const saveText = document.getElementById('save-text');
    const saveLoading = document.getElementById('save-loading');
    const errorMsg = document.getElementById('edit-error-message');
    const successMsg = document.getElementById('edit-success-message');
    
    try {
        saveBtn.disabled = true;
        saveText.style.display = 'none';
        saveLoading.style.display = 'inline-flex';
        errorMsg.textContent = '';
        successMsg.textContent = '';
        
        const nombre = document.getElementById('edit-nombre').value.trim();
        const fotoPerfilInput = document.getElementById('edit-foto-perfil');
        const fotoPortadaInput = document.getElementById('edit-foto-portada');
        
        const datos = {
            usuario_id: currentUserId,
            nombre: nombre
        };
        
        // Convertir imágenes a base64 si se seleccionaron
        if (fotoPerfilInput.files.length > 0) {
            datos.foto_perfil = await convertImageToBase64(fotoPerfilInput.files[0]);
        }
        
        if (fotoPortadaInput.files.length > 0) {
            datos.foto_portada = await convertImageToBase64(fotoPortadaInput.files[0]);
        }
        
        const response = await fetch('../conexion/actualizar_perfil.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(datos)
        });
        
        const result = await response.json();
        
        if (result.success) {
            successMsg.textContent = 'Perfil actualizado exitosamente';
            currentUser = result.usuario;
            
            // Recargar perfil después de 1 segundo
            setTimeout(() => {
                cerrarModalEdicion();
                cargarPerfil();
            }, 1000);
        } else {
            errorMsg.textContent = result.message || 'Error al actualizar el perfil';
        }
    } catch (error) {
        console.error('Error al guardar perfil:', error);
        errorMsg.textContent = 'Error al guardar el perfil';
    } finally {
        saveBtn.disabled = false;
        saveText.style.display = 'inline';
        saveLoading.style.display = 'none';
    }
}

// Preview de imágenes en el formulario de edición
document.addEventListener('change', function(e) {
    if (e.target.id === 'edit-foto-perfil' && e.target.files.length > 0) {
        const file = e.target.files[0];
        const reader = new FileReader();
        reader.onload = function(event) {
            document.getElementById('preview-foto-perfil').innerHTML = 
                `<img src="${event.target.result}" alt="Preview">`;
        };
        reader.readAsDataURL(file);
    }
    
    if (e.target.id === 'edit-foto-portada' && e.target.files.length > 0) {
        const file = e.target.files[0];
        const reader = new FileReader();
        reader.onload = function(event) {
            document.getElementById('preview-foto-portada').innerHTML = 
                `<img src="${event.target.result}" alt="Preview">`;
        };
        reader.readAsDataURL(file);
    }
});

// Navegación entre vistas
function mostrarVista(vista) {
    document.getElementById('muro-view').classList.toggle('active', vista === 'muro');
    document.getElementById('perfil-view').classList.toggle('active', vista === 'perfil');
    
    document.getElementById('inicio-btn').classList.toggle('active', vista === 'muro');
    document.getElementById('perfil-btn').classList.toggle('active', vista === 'perfil');
    
    if (vista === 'perfil') {
        cargarPerfil();
    } else if (vista === 'muro') {
        cargarPublicaciones();
    }
}

// Cerrar sesión
async function cerrarSesion() {
    if (confirm('¿Estás seguro de que deseas cerrar sesión?')) {
        try {
            await signOut(auth);
            window.location.href = '../index.html';
        } catch (error) {
            console.error('Error al cerrar sesión:', error);
            alert('Error al cerrar sesión');
        }
    }
}

// Inicialización
onAuthStateChanged(auth, async (user) => {
    if (user) {
        const usuarioBD = await obtenerUsuarioPorEmail(user.email);
        if (usuarioBD) {
            currentUser = usuarioBD;
            currentUserId = usuarioBD.id_usuario;
            
            // Cargar publicaciones del muro
            cargarPublicaciones();
            
            // Event listeners (solo una vez)
            if (!document.getElementById('inicio-btn').hasAttribute('data-listener')) {
                document.getElementById('inicio-btn').setAttribute('data-listener', 'true');
                document.getElementById('inicio-btn').addEventListener('click', () => mostrarVista('muro'));
                document.getElementById('perfil-btn').setAttribute('data-listener', 'true');
                document.getElementById('perfil-btn').addEventListener('click', () => mostrarVista('perfil'));
                document.getElementById('logout-btn').setAttribute('data-listener', 'true');
                document.getElementById('logout-btn').addEventListener('click', cerrarSesion);
                document.getElementById('edit-profile-btn').setAttribute('data-listener', 'true');
                document.getElementById('edit-profile-btn').addEventListener('click', mostrarModalEdicion);
                document.getElementById('close-modal-btn').setAttribute('data-listener', 'true');
                document.getElementById('close-modal-btn').addEventListener('click', cerrarModalEdicion);
                document.getElementById('cancel-edit-btn').setAttribute('data-listener', 'true');
                document.getElementById('cancel-edit-btn').addEventListener('click', cerrarModalEdicion);
                document.getElementById('edit-profile-form').setAttribute('data-listener', 'true');
                document.getElementById('edit-profile-form').addEventListener('submit', guardarPerfil);
                
                // Cerrar modal al hacer clic fuera
                document.getElementById('edit-profile-modal').setAttribute('data-listener', 'true');
                document.getElementById('edit-profile-modal').addEventListener('click', function(e) {
                    if (e.target === this) {
                        cerrarModalEdicion();
                    }
                });
            }
        } else {
            // Usuario no encontrado, redirigir a crear perfil
            window.location.href = '../perfil/perfil.html';
        }
    } else {
        // No hay usuario autenticado
        window.location.href = '../index.html';
    }
});

