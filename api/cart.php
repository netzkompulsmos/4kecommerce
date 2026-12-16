<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');

require_once __DIR__ . '/google-auth.php';

function cartRespond(int $status, array $payload): void
{
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

if (session_status() !== PHP_SESSION_ACTIVE) {
    session_start();
}
if (!isset($_SESSION['cart_items']) || !is_array($_SESSION['cart_items'])) {
    $_SESSION['cart_items'] = [];
}
if (empty($_SESSION['order_csrf_token'])) {
    $_SESSION['order_csrf_token'] = bin2hex(random_bytes(32));
}

$body = json_decode((string) file_get_contents('php://input'), true);
if (!is_array($body)) {
    $body = [];
}
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'POST') {
    $action = (string) ($body['action'] ?? '');
    $productId = (int) ($body['product_id'] ?? 0);

    if ($action === 'add') {
        if ($productId < 1) {
            cartRespond(422, ['success' => false, 'message' => 'Invalid product.']);
        }
        $statement = $conn->prepare('SELECT id, name, price, stock, image FROM products WHERE id = ? LIMIT 1');
        if (!$statement) {
            cartRespond(500, ['success' => false, 'message' => 'Could not access the product.']);
        }
        $statement->bind_param('i', $productId);
        $statement->execute();
        $product = $statement->get_result()->fetch_assoc();
        $statement->close();
        if (!$product || (int) $product['stock'] < 1) {
            cartRespond(404, ['success' => false, 'message' => 'The product is unavailable or out of stock.']);
        }
        $_SESSION['cart_items'][(string) $productId] = [
            'id' => (int) $product['id'],
            'name' => (string) $product['name'],
            'price' => (float) $product['price'],
            'image' => (string) ($product['image'] ?? ''),
            'quantity' => 1,
        ];
    } elseif ($action === 'remove') {
        unset($_SESSION['cart_items'][(string) $productId]);
    } elseif ($action === 'clear') {
        $_SESSION['cart_items'] = [];
    } else {
        cartRespond(422, ['success' => false, 'message' => 'Invalid cart action.']);
    }
}

$items = array_values($_SESSION['cart_items']);
$subtotal = 0.0;
foreach ($items as $item) {
    $subtotal += (float) $item['price'] * (int) $item['quantity'];
}
$resumeCheckout = null;
$pendingCheckout = $_SESSION['pending_saved_card_checkout'] ?? null;
if (is_array($pendingCheckout)) {
    if ((int) ($pendingCheckout['expires_at'] ?? 0) <= time()) {
        unset($_SESSION['pending_saved_card_checkout']);
    } elseif ($items) {
        $currentUser = getCurrentUser($conn);
        if (
            $currentUser !== null
            && (int) ($pendingCheckout['account_id'] ?? 0) === (int) $currentUser['id']
        ) {
            $resumeCheckout = [
                'customer_name' => (string) ($pendingCheckout['customer_name'] ?? ''),
                'phone_number' => (string) ($pendingCheckout['phone_number'] ?? ''),
                'location' => (string) ($pendingCheckout['location'] ?? ''),
                'location_details' => (string) ($pendingCheckout['location_details'] ?? ''),
            ];
        }
    }
}
$currency = '$';
$currencyResult = $conn->query("SELECT setting_value FROM system_settings WHERE setting_name = 'currency_symbol' LIMIT 1");
if ($currencyResult) {
    $currencyRow = $currencyResult->fetch_assoc();
    if ($currencyRow) {
        $currency = (string) $currencyRow['setting_value'];
    }
}

cartRespond(200, [
    'success' => true,
    'items' => $items,
    'count' => count($items),
    'subtotal' => $subtotal,
    'currency' => $currency,
    'csrf_token' => $_SESSION['order_csrf_token'],
    'resume_checkout' => $resumeCheckout,
]);
