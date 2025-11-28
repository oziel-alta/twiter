import { auth, provider, signInWithPopup, onAuthStateChanged } from './app.js';

// Guardar correo en localStorage (para uso futuro si es necesario)
function saveEmail(email) {
    const savedEmails = JSON.parse(localStorage.getItem('twiter_saved_emails') || '[]');
    if (!savedEmails.includes(email)) {
        savedEmails.push(email);
        localStorage.setItem('twiter_saved_emails', JSON.stringify(savedEmails));
    }
}

// Verificar si el usuario existe en la base de datos
async function verificarUsuario(email) {
    try {
        const response = await fetch('conexion/verificar_usuario.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ email: email })
        });
        
        const result = await response.json();
        return result;
    } catch (error) {
        console.error('Error al verificar usuario:', error);
        return { success: false, existe: false };
    }
}

// Iniciar sesión con Google
async function signInWithGoogle() {
    const loading = document.getElementById('loading');
    const errorMessage = document.getElementById('error-message');
    const googleBtn = document.getElementById('google-login-btn');
    
    try {
        loading.style.display = 'block';
        errorMessage.textContent = '';
        googleBtn.disabled = true;
        
        const result = await signInWithPopup(auth, provider);
        const user = result.user;
        
        // Guardar el correo en localStorage
        if (user.email) {
            saveEmail(user.email);
        }
        
        // Verificar si el usuario existe en la base de datos
        const verificacion = await verificarUsuario(user.email);
        
        if (verificacion.success && verificacion.existe) {
            // Usuario existente - redirigir al muro de inicio
            window.location.href = 'inicio/inicio.html';
        } else {
            // Usuario nuevo - redirigir a perfil para completar registro
            window.location.href = 'perfil/perfil.html';
        }
        
    } catch (error) {
        console.error('Error al iniciar sesión:', error);
        errorMessage.textContent = 'Error al iniciar sesión: ' + error.message;
        loading.style.display = 'none';
        googleBtn.disabled = false;
    }
}

// Verificar si ya hay una sesión activa
onAuthStateChanged(auth, async (user) => {
    if (user) {
        // Verificar si el usuario existe en la base de datos
        const verificacion = await verificarUsuario(user.email);
        
        if (verificacion.success && verificacion.existe) {
            // Usuario existente - redirigir al muro de inicio
            window.location.href = 'inicio/inicio.html';
        } else {
            // Usuario nuevo - redirigir a perfil para completar registro
            window.location.href = 'perfil/perfil.html';
        }
    }
    // Ya no mostramos la lista de correos, solo el botón de login
});

// Event listeners
document.addEventListener('DOMContentLoaded', () => {
    const googleBtn = document.getElementById('google-login-btn');
    if (googleBtn) {
        googleBtn.addEventListener('click', signInWithGoogle);
    }
});

