<?php
declare(strict_types=1);

require_once __DIR__ . '/google-auth.php';

header('Content-Type: application/json');

if (session_status() !== PHP_SESSION_ACTIVE) {
    session_start();
}

$body = json_decode((string) file_get_contents('php://input'), true);
$idToken = is_array($body) ? trim((string) ($body['idToken'] ?? '')) : '';
$csrfToken = is_array($body) ? (string) ($body['csrfToken'] ?? '') : '';

if (
    $idToken === ''
    || empty($_SESSION['firebase_login_csrf'])
    || !hash_equals((string) $_SESSION['firebase_login_csrf'], $csrfToken)
) {
    http_response_code(400);
    echo json_encode(['success' => false, 'error' => 'Invalid Firebase login request.']);
    exit;
}
unset($_SESSION['firebase_login_csrf']);

$apiKey = trim((string) (applicationConfigValue('FIREBASE_API_KEY') ?? ''));
$projectId = trim((string) (applicationConfigValue('FIREBASE_PROJECT_ID') ?? ''));
if ($apiKey === '' || $projectId === '') {
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => 'Firebase Authentication is not configured.']);
    exit;
}

$endpoint = 'https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=' . urlencode($apiKey);
$curl = curl_init($endpoint);
curl_setopt_array($curl, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_POST => true,
    CURLOPT_HTTPHEADER => ['Content-Type: application/json'],
    CURLOPT_POSTFIELDS => json_encode(['idToken' => $idToken]),
    CURLOPT_TIMEOUT => 15,
]);
$response = curl_exec($curl);
$httpCode = (int) curl_getinfo($curl, CURLINFO_HTTP_CODE);
curl_close($curl);

if ($httpCode !== 200 || $response === false) {
    http_response_code(401);
    echo json_encode(['success' => false, 'error' => 'Firebase could not verify this Google account.']);
    exit;
}

$firebaseData = json_decode($response, true);
$firebaseUser = is_array($firebaseData['users'][0] ?? null) ? $firebaseData['users'][0] : null;
if (
    !$firebaseUser
    || empty($firebaseUser['localId'])
    || empty($firebaseUser['email'])
    || empty($firebaseUser['emailVerified'])
) {
    http_response_code(401);
    echo json_encode(['success' => false, 'error' => 'The Google account email could not be verified.']);
    exit;
}

$profile = [
    'id' => (string) $firebaseUser['localId'],
    'email' => (string) $firebaseUser['email'],
    'name' => (string) ($firebaseUser['displayName'] ?? $firebaseUser['email']),
    'picture' => $firebaseUser['photoUrl'] ?? null,
];

$userId = createOrUpdateGoogleUser($conn, $profile);
if ($userId === null) {
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => 'Could not create or update the user account.']);
    exit;
}

$sessionToken = createUserSession($conn, $userId);
if ($sessionToken === null) {
    http_response_code(500);
    echo json_encode(['success' => false, 'error' => 'Could not create the login session.']);
    exit;
}
recordAccountLoginHistory($conn, $userId);

$redirect = '../home/profile.php?login_success=1';

$pendingCheckoutItem = $_SESSION['pending_checkout_item'] ?? null;
$pendingCheckoutExpires = $_SESSION['pending_checkout_item_expires'] ?? 0;
$hasPendingCheckout = false;
if (
    is_string($pendingCheckoutItem)
    && ctype_digit($pendingCheckoutItem)
    && (int) $pendingCheckoutItem > 0
    && is_int($pendingCheckoutExpires)
    && $pendingCheckoutExpires >= time()
) {
    unset($_SESSION['pending_checkout_item'], $_SESSION['pending_checkout_item_expires']);
    $hasPendingCheckout = true;
    $redirect = '../home/index.php?item=' . rawurlencode($pendingCheckoutItem);
}

$adminEmails = array_filter(array_map(
    'strtolower',
    array_map('trim', explode(',', applicationConfigValue('ADMIN_GOOGLE_EMAILS') ?? ''))
));
$isAdmin = !$hasPendingCheckout
    && in_array(strtolower(trim((string) $firebaseUser['email'])), $adminEmails, true);
if ($isAdmin) {
    $adminStmt = $conn->prepare(
        "SELECT id, username FROM admins WHERE is_active = 1 AND role = 'admin' ORDER BY id ASC LIMIT 1"
    );
    if ($adminStmt && $adminStmt->execute()) {
        $adminRow = $adminStmt->get_result()->fetch_assoc();
        $adminStmt->close();
        if ($adminRow) {
            $_SESSION['pending_admin_id'] = (int) $adminRow['id'];
            $_SESSION['pending_admin_username'] = (string) $adminRow['username'];
            $_SESSION['pending_admin_token'] = bin2hex(random_bytes(32));
            $bridgeExpiry = date('Y-m-d H:i:s', time() + 90);
            $bridgeStatement = $conn->prepare(
                'INSERT INTO account_sessions (account_id, session_token, expires_at) VALUES (?, ?, ?)'
            );
            if ($bridgeStatement) {
                $bridgeStatement->bind_param(
                    'iss',
                    $userId,
                    $_SESSION['pending_admin_token'],
                    $bridgeExpiry
                );
                $bridgeStatement->execute();
                $bridgeStatement->close();
            }
            $redirect = '../admin/google-bridge.php?token=' . rawurlencode($_SESSION['pending_admin_token']);
        }
    }
}

echo json_encode(['success' => true, 'redirect' => $redirect]);
