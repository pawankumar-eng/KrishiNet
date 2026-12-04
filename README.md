# KrishiNet — Agriculture Management Platform

KrishiNet is a full-stack farm-to-consumer web application that connects farmers directly with consumers. Farmers can manage crop inventory by category, upload produce photos, and fulfill customer orders, while consumers can discover local produce by pincode or category, place orders, track deliveries, and exchange ratings.

---

## Key Features

### Authentication & Role-Based Security
- JWT-based registration and login (`FARMER` and `CONSUMER` roles) powered by Spring Security and `jjwt`.
- Per-tab `sessionStorage` session isolation so farmer and consumer sessions do not collide in the same browser.
- Profile completion enforcement (full address, city, district, state, pincode, phone, and optional profile photo upload) before listing produce or adding items to cart.

### Farmer Dashboard
- **Live KPI Cards**: Tracks **Total Inventory**, **Customer Pending Orders**, **Total Earnings**, and **Total Produce Sold (Kg)**.
- **Category-Wise Inventory Management**: Add, edit, and delete products with category selection/custom entry (`Fruits`, `Vegetables`, `Grains`, `Pulses`, `Spices`, or custom), category filtering, real photo upload, and category-specific default produce images.
- **Order Fulfillment & Buyer Ratings**: Review incoming orders with buyer details, average buyer rating, and delivery pincode; accept/reject orders, mark as shipped/delivered, and rate buyers after delivery.

### Consumer Dashboard & Checkout
- **Live KPI Cards**: Shows **Available Products**, **My Orders (Total Orders Placed)**, **Total Spent**, and **Available Farmers** (dynamically updates when filtering by pincode, category, or search).
- **Search & Discovery**: Live search across product name, quality, category, farmer name, city, and pincode, combined with Category and Pincode filters.
- **Cart, Checkout & Order Tracking**: Add products from cards, adjust exact quantities (`Kg`) in the cart drawer or on checkout, track orders across a 4-step status flow (`Placed → Accepted → Packed / Shipped → Delivered`), and submit star ratings + feedback upon delivery.

### Multilingual Interface (`i18n`)
- Built-in language switcher inside the Profile modal supporting **English**, **Hindi (हिन्दी)**, **Marathi (मराठी)**, and **Punjabi (ਪੰਜਾਬੀ)**.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Backend** | Java 17, Spring Boot 4.1.1 (Web MVC, Spring Data JPA, Spring Security, Validation) |
| **Authentication** | JSON Web Tokens (`jjwt` 0.12.6), BCrypt password hashing |
| **Database** | MySQL (`mysql-connector-j`, Hibernate ORM) |
| **Frontend** | HTML5, Modular CSS3, Vanilla JavaScript (ES6+) |
| **Build Tool** | Maven Wrapper (`mvnw`) |

---

## Folder Structure

```text
krishinet/
├── pom.xml
├── mvnw / mvnw.cmd
├── README.md
└── src/
    ├── main/
    │   ├── java/com/krishinet/
    │   │   ├── KrishinetApplication.java
    │   │   ├── config/
    │   │   │   ├── CorsConfig.java
    │   │   │   ├── SecurityConfig.java
    │   │   │   └── WebConfig.java
    │   │   ├── controller/
    │   │   │   ├── AuthController.java
    │   │   │   ├── HomeController.java
    │   │   │   ├── InventoryController.java
    │   │   │   ├── OrderController.java
    │   │   │   └── ProfileController.java
    │   │   ├── dto/
    │   │   │   ├── LoginRequest.java
    │   │   │   ├── LoginResponse.java
    │   │   │   └── RegisterRequest.java
    │   │   ├── entity/
    │   │   │   ├── Inventory.java
    │   │   │   ├── Order.java
    │   │   │   ├── OrderStatus.java
    │   │   │   ├── Role.java
    │   │   │   └── User.java
    │   │   ├── exception/
    │   │   │   └── GlobalExceptionHandler.java
    │   │   ├── repository/
    │   │   │   ├── InventoryRepository.java
    │   │   │   ├── OrderRepository.java
    │   │   │   └── UserRepository.java
    │   │   ├── security/
    │   │   │   ├── JwtAuthenticationFilter.java
    │   │   │   └── JwtService.java
    │   │   ├── service/
    │   │   │   ├── AuthService.java
    │   │   │   ├── InventoryService.java
    │   │   │   └── OrderService.java
    │   │   └── frontend/
    │   │       ├── index.html / login.html / register.html
    │   │       ├── farmer-dashboard.html / consumer-dashboard.html / checkout.html
    │   │       ├── dashboard.css / farmer-dashboard.css / consumer-dashboard.css / style.css
    │   │       ├── app.js / checkout.js / dashboard-common.js
    │   │       ├── farmer-dashboard.js / farmer-orders.js
    │   │       ├── consumer-dashboard.js / consumer-orders.js
    │   │       ├── i18n.js / i18n-locales.js
    │   │       └── default-*.jpg
    │   └── resources/
    │       └── application.properties
    └── test/
        └── java/com/krishinet/
```

---

## Running Locally

1. **Create MySQL Database**
   ```sql
   CREATE DATABASE krishinet;
   ```
   Update credentials in `src/main/resources/application.properties` if needed.

2. **Start the Spring Boot Backend (Port `8085`)**
   ```bash
   ./mvnw spring-boot:run
   ```

3. **Open the Frontend**
   Serve `src/main/java/com/krishinet/frontend/` via VS Code Live Server on `http://127.0.0.1:5500` (allowed in `CorsConfig.java`) and open `index.html` or `login.html`.
