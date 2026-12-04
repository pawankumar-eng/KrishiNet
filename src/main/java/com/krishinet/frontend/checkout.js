const API_BASE_URL = "http://localhost:8085";
let cart = [];

document.addEventListener("DOMContentLoaded", function () {
    loadCheckout();
    setupButton("placeOrderBtn", () => placeOrders());
    setupButton("backProductsBtn", () => {
        window.location.href = "./consumer-dashboard.html";
    });
});

function setupButton(id, handler) {
    const btn = document.getElementById(id);
    if (btn) btn.addEventListener("click", handler);
}

function escapeHtml(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function readCart() {
    try {
        const parsed = JSON.parse(sessionStorage.getItem("krishinet_cart") || "[]");
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

function updateGrandTotal(totalEl) {
    const sum = cart.reduce((acc, c) => acc + Number(c.cartQuantity || 0) * Number(c.price || 0), 0);
    totalEl.textContent = `₹${sum}`;
}

function loadCheckout() {
    const container = document.getElementById("checkoutItems");
    const totalEl = document.getElementById("checkoutTotal");
    if (!container || !totalEl) return;

    cart = readCart();
    if (cart.length === 0) {
        container.innerHTML = `
            <div class="loading-state">
                <h3>Your cart is empty</h3>
                <p>Please add products before checkout.</p>
                <button type="button" class="primary-btn" id="browseProductsBtn">Browse Products</button>
            </div>`;
        totalEl.textContent = "₹0";
        setupButton("browseProductsBtn", () => {
            window.location.href = "./consumer-dashboard.html";
        });
        return;
    }

    container.innerHTML = "";
    cart.forEach((item) => {
        const maxAvail = Number(item.quantity || 9999);
        const qty = Math.max(1, Number(item.cartQuantity || 1));
        item.cartQuantity = qty;
        const price = Number(item.price || 0);

        const div = document.createElement("div");
        div.className = "checkout-item";
        div.innerHTML = `
            <div>
                <h3>${escapeHtml(item.name || "Product")}</h3>
                <p class="checkout-qty-row">
                    <label>Quantity (Kg):</label>
                    <input type="number" class="checkout-qty-input" min="1" max="${maxAvail}" value="${qty}">
                    <small>(Available: ${maxAvail} Kg)</small>
                </p>
                <p>Price: ₹${price} / Kg</p>
                <p>Farmer: ${escapeHtml(item.farmer || "Farmer")}</p>
            </div>
            <strong class="checkout-item-total">₹${qty * price}</strong>`;

        const qtyInput = div.querySelector(".checkout-qty-input");
        const itemTotalEl = div.querySelector(".checkout-item-total");
        if (qtyInput && itemTotalEl) {
            const syncQty = (clamp) => {
                const parsed = parseInt(qtyInput.value, 10);
                let val = parsed;
                if (!parsed || parsed < 1) {
                    if (!clamp) return;
                    val = 1;
                } else if (maxAvail > 0 && parsed > maxAvail) {
                    val = maxAvail;
                }
                if (clamp || (maxAvail > 0 && parsed > maxAvail)) qtyInput.value = val;
                item.cartQuantity = val;
                itemTotalEl.textContent = `₹${val * price}`;
                sessionStorage.setItem("krishinet_cart", JSON.stringify(cart));
                updateGrandTotal(totalEl);
            };
            qtyInput.addEventListener("input", () => syncQty(false));
            qtyInput.addEventListener("change", () => syncQty(true));
        }
        container.appendChild(div);
    });
    updateGrandTotal(totalEl);
}

async function getCurrentUser(token) {
    const res = await fetch(`${API_BASE_URL}/api/auth/me`, {
        headers: { "Authorization": "Bearer " + token, "Content-Type": "application/json" }
    });
    if (!res.ok) throw new Error(`Unable to get current user. HTTP ${res.status}`);
    return await res.json();
}

async function placeOrders() {
    const button = document.getElementById("placeOrderBtn");
    const token = sessionStorage.getItem("consumer_token");
    if (!token) {
        alert("Please login before placing an order.");
        window.location.href = "./login.html";
        return;
    }
    if (!Array.isArray(cart) || cart.length === 0) {
        alert("Your cart is empty.");
        return;
    }

    let user;
    try {
        user = await getCurrentUser(token);
    } catch (error) {
        alert("Unable to identify the logged-in consumer.");
        return;
    }

    if (!user.id || (user.role && String(user.role).toUpperCase() !== "CONSUMER")) {
        alert("Only consumers with valid sessions can place orders.");
        return;
    }

    if (button) {
        button.disabled = true;
        button.textContent = "Placing Order...";
    }

    try {
        for (const item of cart) {
            const inventoryId = Number(item.id);
            const quantity = Number(item.cartQuantity || 0);
            if (!inventoryId || quantity <= 0) throw new Error("Invalid product or quantity.");

            const url = `${API_BASE_URL}/api/orders?consumerId=${encodeURIComponent(user.id)}&inventoryId=${encodeURIComponent(inventoryId)}&quantity=${encodeURIComponent(quantity)}`;
            const res = await fetch(url, {
                method: "POST",
                headers: { "Authorization": "Bearer " + token, "Content-Type": "application/json" }
            });
            if (!res.ok) {
                const msg = await res.text();
                throw new Error(msg || `Order failed. HTTP ${res.status}`);
            }
        }

        sessionStorage.removeItem("krishinet_cart");
        cart = [];
        alert("Order placed successfully! Waiting for farmer acceptance.");
        window.location.href = "./consumer-dashboard.html#orders";
    } catch (error) {
        alert("Unable to place order: " + error.message);
        if (button) {
            button.disabled = false;
            button.textContent = "Place Order →";
        }
    }
}
