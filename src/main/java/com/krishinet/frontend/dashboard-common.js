const API_BASE_URL = "http://localhost:8085";
window.krishiCurrentProfile = null;
let toastTimer = null;

function showToast(message) {
    const toast = document.getElementById("toast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 3200);
}

function escapeHtml(value) {
    return String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
}

function setModalOpen(modal, open) {
    if (!modal) return;
    modal.classList.toggle("show", Boolean(open));
    modal.setAttribute("aria-hidden", open ? "false" : "true");
}

function bindModalClose(modalId, closeBtnId) {
    const modal = document.getElementById(modalId);
    document.getElementById(closeBtnId)?.addEventListener("click", () => setModalOpen(modal, false));
}

function setupMenu() {
    const btn = document.getElementById("menuBtn");
    const sidebar = document.getElementById("sidebar");
    if (!btn || !sidebar) return;
    btn.addEventListener("click", () => sidebar.classList.toggle("open"));
    document.querySelectorAll(".sidebar .nav-link").forEach((link) => {
        link.addEventListener("click", () => { if (window.innerWidth <= 800) sidebar.classList.remove("open"); });
    });
}

function setupLogout(tokenKey, userKey, clearCart) {
    document.getElementById("logoutBtn")?.addEventListener("click", () => {
        if (!confirm("Are you sure you want to logout?")) return;
        sessionStorage.removeItem(tokenKey);
        sessionStorage.removeItem(userKey);
        if (clearCart) sessionStorage.removeItem("krishinet_cart");
        showToast("Logged out successfully.");
        setTimeout(() => { window.location.href = "./login.html"; }, 600);
    });
}

function paintStars(selector, count) {
    document.querySelectorAll(selector).forEach((span) => {
        const val = Number(span.getAttribute("data-star"));
        span.textContent = val <= count ? "★" : "☆";
        span.style.color = val <= count ? "#f59e0b" : "#9aa79f";
    });
}

function renderUserAvatar(avatarId, user) {
    const el = document.getElementById(avatarId);
    if (!el || !user) return;
    if (user.profilePhotoUrl) el.innerHTML = `<img src="${API_BASE_URL}${escapeHtml(user.profilePhotoUrl)}" alt="Avatar">`;
    else if (user.name) el.textContent = user.name.trim().charAt(0).toUpperCase();
}

function setupProfileFlow(cfg) {
    const modal = document.getElementById("profileModal");
    const reqModal = document.getElementById("profileRequiredModal");
    const photoInput = document.getElementById("profPhotoInput");
    const photoPreview = document.getElementById("profPhotoPreview");

    function updateRatingBadge(user) {
        const badge = document.getElementById(cfg.ratingBadgeId);
        if (!badge || !user) return;
        const rLabel = typeof t === "function" ? t("your_rating_label", "My Rating") : "My Rating";
        badge.textContent = `${rLabel}: ★ ${Number(user.rating || 0)} / 5 (${Number(user.ratingCount || 0)})`;
    }

    function applyUserToHeader(user) {
        const nameEl = document.getElementById(cfg.nameId);
        const banner = cfg.bannerId ? document.getElementById(cfg.bannerId) : null;
        if (nameEl && user.name) nameEl.textContent = user.name;
        renderUserAvatar(cfg.avatarId, user);
        updateRatingBadge(user);
        if (banner) banner.style.display = user.profileComplete ? "none" : "flex";
    }

    async function loadProfile() {
        const token = sessionStorage.getItem(cfg.tokenKey);
        if (!token) return null;
        try {
            const res = await fetch(`${API_BASE_URL}/api/profile/me`, { headers: { Authorization: "Bearer " + token } });
            if (!res.ok) return null;
            const user = await res.json();
            window.krishiCurrentProfile = user;
            applyUserToHeader(user);
            return user;
        } catch (err) {
            return null;
        }
    }

    function openProfileModal() {
        const u = window.krishiCurrentProfile;
        if (u) {
            ["Name", "Email", "Phone", "Gender", "Address", "City", "District", "State", "Pincode"].forEach((f) => {
                const input = document.getElementById("prof" + f);
                if (input) input.value = u[f.toLowerCase()] || "";
            });
            if (photoPreview) {
                photoPreview.src = u.profilePhotoUrl ? `${API_BASE_URL}${u.profilePhotoUrl}` : "";
                photoPreview.style.display = u.profilePhotoUrl ? "block" : "none";
            }
            updateRatingBadge(u);
        }
        setModalOpen(modal, true);
    }

    window.loadCurrentProfile = loadProfile;
    window.openProfileRequiredModal = () => {
        if (reqModal) return setModalOpen(reqModal, true);
        showToast(typeof t === "function" ? t(cfg.requiredMsgKey) : "Please complete your profile.");
        openProfileModal();
    };

    bindModalClose("profileModal", "profileModalClose");
    bindModalClose("profileRequiredModal", "profileRequiredClose");
    bindModalClose("profileRequiredModal", "profileRequiredCancelBtn");

    document.getElementById("profileRequiredOpenBtn")?.addEventListener("click", async () => {
        setModalOpen(reqModal, false);
        if (!window.krishiCurrentProfile) await loadProfile();
        openProfileModal();
    });
    ["openProfileBtn", "bannerCompleteProfileBtn"].forEach((id) => {
        document.getElementById(id)?.addEventListener("click", async () => { await loadProfile(); openProfileModal(); });
    });

    if (photoInput && photoPreview) {
        photoInput.addEventListener("change", () => {
            const file = photoInput.files?.[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = (e) => { photoPreview.src = e.target.result; photoPreview.style.display = "block"; };
            reader.readAsDataURL(file);
        });
    }

    document.getElementById("profileForm")?.addEventListener("submit", async (e) => {
        e.preventDefault();
        const token = sessionStorage.getItem(cfg.tokenKey);
        if (!token) return showToast("Please login first.");

        let profilePhotoUrl = window.krishiCurrentProfile?.profilePhotoUrl || null;
        if (photoInput?.files?.[0]) {
            const fd = new FormData();
            fd.append("file", photoInput.files[0]);
            const upRes = await fetch(`${API_BASE_URL}/api/profile/upload-photo`, { method: "POST", headers: { Authorization: "Bearer " + token }, body: fd });
            const upData = await upRes.json().catch(() => ({}));
            if (upRes.ok && upData.profilePhotoUrl) profilePhotoUrl = upData.profilePhotoUrl;
        }

        const val = (id) => document.getElementById(id).value.trim();
        const payload = { name: val("profName"), phone: val("profPhone"), gender: document.getElementById("profGender").value, address: val("profAddress"), city: val("profCity"), district: val("profDistrict"), state: val("profState"), pincode: val("profPincode"), profilePhotoUrl };

        try {
            const res = await fetch(`${API_BASE_URL}/api/profile/me`, { method: "PUT", headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" }, body: JSON.stringify(payload) });
            const updated = await res.json();
            if (!res.ok) throw new Error(updated.message || "Update failed");
            window.krishiCurrentProfile = updated;
            applyUserToHeader(updated);
            setModalOpen(modal, false);
            showToast("Profile & address saved!");
        } catch (err) {
            showToast(err.message || "Could not update profile.");
        }
    });

    loadProfile();
}
