<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');

require_once __DIR__ . '/google-auth.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'error' => 'Method not allowed.']);
    exit;
}

if (session_status() !== PHP_SESSION_ACTIVE) {
    session_start();
}

$currentUser = getCurrentUser($conn);
if ($currentUser === null) {
    http_response_code(401);
    echo json_encode(['success' => false, 'error' => 'Please sign in before adding a card.']);
    exit;
}

$body = json_decode((string) file_get_contents('php://input'), true);
$submittedToken = is_array($body) ? (string) ($body['csrf_token'] ?? '') : '';
$sessionToken = (string) ($_SESSION['profile_csrf_token'] ?? '');
if ($submittedToken === '' || $sessionToken === '' || !hash_equals($sessionToken, $submittedToken)) {
    http_response_code(403);
    echo json_encode(['success' => false, 'error' => 'The profile session expired. Refresh and try again.']);
    exit;
}

$apiKey = trim((string) (applicationConfigValue('CANADIA_API_KEY') ?? ''));
$apiUrl = trim((string) (applicationConfigValue('CANADIA_API_URL') ?? ''));
$callbackUrl = trim((string) (applicationConfigValue('CANADIA_CARD_CALLBACK_URL') ?? ''));

if (!ensureAccountPaymentMethodsSchema($conn) || $apiKey === '' || $apiUrl === '' || $callbackUrl === '') {
    http_response_code(503);
    echo json_encode([
        'success' => false,
        'error' => 'Stripe card checkout is not configured.'
    ]);
    exit;
}

http_response_code(503);
echo json_encode([
    'success' => false,
    'error' => 'Stripe-hosted card setup is not available.'
]);
