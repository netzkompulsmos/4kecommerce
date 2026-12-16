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

$secretKey = trim((string) (applicationConfigValue('STRIPE_SECRET_KEY') ?? ''));
if ($secretKey === '' || !str_starts_with($secretKey, 'sk_')) {
    http_response_code(503);
    echo json_encode(['success' => false, 'error' => 'Stripe card setup is not configured.']);
    exit;
}

$scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
$host = $_SERVER['HTTP_HOST'] ?? '127.0.0.1:8000';
$baseUrl = $scheme . '://' . $host;

$customerId = '';
$customerLookup = $conn->prepare('SELECT stripe_customer_id FROM account WHERE id = ? LIMIT 1');
if ($customerLookup) {
    $accountId = (int) $currentUser['id'];
    $customerLookup->bind_param('i', $accountId);
    if ($customerLookup->execute()) {
        $customerRow = $customerLookup->get_result()->fetch_assoc();
        $customerId = trim((string) ($customerRow['stripe_customer_id'] ?? ''));
    }
    $customerLookup->close();
}

if ($customerId === '') {
    $createPost = [
        'email' => (string) ($currentUser['email'] ?? ''),
        'name' => (string) ($currentUser['name'] ?? ''),
        'metadata[account_id]' => (string) $currentUser['id'],
    ];
    $curl = curl_init('https://api.stripe.com/v1/customers');
    curl_setopt_array($curl, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_POST => true,
        CURLOPT_POSTFIELDS => http_build_query($createPost),
        CURLOPT_USERPWD => $secretKey . ':',
        CURLOPT_TIMEOUT => 30,
    ]);
    $response = curl_exec($curl);
    $httpCode = (int) curl_getinfo($curl, CURLINFO_HTTP_CODE);
    curl_close($curl);
    $customer = is_string($response) ? json_decode($response, true) : null;
    if ($httpCode < 200 || $httpCode >= 300 || !is_array($customer) || empty($customer['id'])) {
        http_response_code(502);
        echo json_encode(['success' => false, 'error' => 'Could not create the secure card customer.']);
        exit;
    }
    $customerId = (string) $customer['id'];
    ensureAccountPaymentMethodsSchema($conn);
    $saveCustomer = $conn->prepare('UPDATE account SET stripe_customer_id = ? WHERE id = ?');
    if ($saveCustomer) {
        $accountId = (int) $currentUser['id'];
        $saveCustomer->bind_param('si', $customerId, $accountId);
        $saveCustomer->execute();
        $saveCustomer->close();
    }
}

$post = [
    'mode' => 'setup',
    'allowed_payment_method_types[0]' => 'card',
    'customer' => $customerId,
    'ui_mode' => 'embedded_page',
    'redirect_on_completion' => 'always',
    'return_url' => $baseUrl . '/api/stripe-card-success.php?session_id={CHECKOUT_SESSION_ID}',
];
$curl = curl_init('https://api.stripe.com/v1/checkout/sessions');
curl_setopt_array($curl, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_POST => true,
    CURLOPT_POSTFIELDS => http_build_query($post),
    CURLOPT_USERPWD => $secretKey . ':',
    CURLOPT_TIMEOUT => 30,
]);
$response = curl_exec($curl);
$httpCode = (int) curl_getinfo($curl, CURLINFO_HTTP_CODE);
curl_close($curl);
$session = is_string($response) ? json_decode($response, true) : null;
if ($httpCode < 200 || $httpCode >= 300 || !is_array($session) || empty($session['client_secret'])) {
    $stripeMessage = is_array($session['error'] ?? null)
        ? trim((string) ($session['error']['message'] ?? ''))
        : '';
    http_response_code(502);
    echo json_encode([
        'success' => false,
        'error' => $stripeMessage !== ''
            ? $stripeMessage
            : 'Could not open secure Stripe card setup.'
    ]);
    exit;
}
echo json_encode([
    'success' => true,
    'client_secret' => (string) ($session['client_secret'] ?? ''),
]);
