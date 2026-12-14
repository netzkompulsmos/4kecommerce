<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');

require_once __DIR__ . '/google-auth.php';

function canadiaRespond(int $status, array $payload): void
{
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    canadiaRespond(405, ['success' => false, 'message' => 'Method not allowed.']);
}
if (session_status() !== PHP_SESSION_ACTIVE) {
    session_start();
}

$currentUser = getCurrentUser($conn);
if ($currentUser === null) {
    canadiaRespond(401, ['success' => false, 'message' => 'Please sign in with Google before paying.']);
}

$body = json_decode((string) file_get_contents('php://input'), true);
if (!is_array($body)) {
    canadiaRespond(422, ['success' => false, 'message' => 'Invalid checkout request.']);
}

$submittedToken = (string) ($body['csrf_token'] ?? '');
$sessionToken = (string) ($_SESSION['order_csrf_token'] ?? '');
if ($submittedToken === '' || $sessionToken === '' || !hash_equals($sessionToken, $submittedToken)) {
    canadiaRespond(403, ['success' => false, 'message' => 'The checkout session expired. Please reopen the cart.']);
}

$apiKey = trim((string) (applicationConfigValue('CANADIA_API_KEY') ?? ''));
$apiUrl = rtrim(trim((string) (applicationConfigValue('CANADIA_API_URL') ?? '')), '/');
$username = trim((string) (applicationConfigValue('CANADIA_USERNAME') ?? ''));
$password = (string) (applicationConfigValue('CANADIA_PASSWORD') ?? '');
$merchantId = trim((string) (applicationConfigValue('CANADIA_MERCHANT_ID') ?? ''));

if ($apiKey === '' || $apiUrl === '' || $username === '' || $password === '' || $merchantId === '') {
    canadiaRespond(
        503,
        [
            'success' => false,
            'message' => 'Card checkout is not activated yet. The Canadia merchant API key and merchant activation are required.'
        ]
    );
}

$cartItems = is_array($_SESSION['cart_items'] ?? null) ? $_SESSION['cart_items'] : [];
if (!$cartItems) {
    canadiaRespond(409, ['success' => false, 'message' => 'Your cart is empty.']);
}

$savedCardId = filter_var($body['saved_card_id'] ?? null, FILTER_VALIDATE_INT);
if ($savedCardId !== false && $savedCardId !== null) {
    if (!ensureAccountPaymentMethodsSchema($conn)) {
        canadiaRespond(500, ['success' => false, 'message' => 'Saved card storage is temporarily unavailable.']);
    }
    $savedCardStatement = $conn->prepare(
        'SELECT id FROM account_payment_methods
         WHERE id = ? AND account_id = ? AND provider_card_token <> "" LIMIT 1'
    );
    if ($savedCardStatement) {
        $currentAccountId = (int) $currentUser['id'];
        $savedCardStatement->bind_param('ii', $savedCardId, $currentAccountId);
        $savedCardStatement->execute();
        $savedCardExists = $savedCardStatement->get_result()->fetch_assoc();
        $savedCardStatement->close();
        if (!$savedCardExists) {
            canadiaRespond(403, ['success' => false, 'message' => 'The selected saved card is not available.']);
        }
    }
}

$subtotal = 0.0;
$items = [];
foreach ($cartItems as $item) {
    $id = (int) ($item['id'] ?? 0);
    $quantity = max(1, (int) ($item['quantity'] ?? 1));
    $name = trim((string) ($item['name'] ?? ''));
    $price = (float) ($item['price'] ?? 0);
    if ($id < 1 || $name === '' || $price <= 0) {
        canadiaRespond(422, ['success' => false, 'message' => 'The cart contains invalid items.']);
    }
    $subtotal += $price * $quantity;
    $items[] = [
        'name' => $name,
        'qty' => $quantity,
        'price' => round($price, 2),
    ];
}

$customerName = trim((string) ($body['customer_name'] ?? ''));
$phoneNumber = trim((string) ($body['phone_number'] ?? ''));
$location = trim((string) ($body['location'] ?? ''));
$locationDetails = trim((string) ($body['location_details'] ?? ''));
if ($customerName === '' || $phoneNumber === '' || $location === '') {
    canadiaRespond(422, ['success' => false, 'message' => 'Customer name, phone number, and location are required.']);
}

canadiaRespond(
    503,
    [
        'success' => false,
        'message' => 'Canadia Bank card checkout is ready for activation. The merchant API key must be provided before checkout can start.'
    ]
);
