let cart = [];
const promptedDeliveredOrderIds = new Set();
let selectedOrderStars = 0;

function loadCart() {
    try {
        const parsed = JSON.parse(sessionStorage.getItem("krishinet_cart") || "[]");
        cart = Array.isArray(parsed) ? parsed : [];
    } catch { cart = []; }
    updateCartCount();
}

function saveCart() { sessionStorage.setItem("krishinet_cart", JSON.stringify(cart)); }

function updateCartCount() {
    const total = cart.reduce((sum, item) => sum + Number(item.cartQuantity || 0), 0);
    ["cartCount", "modalCartCount"].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.textContent = total;
    });
}

function addToCart(product, qtyToAdd) {
    const addQty = Math.max(1, Number(qtyToAdd || 1));
    const maxQty = Number(product.quantity || 0);
    const existing = cart.find((item) => item.id === product.id);
    if (existing) {
        if (existing.cartQuantity + addQty > maxQty) return showToast(`Maximum available quantity (${maxQty} Kg) reached.`);
        existing.cartQuantity += addQty;
    } else {
        if (addQty > maxQty) return showToast(`Only ${maxQty} Kg available.`);
        cart.push({ id: product.id, name: product.name, price: Number(product.price || 0), quantity: maxQty, quality: product.quality, farmer: product.farmer?.name || "Farmer", farmerId: product.farmer?.id || null, cartQuantity: addQty });
    }
    saveCart();
    updateCartCount();
    showToast(`${product.name} added to cart.`);
}

function renderCart() {
    const container = document.getElementById("cartItems");
    const subtotalEl = document.getElementById("cartSubtotal");
    const totalEl = document.getElementById("cartTotal");
    const checkoutBtn = document.getElementById("checkoutBtn");
    if (!container) return;

    container.innerHTML = "";
    if (cart.length === 0) {
        container.innerHTML = `<div class="empty-cart"><div class="empty-cart-icon">🛒</div><h3>Your cart is empty</h3><p>Add products from farmers to your cart.</p></div>`;
        if (subtotalEl) subtotalEl.textContent = "₹0";
        if (totalEl) totalEl.textContent = "₹0";
        if (checkoutBtn) checkoutBtn.disabled = true;
        updateCartCount();
        return;
    }

    if (checkoutBtn) checkoutBtn.disabled = false;
    let subtotal = 0;
    cart.forEach((item, index) => {
        const lineTotal = Number(item.price || 0) * Number(item.cartQuantity || 0);
        subtotal += lineTotal;
        const maxAvail = Number(item.quantity || 9999);
        const el = document.createElement("div");
        el.className = "cart-item";
        el.innerHTML = `<div class="cart-item-icon">🌾</div>
            <div class="cart-item-info"><strong>${escapeHtml(item.name || "Product")}</strong><span>₹${item.price} / Kg × ${item.cartQuantity} = ₹${lineTotal}</span><small>${escapeHtml(item.farmer || "Farmer")}</small></div>
            <div class="cart-item-actions"><input type="number" class="cart-qty-input" min="1" max="${maxAvail}" value="${item.cartQuantity}" aria-label="Quantity in Kg"><button type="button" class="cart-remove">×</button></div>`;

        el.querySelector(".cart-qty-input").addEventListener("change", (e) => {
            let newQty = parseInt(e.target.value, 10) || 1;
            if (maxAvail > 0 && newQty > maxAvail) { newQty = maxAvail; showToast(`Maximum available quantity is ${maxAvail} Kg.`); }
            item.cartQuantity = Math.max(1, newQty);
            saveCart();
            renderCart();
        });
        el.querySelector(".cart-remove").addEventListener("click", () => { cart.splice(index, 1); saveCart(); renderCart(); showToast("Removed from cart."); });
        container.appendChild(el);
    });

    if (subtotalEl) subtotalEl.textContent = `₹${subtotal}`;
    if (totalEl) totalEl.textContent = `₹${subtotal}`;
    updateCartCount();
}

function setupCart() {
    const modal = document.getElementById("cartModal");
    document.getElementById("cartBtn")?.addEventListener("click", () => { renderCart(); setModalOpen(modal, true); });
    bindModalClose("cartModal", "cartModalClose");
    modal?.addEventListener("click", (e) => { if (e.target === modal) setModalOpen(modal, false); });
    document.getElementById("checkoutBtn")?.addEventListener("click", proceedToCheckout);
}

function proceedToCheckout() {
    if (cart.length === 0) return showToast("Your cart is empty.");
    if (!sessionStorage.getItem("consumer_token")) {
        showToast("Please login before checkout.");
        setTimeout(() => { window.location.href = "./login.html"; }, 900);
        return;
    }
    saveCart();
    setModalOpen(document.getElementById("cartModal"), false);
    setTimeout(() => { window.location.href = "./checkout.html"; }, 250);
}

async function loadOrders() {
    const token = sessionStorage.getItem("consumer_token");
    const listEl = document.getElementById("orderList");
    const countEl = document.getElementById("orderCount");
    const spendingEl = document.getElementById("totalSpending");
    if (!listEl) return;
    if (!token) { if (countEl) countEl.textContent = "0"; if (spendingEl) spendingEl.textContent = "₹0"; return; }

    try {
        const res = await fetch(`${API_BASE_URL}/api/orders/my`, { headers: { Authorization: "Bearer " + token } });
        if (!res.ok) return;
        const orders = await res.json();
        if (!Array.isArray(orders)) return;

        if (countEl) countEl.textContent = orders.length;
        if (spendingEl) spendingEl.textContent = `₹${orders.filter((o) => o.status !== "REJECTED" && o.status !== "CANCELLED").reduce((s, o) => s + Number(o.totalAmount || 0), 0)}`;

        if (orders.length === 0) {
            listEl.innerHTML = `<article class="order-item"><div class="order-avatar">KN</div><div class="order-info"><strong>${escapeHtml(t("no_consumer_orders", "No orders yet"))}</strong><span>Your purchased products will appear here.</span></div></article>`;
            return;
        }

        let unratedId = null;
        listEl.innerHTML = "";
        orders.forEach((order) => {
            const product = order.inventory || {};
            const farmer = product.farmer || {};
            const status = String(order.status || "PENDING").toUpperCase();
            const isRejected = status === "REJECTED" || status === "CANCELLED";
            if (status === "DELIVERED" && !order.rating && !unratedId) unratedId = order.id;

            const step = status === "DELIVERED" ? 4 : status === "SHIPPED" ? 3 : status === "ACCEPTED" ? 2 : 1;
            const badgeClass = status === "PENDING" ? "pending" : isRejected ? "rejected" : "";
            const trackerHtml = isRejected ? `<div style="color:#c0392b;font-size:12.5px;font-weight:700;">Order ${escapeHtml(status)}</div>` : `<div class="order-tracker">
                <div class="track-step ${step >= 1 ? "done" : ""}">${escapeHtml(t("step_placed", "1. Placed"))}</div>
                <div class="track-step ${step >= 2 ? "done" : ""}">${escapeHtml(t("step_accepted", "2. Accepted"))}</div>
                <div class="track-step ${step >= 3 ? "done" : ""}">${escapeHtml(t("step_shipped", "3. Packed / Shipped"))}</div>
                <div class="track-step ${step >= 4 ? "done" : ""}">${escapeHtml(t("step_delivered", "4. Delivered"))}</div></div>`;

            let ratingHtml = "";
            if (order.rating) ratingHtml = `<div style="font-size:12.5px;color:#1b5e3a;font-weight:700;">Your Rating: ★ ${order.rating}/5 ${order.feedback ? '— "' + escapeHtml(order.feedback) + '"' : ""}</div>`;
            else if (status === "DELIVERED") ratingHtml = `<button type="button" class="secondary-btn rate-this-order-btn" style="padding:6px 12px;font-size:12.5px;">${escapeHtml(t("rate_and_feedback", "★ Rate & Feedback"))}</button>`;
            else if (status === "PENDING") ratingHtml = `<small style="color:#b7791f;font-weight:600;">${escapeHtml(t("waiting_farmer_accept", "Waiting for farmer acceptance"))}</small>`;

            const card = document.createElement("article");
            card.className = "order-card-box";
            card.innerHTML = `<div class="order-card-top"><div><strong>Order #${order.id} — ${escapeHtml(product.name || "Product")} (${order.quantity} Kg)</strong>
                <div style="font-size:12.5px;color:#627266;">Farmer: ${escapeHtml(farmer.name || "Farmer")} (★ ${Number(farmer.rating || 0)}/5) • Pincode: ${escapeHtml(farmer.pincode || "N/A")} • Total: ₹${order.totalAmount || 0}</div></div>
                <span class="order-badge ${badgeClass}">${escapeHtml(status)}</span></div>${trackerHtml}
                <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;"><small style="color:#7c887e;">${order.createdAt ? new Date(order.createdAt).toLocaleString() : ""}</small>${ratingHtml}</div>`;
            card.querySelector(".rate-this-order-btn")?.addEventListener("click", () => openRateOrderModal(order.id));
            listEl.appendChild(card);
        });
        if (unratedId && !promptedDeliveredOrderIds.has(unratedId)) { promptedDeliveredOrderIds.add(unratedId); openRateOrderModal(unratedId); }
    } catch (err) { console.error("Failed to load consumer orders", err); }
}
function setupRateOrderModal() {
    const modal = document.getElementById("rateOrderModal");
    bindModalClose("rateOrderModal", "rateOrderClose");
    document.querySelectorAll("#orderStarsPicker [data-star]").forEach((s) => s.addEventListener("click", () => { selectedOrderStars = Number(s.getAttribute("data-star")); paintStars("#orderStarsPicker [data-star]", selectedOrderStars); }));
    document.getElementById("submitOrderRatingBtn")?.addEventListener("click", async () => {
        const orderId = document.getElementById("rateOrderId").value, feedback = document.getElementById("rateOrderFeedback").value.trim(), token = sessionStorage.getItem("consumer_token");
        if (selectedOrderStars < 1) return showToast("Please select a star rating (1 to 5).");
        if (!token) return;
        try {
            const res = await fetch(`${API_BASE_URL}/api/orders/${orderId}/rate`, { method: "POST", headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" }, body: JSON.stringify({ rating: selectedOrderStars, feedback }) });
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || "Failed to rate order");
            setModalOpen(modal, false); showToast("Thank you for your rating & feedback!"); loadOrders();
        } catch (err) { showToast(err.message || "Could not submit rating."); }
    });
}
function openRateOrderModal(orderId) {
    document.getElementById("rateOrderId").value = orderId; document.getElementById("rateOrderFeedback").value = "";
    selectedOrderStars = 0; paintStars("#orderStarsPicker [data-star]", 0); setModalOpen(document.getElementById("rateOrderModal"), true);
}
