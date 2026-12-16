<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');

require_once __DIR__ . '/google-auth.php';

function stripeRespond(int $status, array $payload): void
{
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    stripeRespond(405, ['success' => false, 'message' => 'Method not allowed.']);
}
if (session_status() !== PHP_SESSION_ACTIVE) {
    session_start();
}

$currentUser = getCurrentUser($conn);
if ($currentUser === null) {
    stripeRespond(401, ['success' => false, 'message' => 'Please sign in with Google before paying.']);
}

$body = json_decode((string) file_get_contents('php://input'), true);
if (!is_array($body)) {
    stripeRespond(422, ['success' => false, 'message' => 'Invalid checkout request.']);
}
$submittedToken = (string) ($body['csrf_token'] ?? '');
$sessionToken = (string) ($_SESSION['order_csrf_token'] ?? '');
if ($submittedToken === '' || $sessionToken === '' || !hash_equals($sessionToken, $submittedToken)) {
    stripeRespond(403, ['success' => false, 'message' => 'The checkout session expired. Reopen the cart.']);
}

$secretKey = trim((string) (applicationConfigValue('STRIPE_SECRET_KEY') ?? ''));
if ($secretKey === '' || !str_starts_with($secretKey, 'sk_')) {
    stripeRespond(503, ['success' => false, 'message' => 'Visa/Mastercard checkout is not configured.']);
}

$cartItems = is_array($_SESSION['cart_items'] ?? null) ? $_SESSION['cart_items'] : [];
if (!$cartItems) {
    stripeRespond(409, ['success' => false, 'message' => 'Your cart is empty.']);
}

$savedCardId = filter_var($body['saved_card_id'] ?? null, FILTER_VALIDATE_INT);
if (!ensureAccountPaymentMethodsSchema($conn)) {
    stripeRespond(500, ['success' => false, 'message' => 'Saved card storage is temporarily unavailable.']);
}
$accountId = (int) $currentUser['id'];
$savedCardCount = $conn->prepare(
    'SELECT COUNT(*) AS card_count FROM account_payment_methods WHERE account_id = ? AND provider = "stripe"'
);
if (!$savedCardCount) {
    error_log('Could not prepare Stripe saved card count.');
    stripeRespond(500, ['success' => false, 'message' => 'Could not check your saved cards.']);
}
$savedCardCount->bind_param('i', $accountId);
if (!$savedCardCount->execute()) {
    $savedCardCount->close();
    error_log('Could not query Stripe saved cards.');
    stripeRespond(500, ['success' => false, 'message' => 'Could not check your saved cards.']);
}
$hasSavedCard = (int) ($savedCardCount->get_result()->fetch_assoc()['card_count'] ?? 0) > 0;
$savedCardCount->close();
if (!$hasSavedCard) {
    stripeRespond(409, ['success' => false, 'message' => 'Add a card before starting card checkout.']);
}

if ($savedCardId !== false && $savedCardId !== null) {
    $savedCardLookup = $conn->prepare(
        'SELECT id FROM account_payment_methods
         WHERE id = ? AND account_id = ? AND provider = "stripe" LIMIT 1'
    );
    if (!$savedCardLookup) {
        error_log('Could not prepare Stripe saved card lookup.');
        stripeRespond(500, ['success' => false, 'message' => 'Could not verify the selected card.']);
    }
    $savedCardLookup->bind_param('ii', $savedCardId, $accountId);
    if (!$savedCardLookup->execute()) {
        $savedCardLookup->close();
        error_log('Could not verify selected Stripe saved card.');
        stripeRespond(500, ['success' => false, 'message' => 'Could not verify the selected card.']);
    }
    $savedCardExists = $savedCardLookup->get_result()->fetch_assoc();
    $savedCardLookup->close();
    if (!$savedCardExists) {
        stripeRespond(403, ['success' => false, 'message' => 'The selected saved card is not available.']);
    }
}

$customerLookup = $conn->prepare('SELECT stripe_customer_id FROM account WHERE id = ? LIMIT 1');
if (!$customerLookup) {
    error_log('Could not prepare Stripe customer lookup.');
    stripeRespond(500, ['success' => false, 'message' => 'Could not access your saved card customer.']);
}
$customerLookup->bind_param('i', $accountId);
if (!$customerLookup->execute()) {
    $customerLookup->close();
    error_log('Could not query Stripe customer ID.');
    stripeRespond(500, ['success' => false, 'message' => 'Could not access your saved card customer.']);
}
$customerId = trim((string) ($customerLookup->get_result()->fetch_assoc()['stripe_customer_id'] ?? ''));
$customerLookup->close();
if ($customerId === '') {
    stripeRespond(409, ['success' => false, 'message' => 'Add a card before starting card checkout.']);
}

$customerName = trim((string) ($body['customer_name'] ?? ''));
$phoneNumber = trim((string) ($body['phone_number'] ?? ''));
$location = trim((string) ($body['location'] ?? ''));
$locationDetails = trim((string) ($body['location_details'] ?? ''));
if ($customerName === '' || $phoneNumber === '' || $location === '') {
    stripeRespond(422, ['success' => false, 'message' => 'Customer name, phone number, and location are required.']);
}

$lineItems = [];
$subtotal = 0.0;
foreach ($cartItems as $item) {
    $name = trim((string) ($item['name'] ?? ''));
    $price = (float) ($item['price'] ?? 0);
    $quantity = max(1, (int) ($item['quantity'] ?? 1));
    if ($name === '' || $price <= 0) {
        stripeRespond(422, ['success' => false, 'message' => 'The cart contains invalid items.']);
    }
    $subtotal += $price * $quantity;
    $lineItems[] = [
        'quantity' => (string) $quantity,
        'price_data_currency' => 'usd',
        'price_data_unit_amount' => (string) max(50, (int) round($price * 100)),
        'price_data_product_data_name' => $name,
    ];
}

$scheme = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') ? 'https' : 'http';
$host = $_SERVER['HTTP_HOST'] ?? '127.0.0.1:8000';
$baseUrl = $scheme . '://' . $host;

$_SESSION['stripe_pending_checkout'] = [
    'account_id' => (int) $currentUser['id'],
    'customer_name' => $customerName,
    'phone_number' => $phoneNumber,
    'location' => $location . ($locationDetails !== '' ? ', ' . $locationDetails : ''),
    'cart_items' => array_values($cartItems),
    'subtotal' => round($subtotal, 2),
];

$post = [
    'mode' => 'payment',
    'allowed_payment_method_types[0]' => 'card',
    'customer' => $customerId,
    'ui_mode' => 'embedded_page',
    'redirect_on_completion' => 'always',
    'return_url' => $baseUrl . '/api/stripe-success.php?session_id={CHECKOUT_SESSION_ID}',
    'metadata[account_id]' => (string) $currentUser['id'],
];
$lineIndex = 0;
foreach ($lineItems as $lineItem) {
    $post['line_items[' . $lineIndex . '][quantity]'] = $lineItem['quantity'];
    $post['line_items[' . $lineIndex . '][price_data][currency]'] = $lineItem['price_data_currency'];
    $post['line_items[' . $lineIndex . '][price_data][unit_amount]'] = $lineItem['price_data_unit_amount'];
    $post['line_items[' . $lineIndex . '][price_data][product_data][name]'] = $lineItem['price_data_product_data_name'];
    $lineIndex++;
}

$curl = curl_init('https://api.stripe.com/v1/checkout/sessions');
curl_setopt_array($curl, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_POST => true,
    CURLOPT_POSTFIELDS => http_build_query($post),
    CURLOPT_USERPWD => $secretKey . ':',
    CURLOPT_HTTPHEADER => ['Content-Type: application/x-www-form-urlencoded'],
    CURLOPT_TIMEOUT => 30,
]);
$response = curl_exec($curl);
$httpCode = (int) curl_getinfo($curl, CURLINFO_HTTP_CODE);
$curlError = curl_error($curl);
curl_close($curl);

$payload = is_string($response) ? json_decode($response, true) : null;
if ($httpCode < 200 || $httpCode >= 300 || !is_array($payload) || empty($payload['client_secret'])) {
    $message = is_array($payload['error'] ?? null) ? (string) ($payload['error']['message'] ?? '') : '';
    stripeRespond($httpCode === 0 ? 502 : $httpCode, [
        'success' => false,
        'message' => $message !== '' ? $message : 'Could not start Stripe card checkout.',
    ]);
}

$_SESSION['stripe_checkout_session_id'] = (string) $payload['id'];
unset($_SESSION['pending_saved_card_checkout']);
stripeRespond(200, [
    'success' => true,
    'client_secret' => (string) ($payload['client_secret'] ?? ''),
]);
