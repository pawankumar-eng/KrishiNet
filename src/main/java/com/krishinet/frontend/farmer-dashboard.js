let allFarmerInventory = [];

document.addEventListener("DOMContentLoaded", () => {
    setupProfileFlow({ tokenKey: "farmer_token", avatarId: "farmerAvatar", nameId: "farmerName", ratingBadgeId: "farmerRatingBadge", bannerId: "profileIncompleteBanner", requiredMsgKey: "profile_required_farmer_msg" });
    if (typeof setupLanguageSelectors === "function") setupLanguageSelectors();
    setupMenu();
    setupLogout("farmer_token", "farmer_user", false);
    setupProductModal();
    setupEditProductModal();
    setupRateConsumerModal();
    setupImagePreview();
    document.getElementById("farmerCategoryFilter")?.addEventListener("change", applyFarmerCategoryFilter);
    loadInventory();
    loadFarmerOrders();
});

function getToken() { return sessionStorage.getItem("farmer_token"); }

function getDefaultCategoryImage(category) {
    const map = { fruits: "./default-fruits.jpg", fruit: "./default-fruits.jpg", vegetables: "./default-vegetables.jpg", vegetable: "./default-vegetables.jpg", grains: "./default-grain.jpg", grain: "./default-grain.jpg", pulses: "./default-pulses.jpg", pulse: "./default-pulses.jpg", spices: "./default-spices.jpg", spice: "./default-spices.jpg" };
    return map[String(category || "").trim().toLowerCase()] || "./default-grain.jpg";
}

async function loadInventory() {
    const table = document.getElementById("inventoryTable"), countEl = document.getElementById("inventoryCount"), token = getToken();
    if (!table) return;
    if (!token) { table.innerHTML = `<tr><td colspan="7" style="text-align:center;">Please <a href="./login.html">login</a> as a farmer.</td></tr>`; if (countEl) countEl.textContent = "0"; return; }
    table.innerHTML = `<tr><td colspan="7" style="text-align:center;">Loading inventory...</td></tr>`;
    try {
        const res = await fetch(`${API_BASE_URL}/api/inventory/my`, { headers: { Authorization: "Bearer " + token } });
        if (res.status === 401) { sessionStorage.removeItem("farmer_token"); window.location.href = "./login.html"; return; }
        if (!res.ok) throw new Error((await res.text()) || `HTTP ${res.status}`);
        const data = await res.json();
        allFarmerInventory = Array.isArray(data) ? data : [];
        if (countEl) countEl.textContent = allFarmerInventory.length;
        populateFarmerCategoryFilter(allFarmerInventory);
        applyFarmerCategoryFilter();
    } catch (error) {
        table.innerHTML = `<tr><td colspan="7" style="text-align:center;"><strong>Unable to load inventory</strong><br><button type="button" class="primary-btn" onclick="loadInventory()" style="margin-top:10px;">Try Again</button></td></tr>`;
        if (countEl) countEl.textContent = "0";
    }
}

function populateFarmerCategoryFilter(products) {
    const select = document.getElementById("farmerCategoryFilter");
    if (!select) return;
    const prev = select.value, allLabel = typeof t === "function" ? t("all_categories", "All Categories") : "All Categories";
    const cats = Array.from(new Set((products || []).map((p) => (p.category && String(p.category).trim()) || "Other"))).sort();
    select.innerHTML = `<option value="">${escapeHtml(allLabel)}</option>` + cats.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("");
    if (prev && cats.includes(prev)) select.value = prev;
}

function applyFarmerCategoryFilter() {
    const selected = (document.getElementById("farmerCategoryFilter")?.value || "").trim().toLowerCase();
    displayInventory(selected ? allFarmerInventory.filter((p) => ((p.category && String(p.category).trim()) || "Other").toLowerCase() === selected) : allFarmerInventory);
}

function displayInventory(products) {
    const table = document.getElementById("inventoryTable");
    if (!table) return;
    table.innerHTML = "";
    if (!Array.isArray(products) || products.length === 0) { table.innerHTML = `<tr><td colspan="7" style="text-align:center;">No inventory found. Add your first product using "+ Add Product".</td></tr>`; return; }
    const grouped = new Map();
    products.forEach((p) => { const cat = (p.category && String(p.category).trim()) || "Other"; if (!grouped.has(cat)) grouped.set(cat, []); grouped.get(cat).push(p); });
    Array.from(grouped.keys()).sort().forEach((cat) => {
        const items = grouped.get(cat), groupRow = document.createElement("tr");
        groupRow.className = "category-group-row";
        groupRow.innerHTML = `<td colspan="7">🏷️ ${escapeHtml(cat)} (${items.length})</td>`;
        table.appendChild(groupRow);
        items.forEach((product) => table.appendChild(createInventoryRow(product)));
    });
}

function createInventoryRow(product) {
    const row = document.createElement("tr"), name = product.name || product.productName || "Unknown", category = (product.category && String(product.category).trim()) || "Other";
    const qty = Number(product.quantity || 0), price = Number(product.price || product.pricePerKg || 0), quality = product.quality || "Standard";
    const status = qty > 0 ? t("available_status", "Available") : t("out_of_stock", "Out of Stock"), defaultImg = getDefaultCategoryImage(category);
    const imgSrc = product.imageUrl ? `${API_BASE_URL}${escapeHtml(product.imageUrl)}` : defaultImg;
    row.innerHTML = `<td><img class="inventory-thumb" src="${imgSrc}" alt="${escapeHtml(name)}" onerror="this.onerror=null;this.src='${defaultImg}';"><strong>${escapeHtml(name)}</strong></td>
        <td><span class="category-pill">${escapeHtml(category)}</span></td><td>${qty} Kg</td><td>₹${price}</td><td>${escapeHtml(quality)}</td>
        <td><span class="status ${qty > 0 ? "available" : "out-of-stock"}">${escapeHtml(status)}</span></td>
        <td><button type="button" class="edit-product-btn">${escapeHtml(t("edit_btn", "Edit"))}</button><button type="button" class="delete-product-btn">${escapeHtml(t("delete_btn", "Delete"))}</button></td>`;
    row.querySelector(".edit-product-btn").addEventListener("click", () => openEditModal(product));
    row.querySelector(".delete-product-btn").addEventListener("click", () => deleteProduct(product.id));
    return row;
}

function setupImagePreview() {
    const input = document.getElementById("productImageInput");
    const preview = document.getElementById("productImagePreview");
    if (!input || !preview) return;
    input.addEventListener("change", () => {
        const file = input.files?.[0];
        if (!file) { preview.style.display = "none"; preview.src = ""; return; }
        const reader = new FileReader();
        reader.onload = (e) => { preview.src = e.target.result; preview.style.display = "block"; };
        reader.readAsDataURL(file);
    });
}

async function uploadProductPhoto(file, token) {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch(`${API_BASE_URL}/api/inventory/upload`, { method: "POST", headers: { Authorization: "Bearer " + token }, body: fd });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.message || "Failed to upload product photo.");
    return data.imageUrl;
}

function setupProductModal() {
    bindModalClose("productModal", "modalClose");
    document.getElementById("addProductBtn")?.addEventListener("click", async () => {
        if (!window.krishiCurrentProfile) await window.loadCurrentProfile();
        if (window.krishiCurrentProfile && !window.krishiCurrentProfile.profileComplete) return window.openProfileRequiredModal();
        setModalOpen(document.getElementById("productModal"), true);
    });
    document.getElementById("productForm")?.addEventListener("submit", (e) => { e.preventDefault(); saveProduct("POST", null, e.target); });
}

function setupEditProductModal() {
    bindModalClose("editProductModal", "editModalClose");
    document.getElementById("editProductForm")?.addEventListener("submit", (e) => { e.preventDefault(); saveProduct("PUT", document.getElementById("editProductId").value, e.target); });
}

function openEditModal(product) {
    document.getElementById("editProductId").value = product.id;
    document.getElementById("editProductName").value = product.name || product.productName || "";
    document.getElementById("editProductQuantity").value = product.quantity || 0;
    document.getElementById("editProductPrice").value = product.price || product.pricePerKg || 0;
    document.getElementById("editProductQuality").value = product.quality || "Standard";
    document.getElementById("editProductCategory").value = product.category || "Grains";
    setModalOpen(document.getElementById("editProductModal"), true);
}

async function saveProduct(method, id, form) {
    const token = getToken();
    if (!token) { window.location.href = "./login.html"; return; }
    const isEdit = method === "PUT";
    const name = (isEdit ? document.getElementById("editProductName").value : form.elements.productName.value).trim();
    const quantity = Number(isEdit ? document.getElementById("editProductQuantity").value : form.elements.quantity.value);
    const price = Number(isEdit ? document.getElementById("editProductPrice").value : form.elements.price.value);
    const quality = isEdit ? document.getElementById("editProductQuality").value : form.elements.quality.value;
    const category = document.getElementById(isEdit ? "editProductCategory" : "productCategoryInput").value.trim();
    if (!name || quantity <= 0 || price <= 0 || !quality || !category) return showToast("Please enter valid product details.");

    try {
        const fileInput = document.getElementById(isEdit ? "editProductImageInput" : "productImageInput");
        const imageUrl = fileInput?.files?.[0] ? await uploadProductPhoto(fileInput.files[0], token) : null;
        const res = await fetch(isEdit ? `${API_BASE_URL}/api/inventory/${id}` : `${API_BASE_URL}/api/inventory`, { method, headers: { "Content-Type": "application/json", Authorization: "Bearer " + token }, body: JSON.stringify({ name, quantity, price, quality, category, imageUrl }) });
        if (!res.ok) throw new Error((await res.text()) || "Save failed");
        form.reset();
        const addPreview = document.getElementById("productImagePreview");
        if (!isEdit && addPreview) { addPreview.style.display = "none"; addPreview.src = ""; }
        setModalOpen(document.getElementById(isEdit ? "editProductModal" : "productModal"), false);
        showToast(isEdit ? "Product updated successfully." : "Product added to inventory!");
        await loadInventory();
    } catch (err) { showToast(err.message || "Could not save product."); }
}

async function deleteProduct(id) {
    const token = getToken();
    if (!id || !token || !confirm("Are you sure you want to delete this product?")) return;
    try {
        const res = await fetch(`${API_BASE_URL}/api/inventory/${id}`, { method: "DELETE", headers: { Authorization: "Bearer " + token } });
        if (!res.ok) throw new Error((await res.text()) || "Unable to delete product");
        showToast("Product deleted successfully.");
        await loadInventory();
    } catch (err) { showToast(err.message); }
}

window.onKrishiLanguageChange = () => { loadInventory(); loadFarmerOrders(); window.loadCurrentProfile?.(); };
