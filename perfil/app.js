import { auth, onAuthStateChanged, signOut } from '../app.js';

let currentUser = null;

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
        reader.onload = () => {
            const base64 = reader.result;
            resolve(base64);
        };
        reader.onerror = error => reject(error);
        reader.readAsDataURL(file);
    });
}

// Función para mostrar preview de la imagen
function handleImagePreview(input) {
    const preview = document.getElementById('photo-preview');
    const file = input.files[0];
    
    if (file) {
        // Validar tamaño (máximo 5MB)
        const maxSize = 5 * 1024 * 1024; // 5MB en bytes
        if (file.size > maxSize) {
            showError('La imagen es demasiado grande. Máximo 5MB.');
            input.value = '';
            return;
        }
        
        // Validar tipo de archivo
        if (!file.type.startsWith('image/')) {
            showError('Por favor selecciona un archivo de imagen válido.');
            input.value = '';
            return;
        }
        
        const reader = new FileReader();
        reader.onload = (e) => {
            preview.innerHTML = `<img src="${e.target.result}" alt="Preview" class="preview-image">`;
        };
        reader.readAsDataURL(file);
    } else {
        preview.innerHTML = `
            <div class="photo-placeholder">
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"></path>
                    <circle cx="12" cy="13" r="4"></circle>
                </svg>
                <span class="photo-text">Haz clic para subir</span>
                <span class="photo-hint">PNG, JPG hasta 5MB</span>
            </div>
        `;
    }
}

// Función para toggle de contraseña
function setupPasswordToggle() {
    const toggleBtn = document.getElementById('toggle-password');
    const passwordInput = document.getElementById('contrasena');
    
    if (toggleBtn && passwordInput) {
        toggleBtn.addEventListener('click', () => {
            const type = passwordInput.getAttribute('type') === 'password' ? 'text' : 'password';
            passwordInput.setAttribute('type', type);
            
            // Cambiar icono
            const eyeIcon = toggleBtn.querySelector('.eye-icon');
            if (type === 'text') {
                eyeIcon.innerHTML = `
                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
                    <line x1="1" y1="1" x2="23" y2="23"></line>
                `;
            } else {
                eyeIcon.innerHTML = `
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                    <circle cx="12" cy="12" r="3"></circle>
                `;
            }
        });
    }
}

// Mostrar mensaje de error
function showError(message) {
    const errorDiv = document.getElementById('error-message');
    const successDiv = document.getElementById('success-message');
    errorDiv.textContent = message;
    errorDiv.style.display = 'block';
    successDiv.style.display = 'none';
    
    // Scroll suave al mensaje de error
    errorDiv.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// Mostrar mensaje de éxito
function showSuccess(message) {
    const errorDiv = document.getElementById('error-message');
    const successDiv = document.getElementById('success-message');
    successDiv.textContent = message;
    successDiv.style.display = 'block';
    errorDiv.style.display = 'none';
    
    // Scroll suave al mensaje de éxito
    successDiv.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// Ocultar mensajes
function hideMessages() {
    document.getElementById('error-message').style.display = 'none';
    document.getElementById('success-message').style.display = 'none';
}

// Manejar cerrar sesión
async function handleLogout() {
    if (confirm('¿Estás seguro de que deseas cerrar sesión?')) {
        try {
            await signOut(auth);
            window.location.href = '../index.html';
        } catch (error) {
            console.error('Error al cerrar sesión:', error);
            showError('Error al cerrar sesión: ' + error.message);
        }
    }
}

// Manejar envío del formulario
async function handleFormSubmit(e) {
    e.preventDefault();
    hideMessages();
    
    const submitBtn = document.getElementById('submit-btn');
    const submitText = document.getElementById('submit-text');
    const submitLoading = document.getElementById('submit-loading');
    
    try {
        // Deshabilitar botón y mostrar loading
        submitBtn.disabled = true;
        submitText.style.display = 'none';
        submitLoading.style.display = 'flex';
        
        // Obtener valores del formulario
        const nombre = document.getElementById('nombre').value.trim();
        const email = document.getElementById('email').value;
        const contrasena = document.getElementById('contrasena').value;
        const fotoInput = document.getElementById('foto_perfil');
        
        // Validaciones
        if (!nombre || nombre.length < 3) {
            throw new Error('El nombre de usuario debe tener al menos 3 caracteres.');
        }
        
        if (!contrasena || contrasena.length < 6) {
            throw new Error('La contraseña debe tener al menos 6 caracteres.');
        }
        
        if (!fotoInput.files || fotoInput.files.length === 0) {
            throw new Error('Por favor selecciona una foto de perfil.');
        }
        
        // Convertir imagen a base64
        const fotoBase64 = await convertImageToBase64(fotoInput.files[0]);
        
        // Preparar datos para enviar
        const formData = {
            nombre: nombre,
            email: email,
            contrasena: contrasena,
            foto_perfil: fotoBase64
        };
        
        // Enviar al servidor
        const response = await fetch('../conexion/guardar_perfil.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(formData)
        });
        
        const result = await response.json();
        
        if (!response.ok) {
            throw new Error(result.message || 'Error al guardar el perfil.');
        }
        
        // Éxito
        showSuccess(result.message || '¡Perfil creado exitosamente!');
        
        // Redirigir después de 2 segundos
        setTimeout(() => {
            window.location.href = '../inicio/inicio.html';
        }, 2000);
        
    } catch (error) {
        console.error('Error:', error);
        showError(error.message || 'Error al crear el perfil. Por favor intenta nuevamente.');
    } finally {
        // Habilitar botón y ocultar loading
        submitBtn.disabled = false;
        submitText.style.display = 'inline-block';
        submitLoading.style.display = 'none';
    }
}

// Verificar autenticación y cargar datos del usuario
onAuthStateChanged(auth, (user) => {
    const logoutBtn = document.getElementById('logout-btn');
    const profileForm = document.getElementById('profile-form');
    
    if (user) {
        currentUser = user;
        
        // Autocompletar email
        const emailInput = document.getElementById('email');
        emailInput.value = user.email;
        
        // Event listener para preview de imagen
        const fotoInput = document.getElementById('foto_perfil');
        fotoInput.addEventListener('change', () => handleImagePreview(fotoInput));
        
        // Configurar toggle de contraseña
        setupPasswordToggle();
        
        // Event listener para el formulario
        profileForm.addEventListener('submit', handleFormSubmit);
        
        // Event listener para cerrar sesión en el header
        if (logoutBtn) {
            logoutBtn.addEventListener('click', handleLogout);
        }
        
    } else {
        // No hay usuario autenticado - redirigir al login
        window.location.href = '../index.html';
    }
});
