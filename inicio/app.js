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

// Función para comprimir imagen
function compressImage(file, maxWidth = 1920, maxHeight = 1080, quality = 0.8) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            const img = new Image();
            img.onload = () => {
                // Calcular nuevas dimensiones manteniendo la proporción
                let width = img.width;
                let height = img.height;
                
                if (width > maxWidth || height > maxHeight) {
                    const ratio = Math.min(maxWidth / width, maxHeight / height);
                    width = width * ratio;
                    height = height * ratio;
                }
                
                // Crear canvas para redimensionar y comprimir
                const canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                
                // Dibujar imagen redimensionada
                ctx.drawImage(img, 0, 0, width, height);
                
                // Convertir a base64 con compresión
                const compressedBase64 = canvas.toDataURL('image/jpeg', quality);
                resolve(compressedBase64);
            };
            img.onerror = reject;
            img.src = e.target.result;
        };
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

// Función para convertir imagen a base64 (con compresión)
function convertImageToBase64(file) {
    // Si es una imagen, comprimirla primero
    if (file.type.startsWith('image/')) {
        return compressImage(file);
    }
    // Si no es imagen, convertir normalmente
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

// Variable para almacenar el ID del usuario del perfil que se está viendo
let viewingUserId = null;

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
            <div class="post-avatar" onclick="verPerfilUsuario(${post.usuario_id})" style="cursor: pointer;">
                <img src="${fotoPerfil}" alt="${post.nombre_usuario}">
            </div>
            <div class="post-info">
                <div class="post-author" onclick="verPerfilUsuario(${post.usuario_id})" style="cursor: pointer;">${post.nombre_usuario}</div>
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

// Cargar comentarios de un post (mostrando solo los primeros 3)
async function cargarComentarios(publicacionId, showAll = false) {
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
            const comentarios = result.comentarios;
            const mostrarComentarios = showAll ? comentarios : comentarios.slice(0, 3);
            const hayMas = comentarios.length > 3 && !showAll;
            
            const comentariosHTML = mostrarComentarios.map(comentario => {
                const fotoPerfil = comentario.foto_perfil || 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDgiIGhlaWdodD0iNDgiIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSIjOTk5IiBzdHJva2Utd2lkdGg9IjIiPjxwYXRoIGQ9Ik0yMCAyMXYtMmE0IDQgMCAwIDAtNC00SDhhNCA0IDAgMCAwLTQgNHYyIj48L3BhdGg+PGNpcmNsZSBjeD0iMTIiIGN5PSI3IiByPSI0Ij48L2NpcmNsZT48L3N2Zz4=';
                return `
                    <div class="comment-item">
                        <div class="comment-avatar" onclick="verPerfilUsuario(${comentario.usuario_id})" style="cursor: pointer;">
                            <img src="${fotoPerfil}" alt="${comentario.nombre_usuario}">
                        </div>
                        <div class="comment-content-wrapper">
                            <div class="comment-header">
                                <span class="comment-author" onclick="verPerfilUsuario(${comentario.usuario_id})" style="cursor: pointer;">${comentario.nombre_usuario}</span>
                                <span class="comment-time">${tiempoRelativo(comentario.timestamp_comentario)}</span>
                            </div>
                            <div class="comment-text">${comentario.contenido}</div>
                        </div>
                    </div>
                `;
            }).join('');
            
            let botonVerMas = '';
            if (hayMas) {
                botonVerMas = `
                    <button class="view-more-comments-btn" onclick="abrirModalComentarios(${publicacionId})">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
                        </svg>
                        <span>Ver todos los comentarios (${comentarios.length})</span>
                    </button>
                `;
            }
            
            commentsList.innerHTML = comentariosHTML + botonVerMas;
            commentsList.dataset.totalComentarios = comentarios.length;
            commentsList.dataset.publicacionId = publicacionId;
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
            // Recargar comentarios en el post
            cargarComentarios(publicacionId);
            
            // Si el modal de comentarios está abierto, actualizarlo también
            const commentsModal = document.getElementById('comments-modal');
            if (commentsModal.style.display === 'flex' && 
                commentsModal.dataset.publicacionId == publicacionId) {
                await abrirModalComentarios(publicacionId);
            }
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

// Cargar perfil de usuario (propio o de otro usuario)
async function cargarPerfil(usuarioId = null) {
    // Si se pasa un usuarioId específico, usarlo; de lo contrario usar currentUserId
    const userId = usuarioId !== null && usuarioId !== undefined ? usuarioId : currentUserId;
    if (!userId) return;
    
    viewingUserId = userId;
    const esMiPerfil = userId === currentUserId;
    
    const loadingContainer = document.getElementById('loading-profile-posts');
    const postsContainer = document.getElementById('profile-posts-container');
    const noPosts = document.getElementById('no-profile-posts');
    const editBtn = document.getElementById('edit-profile-btn');
    const backBtn = document.getElementById('back-to-feed-btn');
    const postsTitle = document.getElementById('profile-posts-title');
    
    try {
        // Limpiar completamente el contenedor antes de cargar
        loadingContainer.style.display = 'flex';
        postsContainer.innerHTML = '';
        noPosts.style.display = 'none';
        
        // Asegurarse de que no haya posts residuales
        while (postsContainer.firstChild) {
            postsContainer.removeChild(postsContainer.firstChild);
        }
        
        const response = await fetch('../conexion/obtener_perfil.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ usuario_id: userId })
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
            } else {
                avatarLarge.innerHTML = `
                    <div class="avatar-placeholder">
                        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                            <circle cx="12" cy="7" r="4"></circle>
                        </svg>
                    </div>
                `;
            }
            
            // Actualizar foto de portada
            const coverPhoto = document.getElementById('cover-photo');
            if (result.usuario.foto_portada) {
                coverPhoto.innerHTML = `<img src="${result.usuario.foto_portada}" alt="Portada">`;
            } else {
                coverPhoto.innerHTML = `
                    <div class="cover-placeholder">
                        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                            <circle cx="8.5" cy="8.5" r="1.5"></circle>
                            <polyline points="21 15 16 10 5 21"></polyline>
                        </svg>
                    </div>
                `;
            }
            
            // Mostrar/ocultar botones según si es mi perfil o no
            if (esMiPerfil) {
                editBtn.style.display = 'flex';
                backBtn.style.display = 'none';
                postsTitle.textContent = 'Mis Publicaciones';
            } else {
                editBtn.style.display = 'none';
                backBtn.style.display = 'flex';
                postsTitle.textContent = `Publicaciones de ${result.usuario.nombre}`;
            }
            
            // Cargar publicaciones del perfil
            // Filtrar solo los posts del usuario específico (validación adicional en el frontend)
            const postsDelUsuario = result.publicaciones ? result.publicaciones.filter(post => {
                const postUserId = parseInt(post.usuario_id);
                const targetUserId = parseInt(userId);
                return postUserId === targetUserId;
            }) : [];
            
            if (postsDelUsuario && postsDelUsuario.length > 0) {
                postsDelUsuario.forEach(post => {
                    // Validación adicional: asegurar que el post pertenezca al usuario correcto
                    const postUserId = parseInt(post.usuario_id);
                    const targetUserId = parseInt(userId);
                    if (postUserId === targetUserId) {
                        const postElement = crearPostElement(post);
                        postsContainer.appendChild(postElement);
                        cargarComentarios(post.id_publicacion);
                    }
                });
            } else {
                noPosts.style.display = 'flex';
                if (!esMiPerfil) {
                    noPosts.querySelector('p').textContent = `${result.usuario.nombre} no ha publicado nada aún`;
                }
            }
        }
    } catch (error) {
        console.error('Error al cargar perfil:', error);
        loadingContainer.style.display = 'none';
        postsContainer.innerHTML = '<div class="error-message">Error al cargar el perfil</div>';
    }
}

// Ver perfil de otro usuario
window.verPerfilUsuario = function(usuarioId) {
    if (!usuarioId) return;
    
    // Establecer viewingUserId antes de cambiar la vista
    if (usuarioId === currentUserId) {
        viewingUserId = null; // Perfil propio
    } else {
        viewingUserId = usuarioId; // Perfil de otro usuario
    }
    
    // Cambiar a la vista de perfil
    document.getElementById('muro-view').classList.remove('active');
    document.getElementById('perfil-view').classList.add('active');
    document.getElementById('inicio-btn').classList.remove('active');
    document.getElementById('perfil-btn').classList.add('active');
    
    // Cargar el perfil del usuario específico
    cargarPerfil(usuarioId);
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

// Crear nuevo post
async function crearPost(e) {
    e.preventDefault();
    
    if (!currentUserId) {
        alert('Debes iniciar sesión para publicar');
        return;
    }
    
    const submitBtn = document.getElementById('submit-post-btn');
    const submitText = document.getElementById('submit-text');
    const submitLoading = document.getElementById('submit-loading');
    const errorMsg = document.getElementById('post-error-message');
    const successMsg = document.getElementById('post-success-message');
    const contenidoInput = document.getElementById('post-contenido');
    const imagenInput = document.getElementById('post-imagen');
    
    const contenido = contenidoInput.value.trim();
    
    if (!contenido) {
        errorMsg.textContent = 'El contenido no puede estar vacío';
        errorMsg.style.display = 'block';
        return;
    }
    
    try {
        submitBtn.disabled = true;
        submitText.style.display = 'none';
        submitLoading.style.display = 'inline-flex';
        errorMsg.style.display = 'none';
        successMsg.style.display = 'none';
        
        const datos = {
            contenido: contenido,
            usuario_id: currentUserId
        };
        
        // Convertir imagen a base64 si se seleccionó
        if (imagenInput.files.length > 0) {
            datos.imagen = await convertImageToBase64(imagenInput.files[0]);
        }
        
        const response = await fetch('../conexion/crear_publicacion.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(datos)
        });
        
        const result = await response.json();
        
        if (result.success) {
            successMsg.textContent = 'Publicación creada exitosamente';
            successMsg.style.display = 'block';
            
            // Limpiar formulario
            contenidoInput.value = '';
            imagenInput.value = '';
            document.getElementById('preview-post-image').innerHTML = '';
            document.getElementById('preview-post-image').classList.remove('show');
            document.getElementById('char-count').textContent = '0';
            
            // Recargar publicaciones
            setTimeout(() => {
                cargarPublicaciones();
                successMsg.style.display = 'none';
            }, 1000);
        } else {
            errorMsg.textContent = result.message || 'Error al crear la publicación';
            errorMsg.style.display = 'block';
        }
    } catch (error) {
        console.error('Error al crear post:', error);
        errorMsg.textContent = 'Error al crear la publicación';
        errorMsg.style.display = 'block';
    } finally {
        submitBtn.disabled = false;
        submitText.style.display = 'inline';
        submitLoading.style.display = 'none';
    }
}

// Abrir modal de comentarios
window.abrirModalComentarios = async function(publicacionId) {
    const modal = document.getElementById('comments-modal');
    const modalTitle = document.getElementById('comments-modal-title');
    const commentsList = document.getElementById('modal-comments-list');
    const modalInput = document.getElementById('modal-comment-input');
    
    modal.style.display = 'flex';
    modal.dataset.publicacionId = publicacionId;
    modalTitle.textContent = 'Comentarios';
    
    // Cargar todos los comentarios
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
                        <div class="comment-avatar" onclick="verPerfilUsuario(${comentario.usuario_id})" style="cursor: pointer;">
                            <img src="${fotoPerfil}" alt="${comentario.nombre_usuario}">
                        </div>
                        <div class="comment-content-wrapper">
                            <div class="comment-header">
                                <span class="comment-author" onclick="verPerfilUsuario(${comentario.usuario_id})" style="cursor: pointer;">${comentario.nombre_usuario}</span>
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

// Cerrar modal de comentarios
function cerrarModalComentarios() {
    const modal = document.getElementById('comments-modal');
    modal.style.display = 'none';
    document.getElementById('modal-comment-input').value = '';
}

// Enviar comentario desde el modal
async function enviarComentarioModal() {
    const modal = document.getElementById('comments-modal');
    const publicacionId = parseInt(modal.dataset.publicacionId);
    const input = document.getElementById('modal-comment-input');
    
    if (!publicacionId || !currentUserId) return;
    
    await enviarComentario(publicacionId);
    
    // Recargar comentarios en el modal
    await abrirModalComentarios(publicacionId);
    input.value = '';
}

// Navegación entre vistas
function mostrarVista(vista) {
    document.getElementById('muro-view').classList.toggle('active', vista === 'muro');
    document.getElementById('perfil-view').classList.toggle('active', vista === 'perfil');
    
    document.getElementById('inicio-btn').classList.toggle('active', vista === 'muro');
    document.getElementById('perfil-btn').classList.toggle('active', vista === 'perfil');
    
    if (vista === 'perfil') {
        // Si no hay un usuario específico para ver, cargar el perfil propio
        // Solo cargar automáticamente si no se está cargando desde verPerfilUsuario
        if (!viewingUserId) {
            // Resetear para cargar perfil propio
            viewingUserId = null;
            cargarPerfil();
        }
        // Si viewingUserId está establecido, verPerfilUsuario se encargará de cargar el perfil
    } else if (vista === 'muro') {
        viewingUserId = null;
        cargarPublicaciones();
    }
}

// Cerrar sesión
async function cerrarSesion() {
    const result = await Swal.fire({
        title: '¿Cerrar sesión?',
        text: '¿Estás seguro de que deseas cerrar sesión?',
        icon: 'question',
        showCancelButton: true,
        confirmButtonColor: '#667eea',
        cancelButtonColor: '#6b7280',
        confirmButtonText: 'Sí, cerrar sesión',
        cancelButtonText: 'Cancelar',
        reverseButtons: true,
        customClass: {
            popup: 'swal2-popup-custom',
            confirmButton: 'swal2-confirm-custom',
            cancelButton: 'swal2-cancel-custom'
        }
    });
    
    if (result.isConfirmed) {
        try {
            await signOut(auth);
            await Swal.fire({
                title: 'Sesión cerrada',
                text: 'Has cerrado sesión exitosamente',
                icon: 'success',
                confirmButtonColor: '#667eea',
                timer: 1500,
                showConfirmButton: false
            });
            window.location.href = '../index.html';
        } catch (error) {
            console.error('Error al cerrar sesión:', error);
            await Swal.fire({
                title: 'Error',
                text: 'Error al cerrar sesión',
                icon: 'error',
                confirmButtonColor: '#667eea'
            });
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
                document.getElementById('inicio-btn').addEventListener('click', () => {
                    viewingUserId = null;
                    mostrarVista('muro');
                });
                document.getElementById('perfil-btn').setAttribute('data-listener', 'true');
                document.getElementById('perfil-btn').addEventListener('click', () => {
                    // Resetear viewingUserId para cargar siempre el perfil propio cuando se hace clic en "Mi Perfil"
                    viewingUserId = null;
                    mostrarVista('perfil');
                });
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
                document.getElementById('back-to-feed-btn').setAttribute('data-listener', 'true');
                document.getElementById('back-to-feed-btn').addEventListener('click', () => {
                    viewingUserId = null;
                    mostrarVista('muro');
                });
                
                // Formulario de crear post
                document.getElementById('create-post-form').setAttribute('data-listener', 'true');
                document.getElementById('create-post-form').addEventListener('submit', crearPost);
                document.getElementById('clear-post-btn').setAttribute('data-listener', 'true');
                document.getElementById('clear-post-btn').addEventListener('click', () => {
                    document.getElementById('post-contenido').value = '';
                    document.getElementById('post-imagen').value = '';
                    document.getElementById('preview-post-image').innerHTML = '';
                    document.getElementById('preview-post-image').classList.remove('show');
                    document.getElementById('char-count').textContent = '0';
                    document.getElementById('post-error-message').style.display = 'none';
                    document.getElementById('post-success-message').style.display = 'none';
                });
                
                // Contador de caracteres
                document.getElementById('post-contenido').addEventListener('input', function() {
                    document.getElementById('char-count').textContent = this.value.length;
                });
                
                // Preview de imagen del post
                document.getElementById('post-imagen').addEventListener('change', function(e) {
                    if (e.target.files.length > 0) {
                        const file = e.target.files[0];
                        const reader = new FileReader();
                        reader.onload = function(event) {
                            const preview = document.getElementById('preview-post-image');
                            preview.innerHTML = `<img src="${event.target.result}" alt="Preview">`;
                            preview.classList.add('show');
                        };
                        reader.readAsDataURL(file);
                    }
                });
                
                // Modal de comentarios
                document.getElementById('close-comments-modal-btn').setAttribute('data-listener', 'true');
                document.getElementById('close-comments-modal-btn').addEventListener('click', cerrarModalComentarios);
                document.getElementById('modal-comment-submit').setAttribute('data-listener', 'true');
                document.getElementById('modal-comment-submit').addEventListener('click', enviarComentarioModal);
                document.getElementById('modal-comment-input').addEventListener('keypress', function(e) {
                    if (e.key === 'Enter') {
                        enviarComentarioModal();
                    }
                });
                
                // Cerrar modales al hacer clic fuera
                document.getElementById('edit-profile-modal').setAttribute('data-listener', 'true');
                document.getElementById('edit-profile-modal').addEventListener('click', function(e) {
                    if (e.target === this) {
                        cerrarModalEdicion();
                    }
                });
                document.getElementById('comments-modal').setAttribute('data-listener', 'true');
                document.getElementById('comments-modal').addEventListener('click', function(e) {
                    if (e.target === this) {
                        cerrarModalComentarios();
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

