<?php
declare(strict_types=1);

require_once __DIR__ . '/google-auth.php';

if (session_status() !== PHP_SESSION_ACTIVE) {
    session_start();
}

$currentUser = getCurrentUser($conn);
$sessionId = isset($_GET['session_id']) && is_string($_GET['session_id']) ? trim($_GET['session_id']) : '';
$secretKey = trim((string) (applicationConfigValue('STRIPE_SECRET_KEY') ?? ''));
if ($currentUser === null || $sessionId === '' || $secretKey === '') {
    header('Location: ../home/index.php?payment=error');
    exit;
}

$curl = curl_init('https://api.stripe.com/v1/checkout/sessions/' . rawurlencode($sessionId));
curl_setopt_array($curl, [
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_USERPWD => $secretKey . ':',
    CURLOPT_TIMEOUT => 30,
]);
$response = curl_exec($curl);
$httpCode = (int) curl_getinfo($curl, CURLINFO_HTTP_CODE);
curl_close($curl);
$session = is_string($response) ? json_decode($response, true) : null;
if (
    $httpCode < 200
    || $httpCode >= 300
    || !is_array($session)
    || ($session['payment_status'] ?? '') !== 'paid'
) {
    header('Location: ../home/index.php?payment=failed');
    exit;
}

$pending = $_SESSION['stripe_pending_checkout'] ?? null;
if (!is_array($pending) || (int) ($pending['account_id'] ?? 0) !== (int) $currentUser['id']) {
    header('Location: ../home/index.php?payment=completed');
    exit;
}

ensureSalesAnalyticsSchema($conn);
ensureAdminOperationsSchema($conn);

$orderReference = 'STR-' . date('ymdHis') . '-' . strtoupper(bin2hex(random_bytes(3)));
$createdCount = 0;
foreach (array_values($pending['cart_items'] ?? []) as $item) {
    $productId = (int) ($item['id'] ?? 0);
    $productName = trim((string) ($item['name'] ?? ''));
    $quantity = max(1, (int) ($item['quantity'] ?? 1));
    $unitPrice = (float) ($item['price'] ?? 0);
    if ($productId < 1 || $productName === '' || $unitPrice <= 0) {
        continue;
    }

    $stockLookup = $conn->prepare('SELECT stock, cost_price FROM products WHERE id = ? FOR UPDATE');
    if (!$stockLookup) {
        continue;
    }
    $stockLookup->bind_param('i', $productId);
    if (!$stockLookup->execute()) {
        $stockLookup->close();
        continue;
    }
    $product = $stockLookup->get_result()->fetch_assoc();
    $stockLookup->close();
    if (!$product || (int) $product['stock'] < $quantity) {
        continue;
    }

    $stockBefore = (int) $product['stock'];
    $stockAfter = max(0, $stockBefore - $quantity);
    $updateStock = $conn->prepare('UPDATE products SET stock = ? WHERE id = ?');
    if (!$updateStock) {
        continue;
    }
    $updateStock->bind_param('ii', $stockAfter, $productId);
    if (!$updateStock->execute()) {
        $updateStock->close();
        continue;
    }
    $updateStock->close();

    $unitCost = $product['cost_price'] === null ? null : (float) $product['cost_price'];
    $phoneNormalized = preg_replace('/\D+/', '', (string) $pending['phone_number']) ?? '';
    $insert = $conn->prepare(
        "INSERT INTO sales_orders
         (account_id, product_id, product_name, customer_name, phone_number, phone_normalized,
          location, quantity, unit_price, unit_cost, order_reference, payment_method,
          status, payment_status, payment_transaction_id, paid_amount, inventory_reserved,
          discount_amount)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'stripe', 'Pending', 'paid', ?, ?, 1, 0)"
    );
    if (!$insert) {
        continue;
    }
    $paidAmount = round($unitPrice * $quantity, 2);
    $paymentIntent = (string) ($session['payment_intent'] ?? $sessionId);
    $insert->bind_param(
        'iisssssiddssd',
        $pending['account_id'],
        $productId,
        $productName,
        $pending['customer_name'],
        $pending['phone_number'],
        $phoneNormalized,
        $pending['location'],
        $quantity,
        $unitPrice,
        $unitCost,
        $orderReference,
        $paymentIntent,
        $paidAmount
    );
    if ($insert->execute()) {
        $createdCount++;
    }
    $insert->close();
}

if ($createdCount > 0) {
    $_SESSION['cart_items'] = [];
    unset($_SESSION['stripe_pending_checkout'], $_SESSION['stripe_checkout_session_id']);
}

header('Location: ../home/profile.php?payment=success');
exit;
