# ShopSphere — Full-Stack E-Commerce Platform

ShopSphere is a complete, production-style full-stack E-Commerce web application built with **React (Vite)**, **Tailwind CSS**, **Node.js**, **Express.js**, and **MongoDB (Mongoose)**. It features a minimalist luxury-commercial storefront, persistent database-backed cart and wishlist, full checkout with mock payment gateway, live order tracking, product reviews, and a secure role-protected Admin Dashboard.

---

## Technology Stack

- **Frontend:** React 18, Vite, Tailwind CSS, React Router DOM, Axios, Context API, Lucide React
- **Backend:** Node.js, Express.js, Mongoose, JWT (`jsonwebtoken`), `bcryptjs`, Multer, Express Validator, Express Rate Limit, Helmet, CORS, Morgan
- **Database:** MongoDB (local or MongoDB Atlas)
- **Media Storage:** Local disk upload storage (`/uploads` served statically) with optional Cloudinary integration via environment variables

---

## Project Structure

```text
shopsphere/
  client/
    src/
      assets/
      components/       # Navbar (live search suggestions), Footer, ProductCard, Skeletons, ProtectedRoute, Pagination
      context/          # AuthContext, CartContext, WishlistContext, ToastContext
      hooks/            # useDebounce
      layouts/          # CustomerLayout, AdminLayout
      pages/            # HomePage, ShopPage, ProductDetailPage, CartPage, WishlistPage, CheckoutPage,
                        # OrderConfirmationPage, AccountPage, LoginPage, RegisterPage, Forgot/ResetPasswordPage
        admin/          # AdminDashboardPage, AdminProductsPage, AdminOrdersPage, AdminCustomersPage, AdminCategoriesPage
      services/         # Axios instance, JWT interceptor, asset URL & currency helpers
  server/
    config/             # db.js, cloudinary.js
    controllers/        # auth, product, category, cart, wishlist, order, user, review, admin
    middleware/         # authMiddleware (protect/authorize), errorMiddleware, uploadMiddleware, validateMiddleware
    models/             # User, Product, Category, Cart, Wishlist, Order, Review, Newsletter
    routes/             # Express route definitions
    seed/               # seedData.js (1 Admin, 5 Customers, 8 Categories, 32 Products, 37 Reviews, 7 Orders)
    tests/              # apiSmokeTest.js (end-to-end backend API & security verification)
    uploads/            # Product & category images
    app.js
    server.js
  README.md
  .gitignore
```

---

## Demo Login Credentials

After seeding the database, the following accounts are available:

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@shopsphere.com` | `Admin@123` |
| **Customer (Primary)** | `customer@shopsphere.com` | `Customer@123` |
| **Customer 2** | `aria.chen@example.com` | `Customer@123` |
| **Customer 3** | `liam.patel@example.com` | `Customer@123` |
| **Customer 4** | `sofia.rossi@example.com` | `Customer@123` |
| **Customer 5** | `noah.kim@example.com` | `Customer@123` |

### Available Promo Codes (Checkout)
- `WELCOME10` — 10% off orders over ₹999
- `FLAT500` — ₹500 off orders over ₹2,999
- `SPHERE20` — 20% off orders over ₹4,999

---

## Local Setup & Installation

### Prerequisites
- Node.js v18+ (verified on v25.9.0)
- MongoDB Server running locally on `mongodb://127.0.0.1:27017` (or a MongoDB Atlas connection URI)

### 1. Backend Setup
```bash
cd shopsphere/server
npm install
```

Copy `.env.example` to `.env` and configure values:
```bash
cp .env.example .env
```

Seed the MongoDB database (inserts admin, 5 customers, 8 categories, 32 products, 37 reviews, 7 sample orders):
```bash
npm run seed
```

Start the Express API server (`http://localhost:5000`):
```bash
npm run dev
# or for standard run:
npm start
```

### 2. Frontend Setup
```bash
cd shopsphere/client
npm install
cp .env.example .env
npm run dev
```

Open **`http://localhost:5173`** in your browser.

---

## Environment Variables

### `server/.env.example`
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/shopsphere
JWT_SECRET=change_this_to_a_long_random_secret_in_production
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```

### `client/.env.example`
```env
VITE_API_URL=http://localhost:5000/api
VITE_ASSET_BASE_URL=http://localhost:5000
```

---

## REST API Reference

Base URL: `http://localhost:5000/api`

### Authentication
- `POST /api/auth/register` — Register new customer account (`{ name, email, password, phone }`)
- `POST /api/auth/login` — Authenticate user and receive JWT (`{ email, password }`)
- `POST /api/auth/logout` — Logout session
- `GET /api/auth/me` — Get current authenticated user profile (`Bearer token`)
- `POST /api/auth/forgot-password` — Generate password reset token
- `POST /api/auth/reset-password/:token` — Reset password using reset token

### Products
- `GET /api/products` — List products with filters: `search`, `category`, `brand`, `minPrice`, `maxPrice`, `minRating`, `featured`, `trending`, `bestseller`, `newArrival`, `onSale`, `sort` (`newest`, `price_asc`, `price_desc`, `popularity`, `rating`), `page`, `limit`
- `GET /api/products/filters` — Distinct active brands & min/max price bounds
- `GET /api/products/:id` — Product detail + up to 4 related products
- `POST /api/products` — *(Admin)* Create product (supports `multipart/form-data` or image URLs)
- `PUT /api/products/:id` — *(Admin)* Update product details, price, discount, stock, variants
- `DELETE /api/products/:id` — *(Admin)* Delete product

### Categories
- `GET /api/categories` — List all categories with active product counts
- `POST /api/categories` — *(Admin)* Create category
- `PUT /api/categories/:id` — *(Admin)* Update category
- `DELETE /api/categories/:id` — *(Admin)* Delete category (blocked if products still assigned)

### Cart *(Protected)*
- `GET /api/cart` — Fetch authenticated user's persisted cart and totals summary
- `POST /api/cart` — Add item (`{ productId, quantity, selectedSize, selectedColor }`)
- `PUT /api/cart/:itemId` — Update line item quantity
- `DELETE /api/cart/:itemId` — Remove item from cart
- `DELETE /api/cart` — Clear entire cart

### Wishlist *(Protected)*
- `GET /api/wishlist` — Fetch saved wishlist products
- `POST /api/wishlist` — Save product (`{ productId }`)
- `DELETE /api/wishlist/:productId` — Remove product from wishlist

### Orders
- `POST /api/orders/validate-promo` — *(Protected)* Validate promo code against cart subtotal
- `POST /api/orders` — *(Protected)* Create order from persisted cart, validate & decrement stock, compute totals server-side
- `GET /api/orders/my-orders` — *(Protected)* Customer order history
- `GET /api/orders/:id` — *(Protected)* Single order detail (enforces owner or admin check)
- `PATCH /api/orders/:id/cancel` — *(Protected)* Cancel eligible (`pending`/`confirmed`) order and restore stock
- `GET /api/admin/orders` — *(Admin)* Paginated all-orders list with status/order-number filtering
- `PATCH /api/admin/orders/:id/status` — *(Admin)* Update order & payment status with timeline audit entry

### Users & Admin Controls
- `GET /api/users/profile` — *(Protected)* Fetch user profile
- `PUT /api/users/profile` — *(Protected)* Update name, phone, addresses
- `PUT /api/users/change-password` — *(Protected)* Change password
- `POST /api/users/addresses` / `PUT /api/users/addresses/:addressId` / `DELETE /api/users/addresses/:addressId` — Manage saved delivery addresses
- `GET /api/admin/dashboard` — *(Admin)* KPIs, revenue trajectory chart, order status breakdown, low-stock alerts, best sellers, recent orders
- `GET /api/admin/users` — *(Admin)* List customers with order count & total spent
- `GET /api/admin/users/:id` — *(Admin)* Customer profile and orders
- `PATCH /api/admin/users/:id/status` — *(Admin)* Activate or deactivate customer account

### Reviews, Uploads & Newsletter
- `GET /api/reviews/featured` — Featured verified customer reviews for home page
- `GET /api/products/:id/reviews` — Product reviews and star rating breakdown
- `POST /api/reviews` — *(Protected)* Create or update review (auto-recalculates product rating average & count)
- `POST /api/upload` — *(Admin)* Upload product/category images (local Multer or Cloudinary)
- `POST /api/newsletter` — Subscribe email to MongoDB newsletter collection
- `GET /api/health` — API health check

---

## Testing Instructions

### 1. Automated Backend API & Security Smoke Suite
Runs an isolated server instance against MongoDB to test auth, RBAC (`403` admin block for customers), cart persistence, stock decrement & restoration on cancellation, Multer image upload, product CRUD, customer activation toggle, and image serving:

```bash
cd shopsphere/server
npm run test:api
```
*(After running, run `npm run seed` to restore a clean baseline dataset.)*

### 2. Frontend Production Build Check
```bash
cd shopsphere/client
npm run build
```

### 3. Postman Manual Testing Checklist
1. `POST /api/auth/login` with `customer@shopsphere.com` -> copy `token`.
2. Set `Authorization: Bearer <token>` header in Postman.
3. `GET /api/products` -> copy a `productId`.
4. `POST /api/cart` with `{ "productId": "...", "quantity": 1 }`.
5. `POST /api/orders` with `{ "addressId": "...", "paymentMethod": "mock_card", "promoCode": "WELCOME10" }`.
6. Confirm stock decremented on `GET /api/products/:id`.
7. Login with `admin@shopsphere.com` and test `GET /api/admin/dashboard` and `PATCH /api/admin/orders/:id/status`.

---

## Deployment Instructions

### Database (MongoDB Atlas)
1. Create a free M0 cluster on [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Whitelist deployment IPs and create a database user.
3. Copy the SRV URI into `MONGODB_URI` on your backend host and run `npm run seed` once against the production URI.

### Backend (Render / Railway / Fly.io)
1. Deploy `shopsphere/server` as a Node.js web service.
2. Build Command: `npm install`
3. Start Command: `npm start`
4. Set environment variables: `PORT`, `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL` (your deployed frontend domain), and optionally `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` for persistent cloud image uploads.

### Frontend (Vercel / Netlify)
1. Deploy `shopsphere/client` with Framework Preset **Vite**.
2. Build Command: `npm run build`
3. Output Directory: `dist`
4. Set environment variables:
   - `VITE_API_URL=https://your-backend-domain.com/api`
   - `VITE_ASSET_BASE_URL=https://your-backend-domain.com`
5. Add a SPA rewrite rule (`/* -> /index.html`, status `200`) so client-side routes like `/shop` or `/admin` reload cleanly.
