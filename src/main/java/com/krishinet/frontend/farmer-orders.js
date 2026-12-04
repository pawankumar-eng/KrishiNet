let selectedConsumerStars = 0;

async function loadFarmerOrders() {
    const token = getToken();
    const container = document.getElementById("farmerOrdersList");
    const pendingEl = document.getElementById("farmerPendingOrderCount");
    const earningsEl = document.getElementById("farmerTotalEarnings");
    const soldEl = document.getElementById("farmerTotalSold");
    const refreshBtn = document.getElementById("refreshFarmerOrdersBtn");

    if (refreshBtn && !refreshBtn.dataset.bound) {
        refreshBtn.dataset.bound = "1";
        refreshBtn.addEventListener("click", loadFarmerOrders);
    }
    if (!container) return;
    if (!token) {
        if (pendingEl) pendingEl.textContent = "0";
        if (earningsEl) earningsEl.textContent = "₹0";
        if (soldEl) soldEl.textContent = "0 Kg";
        container.innerHTML = `<p style="color:#7c887e;text-align:center;padding:18px;">Please login to view orders.</p>`;
        return;
    }

    try {
        const res = await fetch(`${API_BASE_URL}/api/orders/farmer`, { headers: { Authorization: "Bearer " + token } });
        if (!res.ok) return;
        const orders = await res.json();
        if (!Array.isArray(orders)) return;

        const pendingCount = orders.filter((o) => String(o.status || "PENDING").toUpperCase() === "PENDING").length;
        const confirmed = orders.filter((o) => ["ACCEPTED", "SHIPPED", "DELIVERED"].includes(String(o.status || "").toUpperCase()));
        if (pendingEl) pendingEl.textContent = pendingCount;
        if (earningsEl) earningsEl.textContent = `₹${confirmed.reduce((s, o) => s + Number(o.totalAmount || 0), 0)}`;
        if (soldEl) soldEl.textContent = `${confirmed.reduce((s, o) => s + Number(o.quantity || 0), 0)} Kg`;

        if (orders.length === 0) {
            container.innerHTML = `<p style="color:#7c887e;text-align:center;padding:18px;">${escapeHtml(typeof t === "function" ? t("no_orders_yet", "No customer orders received yet.") : "No customer orders received yet.")}</p>`;
            return;
        }

        container.innerHTML = "";
        orders.forEach((order) => container.appendChild(createFarmerOrderCard(order)));
    } catch (err) {
        console.error("Failed to load farmer orders", err);
    }
}

function createFarmerOrderCard(order) {
    const product = order.inventory || {};
    const consumer = order.consumer || {};
    const status = String(order.status || "PENDING").toUpperCase();
    const consumerAddress = [consumer.address, consumer.city, consumer.state, consumer.pincode].filter(Boolean).join(", ");
    const statusClass = status === "PENDING" ? "pending" : (status === "REJECTED" || status === "CANCELLED") ? "rejected" : "";

    let actions = "";
    if (status === "PENDING") {
        actions = `<button type="button" class="primary-btn accept-order-btn" style="padding:7px 14px;font-size:13px;">${escapeHtml(t("accept_order", "✓ Accept Order"))}</button>
                   <button type="button" class="danger-btn reject-order-btn">${escapeHtml(t("reject_order", "✕ Reject"))}</button>`;
    } else if (status === "ACCEPTED") {
        actions = `<button type="button" class="primary-btn ship-order-btn" style="padding:7px 14px;font-size:13px;">${escapeHtml(t("mark_shipped", "🚚 Mark Shipped"))}</button>`;
    } else if (status === "SHIPPED") {
        actions = `<button type="button" class="primary-btn deliver-order-btn" style="padding:7px 14px;font-size:13px;">${escapeHtml(t("mark_delivered", "✓ Mark Delivered"))}</button>`;
    }

    let rateHtml = "";
    if (order.farmerRatingForConsumer) {
        rateHtml = `<span style="font-size:12.5px;color:#2f7d32;font-weight:700;">Rated Buyer: ★ ${order.farmerRatingForConsumer}/5</span>`;
    } else if (status === "DELIVERED") {
        rateHtml = `<button type="button" class="secondary-btn rate-consumer-btn" style="padding:7px 12px;font-size:12.5px;">${escapeHtml(t("rate_consumer", "★ Rate Consumer"))}</button>`;
    }

    const reviewHtml = order.rating ? `<div style="font-size:12.5px;color:#425245;background:#f5f7f2;padding:8px 10px;border-radius:8px;"><strong>Buyer Review:</strong> ★ ${order.rating}/5 ${order.feedback ? '— "' + escapeHtml(order.feedback) + '"' : ""}</div>` : "";

    const card = document.createElement("article");
    card.className = "farmer-order-card";
    card.innerHTML = `
        <div class="farmer-order-top">
            <div>
                <strong>Order #${order.id} — ${escapeHtml(product.name || "Product")} (${order.quantity} Kg) • ₹${order.totalAmount || 0}</strong>
                <div style="font-size:13px;color:#425245;margin-top:4px;"><strong>Buyer:</strong> ${escapeHtml(consumer.name || "Consumer")} (${escapeHtml(consumer.email || "")}${consumer.phone ? " • " + escapeHtml(consumer.phone) : ""}) • <strong>Buyer Rating:</strong> ★ ${Number(consumer.rating || 0)} / 5 (${Number(consumer.ratingCount || 0)})</div>
                <div style="font-size:12.5px;color:#718078;margin-top:2px;"><strong>Pincode:</strong> ${escapeHtml(consumer.pincode || "N/A")} • <strong>Delivery Location:</strong> ${escapeHtml(consumerAddress || "Address not added by buyer yet")}</div>
            </div>
            <span class="order-status-pill ${statusClass}">${escapeHtml(status)}</span>
        </div>
        ${reviewHtml}
        <div class="farmer-order-actions">${actions}${rateHtml}</div>`;

    card.querySelector(".accept-order-btn")?.addEventListener("click", () => updateFarmerOrderStatus(order.id, "ACCEPTED"));
    card.querySelector(".reject-order-btn")?.addEventListener("click", () => updateFarmerOrderStatus(order.id, "REJECTED"));
    card.querySelector(".ship-order-btn")?.addEventListener("click", () => updateFarmerOrderStatus(order.id, "SHIPPED"));
    card.querySelector(".deliver-order-btn")?.addEventListener("click", () => updateFarmerOrderStatus(order.id, "DELIVERED", consumer.name || "Consumer"));
    card.querySelector(".rate-consumer-btn")?.addEventListener("click", () => openRateConsumerModal(order.id, consumer.name || "Consumer"));
    return card;
}

async function updateFarmerOrderStatus(orderId, status, buyerName) {
    const token = getToken();
    if (!token) return;
    try {
        const res = await fetch(`${API_BASE_URL}/api/orders/farmer/${orderId}/status`, {
            method: "PUT",
            headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
            body: JSON.stringify({ status })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.message || "Could not update order");

        showToast(`Order #${orderId} updated to ${status}`);
        await loadFarmerOrders();
        if (status === "REJECTED") loadInventory();
        if (status === "DELIVERED") openRateConsumerModal(orderId, buyerName || "Consumer");
    } catch (err) {
        showToast(err.message || "Failed to update order status");
    }
}

function setupRateConsumerModal() {
    const modal = document.getElementById("rateConsumerModal");
    const submitBtn = document.getElementById("submitConsumerRatingBtn");
    bindModalClose("rateConsumerModal", "rateConsumerClose");

    document.querySelectorAll("#consumerStarsPicker [data-star]").forEach((span) => {
        span.addEventListener("click", () => {
            selectedConsumerStars = Number(span.getAttribute("data-star"));
            paintStars("#consumerStarsPicker [data-star]", selectedConsumerStars);
        });
    });

    if (submitBtn) {
        submitBtn.addEventListener("click", async () => {
            const orderId = document.getElementById("rateConsumerOrderId").value;
            const feedback = document.getElementById("rateConsumerFeedback").value.trim();
            const token = getToken();
            if (selectedConsumerStars < 1) return showToast("Please select a star rating (1 to 5).");
            if (!token) return;
            try {
                const res = await fetch(`${API_BASE_URL}/api/orders/farmer/${orderId}/rate-consumer`, {
                    method: "POST",
                    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
                    body: JSON.stringify({ rating: selectedConsumerStars, feedback })
                });
                const data = await res.json().catch(() => ({}));
                if (!res.ok) throw new Error(data.message || "Failed to submit consumer rating");
                setModalOpen(modal, false);
                showToast("Consumer rated successfully!");
                loadFarmerOrders();
            } catch (err) {
                showToast(err.message || "Could not rate consumer.");
            }
        });
    }
}

function openRateConsumerModal(orderId, buyerName) {
    document.getElementById("rateConsumerOrderId").value = orderId;
    document.getElementById("rateConsumerSubtitle").textContent = `Buyer: ${buyerName} (Order #${orderId})`;
    document.getElementById("rateConsumerFeedback").value = "";
    selectedConsumerStars = 0;
    paintStars("#consumerStarsPicker [data-star]", 0);
    setModalOpen(document.getElementById("rateConsumerModal"), true);
}
