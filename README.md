# Product Management & Order Processing System

A complete RESTful **Product Management & Order Processing System** built with **Spring Boot**, **Spring Security (JWT + HTTP Basic + BCrypt)**, **Spring Data JPA**, **Bean Validation**, and **MySQL**.

---

## Features

- **Role-Based Access Control (RBAC)**: Supports `USER`, `ADMIN`, and `SUPER_ADMIN` roles via Spring Security (`SecurityFilterChain` + `@PreAuthorize`).
- **Authentication & Security**:
  - User registration (`POST /api/auth/register`) and login (`POST /api/auth/login`) returning signed HMAC-SHA256 JWT tokens.
  - Password hashing with `BCryptPasswordEncoder`; passwords are never exposed in API responses (`UserResponse` + `@JsonIgnore`).
  - Strict ownership enforcement so users can only access and modify their own cart, cart items, addresses, and orders.
- **Catalog & Inventory Management (`ADMIN` / `SUPER_ADMIN`)**:
  - Category CRUD with duplicate-name protection.
  - Product CRUD with category assignment, pricing, and `enabled`/`disabled` status toggling (`PATCH /api/products/{id}/status`). Disabled products are hidden from public/customer catalog queries and cannot be added to carts or ordered.
  - Inventory management preventing duplicate inventory records per product and negative stock values.
- **Shopping Cart & Address Management (`USER`)**:
  - Single-cart-per-user guarantee (prevents duplicate carts).
  - Add, update, merge, and remove cart items with stock and product-availability checks and server-calculated subtotals/totals.
  - Address CRUD scoped strictly to the authenticated user.
- **Transactional Checkout & Order Processing**:
  - Atomic `@Transactional` checkout (`POST /api/orders/checkout` or `POST /api/orders`) using pessimistic write locks (`PESSIMISTIC_WRITE`) on inventory rows.
  - Always computes order item prices and order totals on the server from database product prices (never trusts client-supplied prices or totals).
  - Validates stock for all cart items before persisting orders and deducts inventory only on successful placement, then clears the cart.
  - Order cancellation (`POST /api/orders/{id}/cancel`) restores inventory atomically; admins can advance order status (`PATCH /api/orders/{id}/status`).
- **Validation & Global Exception Handling**:
  - Jakarta Bean Validation annotations on request DTOs.
  - Custom exceptions (`ResourceNotFoundException`, `DuplicateResourceException`, `BadRequestException`, `InsufficientStockException`, `UnauthorizedException`, `ForbiddenOperationException`) mapped to structured `ErrorResponse` JSON via `GlobalExceptionHandler`.

---

## Project Structure

```text
src/main/java/com/product/product_management/
├── config/          # SecurityConfig, JwtUtil, JwtAuthenticationFilter, CustomUserDetails*, DataInitializer
├── controller/      # REST controllers (Auth, User, Role, Category, Product, Inventory, Address, Cart, CartItem, Order, OrderItem)
├── dto/
│   ├── request/     # Validated request payloads
│   └── response/    # Safe response DTOs (no password exposure)
├── entity/          # JPA entities + OrderStatus enum
├── exception/       # Custom exceptions and GlobalExceptionHandler
├── repository/      # Spring Data JPA repositories with ownership and locking queries
└── service/         # Transactional business logic and authorization checks
```

---

## Prerequisites

- **Java 17+** (JDK 17 or JDK 21)
- **MySQL 8.0+**
- **Maven** (or use the included `./mvnw` / `mvnw.cmd` wrapper)

---

## Database Configuration

1. Create the MySQL database:
   ```sql
   CREATE DATABASE IF NOT EXISTS product_management;
   ```
2. Verify/update credentials in `src/main/resources/application.properties`:
   ```properties
   spring.application.name=product-management

   # Database Configuration
   spring.datasource.url=jdbc:mysql://localhost:3306/product_management
   spring.datasource.username=root
   spring.datasource.password=Aditya@22

   # JPA Configuration
   spring.jpa.hibernate.ddl-auto=update
   spring.jpa.show-sql=true
   spring.jpa.properties.hibernate.format_sql=true

   # Server Port
   server.port=8081

   # JWT Configuration
   app.jwt.secret=product-management-super-secret-signing-key-2026-change-in-prod
   app.jwt.expiration-ms=86400000
   ```

---

## Database Schema

Hibernate/JPA manages 10 tables in `product_management`:

| Table | Key Columns & Relationships |
| :--- | :--- |
| `roles` | `id`, `name` (unique: `USER`, `ADMIN`, `SUPER_ADMIN`) |
| `users` | `id`, `name`, `email` (unique), `password` (BCrypt), `role_id` (`FK -> roles.id`) |
| `categories` | `id`, `name` (unique), `description` |
| `products` | `id`, `name`, `description`, `price` (`DECIMAL(10,2)`), `enabled`, `category_id` (`FK -> categories.id`) |
| `inventory` | `id`, `product_id` (unique `FK -> products.id`), `quantity` |
| `addresses` | `id`, `user_id` (`FK -> users.id`), `street`, `city`, `state`, `pincode` |
| `cart` | `id`, `user_id` (unique `FK -> users.id`) |
| `cart_items` | `id`, `cart_id` (`FK -> cart.id`), `product_id` (`FK -> products.id`), `quantity`, unique `(cart_id, product_id)` |
| `orders` | `id`, `user_id` (`FK -> users.id`), `address_id` (`FK -> addresses.id`), `total_amount`, `status`, `order_date` |
| `order_items` | `id`, `order_id` (`FK -> orders.id`), `product_id` (`FK -> products.id`), `quantity`, `price` |

---

## Seeded Sample Data

On startup, `DataInitializer` idempotently seeds:

1. **Roles & Accounts** (BCrypt-hashed passwords):

| Role | Email | Password |
| :--- | :--- | :--- |
| `USER` | `user@example.com` | `User@1234` |
| `ADMIN` | `admin@example.com` | `Admin@1234` |
| `SUPER_ADMIN` | `superadmin@example.com` | `SuperAdmin@1234` |

2. **Sample Catalog & Inventory** (3 categories, 5 products):

| Category | Product | Price | Initial Stock |
| :--- | :--- | ---: | ---: |
| `Electronics` | `Wireless Headphones` | `149.99` | `25` |
| `Electronics` | `Mechanical Keyboard` | `89.99` | `40` |
| `Clothing` | `Cotton Crewneck T-Shirt` | `24.99` | `60` |
| `Clothing` | `Denim Jacket` | `79.99` | `20` |
| `Books` | `Clean Code` | `39.99` | `35` |

---

## Running the Application

### 1. Start the Backend (Spring Boot on port `8081`)

Using Maven Wrapper from the project root:

**Windows (PowerShell / CMD):**
```powershell
.\mvnw.cmd spring-boot:run
```

**macOS / Linux:**
```bash
./mvnw spring-boot:run
```

The backend API starts on `http://localhost:8081`.

### 2. Start the Frontend (React + Vite + Bootstrap on port `5173`)

Open a second terminal in the `frontend` directory:

```powershell
cd frontend
npm install
npm run dev
```

The frontend opens at `http://localhost:5173` and proxies `/api/*` requests to `http://localhost:8081`.

To build the frontend for production:
```powershell
cd frontend
npm run build
```

---

## Running Tests & Build

Integration tests run with the `test` profile (`src/test/resources/application-test.properties`) using an isolated in-memory H2 database in MySQL mode:

```powershell
.\mvnw.cmd test
.\mvnw.cmd clean package
```

---

## API Endpoints & Examples

### 1. Authentication

- `POST /api/auth/register` (Public — registers a `USER`)
- `POST /api/auth/login` (Public — returns JWT token)
- `GET /api/auth/me` (Authenticated)

```bash
# Register a new user
curl -X POST http://localhost:8081/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"John Doe","email":"john@example.com","password":"Password@123"}'

# Login as Admin
curl -X POST http://localhost:8081/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"Admin@1234"}'
```

Pass the returned JWT token in subsequent requests:
```text
Authorization: Bearer <TOKEN>
```

### 2. Categories & Products

- `GET /api/categories`, `GET /api/categories/{id}` (Public)
- `POST /api/categories`, `PUT /api/categories/{id}`, `DELETE /api/categories/{id}` (`ADMIN`, `SUPER_ADMIN`)
- `GET /api/products`, `GET /api/products/{id}`, `GET /api/products/category/{categoryId}` (Public; only enabled products shown to public/`USER`)
- `POST /api/products`, `PUT /api/products/{id}`, `PATCH /api/products/{id}/status`, `DELETE /api/products/{id}` (`ADMIN`, `SUPER_ADMIN`)

```bash
# Create Category (Admin)
curl -X POST http://localhost:8081/api/categories \
  -H "Authorization: Bearer <ADMIN_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"name":"Electronics","description":"Devices and accessories"}'

# Create Product with initial stock (Admin)
curl -X POST http://localhost:8081/api/products \
  -H "Authorization: Bearer <ADMIN_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"name":"Wireless Mouse","description":"Ergonomic mouse","price":49.99,"categoryId":1,"quantity":25,"enabled":true}'

# Disable/Enable Product (Admin)
curl -X PATCH http://localhost:8081/api/products/1/status \
  -H "Authorization: Bearer <ADMIN_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"enabled":false}'
```

### 3. Inventory (`ADMIN`, `SUPER_ADMIN`)

- `GET /api/inventory`, `GET /api/inventory/{id}`, `GET /api/inventory/product/{productId}`
- `POST /api/inventory`, `PUT /api/inventory/{id}`, `PATCH /api/inventory/product/{productId}`, `DELETE /api/inventory/{id}`

```bash
# Update product stock by product ID (Admin)
curl -X PATCH http://localhost:8081/api/inventory/product/1 \
  -H "Authorization: Bearer <ADMIN_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"quantity":40}'
```

### 4. Shopping Cart & Addresses (Authenticated User — Own Data Only)

- `GET /api/carts/my` (Get or auto-create own cart with items and server-computed total)
- `DELETE /api/carts/my/clear` (Clear own cart)
- `POST /api/cart-items`, `PATCH /api/cart-items/{id}`, `PUT /api/cart-items/{id}`, `DELETE /api/cart-items/{id}`
- `GET /api/addresses`, `GET /api/addresses/{id}`, `POST /api/addresses`, `PUT /api/addresses/{id}`, `DELETE /api/addresses/{id}`

```bash
# Add product to own cart
curl -X POST http://localhost:8081/api/cart-items \
  -H "Authorization: Bearer <USER_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"productId":1,"quantity":2}'

# View own cart
curl -X GET http://localhost:8081/api/carts/my \
  -H "Authorization: Bearer <USER_TOKEN>"

# Update cart item quantity
curl -X PATCH http://localhost:8081/api/cart-items/1 \
  -H "Authorization: Bearer <USER_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"quantity":3}'

# Add shipping address
curl -X POST http://localhost:8081/api/addresses \
  -H "Authorization: Bearer <USER_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"street":"123 MG Road","city":"Bengaluru","state":"Karnataka","pincode":"560001"}'
```

### 5. Checkout & Orders

- `POST /api/orders/checkout` (or `POST /api/orders`) — Transactional checkout from own cart
- `GET /api/orders/my` (or `GET /api/orders`) — Own orders (`ADMIN`/`SUPER_ADMIN` see all on `GET /api/orders`)
- `GET /api/orders/{id}` — Own order or `ADMIN`/`SUPER_ADMIN`
- `POST /api/orders/{id}/cancel` — Cancel `PLACED`/`CONFIRMED` order & restore inventory
- `PATCH /api/orders/{id}/status` — Update order status (`ADMIN`, `SUPER_ADMIN`)
- `DELETE /api/orders/{id}` — Delete order (`SUPER_ADMIN`)

```bash
# Place order (checkout)
curl -X POST http://localhost:8081/api/orders/checkout \
  -H "Authorization: Bearer <USER_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"addressId":1}'

# Update order status (Admin)
curl -X PATCH http://localhost:8081/api/orders/1/status \
  -H "Authorization: Bearer <ADMIN_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"status":"SHIPPED"}'
```

### 6. Users & Roles Administration

- `GET /api/users/me`, `PUT /api/users/me` (Authenticated user's own profile)
- `GET /api/users`, `GET /api/users/{id}`, `GET /api/roles`, `GET /api/roles/{id}` (`ADMIN`, `SUPER_ADMIN`)
- `POST /api/users`, `PUT /api/users/{id}`, `DELETE /api/users/{id}`, `POST /api/roles`, `DELETE /api/roles/{id}` (`SUPER_ADMIN` only)
