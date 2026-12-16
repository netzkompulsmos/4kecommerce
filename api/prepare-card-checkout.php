<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');

require_once __DIR__ . '/google-auth.php';

function prepareCardCheckoutRespond(int $status, array $payload): void
{
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    prepareCardCheckoutRespond(405, ['success' => false, 'message' => 'Method not allowed.']);
}
if (session_status() !== PHP_SESSION_ACTIVE) {
    session_start();
}

$currentUser = getCurrentUser($conn);
if ($currentUser === null) {
    prepareCardCheckoutRespond(401, ['success' => false, 'message' => 'Please sign in before adding a card.']);
}

$body = json_decode((string) file_get_contents('php://input'), true);
if (!is_array($body)) {
    prepareCardCheckoutRespond(422, ['success' => false, 'message' => 'Invalid checkout request.']);
}

$submittedToken = (string) ($body['csrf_token'] ?? '');
$sessionToken = (string) ($_SESSION['order_csrf_token'] ?? '');
if ($submittedToken === '' || $sessionToken === '' || !hash_equals($sessionToken, $submittedToken)) {
    prepareCardCheckoutRespond(403, ['success' => false, 'message' => 'The checkout session expired. Reopen your cart.']);
}
if (($body['payment_method'] ?? '') !== 'stripe_card') {
    prepareCardCheckoutRespond(422, ['success' => false, 'message' => 'Choose Visa/Mastercard before adding a card.']);
}
if (empty($_SESSION['cart_items']) || !is_array($_SESSION['cart_items'])) {
    prepareCardCheckoutRespond(409, ['success' => false, 'message' => 'Your cart is empty.']);
}

$customerName = trim((string) ($body['customer_name'] ?? ''));
$phoneNumber = trim((string) ($body['phone_number'] ?? ''));
$location = trim((string) ($body['location'] ?? ''));
$locationDetails = trim((string) ($body['location_details'] ?? ''));
$provinceOptions = cambodiaProvinceOptions();
if (
    $customerName === ''
    || strlen($customerName) > 400
    || $phoneNumber === ''
    || strlen($phoneNumber) > 128
    || !array_key_exists($location, $provinceOptions)
    || strlen($locationDetails) > 1040
) {
    prepareCardCheckoutRespond(422, ['success' => false, 'message' => 'Enter valid checkout details before adding a card.']);
}

if (!ensureAccountPaymentMethodsSchema($conn)) {
    prepareCardCheckoutRespond(500, ['success' => false, 'message' => 'Saved card storage is temporarily unavailable.']);
}
$accountId = (int) $currentUser['id'];
$savedCardCount = $conn->prepare(
    'SELECT COUNT(*) AS card_count FROM account_payment_methods WHERE account_id = ? AND provider = "stripe"'
);
if (!$savedCardCount) {
    error_log('Could not prepare saved card count for checkout.');
    prepareCardCheckoutRespond(500, ['success' => false, 'message' => 'Could not check your saved cards.']);
}
$savedCardCount->bind_param('i', $accountId);
if (!$savedCardCount->execute()) {
    $savedCardCount->close();
    error_log('Could not query saved cards for checkout.');
    prepareCardCheckoutRespond(500, ['success' => false, 'message' => 'Could not check your saved cards.']);
}
$hasSavedCard = (int) ($savedCardCount->get_result()->fetch_assoc()['card_count'] ?? 0) > 0;
$savedCardCount->close();
if ($hasSavedCard) {
    prepareCardCheckoutRespond(409, ['success' => false, 'message' => 'You already have a saved card. Refresh the cart and continue checkout.']);
}

$_SESSION['pending_saved_card_checkout'] = [
    'account_id' => $accountId,
    'customer_name' => $customerName,
    'phone_number' => $phoneNumber,
    'location' => $location,
    'location_details' => $locationDetails,
    'expires_at' => time() + 900,
];

prepareCardCheckoutRespond(200, ['success' => true]);
