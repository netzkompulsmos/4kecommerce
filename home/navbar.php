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
$savedCards = [];
if ($isLoggedIn && ensureAccountPaymentMethodsSchema($conn)) {
    $savedCardStatement = $conn->prepare(
        'SELECT id, card_brand, card_last4, card_exp_month, card_exp_year, is_default
         FROM account_payment_methods
         WHERE account_id = ? AND provider = "stripe"
         ORDER BY is_default DESC, created_at DESC'
    );
    if ($savedCardStatement) {
        $savedCardAccountId = (int) $currentUser['id'];
        $savedCardStatement->bind_param('i', $savedCardAccountId);
        if ($savedCardStatement->execute()) {
            $savedCardResult = $savedCardStatement->get_result();
            while ($savedCard = $savedCardResult->fetch_assoc()) {
                $savedCards[] = $savedCard;
            }
        }
        $savedCardStatement->close();
    }
}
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
            $nav_link('payments', 'ការទូទាត់', 'fa-credit-card', $nav_payments_url);
            ?>
            <button type="button" class="nav-tab-btn" data-support-open><i class="fas fa-headset"></i> ជំនួយការ</button>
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
            <button type="button" class="cyber-glow-btn nav-support-icon" data-support-open title="Support" aria-label="Open support form">
                <i class="fas fa-message" style="color: var(--app-accent);" aria-hidden="true"></i>
            </button>
            <button type="button" class="mobile-nav-toggle" id="mobileNavToggle" aria-label="Toggle navigation" aria-expanded="false" aria-controls="mobileMenuDrawer">
                <i class="fas fa-bars"></i>
            </button>
        </div>
    </nav>
</header>

<nav id="mobileMenuDrawer" class="mobile-menu-drawer" aria-label="Mobile navigation" hidden>
    <div class="mobile-menu-links">
        <div class="mobile-menu-heading">
            <span>4K STORE</span>
            <span>Explore</span>
        </div>
        <?php
        $nav_link('home', 'ទំព័រដើម', 'fa-house', $nav_home_url);
        $nav_link('about', 'អំពីយើង', 'fa-circle-info', $nav_about_url);
        $nav_link('payments', 'ការទូទាត់', 'fa-credit-card', $nav_payments_url);
        ?>
        <button type="button" class="nav-tab-btn" data-support-open><i class="fas fa-headset"></i> ជំនួយការ</button>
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
</nav>

<div id="supportFormModal" class="support-form-modal" role="dialog" aria-modal="true" aria-labelledby="supportFormTitle" hidden>
    <button type="button" class="support-form-backdrop" data-support-close aria-label="Close support form"></button>
    <div class="support-form-card">
        <button type="button" class="support-form-close" data-support-close aria-label="Close support form">&times;</button>
        <div class="support-form-heading">
            <div class="support-form-icon"><i class="fas fa-headset" aria-hidden="true"></i></div>
            <div>
                <h2 id="supportFormTitle">ជំនួយ &amp; ទំនាក់ទំនងអតិថិជន</h2>
                <p>ផ្ញើសារមកក្រុមការងារ ហើយយើងនឹងជួយណែនាំអ្នក។</p>
            </div>
        </div>
        <form class="support-popup-form" action="../customer-service/submit-form.php" method="post" data-support-form>
            <label>
                <span><i class="fas fa-user"></i> ឈ្មោះរបស់អ្នក (Name)</span>
                <input type="text" name="name" maxlength="100" value="<?php echo htmlspecialchars((string) ($currentUser['name'] ?? ''), ENT_QUOTES, 'UTF-8'); ?>" placeholder="ឧទាហរណ៍: Sokha" required>
            </label>
            <label>
                <span><i class="fas fa-envelope"></i> អ៊ីម៉ែល ឬ Telegram ID</span>
                <input type="email" name="email" maxlength="100" value="<?php echo htmlspecialchars((string) ($currentUser['email'] ?? ''), ENT_QUOTES, 'UTF-8'); ?>" placeholder="ឧទាហរណ៍: sokha@gmail.com" required>
            </label>
            <label>
                <span><i class="fas fa-comment-dots"></i> មតិយោបល់ ឬសំណួររបស់អ្នក (Message)</span>
                <textarea name="message" maxlength="10000" placeholder="សូមសរសេរសារ ឬបញ្ហារបស់លោកអ្នកនៅទីនេះ..." required></textarea>
            </label>
            <button type="submit" class="support-popup-submit"><i class="fas fa-paper-plane"></i> បញ្ជូនសារ (Send Message)</button>
            <div class="support-popup-status" data-support-status role="status" aria-live="polite"></div>
        </form>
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
        <form class="cart-checkout-form" data-cart-checkout-form data-stripe-card-enabled="<?php echo applicationConfigValue('STRIPE_SECRET_KEY') ? '1' : '0'; ?>">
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
            <fieldset class="cart-payment-methods">
                <legend>Payment method</legend>
                <label class="cart-payment-method">
                    <input type="radio" name="payment_method" value="stripe_card" required>
                    <span class="cart-payment-method-icon"><i class="fas fa-credit-card"></i></span>
                    <span>
                        <strong>Visa / Mastercard</strong>
                        <small>Secure Stripe hosted 3-D Secure checkout</small>
                    </span>
                </label>
                <label class="cart-payment-method">
                    <input type="radio" name="payment_method" value="khqr" checked>
                    <span class="cart-payment-method-icon khqr"><i class="fas fa-qrcode"></i></span>
                    <span>
                        <strong>KHQR / Bank payment</strong>
                        <small>Upload a payment receipt</small>
                    </span>
                </label>
                <?php foreach ($savedCards as $savedCard): ?>
                    <?php
                    $savedCardBrand = strtolower((string) $savedCard['card_brand']);
                    $savedCardIcon = $savedCardBrand === 'visa' ? 'fab fa-cc-visa' : ($savedCardBrand === 'mastercard' ? 'fab fa-cc-mastercard' : 'fas fa-credit-card');
                    ?>
                    <label class="cart-payment-method">
                        <input type="radio" name="payment_method" value="saved_card" data-saved-card-id="<?php echo (int) $savedCard['id']; ?>" required>
                        <span class="cart-payment-method-icon"><i class="<?php echo $savedCardIcon; ?>"></i></span>
                        <span>
                            <strong><?php echo htmlspecialchars(ucwords($savedCardBrand ?: 'Card'), ENT_QUOTES, 'UTF-8'); ?> •••• <?php echo htmlspecialchars((string) $savedCard['card_last4'], ENT_QUOTES, 'UTF-8'); ?></strong>
                            <small>Use saved payment card</small>
                        </span>
                    </label>
                <?php endforeach; ?>
            </fieldset>
            <div class="cart-card-payment" data-card-payment hidden>
                <i class="fab fa-cc-visa"></i>
                <i class="fab fa-cc-mastercard"></i>
                <span>Secure checkout opens on Stripe</span>
            </div>
            <div class="cart-card-payment-required" data-card-payment-required hidden>
                Stripe card checkout is being activated. Visa and Mastercard are protected by 3-D Secure.
            </div>
            <div data-khqr-payment>
                <div class="cart-khqr-payment">
                    <div class="cart-khqr-image" data-khqr-image>
                        <img src="../img/khqr.png?v=<?php echo filemtime(__DIR__ . '/../img/khqr.png'); ?>" alt="NET NHO KHQR payment code">
                    </div>
                    <p class="cart-khqr-timer" data-khqr-timer>
                        QR display closes in <time data-khqr-countdown>02:00</time>
                    </p>
                    <p class="cart-khqr-expired" data-khqr-expired hidden>
                        QR display closed. Reopen it to get another two minutes.
                    </p>
                    <button type="button" class="cart-khqr-reopen" data-khqr-reopen hidden>Show KHQR again</button>
                </div>
                <label>Payment receipt
                    <input name="receipt" type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif,application/pdf" required>
                </label>
            </div>
            <div class="cart-checkout-status" data-cart-status role="status" aria-live="polite"></div>
            <button type="submit" class="cart-pay-all" data-cart-pay-all>
                <i class="fab fa-telegram-plane"></i> Pay for all items
            </button>
        </form>
    </aside>
</div>

    <div id="stripeCartModal" class="stripe-card-modal" role="dialog" aria-modal="true" aria-labelledby="stripeCartModalTitle" hidden>
        <div class="stripe-card-modal-card">
            <div class="stripe-card-modal-heading">
                <span id="stripeCartModalTitle"><i class="fas fa-credit-card"></i> &nbsp; Secure card payment</span>
                <button type="button" class="stripe-card-modal-close" data-stripe-cart-close aria-label="Close Stripe checkout">&times;</button>
            </div>
            <div id="stripeCartModalBody" class="stripe-card-modal-body">
                <div class="stripe-card-modal-status">Loading secure Stripe checkout…</div>
            </div>
        </div>
    </div>
    <script src="https://js.stripe.com/v3/" defer></script>

<?php
if (session_status() !== PHP_SESSION_ACTIVE) {
    session_start();
}
if (empty($_SESSION['firebase_login_csrf'])) {
    $_SESSION['firebase_login_csrf'] = bin2hex(random_bytes(32));
}
?>
<script>
    (() => {
        const modal = document.getElementById("supportFormModal");
        const form = modal?.querySelector("[data-support-form]");
        const status = modal?.querySelector("[data-support-status]");
        const submit = form?.querySelector('[type="submit"]');
        const drawer = document.getElementById("mobileMenuDrawer");

        const openSupport = () => {
            if (!modal) return;
            modal.hidden = false;
            document.body.style.overflow = "hidden";
            if (drawer) drawer.hidden = true;
            const toggle = document.getElementById("mobileNavToggle");
            toggle?.setAttribute("aria-expanded", "false");
            const icon = toggle?.querySelector("i");
            if (icon) icon.className = "fas fa-bars";
            modal.querySelector("input[name='name']")?.focus();
        };

        const closeSupport = () => {
            if (!modal) return;
            modal.hidden = true;
            document.body.style.overflow = "";
        };

        document.querySelectorAll("[data-support-open]").forEach(button => {
            button.addEventListener("click", event => {
                event.preventDefault();
                openSupport();
            });
        });
        document.querySelectorAll("[data-support-close]").forEach(button => {
            button.addEventListener("click", closeSupport);
        });
        document.addEventListener("keydown", event => {
            if (event.key === "Escape" && modal && !modal.hidden) closeSupport();
        });

        form?.addEventListener("submit", async event => {
            event.preventDefault();
            if (!submit || !status) return;
            submit.disabled = true;
            status.className = "support-popup-status";
            status.textContent = "កំពុងបញ្ជូនសារ...";
            try {
                const response = await fetch(form.action, {
                    method: "POST",
                    body: new FormData(form),
                    headers: { "Accept": "application/json" },
                    credentials: "same-origin"
                });
                const payload = await response.json();
                if (!response.ok || !payload.success) throw new Error(payload.error || "មិនអាចបញ្ជូនសារได้ទេ។");
                status.className = "support-popup-status is-success";
                status.textContent = "សាររបស់អ្នកត្រូវបានបញ្ជូនដោយជោគជ័យ!";
                form.reset();
                window.setTimeout(closeSupport, 1200);
            } catch (error) {
                status.className = "support-popup-status";
                status.textContent = error.message || "មានបញ្ហាក្នុងការបញ្ជូនសារ សូមព្យាយាមម្តងទៀត។";
            } finally {
                submit.disabled = false;
            }
        });
    })();
</script>
<script>
    window.firebaseLoginCsrfToken = <?php echo json_encode($_SESSION['firebase_login_csrf']); ?>;
    window.stripePublishableKey = <?php echo json_encode(applicationConfigValue('STRIPE_PUBLISHABLE_KEY') ?? ''); ?>;
</script>

<style>
.support-form-modal { position: fixed; inset: 0; z-index: 10001; display: grid; place-items: center; padding: 20px; }
.support-form-modal[hidden] { display: none; }
.support-form-backdrop { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; background: rgba(5, 10, 24, .58); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); cursor: default; }
.support-form-card { position: relative; width: min(520px, calc(100vw - 40px)); max-height: calc(100vh - 40px); overflow-y: auto; box-sizing: border-box; padding: 28px; border: 1px solid var(--app-border); border-radius: 22px; background: var(--app-surface-solid); color: var(--app-label-primary); box-shadow: var(--modal-shadow); animation: supportFormIn .18s ease-out; }
.support-form-close { position: absolute; right: 12px; top: 8px; width: 36px; height: 36px; border: 0; border-radius: 50%; background: transparent; color: var(--app-label-secondary); font-size: 28px; line-height: 1; cursor: pointer; }
.support-form-heading { display: flex; align-items: center; gap: 14px; padding-right: 32px; margin-bottom: 20px; }
.support-form-icon { width: 48px; height: 48px; flex: 0 0 48px; display: grid; place-items: center; border-radius: 50%; background: var(--app-accent-surface); color: var(--app-accent); font-size: 20px; }
.support-form-heading h2 { margin: 0 0 4px; font-size: 21px; }
.support-form-heading p { margin: 0; color: var(--app-label-secondary); font-size: 13.5px; line-height: 1.45; }
.support-popup-form { display: grid; gap: 14px; }
.support-popup-form label { display: grid; gap: 7px; color: var(--app-label-secondary); font-size: 13px; font-weight: 600; }
.support-popup-form label span i { color: var(--app-accent); margin-right: 5px; }
.support-popup-form input, .support-popup-form textarea { width: 100%; box-sizing: border-box; border: 1px solid var(--app-border); border-radius: 12px; background: var(--app-surface-secondary); color: var(--app-label-primary); padding: 12px 14px; font: inherit; outline: none; }
.support-popup-form input:focus, .support-popup-form textarea:focus { border-color: var(--app-accent); box-shadow: 0 0 0 3px var(--app-accent-surface); background: var(--app-surface-solid); }
.support-popup-form textarea { min-height: 110px; resize: vertical; }
.support-popup-submit { width: 100%; min-height: 48px; border: 0; border-radius: 12px; background: var(--app-action-bg); color: var(--app-action-text); font-weight: 700; cursor: pointer; }
.support-popup-submit:disabled { opacity: .65; cursor: wait; }
.support-popup-status { min-height: 20px; text-align: center; font-size: 13px; color: var(--app-danger); }
.support-popup-status.is-success { color: var(--app-success); }
@keyframes supportFormIn { from { opacity: 0; transform: translateY(10px) scale(.98); } to { opacity: 1; transform: translateY(0) scale(1); } }
.nav-support-icon { border: 0; }
@media (max-width: 760px) { .support-form-modal { padding: 10px; } .support-form-card { width: calc(100vw - 20px); max-height: calc(100vh - 20px); padding: 22px 16px 16px; border-radius: 18px; } .support-form-heading { align-items: flex-start; } .support-form-icon { width: 42px; height: 42px; flex-basis: 42px; } .support-form-heading h2 { font-size: 18px; } }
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
.cart-payment-methods { display:grid;gap:8px;margin:4px 0 0;padding:0;border:0; }
.cart-payment-methods legend { margin-bottom:7px;font-size:12px;font-weight:700;color:var(--app-label-secondary); }
.cart-payment-method { display:flex!important;grid-template-columns:none!important;align-items:center;gap:10px!important;min-height:64px;padding:10px 12px;border:1px solid var(--app-border);border-radius:13px;cursor:pointer;background:var(--app-surface-secondary); }
.cart-payment-method:has(input:checked) { border-color:var(--app-accent);box-shadow:0 0 0 2px var(--app-accent-surface);background:var(--app-accent-surface); }
.cart-payment-method input { width:18px!important;min-height:18px!important;margin:0;accent-color:var(--app-accent); }
.cart-payment-method-icon { width:36px;height:36px;flex:0 0 36px;display:grid;place-items:center;border-radius:10px;background:var(--app-accent-surface);color:var(--app-accent);font-size:17px; }
.cart-payment-method-icon.khqr { color:var(--app-khqr-red);background:rgba(225,25,40,.08); }
.cart-payment-method strong,.cart-payment-method small { display:block; }
.cart-payment-method strong { color:var(--app-label-primary);font-size:13px; }
.cart-payment-method small { margin-top:2px;color:var(--app-label-tertiary);font-weight:500; }
.cart-card-payment { display:flex;align-items:center;gap:8px;padding:12px;border-radius:12px;background:var(--app-accent-surface);color:var(--app-accent);font-size:12px;font-weight:700; }
.cart-card-payment i { font-size:22px; }
.cart-card-payment[hidden],.cart-card-payment-required[hidden] { display:none; }
.cart-card-payment-required { padding:10px 12px;border:1px solid rgba(225,25,40,.18);border-radius:12px;background:var(--app-danger-bg);color:var(--app-danger);font-size:12px;line-height:1.45; }
.cart-khqr-payment { display:grid;gap:8px;padding:12px;border:1px solid var(--app-border);border-radius:14px;background:var(--app-surface-secondary); }
.cart-khqr-image { width:100%;overflow:hidden;border-radius:10px;background:#fff; }
.cart-khqr-image img { display:block;width:min(100%,300px);height:auto;margin:0 auto;object-fit:contain; }
.cart-khqr-timer,.cart-khqr-expired { margin:0;color:var(--app-label-secondary);font-size:12px;text-align:center; }
.cart-khqr-timer time { color:var(--app-accent);font-variant-numeric:tabular-nums;font-weight:800; }
.cart-khqr-expired { color:var(--app-danger); }
.cart-khqr-reopen { min-height:40px;border:1px solid var(--app-border);border-radius:10px;background:var(--app-surface-solid);color:var(--app-accent);font-weight:700;cursor:pointer; }
.cart-checkout-status { min-height:18px;color:var(--app-danger);font-size:13px; }
.cart-pay-all { min-height:52px;border:0;border-radius:14px;background:var(--app-accent);color:#fff;font-weight:800;cursor:pointer;box-shadow:0 12px 28px var(--app-accent-surface);transition:.2s ease; }
.cart-pay-all:hover { filter:brightness(1.08);transform:translateY(-1px); }
.cart-pay-all:disabled { opacity:.65;cursor:wait;transform:none; }
@keyframes cartDrawerIn { from { opacity:0;transform:translateX(28px) scale(.985); } to { opacity:1;transform:translateX(0) scale(1); } }
.stripe-card-modal { position:fixed;inset:0;z-index:10050;display:grid;place-items:center;padding:16px;background:rgba(7,12,24,.48);backdrop-filter:blur(14px) saturate(150%);-webkit-backdrop-filter:blur(14px) saturate(150%); }
.stripe-card-modal[hidden] { display:none; }
.stripe-card-modal-card { position:relative;width:min(520px,calc(100vw - 32px));max-height:calc(100vh - 32px);overflow:hidden;border:1px solid var(--app-border);border-radius:20px;background:#fff;box-shadow:0 24px 70px rgba(0,0,0,.28); }
.stripe-card-modal-heading { height:48px;display:flex;align-items:center;justify-content:space-between;padding:0 12px 0 16px;border-bottom:1px solid rgba(0,0,0,.08);color:#1d1d1f;font-size:14px;font-weight:700; }
.stripe-card-modal-close { width:34px;height:34px;border:0;border-radius:50%;background:#f2f2f7;color:#1d1d1f;cursor:pointer; }
.stripe-card-modal-body { min-height:480px;max-height:calc(100vh - 80px);overflow-y:auto;background:#fff; }
.stripe-card-modal-status { min-height:480px;display:grid;place-items:center;color:#6e6e73;font-size:14px; }
@media(max-width:520px){ .stripe-card-modal{padding:8px}.stripe-card-modal-card{width:calc(100vw - 16px);max-height:calc(100vh - 16px);border-radius:16px}.stripe-card-modal-body{min-height:calc(100vh - 72px);max-height:calc(100vh - 72px)} }
@media (max-width:600px) { .cart-drawer { right:6px;top:6px;bottom:6px;width:calc(100vw - 12px);border-radius:22px;padding:18px; } }
@media (min-width:601px) and (max-width:1024px) {
    .cart-drawer { width:min(520px,calc(100vw - 32px));right:16px;top:16px;bottom:16px;border-radius:24px; }
    .cart-payment-methods { grid-template-columns:repeat(2,minmax(0,1fr)); }
    .cart-payment-methods legend { grid-column:1/-1; }
}
@media (max-width:600px) {
    .cart-drawer-heading h2 { font-size:22px; }
    .cart-drawer-heading { margin-bottom:12px; }
    .cart-item { grid-template-columns:58px 1fr 32px;gap:9px;padding:8px;border-radius:14px; }
    .cart-item img { width:58px;height:58px;border-radius:10px; }
    .cart-item-name { font-size:13px; }
    .cart-summary { padding-top:12px;font-size:16px; }
    .cart-checkout-form { gap:10px; }
    .cart-checkout-form input,.cart-checkout-form select { min-height:44px;font-size:16px; }
    .cart-payment-method { min-height:58px;padding:9px 10px; }
    .cart-payment-method-icon { width:34px;height:34px;flex-basis:34px; }
    .cart-pay-all { min-height:48px;position:sticky;bottom:0;z-index:2; }
}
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
            const setDrawerOpen = (open) => {
                mobileDrawer.hidden = !open;
                mobileToggle.setAttribute("aria-expanded", String(open));
                const icon = mobileToggle.querySelector("i");
                if (icon) {
                    icon.className = open ? "fas fa-xmark" : "fas fa-bars";
                }
            };

            mobileToggle.addEventListener("click", () => {
                const isOpen = mobileToggle.getAttribute("aria-expanded") === "true";
                setDrawerOpen(!isOpen);
            });

            document.addEventListener("click", event => {
                if (!mobileDrawer.hidden && !mobileDrawer.contains(event.target) && !mobileToggle.contains(event.target)) {
                    setDrawerOpen(false);
                }
            });

            document.addEventListener("keydown", event => {
                if (event.key === "Escape" && !mobileDrawer.hidden) {
                    setDrawerOpen(false);
                    mobileToggle.focus();
                }
            });

            window.addEventListener("resize", () => {
                if (window.innerWidth > 1030 && !mobileDrawer.hidden) {
                    setDrawerOpen(false);
                }
            });
        }
    })();
</script>
<script src="../js/notifications.js?v=<?php echo filemtime(__DIR__ . '/../js/notifications.js'); ?>" defer></script>
<script src="../js/customer-orders.js?v=<?php echo filemtime(__DIR__ . '/../js/customer-orders.js'); ?>" defer></script>
<script type="module" src="../js/firebase-login-modal.js?v=<?php echo filemtime(__DIR__ . '/../js/firebase-login-modal.js'); ?>"></script>
<script src="../js/cart.js?v=<?php echo filemtime(__DIR__ . '/../js/cart.js'); ?>" defer></script>
