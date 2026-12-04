const KRISHINET_TRANSLATIONS = {
    en: {
        brand_tagline: "Agriculture Management Platform",
        farmer_helpline: "Farmer Helpline: 1800-180-1551",
        buyer_helpline: "Consumer Helpline: 1800-110-001",
        th_category: "Category",
        all_categories: "All Categories",
        filter_pincode_placeholder: "Filter by Pincode...",
        privacy_policy: "Privacy Policy",
        terms_of_use: "Terms of Use",
        footer_copyright: "© 2026 KrishiNet",
        nav_dashboard: "Dashboard",
        nav_inventory: "My Inventory",
        nav_orders_farmer: "Customer Orders",
        nav_products: "Browse Products",
        nav_orders_consumer: "My Orders",
        nav_logout: "Logout",
        farmer_portal: "FARMER PORTAL",
        consumer_portal: "CONSUMER PORTAL",
        welcome_farmer: "Welcome, Farmer",
        welcome_consumer: "Welcome, Consumer",
        todays_overview: "TODAY'S OVERVIEW",
        consumer_overview: "CONSUMER OVERVIEW",
        farmer_hero_title: "Manage your farm with confidence.",
        farmer_hero_desc: "Manage your products, stock, prices and inventory from one place.",
        manage_inventory_btn: "Manage Inventory →",
        consumer_hero_title: "Fresh products directly from farmers.",
        consumer_hero_desc: "Browse farm products, compare prices and purchase fresh agricultural goods.",
        browse_products_btn: "Browse Products →",
        total_inventory: "Total Inventory",
        active_listings: "Active listings",
        orders_received: "Orders received",
        pending_orders_label: "Customer Pending Orders",
        awaiting_confirmation: "Awaiting confirmation",
        total_earnings_label: "Total Earnings",
        earned_revenue: "From confirmed orders",
        total_produce_sold: "Total Produce Sold",
        quantity_sold_note: "Sold quantity",
        available_products: "Available Products",
        farm_listings: "Farm listings",
        total_orders: "Total Orders Placed",
        total_spending: "Total Spent",
        this_month: "This month",
        farmers_label: "Available Farmers",
        trusted_sellers: "Trusted sellers",
        product_management: "PRODUCT MANAGEMENT",
        my_inventory: "My Inventory",
        add_product_btn: "+ Add Product",
        th_product: "Product",
        th_quantity: "Quantity",
        th_price: "Price / Kg",
        th_quality: "Quality",
        th_status: "Status",
        th_action: "Action",
        inventory_footer_note: "Inventory from your account",
        view_all_inventory: "View all inventory →",
        order_management: "ORDER MANAGEMENT",
        customer_orders: "Customer Orders",
        refresh_orders: "Refresh Orders",
        farm_products_label: "FARM PRODUCTS",
        search_placeholder: "Search products...",
        products_footer_note: "Products listed by KrishiNet farmers",
        refresh_products: "Refresh Products →",
        recent_activity: "RECENT ACTIVITY",
        my_orders: "My Orders",
        view_all: "View all",
        edit_profile: "Edit Profile",
        profile_incomplete_banner: "Complete your profile address details to add products.",
        complete_profile_btn: "Complete Profile",
        profile_required_title: "Complete Your Profile",
        profile_required_farmer_msg: "Please complete your profile and full address details before adding a product.",
        profile_required_consumer_msg: "Please complete your profile and full address details before adding products to your cart.",
        open_profile_btn: "Open Profile",
        cancel_btn: "Cancel",
        language_label: "Language",
        save_profile_btn: "Save Profile",
        profile_photo_label: "Profile Photo",
        full_name: "Full Name",
        email_address: "Email Address",
        mobile_number: "Mobile Number",
        gender_label: "Gender",
        address_label: "Full Address / Village / Street",
        city_label: "City / Village",
        district_label: "District",
        state_label: "State",
        pincode_label: "Pincode",
        add_to_cart: "Add to Cart",
        qty_label: "Qty (Kg)",
        view_location: "Location",
        available_status: "Available",
        out_of_stock: "Out of Stock",
        edit_btn: "Edit",
        delete_btn: "Delete",
        accept_order: "✓ Accept Order",
        reject_order: "✕ Reject",
        mark_shipped: "🚚 Mark Shipped",
        mark_delivered: "✓ Mark Delivered",
        rate_consumer: "★ Rate Consumer",
        rate_and_feedback: "★ Rate & Feedback",
        waiting_farmer_accept: "Waiting for farmer acceptance (rating available after accept)",
        step_placed: "1. Placed",
        step_accepted: "2. Accepted",
        step_shipped: "3. Packed / Shipped",
        step_delivered: "4. Delivered",
        your_cart: "Your Cart",
        subtotal: "Subtotal",
        delivery: "Delivery",
        free: "Free",
        total: "Total",
        proceed_checkout: "Proceed to Checkout →",
        no_orders_yet: "No customer orders received yet.",
        no_consumer_orders: "No orders yet",
        your_rating_label: "My Rating"
    }
};

function getSavedLanguage() {
    return localStorage.getItem("krishinet_lang") || "en";
}

function t(key, fallback) {
    const lang = getSavedLanguage();
    const dict = KRISHINET_TRANSLATIONS[lang] || KRISHINET_TRANSLATIONS.en;
    return dict[key] || KRISHINET_TRANSLATIONS.en[key] || fallback || key;
}

function applyLanguage(lang, triggerHook = true) {
    const selected = KRISHINET_TRANSLATIONS[lang] ? lang : "en";
    localStorage.setItem("krishinet_lang", selected);
    const dict = KRISHINET_TRANSLATIONS[selected];

    document.querySelectorAll("[data-i18n]").forEach((el) => {
        const key = el.getAttribute("data-i18n");
        if (dict[key]) el.textContent = dict[key];
    });

    document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
        const key = el.getAttribute("data-i18n-placeholder");
        if (dict[key]) el.setAttribute("placeholder", dict[key]);
    });

    const langSelect = document.getElementById("profLangSelect");
    if (langSelect) langSelect.value = selected;

    if (triggerHook && typeof window.onKrishiLanguageChange === "function") {
        window.onKrishiLanguageChange(selected);
    }
}

function setupLanguageSelectors() {
    const current = getSavedLanguage();
    applyLanguage(current, false);
    const langSelect = document.getElementById("profLangSelect");
    if (langSelect) {
        langSelect.value = current;
        langSelect.addEventListener("change", (e) => applyLanguage(e.target.value, true));
    }
}
