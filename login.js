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
        
        // Redirigir a perfil.html
        window.location.href = 'perfil/perfil.html';
        
    } catch (error) {
        console.error('Error al iniciar sesión:', error);
        errorMessage.textContent = 'Error al iniciar sesión: ' + error.message;
        loading.style.display = 'none';
        googleBtn.disabled = false;
    }
}

// Verificar si ya hay una sesión activa
onAuthStateChanged(auth, (user) => {
    if (user) {
        // Si ya hay una sesión activa, redirigir a perfil
        window.location.href = 'perfil/perfil.html';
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

