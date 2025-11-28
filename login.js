import { auth, provider, signInWithPopup, onAuthStateChanged } from './app.js';

// Lista de correos disponibles para iniciar sesión
// Puedes agregar más correos aquí
const availableEmails = [
    'usuario1@gmail.com',
    'usuario2@gmail.com',
    'usuario3@gmail.com'
];

// Cargar correos guardados del localStorage
function loadSavedEmails() {
    const savedEmails = JSON.parse(localStorage.getItem('twiter_saved_emails') || '[]');
    return savedEmails;
}

// Guardar correo en localStorage
function saveEmail(email) {
    const savedEmails = loadSavedEmails();
    if (!savedEmails.includes(email)) {
        savedEmails.push(email);
        localStorage.setItem('twiter_saved_emails', JSON.stringify(savedEmails));
    }
}

// Mostrar lista de correos disponibles
function displayEmails() {
    const emailList = document.getElementById('email-list');
    const savedEmails = loadSavedEmails();
    const allEmails = [...new Set([...availableEmails, ...savedEmails])];
    
    if (allEmails.length === 0) {
        emailList.innerHTML = '<li class="no-emails">No hay correos guardados. Inicia sesión con Google para agregar uno.</li>';
        return;
    }
    
    emailList.innerHTML = allEmails.map(email => `
        <li class="email-item">
            <span class="email-icon">📧</span>
            <span class="email-text">${email}</span>
        </li>
    `).join('');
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
    } else {
        // Mostrar correos disponibles
        displayEmails();
    }
});

// Event listeners
document.addEventListener('DOMContentLoaded', () => {
    const googleBtn = document.getElementById('google-login-btn');
    if (googleBtn) {
        googleBtn.addEventListener('click', signInWithGoogle);
    }
});

