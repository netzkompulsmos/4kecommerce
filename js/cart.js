(() => {
    const modal = document.getElementById('cartDrawerModal');
    const itemsContainer = modal?.querySelector('[data-cart-items]');
    const subtotalElement = modal?.querySelector('[data-cart-subtotal]');
    const countElement = document.querySelector('[data-cart-count]');
    const form = modal?.querySelector('[data-cart-checkout-form]');
    const statusElement = modal?.querySelector('[data-cart-status]');
    const payButton = modal?.querySelector('[data-cart-pay-all]');
    let cartState = { items: [], subtotal: 0, currency: '$', csrf_token: '' };

    const escapeHtml = value => String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');

    async function cartRequest(action = '', productId = 0) {
        const response = await fetch('../api/cart.php', {
            method: action ? 'POST' : 'GET',
            headers: action ? { 'Content-Type': 'application/json' } : {},
            credentials: 'same-origin',
            body: action ? JSON.stringify({ action, product_id: productId }) : undefined
        });
        const payload = await response.json();
        if (!response.ok || !payload.success) throw new Error(payload.message || 'Could not update cart.');
        cartState = payload;
        renderCart();
    }

    function renderCart() {
        if (countElement) {
            countElement.hidden = cartState.count < 1;
            countElement.textContent = String(cartState.count || 0);
        }
        if (subtotalElement) {
            subtotalElement.textContent = `${cartState.currency}${Number(cartState.subtotal || 0).toFixed(2)}`;
        }
        if (!itemsContainer) return;
        if (!cartState.items?.length) {
            itemsContainer.innerHTML = '<div class="cart-empty">Your cart is empty.</div>';
            if (payButton) payButton.disabled = true;
            return;
        }
        if (payButton) payButton.disabled = false;
        itemsContainer.innerHTML = cartState.items.map(item => `
            <article class="cart-item">
                <img src="${escapeHtml(item.image || '../img/products/icon_68747befec4b58.96626702.jpg')}" alt="${escapeHtml(item.name)}">
                <div>
                    <div class="cart-item-name">${escapeHtml(item.name)}</div>
                    <div class="cart-item-price">${escapeHtml(cartState.currency)}${Number(item.price).toFixed(2)}</div>
                </div>
                <button type="button" class="cart-remove" data-remove-cart="${item.id}" aria-label="Remove ${escapeHtml(item.name)}">&times;</button>
            </article>
        `).join('');
    }

    function openCart() {
        if (!modal) return;
        modal.hidden = false;
        document.body.style.overflow = 'hidden';
    }

    function closeCart() {
        if (!modal) return;
        modal.hidden = true;
        document.body.style.overflow = '';
    }

    document.querySelectorAll('[data-open-cart]').forEach(button => button.addEventListener('click', openCart));
    document.querySelectorAll('[data-cart-close]').forEach(button => button.addEventListener('click', closeCart));
    document.querySelectorAll('[data-add-to-cart]').forEach(button => {
        button.addEventListener('click', async () => {
            button.disabled = true;
            try {
                await cartRequest('add', Number(button.dataset.addToCart));
                button.innerHTML = '<i class="fas fa-check"></i> Added to cart';
                window.setTimeout(() => {
                    button.innerHTML = '<i class="fas fa-cart-shopping"></i> បន្ថែមទៅរទេះ';
                }, 1200);
            } catch (error) {
                alert(error.message);
            } finally {
                button.disabled = false;
            }
        });
    });
    itemsContainer?.addEventListener('click', async event => {
        const button = event.target.closest('[data-remove-cart]');
        if (!button) return;
        try {
            await cartRequest('remove', Number(button.dataset.removeCart));
        } catch (error) {
            if (statusElement) statusElement.textContent = error.message;
        }
    });
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape') closeCart();
    });

    form?.addEventListener('submit', async event => {
        event.preventDefault();
        if (!cartState.items?.length) return;
        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }
        payButton.disabled = true;
        statusElement.textContent = 'Submitting payment and all cart items...';

        const receipt = form.elements.receipt.files[0];
        if (!receipt) {
            statusElement.textContent = 'Please attach a payment receipt.';
            payButton.disabled = false;
            return;
        }

        let successCount = 0;
        try {
            for (const item of cartState.items) {
                const formData = new FormData();
                formData.append('csrf_token', cartState.csrf_token);
                formData.append('item', String(item.id));
                formData.append('customer_name', form.elements.customer_name.value);
                formData.append('phone_number', form.elements.phone_number.value);
                formData.append('location', form.elements.location.value);
                formData.append('location_details', form.elements.location_details.value);
                formData.append('receipt', receipt, receipt.name);

                const response = await fetch('../api/telegram-order.php', {
                    method: 'POST',
                    credentials: 'same-origin',
                    body: formData
                });
                const payload = await response.json();
                if (!response.ok || !payload.success) throw new Error(payload.message || `Could not pay for ${item.name}.`);
                successCount++;
            }
            await cartRequest('clear');
            statusElement.textContent = `Payment submitted for ${successCount} items.`;
            form.reset();
        } catch (error) {
            statusElement.textContent = error.message;
        } finally {
            payButton.disabled = false;
        }
    });

    cartRequest().catch(error => {
        if (statusElement) statusElement.textContent = error.message;
    });
})();
