import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js';
import { getAuth, GoogleAuthProvider, signInWithPopup } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js';

const firebaseConfig = {
    apiKey: "AIzaSyAwH5zLb6VkMaEOqPeyFhkm5e2_6UIsvTo",
    authDomain: "ecommerce-def81.firebaseapp.com",
    projectId: "ecommerce-def81",
    appId: "1:963939000984:web:876e278c922757849b66ed"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const provider = new GoogleAuthProvider();
provider.setCustomParameters({ prompt: 'select_account' });

const modal = document.getElementById('firebaseLoginModal');
const statusElement = document.querySelector('[data-firebase-login-status]');
const googleButton = document.querySelector('[data-firebase-google-login]');

function openLoginModal() {
    if (!modal) return;
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    googleButton?.focus();
}

function closeLoginModal() {
    if (!modal) return;
    modal.hidden = true;
    document.body.style.overflow = '';
}

async function signInWithGoogle() {
    if (!googleButton || !statusElement) return;
    googleButton.disabled = true;
    statusElement.textContent = 'Opening Google account chooser...';
    try {
        const result = await signInWithPopup(auth, provider);
        const idToken = await result.user.getIdToken();
        const response = await fetch('../api/firebase-session.php', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                idToken,
                csrfToken: window.firebaseLoginCsrfToken || ''
            })
        });
        const payload = await response.json();
        if (!response.ok || !payload.success) {
            throw new Error(payload.error || 'Firebase login failed.');
        }
        window.location.assign(payload.redirect || 'profile.php?login_success=1');
    } catch (error) {
        const messages = {
            'auth/operation-not-allowed': 'Google is disabled in Firebase. Enable Google sign-in first.',
            'auth/configuration-not-found': 'Google sign-in is not configured for this Firebase project.',
            'auth/unauthorized-domain': 'Add localhost and 127.0.0.1 to Firebase Authorized domains.',
            'auth/popup-blocked': 'Allow popups for localhost and try again.',
            'auth/popup-closed-by-user': 'Google sign-in was cancelled.'
        };
        statusElement.textContent = messages[error.code] || error.message || 'Google sign-in failed.';
        googleButton.disabled = false;
    }
}

document.querySelectorAll('[data-firebase-login]').forEach(link => {
    link.addEventListener('click', event => {
        event.preventDefault();
        openLoginModal();
        signInWithGoogle();
    });
});

googleButton?.addEventListener('click', signInWithGoogle);
document.querySelectorAll('[data-firebase-modal-close]').forEach(element => {
    element.addEventListener('click', closeLoginModal);
});
document.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeLoginModal();
});
