<?php
declare(strict_types=1);

require_once __DIR__ . '/google-auth.php';

if (session_status() !== PHP_SESSION_ACTIVE) {
    session_start();
}
$currentUser = getCurrentUser($conn);
if ($currentUser === null) {
    header('Location: ../api/firebase-login.php');
    exit;
}
$secretKey = trim((string) (applicationConfigValue('STRIPE_SECRET_KEY') ?? ''));
$sessionId = isset($_GET['session_id']) && is_string($_GET['session_id']) ? trim($_GET['session_id']) : '';
if ($secretKey === '' || $sessionId === '') {
    header('Location: ../home/profile.php?card_error=1');
    exit;
}

function stripeGetRequest(string $url, string $secretKey): ?array
{
    $curl = curl_init($url);
    curl_setopt_array($curl, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_USERPWD => $secretKey . ':',
        CURLOPT_TIMEOUT => 30,
    ]);
    $response = curl_exec($curl);
    $httpCode = (int) curl_getinfo($curl, CURLINFO_HTTP_CODE);
    curl_close($curl);
    $payload = is_string($response) ? json_decode($response, true) : null;
    return $httpCode >= 200 && $httpCode < 300 && is_array($payload) ? $payload : null;
}

$checkout = stripeGetRequest('https://api.stripe.com/v1/checkout/sessions/' . rawurlencode($sessionId), $secretKey);
$setupIntentId = is_array($checkout['setup_intent'] ?? null)
    ? (string) ($checkout['setup_intent']['id'] ?? '')
    : (string) ($checkout['setup_intent'] ?? '');
if (!$checkout || $setupIntentId === '' || ($checkout['status'] ?? '') === 'expired') {
    header('Location: ../home/profile.php?card_error=1');
    exit;
}

$setupIntent = stripeGetRequest(
    'https://api.stripe.com/v1/setup_intents/' . rawurlencode($setupIntentId) . '?expand[]=payment_method',
    $secretKey
);
$paymentMethod = is_array($setupIntent['payment_method'] ?? null) ? $setupIntent['payment_method'] : null;
$paymentMethodId = is_array($paymentMethod)
    ? (string) ($paymentMethod['id'] ?? '')
    : (string) ($setupIntent['payment_method'] ?? '');
if (!$setupIntent || ($setupIntent['status'] ?? '') !== 'succeeded' || $paymentMethodId === '') {
    header('Location: ../home/profile.php?card_error=1');
    exit;
}

$accountId = (int) $currentUser['id'];
$customerLookup = $conn->prepare('SELECT stripe_customer_id FROM account WHERE id = ? LIMIT 1');
if (!$customerLookup) {
    error_log('Could not prepare Stripe customer verification.');
    header('Location: ../home/profile.php?card_error=1');
    exit;
}
$customerLookup->bind_param('i', $accountId);
if (!$customerLookup->execute()) {
    $customerLookup->close();
    error_log('Could not verify Stripe customer for card setup.');
    header('Location: ../home/profile.php?card_error=1');
    exit;
}
$expectedCustomerId = trim((string) ($customerLookup->get_result()->fetch_assoc()['stripe_customer_id'] ?? ''));
$customerLookup->close();
$checkoutCustomerId = is_array($checkout['customer'] ?? null)
    ? (string) ($checkout['customer']['id'] ?? '')
    : (string) ($checkout['customer'] ?? '');
if ($expectedCustomerId === '' || !hash_equals($expectedCustomerId, $checkoutCustomerId)) {
    header('Location: ../home/profile.php?card_error=1');
    exit;
}

$card = is_array($paymentMethod['card'] ?? null) ? $paymentMethod['card'] : null;
$brand = strtolower((string) ($card['brand'] ?? ''));
$last4 = (string) ($card['last4'] ?? '');
$expMonth = (int) ($card['exp_month'] ?? 0);
$expYear = (int) ($card['exp_year'] ?? 0);

if (!ensureAccountPaymentMethodsSchema($conn)) {
    header('Location: ../home/profile.php?card_error=1');
    exit;
}

$countResult = $conn->prepare(
   'SELECT COUNT(*) AS card_count FROM account_payment_methods WHERE account_id = ? AND provider = "stripe"'
);
if (!$countResult) {
    error_log('Could not prepare Stripe saved card count.');
    header('Location: ../home/profile.php?card_error=1');
    exit;
}
$countResult->bind_param('i', $accountId);
if (!$countResult->execute()) {
    $countResult->close();
    error_log('Could not query Stripe saved card count.');
    header('Location: ../home/profile.php?card_error=1');
    exit;
}
$cardCount = (int) ($countResult->get_result()->fetch_assoc()['card_count'] ?? 0);
$countResult->close();
$isDefault = $cardCount === 0 ? 1 : 0;

$save = $conn->prepare(
    'INSERT INTO account_payment_methods
     (account_id, provider, provider_card_token, card_brand, card_last4, card_exp_month, card_exp_year, is_default)
     VALUES (?, "stripe", ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE card_brand = VALUES(card_brand), card_last4 = VALUES(card_last4),
     card_exp_month = VALUES(card_exp_month), card_exp_year = VALUES(card_exp_year),
     updated_at = CURRENT_TIMESTAMP'
);
if ($save) {
    $save->bind_param('isssiii', $accountId, $paymentMethodId, $brand, $last4, $expMonth, $expYear, $isDefault);
    $saved = $save->execute();
    $save->close();
    if (!$saved) {
        error_log('Could not save Stripe payment method: ' . $conn->error);
        header('Location: ../home/profile.php?card_error=1');
        exit;
    }
} else {
    error_log('Could not prepare Stripe payment method save.');
    header('Location: ../home/profile.php?card_error=1');
    exit;
}

$pendingCheckout = $_SESSION['pending_saved_card_checkout'] ?? null;
if (
    is_array($pendingCheckout)
    && (int) ($pendingCheckout['account_id'] ?? 0) === $accountId
    && (int) ($pendingCheckout['expires_at'] ?? 0) > time()
    && !empty($_SESSION['cart_items'])
) {
    header('Location: ../home/index.php?resume_card_checkout=1');
    exit;
}
header('Location: ../home/profile.php?card_added=1');
exit;
