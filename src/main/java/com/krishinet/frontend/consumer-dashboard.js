let allProducts = [];

document.addEventListener("DOMContentLoaded", () => {
    setupProfileFlow({ tokenKey: "consumer_token", avatarId: "consumerAvatar", nameId: "consumerName", ratingBadgeId: "consumerRatingBadge", bannerId: null, requiredMsgKey: "profile_required_consumer_msg" });
    if (typeof setupLanguageSelectors === "function") setupLanguageSelectors();
    setupMenu();
    setupLogout("consumer_token", "consumer_user", true);
    bindModalClose("farmerLocationModal", "farmerLocationClose");
    setupRateOrderModal();
    setupSearch();
    setupRefresh();
    setupCart();
    loadCart();
    loadProducts();
    loadOrders();
});

function getDefaultCategoryImage(category) {
    const cat = String(category || "").trim().toLowerCase();
    if (cat === "fruits" || cat === "fruit") return "./default-fruits.jpg";
    if (cat === "vegetables" || cat === "vegetable") return "./default-vegetables.jpg";
    if (cat === "grains" || cat === "grain") return "./default-grain.jpg";
    if (cat === "pulses" || cat === "pulse") return "./default-pulses.jpg";
    if (cat === "spices" || cat === "spice") return "./default-spices.jpg";
    return "./default-grain.jpg";
}

async function loadProducts() {
    const container = document.getElementById("productContainer");
    const productCount = document.getElementById("productCount");
    const farmerCount = document.getElementById("farmerCount");
    if (!container) return;

    container.innerHTML = `<div class="loading-state"><h3>Loading products...</h3><p>Please wait while KrishiNet fetches available produce.</p></div>`;
    try {
        const res = await fetch(`${API_BASE_URL}/api/inventory/all`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        allProducts = (Array.isArray(data) ? data : []).filter((p) => Number(p.quantity || 0) > 0);
        if (productCount) productCount.textContent = allProducts.length;
        populateCategoryFilter(allProducts);
        applyProductFilters();
    } catch (error) {
        container.innerHTML = `<div class="loading-state"><h3>Unable to load products</h3><p>Please check the server and try again.</p><button type="button" class="primary-btn" id="retryProductsBtn" style="margin-top:10px;">Try Again</button></div>`;
        if (productCount) productCount.textContent = "0";
        if (farmerCount) farmerCount.textContent = "0";
        document.getElementById("retryProductsBtn")?.addEventListener("click", loadProducts);
    }
}

function populateCategoryFilter(products) {
    const select = document.getElementById("categoryFilter");
    if (!select) return;
    const prev = select.value;
    const allLabel = typeof t === "function" ? t("all_categories", "All Categories") : "All Categories";
    const cats = Array.from(new Set((products || []).map((p) => (p.category && String(p.category).trim()) || "Other"))).sort();
    select.innerHTML = `<option value="">${escapeHtml(allLabel)}</option>` + cats.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("");
    if (prev && cats.includes(prev)) select.value = prev;
}

function applyProductFilters() {
    const search = (document.getElementById("searchInput")?.value || "").trim().toLowerCase();
    const categoryFilter = (document.getElementById("categoryFilter")?.value || "").trim().toLowerCase();
    const pincodeQuery = (document.getElementById("pincodeFilter")?.value || "").trim().toLowerCase();

    const filtered = allProducts.filter((product) => {
        const name = String(product.name || "").toLowerCase();
        const quality = String(product.quality || "").toLowerCase();
        const category = ((product.category && String(product.category).trim()) || "Other").toLowerCase();
        const farmerName = product.farmer?.name ? String(product.farmer.name).toLowerCase() : "";
        const farmerCity = product.farmer?.city ? String(product.farmer.city).toLowerCase() : "";
        const farmerPin = product.farmer?.pincode ? String(product.farmer.pincode).toLowerCase() : "";

        const matchSearch = !search || name.includes(search) || quality.includes(search) || category.includes(search) || farmerName.includes(search) || farmerCity.includes(search) || farmerPin.includes(search);
        const matchCategory = !categoryFilter || category === categoryFilter;
        const matchPin = !pincodeQuery || farmerPin.includes(pincodeQuery);
        return matchSearch && matchCategory && matchPin;
    });

    const farmerCountEl = document.getElementById("farmerCount");
    const farmerSubEl = document.getElementById("farmerCountSub");
    if (farmerCountEl) {
        const uniqueIds = new Set();
        filtered.forEach((p) => { if (p.farmer?.id) uniqueIds.add(p.farmer.id); });
        farmerCountEl.textContent = uniqueIds.size;
        if (farmerSubEl) {
            farmerSubEl.textContent = pincodeQuery ? `In pincode "${pincodeQuery}"` : (search || categoryFilter) ? "Matching filters" : (typeof t === "function" ? t("trusted_sellers", "Trusted sellers") : "Trusted sellers");
        }
    }
    displayProducts(filtered);
}

function displayProducts(products) {
    const container = document.getElementById("productContainer");
    if (!container) return;
    container.innerHTML = "";
    if (!Array.isArray(products) || products.length === 0) {
        container.innerHTML = `<div class="loading-state"><h3>No matching products found</h3><p>Check back later or clear your search/filters.</p></div>`;
        return;
    }
    products.forEach((p) => container.appendChild(createProductCard(p)));
}

function createProductCard(product) {
    const card = document.createElement("article");
    card.className = "product-card";
    const name = product.name || "Farm Product";
    const quantity = Number(product.quantity || 0);
    const price = Number(product.price || 0);
    const quality = product.quality || "Standard";
    const category = (product.category && String(product.category).trim()) || "Other";
    const f = product.farmer || {};
    const farmerName = f.name || "Farmer";
    const locParts = [f.city, f.state].filter(Boolean);
    const pinPart = f.pincode ? ` - ${f.pincode}` : "";
    const farmerLocation = (locParts.length > 0 || pinPart) ? ` (${locParts.join(", ")}${pinPart})` : "";

    const defaultImg = getDefaultCategoryImage(category);
    const imgSrc = product.imageUrl ? `${API_BASE_URL}${escapeHtml(product.imageUrl)}` : defaultImg;

    card.innerHTML = `
        <div class="product-card-top">
            <img class="product-photo-img" src="${imgSrc}" alt="${escapeHtml(name)}" onerror="this.onerror=null;this.src='${defaultImg}';">
            <span class="status available">${escapeHtml(typeof t === "function" ? t("available_status", "Available") : "Available")}</span>
        </div>
        <div class="product-card-body">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                <span class="section-label">FARM PRODUCT</span>
                <span class="category-badge-pill">🏷️ ${escapeHtml(category)}</span>
            </div>
            <h3>${escapeHtml(name)}</h3>
            <button type="button" class="farmer-loc-btn">👨‍🌾 ${escapeHtml(farmerName)}${escapeHtml(farmerLocation)} • ★ ${Number(f.rating || 0)}/5 (${Number(f.ratingCount || 0)}) • 📍 ${escapeHtml(typeof t === "function" ? t("view_location", "Location") : "Location")}</button>
            <div class="product-details">
                <div><span>${escapeHtml(typeof t === "function" ? t("qty_label", "Qty (Kg)") : "Qty (Kg)")}</span><strong>${quantity} Kg</strong></div>
                <div><span>${escapeHtml(typeof t === "function" ? t("th_quality", "Quality") : "Quality")}</span><strong>${escapeHtml(quality)}</strong></div>
            </div>
            <div class="product-card-footer">
                <div class="product-price"><span>${escapeHtml(typeof t === "function" ? t("th_price", "Price / Kg") : "Price / Kg")}</span><strong>₹${price}</strong></div>
                <button type="button" class="primary-btn buy-product-btn">${escapeHtml(typeof t === "function" ? t("add_to_cart", "Add to Cart") : "Add to Cart")}</button>
            </div>
        </div>`;

    card.querySelector(".farmer-loc-btn")?.addEventListener("click", () => openFarmerLocationModal(f, farmerName));
    card.querySelector(".buy-product-btn")?.addEventListener("click", async () => {
        if (!sessionStorage.getItem("consumer_token")) {
            showToast("Please login first.");
            setTimeout(() => { window.location.href = "./login.html"; }, 800);
            return;
        }
        if (!window.krishiCurrentProfile) await window.loadCurrentProfile();
        if (window.krishiCurrentProfile && !window.krishiCurrentProfile.profileComplete) return window.openProfileRequiredModal();
        addToCart(product, 1);
    });
    return card;
}

function openFarmerLocationModal(farmer, fallbackName) {
    const f = farmer || {};
    document.getElementById("locFarmerName").textContent = f.name || fallbackName || "Farmer";
    const fullAddress = [f.address, f.city, f.district, f.state, f.pincode].filter(Boolean).join(", ");
    const photoHtml = f.profilePhotoUrl ? `<img src="${API_BASE_URL}${escapeHtml(f.profilePhotoUrl)}" alt="Farmer Photo" style="width:64px;height:64px;border-radius:50%;object-fit:cover;object-position:center 20%;border:2px solid #2f7d32;margin-bottom:6px;">` : "";
    document.getElementById("locFarmerBody").innerHTML = `${photoHtml}
        <div><strong>Average Rating:</strong> ★ ${Number(f.rating || 0)} / 5 (${Number(f.ratingCount || 0)})</div>
        <div><strong>Email:</strong> ${escapeHtml(f.email || "Not provided")}</div>
        <div><strong>Mobile:</strong> ${escapeHtml(f.phone || "Not provided")}</div>
        <div><strong>Farm Location:</strong> ${escapeHtml(fullAddress || "Address details not added yet by farmer.")}</div>`;
    setModalOpen(document.getElementById("farmerLocationModal"), true);
}

function setupSearch() {
    document.getElementById("searchInput")?.addEventListener("input", applyProductFilters);
    document.getElementById("categoryFilter")?.addEventListener("change", applyProductFilters);
    document.getElementById("pincodeFilter")?.addEventListener("input", applyProductFilters);
}

function setupRefresh() {
    document.getElementById("refreshProductsBtn")?.addEventListener("click", () => { loadProducts(); showToast("Products refreshed."); });
}

window.onKrishiLanguageChange = () => { applyProductFilters(); renderCart(); loadOrders(); window.loadCurrentProfile(); };
