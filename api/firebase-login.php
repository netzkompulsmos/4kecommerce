<?php
declare(strict_types=1);

require_once __DIR__ . '/google-auth.php';

if (session_status() !== PHP_SESSION_ACTIVE) {
    session_start();
}

$apiKey = trim((string) (applicationConfigValue('FIREBASE_API_KEY') ?? ''));
$authDomain = trim((string) (applicationConfigValue('FIREBASE_AUTH_DOMAIN') ?? ''));
$projectId = trim((string) (applicationConfigValue('FIREBASE_PROJECT_ID') ?? ''));
$appId = trim((string) (applicationConfigValue('FIREBASE_APP_ID') ?? ''));

if ($authDomain !== '' && strpos($authDomain, '.') === false) {
    $authDomain .= '.firebaseapp.com';
}

if (empty($_SESSION['firebase_login_csrf'])) {
    $_SESSION['firebase_login_csrf'] = bin2hex(random_bytes(32));
}
$csrfToken = $_SESSION['firebase_login_csrf'];

$configurationComplete = $apiKey !== '' && $authDomain !== '' && $projectId !== '' && $appId !== '';
?>
<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, minimum-scale=0.75, maximum-scale=1.0">
    <title>Sign in with Google | 4K STORE</title>
    <style>
        body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #f4f6f8; font-family: Arial, sans-serif; }
        .login-card { width: min(420px, calc(100% - 40px)); padding: 32px; box-sizing: border-box; text-align: center; background: #fff; border-radius: 16px; box-shadow: 0 12px 40px rgba(0,0,0,.12); }
        button { width: 100%; border: 0; border-radius: 8px; padding: 14px 18px; background: #4285f4; color: #fff; font-size: 16px; cursor: pointer; }
        button:disabled { cursor: wait; opacity: .65; }
        #status { min-height: 22px; margin-top: 16px; color: #b42318; }
    </style>
</head>
<body>
    <div class="login-card">
        <h1>Sign in to 4K STORE</h1>
        <p>Use your Google account.</p>
        <button id="googleLogin" type="button"<?= $configurationComplete ? '' : ' disabled' ?>>Continue with Google</button>
        <div id="status" role="status" aria-live="polite"></div>
    </div>
    <script type="module">
        import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js';
        import { getAuth, GoogleAuthProvider, signInWithPopup } from 'https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js';

        const firebaseConfig = {
            apiKey: <?= json_encode($apiKey) ?>,
            authDomain: <?= json_encode($authDomain) ?>,
            projectId: <?= json_encode($projectId) ?>,
            appId: <?= json_encode($appId) ?>
        };
        const statusElement = document.getElementById('status');
        const loginButton = document.getElementById('googleLogin');

        if (!<?= $configurationComplete ? 'true' : 'false' ?>) {
            statusElement.textContent = 'Firebase Authentication is not configured.';
        } else {
            const app = initializeApp(firebaseConfig);
            const auth = getAuth(app);
            const provider = new GoogleAuthProvider();
            provider.setCustomParameters({ prompt: 'select_account' });

            loginButton.addEventListener('click', async () => {
                loginButton.disabled = true;
                statusElement.textContent = 'Opening Google sign-in...';
                try {
                    const result = await signInWithPopup(auth, provider);
                    const idToken = await result.user.getIdToken();
                    const response = await fetch('firebase-session.php', {
                        method: 'POST',
                        credentials: 'same-origin',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            idToken,
                            csrfToken: <?= json_encode($csrfToken) ?>
                        })
                    });
                    const payload = await response.json();
                    if (!response.ok || !payload.success) {
                        throw new Error(payload.error || 'Firebase login failed.');
                    }
                    window.location.assign(payload.redirect || '../home/profile.php?login_success=1');
                } catch (error) {
                    const firebaseMessages = {
                        'auth/configuration-not-found': 'Google sign-in is not enabled for this Firebase project. Enable Authentication > Sign-in method > Google.',
                        'auth/operation-not-allowed': 'Google is disabled in Firebase. Enable Authentication > Sign-in method > Google.',
                        'auth/unauthorized-domain': 'Add localhost and 127.0.0.1 to Authentication > Settings > Authorized domains.',
                        'auth/popup-blocked': 'Allow popups for localhost, then try again.',
                        'auth/popup-closed-by-user': 'Google sign-in was cancelled.'
                    };
                    statusElement.textContent = firebaseMessages[error.code] || error.message || 'Google sign-in failed.';
                    loginButton.disabled = false;
                }
            });
        }
    </script>
</body>
</html>
