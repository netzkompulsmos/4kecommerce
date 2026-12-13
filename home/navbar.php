<?php
require_once __DIR__ . '/../api/google-auth.php';

$nav_home_url     = $nav_home_url    ?? 'index.php';
$nav_about_url    = $nav_about_url   ?? 'index.php?page=about';
$nav_support_url  = $nav_support_url ?? '../customer-service/index.php';
$nav_payments_url = $nav_payments_url ?? '#payments';
$nav_brand_logo   = $nav_brand_logo  ?? '';
$nav_store_name   = $nav_store_name  ?? '4K STORE';
$nav_contact_url  = $nav_contact_url ?? 'https://t.me/nate1234567890';
$nav_admin_url    = rtrim(dirname(dirname($_SERVER['SCRIPT_NAME'] ?? '')), '/') . '/admin/index.php';
$nav_active       = $nav_active ?? 'home';
$nav_link = static function ($page, $label, $icon, $url) use ($nav_active) {
    $active_class = $nav_active === $page ? ' active' : '';
    echo '<a href="' . htmlspecialchars($url, ENT_QUOTES, 'UTF-8') . '" class="nav-tab-btn' . $active_class . '"><i class="fas ' . $icon . '"></i> ' . $label . '</a>';
};

// Reuse already-resolved user
if (!isset($currentUser)) {
    if (session_status() !== PHP_SESSION_ACTIVE) {
        session_start();
    }
    $currentUser = getCurrentUser($conn);
}
$isLoggedIn = $currentUser !== null;
if (empty($_SESSION['notification_csrf_token']) || !is_string($_SESSION['notification_csrf_token'])) {
    $_SESSION['notification_csrf_token'] = bin2hex(random_bytes(32));
}
$notificationCsrfToken = $_SESSION['notification_csrf_token'];
if (empty($_SESSION['customer_orders_csrf_token']) || !is_string($_SESSION['customer_orders_csrf_token'])) {
    $_SESSION['customer_orders_csrf_token'] = bin2hex(random_bytes(32));
}
$customerOrdersCsrfToken = $_SESSION['customer_orders_csrf_token'];
?>
<header class="cyber-nav-container">
    <nav class="cyber-island-nav" aria-label="Main Navigation">
        <a href="<?php echo htmlspecialchars($nav_home_url, ENT_QUOTES, 'UTF-8'); ?>" class="brand-emblem">
            <div class="brand-hologram-cube">
                <img src="<?php echo htmlspecialchars($nav_brand_logo !== '' ? $nav_brand_logo : (dirname($nav_home_url) === '.' ? './logo/icon.png' : dirname($nav_home_url) . '/logo/icon.png'), ENT_QUOTES, 'UTF-8'); ?>" alt="<?php echo htmlspecialchars($nav_store_name, ENT_QUOTES, 'UTF-8'); ?>" onerror="this.src='<?php echo htmlspecialchars(dirname($nav_home_url) === '.' ? './logo/logome.png' : dirname($nav_home_url) . '/logo/logome.png', ENT_QUOTES, 'UTF-8'); ?>'">
            </div>
            <div class="brand-titles">
                <h1><?php echo htmlspecialchars($nav_store_name, ENT_QUOTES, 'UTF-8'); ?> <span class="dna-badge">Verified</span></h1>
                <span>Curated Goods & Digital</span>
            </div>
        </a>

        <div class="nav-hologram-links" role="menubar">
            <?php
            $nav_link('home', 'ទំព័រដើម', 'fa-house', $nav_home_url);
            $nav_link('about', 'អំពីយើង', 'fa-circle-info', $nav_about_url);
            $nav_link('support', 'ជំនួយការ', 'fa-headset', $nav_support_url);
            $nav_link('payments', 'ការទូទាត់', 'fa-credit-card', $nav_payments_url);
            ?>
            <div class="theme-mode-control theme-mode-nav">
                <label class="theme-mode-label" for="themeModeSelect">Theme</label>
                <select id="themeModeSelect" data-theme-mode aria-label="Color theme">
                    <option value="system">System</option>
                    <option value="light">Light</option>
                    <option value="dark">Dark</option>
                </select>
            </div>
        </div>

        <div class="nav-actions">
            <button class="cyber-glow-btn" type="button" data-open-cart title="My cart" aria-label="My cart">
                <i class="fas fa-basket-shopping" aria-hidden="true"></i>
                <span class="cart-count-badge" data-cart-count hidden></span>
            </button>
            <div class="notification-widget" data-notification-widget data-role="user" data-endpoint="../api/notifications.php" data-csrf="<?php echo htmlspecialchars($notificationCsrfToken, ENT_QUOTES, 'UTF-8'); ?>">
                <button class="notification-trigger cyber-glow-btn" type="button" aria-expanded="false" aria-controls="storeNotificationPanel" aria-label="Notifications">
                    <i class="fas fa-bell" aria-hidden="true"></i>
                </button>
                <section class="notification-panel" id="storeNotificationPanel" data-notification-panel hidden>
                    <div class="notification-panel-heading"><strong>Notifications</strong><button class="notification-mark-all" type="button" data-notification-mark-all>Mark all read</button></div>
                    <div class="notification-list" data-notification-list><p class="notification-empty">Loading notifications…</p></div>
                </section>
            </div>
            <?php if ($isLoggedIn): ?>
                <div class="customer-orders-widget" data-customer-orders-widget data-endpoint="../api/customer-orders.php" data-csrf="<?php echo htmlspecialchars($customerOrdersCsrfToken, ENT_QUOTES, 'UTF-8'); ?>">
                    <button class="customer-orders-trigger cyber-glow-btn" type="button" aria-expanded="false" aria-controls="customerOrdersPanel" aria-label="My orders">
                        <i class="fas fa-box-open" aria-hidden="true"></i>
                    </button>
                    <section class="customer-orders-panel" id="customerOrdersPanel" data-orders-panel hidden>
                        <div class="notification-panel-heading">
                            <strong>My orders</strong>
                            <span data-orders-summary>Recent purchases</span>
                        </div>
                        <div class="customer-orders-list" data-orders-list><p class="notification-empty">Loading orders…</p></div>
                    </section>
                </div>
            <?php else: ?>
                <a href="../api/firebase-login.php" class="cyber-glow-btn" data-firebase-login title="Sign in to view your orders" aria-label="Sign in to view your orders">
                    <i class="fas fa-box-open" aria-hidden="true"></i>
                </a>
            <?php endif; ?>
            <?php if ($isLoggedIn): ?>
                <a href="profile.php" class="cyber-glow-btn nav-profile-icon" title="គណនីរបស់អ្នក" aria-label="Profile">
                    <?php if (!empty($currentUser['profile_picture'])): ?>
                        <img src="<?php echo htmlspecialchars($currentUser['profile_picture'], ENT_QUOTES, 'UTF-8'); ?>" alt="Profile">
                    <?php else: ?>
                        <i class="fas fa-circle-user" style="color: var(--app-accent);"></i>
                    <?php endif; ?>
                </a>
            <?php else: ?>
                <a href="../api/firebase-login.php" class="cyber-glow-btn" data-firebase-login title="Sign in with Google">
                    <i class="fab fa-google" style="color: #4285f4;"></i>
                    <span class="nav-action-label">Sign In</span>
                </a>
            <?php endif; ?>
            <a href="<?php echo htmlspecialchars($nav_contact_url, ENT_QUOTES, 'UTF-8'); ?>" target="_blank" rel="noopener noreferrer" class="cyber-glow-btn nav-telegram-icon" title="Telegram Concierge" aria-label="Telegram Concierge">
                <i class="fab fa-telegram-plane" style="color: var(--app-accent);"></i>
            </a>
            <button class="mobile-nav-toggle" id="mobileNavToggle" aria-label="Toggle navigation" aria-expanded="false">
                <i class="fas fa-bars"></i>
            </button>
        </div>
    </nav>
</header>

<div id="mobileMenuDrawer" class="mobile-menu-drawer" hidden>
    <div class="mobile-menu-links">
        <?php
        $nav_link('home', 'ទំព័រដើម', 'fa-house', $nav_home_url);
        $nav_link('about', 'អំពីយើង', 'fa-circle-info', $nav_about_url);
        $nav_link('support', 'ជំនួយការ', 'fa-headset', $nav_support_url);
        $nav_link('payments', 'ការទូទាត់', 'fa-credit-card', $nav_payments_url);
        ?>
        <div class="theme-mode-control theme-mode-mobile" style="margin-top: 8px;">
            <label class="theme-mode-label" for="mobileThemeModeSelect" style="display: inline;">Appearance</label>
            <select id="mobileThemeModeSelect" data-theme-mode aria-label="Color theme">
                <option value="system">System</option>
                <option value="light">Light</option>
                <option value="dark">Dark</option>
            </select>
        </div>
        <?php if ($isLoggedIn): ?>
            <a href="profile.php" class="nav-tab-btn" style="color: var(--app-accent);"><i class="fas fa-circle-user"></i> <?php echo htmlspecialchars($currentUser['name'], ENT_QUOTES, 'UTF-8'); ?></a>
        <?php else: ?>
            <a href="../api/firebase-login.php" class="nav-tab-btn" data-firebase-login style="color: #4285f4;"><i class="fab fa-google"></i> Sign in with Google</a>
        <?php endif; ?>
    </div>
</div>

<div id="firebaseLoginModal" class="firebase-login-modal" role="dialog" aria-modal="true" aria-labelledby="firebaseLoginTitle" hidden>
    <div class="firebase-login-backdrop" data-firebase-modal-close></div>
    <div class="firebase-login-card">
        <button type="button" class="firebase-login-close" data-firebase-modal-close aria-label="Close login">&times;</button>
        <div class="firebase-login-icon"><i class="fab fa-google"></i></div>
        <h2 id="firebaseLoginTitle">Sign in to 4K STORE</h2>
        <p>Continue securely with your Google account.</p>
        <button type="button" class="firebase-google-button" data-firebase-google-login>
            <i class="fab fa-google"></i>
            <span>Continue with Google</span>
        </button>
        <div class="firebase-login-status" data-firebase-login-status role="status" aria-live="polite"></div>
    </div>
</div>

<div id="cartDrawerModal" class="cart-drawer-modal" role="dialog" aria-modal="true" aria-labelledby="cartDrawerTitle" hidden>
    <div class="cart-drawer-backdrop" data-cart-close></div>
    <aside class="cart-drawer">
        <div class="cart-drawer-heading">
            <div>
                <span>My Order</span>
                <h2 id="cartDrawerTitle">Shopping Cart</h2>
            </div>
            <button type="button" class="cart-drawer-close" data-cart-close aria-label="Close cart">&times;</button>
        </div>
        <div class="cart-items" data-cart-items></div>
        <form class="cart-checkout-form" data-cart-checkout-form>
            <div class="cart-summary">
                <span>Total</span>
                <strong data-cart-subtotal>$0.00</strong>
            </div>
            <label>Customer name
                <input name="customer_name" type="text" maxlength="100" value="<?php echo htmlspecialchars((string) ($currentUser['name'] ?? ''), ENT_QUOTES, 'UTF-8'); ?>" required>
            </label>
            <label>Phone number
                <input name="phone_number" type="tel" maxlength="32" value="<?php echo htmlspecialchars((string) ($currentUser['phone_number'] ?? ''), ENT_QUOTES, 'UTF-8'); ?>" required>
            </label>
            <label>Province / City
                <select name="location" required>
                    <option value="" disabled selected>Select province or city</option>
                    <?php foreach (cambodiaProvinceOptions() as $provinceKhmer => $provinceEnglish): ?>
                        <option value="<?php echo htmlspecialchars($provinceKhmer, ENT_QUOTES, 'UTF-8'); ?>"><?php echo htmlspecialchars($provinceKhmer . ' (' . $provinceEnglish . ')', ENT_QUOTES, 'UTF-8'); ?></option>
                    <?php endforeach; ?>
                </select>
            </label>
            <label>Address details
                <input name="location_details" type="text" maxlength="260" value="<?php echo htmlspecialchars((string) ($currentUser['address'] ?? ''), ENT_QUOTES, 'UTF-8'); ?>">
            </label>
            <label>Payment receipt
                <input name="receipt" type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif,application/pdf" required>
            </label>
            <div class="cart-checkout-status" data-cart-status role="status" aria-live="polite"></div>
            <button type="submit" class="cart-pay-all" data-cart-pay-all>
                <i class="fab fa-telegram-plane"></i> Pay for all items
            </button>
        </form>
    </aside>
</div>

<?php
if (session_status() !== PHP_SESSION_ACTIVE) {
    session_start();
}
if (empty($_SESSION['firebase_login_csrf'])) {
    $_SESSION['firebase_login_csrf'] = bin2hex(random_bytes(32));
}
?>
<script>
    window.firebaseLoginCsrfToken = <?php echo json_encode($_SESSION['firebase_login_csrf']); ?>;
</script>

<style>
.cart-drawer-modal { position: fixed; inset: 0; z-index: 9999; }
.cart-drawer-modal[hidden] { display: none; }
.cart-drawer-backdrop { position: absolute; inset: 0; background: rgba(8,12,26,.34); backdrop-filter: blur(14px) saturate(140%); -webkit-backdrop-filter: blur(14px) saturate(140%); }
.cart-drawer { position: absolute; right: 12px; top: 12px; bottom: 12px; width: min(460px, calc(100vw - 24px)); overflow-y: auto; box-sizing: border-box; padding: 24px; border: 1px solid var(--app-border-strong); border-radius: 28px; background: var(--app-surface); backdrop-filter: blur(32px) saturate(180%) brightness(108%); -webkit-backdrop-filter: blur(32px) saturate(180%) brightness(108%); color: var(--app-label-primary); box-shadow: inset 0 1px 0 rgba(255,255,255,.38), 0 24px 70px rgba(0,0,0,.28); animation: cartDrawerIn .22s cubic-bezier(.2,.8,.2,1); }
.cart-drawer::before { content:''; position:absolute; inset:0 0 auto 0; height:180px; pointer-events:none; background:linear-gradient(135deg, var(--app-accent-surface), transparent 58%, rgba(121,40,202,.10)); }
.cart-drawer-heading { position:relative; display:flex; align-items:center; justify-content:space-between; margin-bottom:18px; }
.cart-drawer-heading span { color:var(--app-accent); font-size:11px; font-weight:800; letter-spacing:.12em; text-transform:uppercase; }
.cart-drawer-heading h2 { margin:5px 0 0; font-size:26px; letter-spacing:-.03em; }
.cart-drawer-close { width:38px;height:38px;border:1px solid var(--app-border);border-radius:50%;background:var(--app-surface-secondary);backdrop-filter:blur(12px);color:var(--app-label-primary);font-size:24px;line-height:1;cursor:pointer;transition:.2s ease; }
.cart-drawer-close:hover { background:var(--app-surface-hover);transform:rotate(6deg); }
.cart-items { position:relative;display:grid;gap:10px; }
.cart-item { display:grid;grid-template-columns:68px 1fr 34px;gap:12px;align-items:center;padding:10px;border:1px solid var(--app-border);border-radius:18px;background:var(--app-surface-secondary);backdrop-filter:blur(18px);box-shadow:inset 0 1px 0 rgba(255,255,255,.16); }
.cart-item img { width:68px;height:68px;object-fit:cover;border-radius:13px;border:1px solid var(--app-border-subtle); }
.cart-item-name { font-weight:750;font-size:14px; }
.cart-item-price { margin-top:5px;color:var(--app-accent);font-size:13px;font-weight:700; }
.cart-remove { width:32px;height:32px;border:1px solid var(--app-border-subtle);border-radius:50%;background:var(--app-danger-bg);color:var(--app-danger);cursor:pointer;font-size:17px; }
.cart-empty { text-align:center;padding:32px 10px;color:var(--app-label-tertiary); }
.cart-summary { display:flex;justify-content:space-between;align-items:center;padding:16px 2px 8px;margin-top:8px;border-top:1px solid var(--app-border);font-size:17px; }
.cart-summary strong { color:var(--app-accent);font-size:20px; }
.cart-checkout-form { position:relative;display:grid;gap:12px;margin-top:10px; }
.cart-checkout-form label { display:grid;gap:7px;font-size:12px;font-weight:700;color:var(--app-label-secondary); }
.cart-checkout-form input,.cart-checkout-form select { width:100%;min-height:46px;box-sizing:border-box;border:1px solid var(--app-border);border-radius:13px;padding:10px 12px;background:var(--app-surface-secondary);backdrop-filter:blur(16px);color:var(--app-label-primary);outline:none;transition:.2s ease; }
.cart-checkout-form input:focus,.cart-checkout-form select:focus { border-color:var(--app-accent);box-shadow:0 0 0 3px var(--app-accent-surface); }
.cart-checkout-form input::file-selector-button { border:0;border-radius:9px;margin-right:10px;padding:8px 12px;background:var(--app-accent);color:#fff;font-weight:700;cursor:pointer; }
.cart-checkout-form select option { background:var(--app-surface-solid);color:var(--app-label-primary); }
.cart-checkout-status { min-height:18px;color:var(--app-danger);font-size:13px; }
.cart-pay-all { min-height:52px;border:0;border-radius:14px;background:var(--app-accent);color:#fff;font-weight:800;cursor:pointer;box-shadow:0 12px 28px var(--app-accent-surface);transition:.2s ease; }
.cart-pay-all:hover { filter:brightness(1.08);transform:translateY(-1px); }
.cart-pay-all:disabled { opacity:.65;cursor:wait;transform:none; }
@keyframes cartDrawerIn { from { opacity:0;transform:translateX(28px) scale(.985); } to { opacity:1;transform:translateX(0) scale(1); } }
@media (max-width:600px) { .cart-drawer { right:6px;top:6px;bottom:6px;width:calc(100vw - 12px);border-radius:22px;padding:18px; } }
.firebase-login-modal { position: fixed; inset: 0; z-index: 10000; display: grid; place-items: center; padding: 20px; }
.firebase-login-modal[hidden] { display: none; }
.firebase-login-backdrop { position: absolute; inset: 0; background: rgba(5, 10, 24, .58); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); }
.firebase-login-card { position: relative; width: min(390px, calc(100vw - 40px)); box-sizing: border-box; padding: 34px 30px 28px; border: 1px solid rgba(255,255,255,.12); border-radius: 22px; background: #fff; color: #172033; text-align: center; box-shadow: 0 24px 70px rgba(0,0,0,.38); animation: firebaseLoginIn .18s ease-out; }
.firebase-login-close { position: absolute; right: 12px; top: 8px; border: 0; background: transparent; color: #667085; font-size: 28px; line-height: 1; cursor: pointer; }
.firebase-login-icon { width: 54px; height: 54px; margin: 0 auto 14px; display: grid; place-items: center; border-radius: 50%; background: #edf4ff; color: #4285f4; font-size: 25px; }
.firebase-login-card h2 { margin: 0 0 8px; font-size: 24px; }
.firebase-login-card p { margin: 0 0 22px; color: #667085; }
.firebase-google-button { width: 100%; min-height: 52px; border: 0; border-radius: 10px; display: flex; align-items: center; justify-content: center; gap: 10px; background: #4285f4; color: #fff; font-size: 16px; font-weight: 700; cursor: pointer; box-shadow: 0 8px 20px rgba(66,133,244,.24); }
.firebase-google-button:disabled { cursor: wait; opacity: .65; }
.firebase-login-status { min-height: 20px; margin-top: 14px; color: #b42318; font-size: 13px; }
@keyframes firebaseLoginIn { from { opacity: 0; transform: translateY(12px) scale(.98); } to { opacity: 1; transform: translateY(0) scale(1); } }
</style>

<script>
    (() => {
        const mobileToggle = document.getElementById("mobileNavToggle");
        const mobileDrawer = document.getElementById("mobileMenuDrawer");
        if (mobileToggle && mobileDrawer) {
            mobileToggle.addEventListener("click", () => {
                const isOpen = mobileToggle.getAttribute("aria-expanded") === "true";
                mobileDrawer.hidden = isOpen;
                mobileToggle.setAttribute("aria-expanded", String(!isOpen));
                const icon = mobileToggle.querySelector("i");
                if (icon) {
                    icon.className = isOpen ? "fas fa-bars" : "fas fa-xmark";
                }
            });

            window.addEventListener("resize", () => {
                if (window.innerWidth > 860 && !mobileDrawer.hidden) {
                    mobileDrawer.hidden = true;
                    mobileToggle.setAttribute("aria-expanded", "false");
                    const icon = mobileToggle.querySelector("i");
                    if (icon) icon.className = "fas fa-bars";
                }
            });
        }
    })();
</script>
<script src="../js/notifications.js?v=<?php echo filemtime(__DIR__ . '/../js/notifications.js'); ?>" defer></script>
<script src="../js/customer-orders.js?v=<?php echo filemtime(__DIR__ . '/../js/customer-orders.js'); ?>" defer></script>
<script type="module" src="../js/firebase-login-modal.js?v=<?php echo filemtime(__DIR__ . '/../js/firebase-login-modal.js'); ?>"></script>
<script src="../js/cart.js?v=<?php echo filemtime(__DIR__ . '/../js/cart.js'); ?>" defer></script>
