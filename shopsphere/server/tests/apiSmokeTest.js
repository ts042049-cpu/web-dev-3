require('dotenv').config();
const assert = require('assert');
const http = require('http');
const fs = require('fs');
const path = require('path');
const connectDB = require('../config/db');
const app = require('../app');

const runFullApiVerification = async () => {
  await connectDB();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, resolve));
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}/api`;
  const originUrl = `http://127.0.0.1:${port}`;

  const req = async (urlPath, options = {}) => {
    const res = await fetch(`${baseUrl}${urlPath}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    });
    const data = await res.json();
    return { status: res.status, data };
  };

  try {
    // 1. Health check
    const health = await req('/health');
    assert.strictEqual(health.status, 200);
    assert.strictEqual(health.data.status, 'ok');

    // 2. Categories & Products catalog + verify ALL seeded images serve 200
    const cats = await req('/categories');
    assert.strictEqual(cats.status, 200);
    assert(cats.data.categories.length >= 8, 'Expected >= 8 categories');

    const prods = await req('/products?limit=50');
    assert.strictEqual(prods.status, 200);
    assert(prods.data.products.length >= 30, 'Expected >= 30 products');

    const uniqueImages = new Set();
    cats.data.categories.forEach((c) => uniqueImages.add(c.image));
    prods.data.products.forEach((p) => p.images.forEach((img) => uniqueImages.add(img)));

    for (const imgPath of uniqueImages) {
      const imgRes = await fetch(`${originUrl}${imgPath}`);
      assert.strictEqual(imgRes.status, 200, `Expected 200 for image ${imgPath}`);
    }

    // 3. Filtering, Sorting, Search & Pagination
    const filtered = await req('/products?category=audio-sound&minPrice=4000&maxPrice=20000&sort=price_asc');
    assert.strictEqual(filtered.status, 200);
    assert(filtered.data.products.length >= 2);
    assert(filtered.data.products[0].price <= filtered.data.products[1].price);

    const searched = await req('/products?search=AirPods');
    assert.strictEqual(searched.status, 200);
    assert(searched.data.products.some((p) => p.name.includes('AirPods')));

    const facets = await req('/products/filters');
    assert.strictEqual(facets.status, 200);
    assert(facets.data.brands.length >= 5);

    // 4. Customer Registration, Login, Profile, Address, Review, Wishlist
    const uniqueEmail = `test.buyer.${Date.now()}@example.com`;
    const reg = await req('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Test Buyer',
        email: uniqueEmail,
        password: 'Password123',
        phone: '+1 555-0100',
      }),
    });
    assert.strictEqual(reg.status, 201);
    const buyerToken = reg.data.token;

    const dupReg = await req('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Dup Buyer',
        email: uniqueEmail,
        password: 'Password123',
      }),
    });
    assert.strictEqual(dupReg.status, 409);

    const addAddr = await req('/users/addresses', {
      method: 'POST',
      headers: { Authorization: `Bearer ${buyerToken}` },
      body: JSON.stringify({
        label: 'Home',
        fullName: 'Test Buyer',
        phone: '+1 555-0100',
        street: '100 Main St',
        city: 'Boston',
        state: 'MA',
        postalCode: '02108',
        country: 'United States',
        isDefault: true,
      }),
    });
    assert.strictEqual(addAddr.status, 201);
    const savedAddrId = addAddr.data.user.addresses[0]._id;

    const targetProduct = prods.data.products.find((p) => p.stock >= 5);
    const initialStock = targetProduct.stock;

    // Wishlist add/remove
    const wishAdd = await req('/wishlist', {
      method: 'POST',
      headers: { Authorization: `Bearer ${buyerToken}` },
      body: JSON.stringify({ productId: targetProduct._id }),
    });
    assert.strictEqual(wishAdd.status, 201);
    assert.strictEqual(wishAdd.data.products.length, 1);

    const wishDel = await req(`/wishlist/${targetProduct._id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${buyerToken}` },
    });
    assert.strictEqual(wishDel.status, 200);
    assert.strictEqual(wishDel.data.products.length, 0);

    // 5. Cart persistence + Order creation + Cancel (stock restoration)
    const addCart = await req('/cart', {
      method: 'POST',
      headers: { Authorization: `Bearer ${buyerToken}` },
      body: JSON.stringify({ productId: targetProduct._id, quantity: 2 }),
    });
    assert.strictEqual(addCart.status, 201);
    const cartItemId = addCart.data.cart.items[0]._id;

    const updateCart = await req(`/cart/${cartItemId}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${buyerToken}` },
      body: JSON.stringify({ quantity: 1 }),
    });
    assert.strictEqual(updateCart.status, 200);

    const orderRes = await req('/orders', {
      method: 'POST',
      headers: { Authorization: `Bearer ${buyerToken}` },
      body: JSON.stringify({
        addressId: savedAddrId,
        paymentMethod: 'mock_card',
        promoCode: 'WELCOME10',
      }),
    });
    assert.strictEqual(orderRes.status, 201);
    const createdOrderId = orderRes.data.order._id;
    assert.strictEqual(orderRes.data.order.paymentStatus, 'paid');
    assert.strictEqual(orderRes.data.order.orderStatus, 'confirmed');

    // Stock decremented
    const prodAfterOrder = await req(`/products/${targetProduct._id}`);
    assert.strictEqual(prodAfterOrder.data.product.stock, initialStock - 1);

    // Review submission
    const revRes = await req('/reviews', {
      method: 'POST',
      headers: { Authorization: `Bearer ${buyerToken}` },
      body: JSON.stringify({
        productId: targetProduct._id,
        rating: 5,
        title: 'Excellent craftsmanship',
        comment: 'Verified test review confirming product quality.',
      }),
    });
    assert.strictEqual(revRes.status, 201);

    // Customer cancels order -> stock restored
    const cancelRes = await req(`/orders/${createdOrderId}/cancel`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${buyerToken}` },
      body: JSON.stringify({ reason: 'Automated verification cleanup' }),
    });
    assert.strictEqual(cancelRes.status, 200);
    assert.strictEqual(cancelRes.data.order.orderStatus, 'cancelled');
    assert.strictEqual(cancelRes.data.order.paymentStatus, 'refunded');

    const prodAfterCancel = await req(`/products/${targetProduct._id}`);
    assert.strictEqual(prodAfterCancel.data.product.stock, initialStock);

    // 6. Unauthorized Admin Access Check
    const custAdminAttempt = await req('/admin/dashboard', {
      headers: { Authorization: `Bearer ${buyerToken}` },
    });
    assert.strictEqual(custAdminAttempt.status, 403);

    // 7. Admin Login, Dashboard, Order Update, Product CRUD + Upload, Customer Toggle, Newsletter
    const adminLogin = await req('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'admin@shopsphere.com', password: 'Admin@123' }),
    });
    assert.strictEqual(adminLogin.status, 200);
    const adminToken = adminLogin.data.token;

    const dash = await req('/admin/dashboard', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(dash.status, 200);
    assert(dash.data.kpis.totalRevenue > 0);
    assert(dash.data.salesChart.length > 0);

    // Admin Multer upload test using real local product JPEG
    const sampleFileBuf = fs.readFileSync(
      path.join(__dirname, '..', 'uploads', 'products', 'prod-audio-headphones.jpg')
    );
    const fd = new FormData();
    fd.append('images', new Blob([sampleFileBuf], { type: 'image/jpeg' }), 'test-upload.jpg');
    const uploadRes = await fetch(`${baseUrl}/upload?folder=products`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: fd,
    });
    const uploadJson = await uploadRes.json();
    assert.strictEqual(uploadRes.status, 201);
    assert(uploadJson.urls[0].startsWith('/uploads/products/'));

    // Cleanup uploaded test file on disk
    const uploadedDiskPath = path.join(__dirname, '..', uploadJson.urls[0]);
    if (fs.existsSync(uploadedDiskPath)) fs.unlinkSync(uploadedDiskPath);

    // Admin create -> update -> delete product
    const newProd = await req('/products', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        name: 'Verification Smoke Lamp',
        brand: 'Kanso Living',
        category: cats.data.categories[0]._id,
        price: 120,
        originalPrice: 150,
        stock: 5,
        description: 'Temporary smoke test item.',
        images: ['/uploads/products/prod-home-mug.jpg'],
      }),
    });
    assert.strictEqual(newProd.status, 201);
    const newProdId = newProd.data.product._id;

    const updProd = await req(`/products/${newProdId}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ price: 99 }),
    });
    assert.strictEqual(updProd.status, 200);
    assert.strictEqual(updProd.data.product.price, 99);

    const delProd = await req(`/products/${newProdId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(delProd.status, 200);

    // Admin deactivate & reactivate test buyer
    const deact = await req(`/admin/users/${reg.data.user._id}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ isActive: false }),
    });
    assert.strictEqual(deact.status, 200);
    assert.strictEqual(deact.data.user.isActive, false);

    const blockedLogin = await req('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: uniqueEmail, password: 'Password123' }),
    });
    assert.strictEqual(blockedLogin.status, 403);

    // Newsletter subscription
    const newsRes = await req('/newsletter', {
      method: 'POST',
      body: JSON.stringify({ email: `news.${Date.now()}@example.com` }),
    });
    assert.strictEqual(newsRes.status, 201);

    // 8. Security Hardening Regression Checks
    // 8a. Helmet headers & strict CORS origin rejection
    const secHeadRes = await fetch(`${baseUrl}/health`, {
      headers: { Origin: 'https://untrusted.example.com' },
    });
    assert.strictEqual(
      secHeadRes.headers.get('access-control-allow-origin'),
      null,
      'Untrusted CORS origin must not receive Access-Control-Allow-Origin'
    );
    const validHealthRes = await fetch(`${baseUrl}/health`);
    assert.strictEqual(validHealthRes.headers.get('x-content-type-options'), 'nosniff');
    assert.ok(validHealthRes.headers.get('content-security-policy'), 'CSP header must be present');

    // 8b. Admin ReDoS / invalid regex search string safety
    const regexSearchOrders = await req('/admin/orders?search=' + encodeURIComponent('(a+)+['), {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(regexSearchOrders.status, 200);
    const regexSearchUsers = await req('/admin/users?search=' + encodeURIComponent('(a+)+['), {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(regexSearchUsers.status, 200);

    // 8c. Draft product hidden from public catalog & public single-item endpoint
    const draftRes = await req('/products', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        name: 'Confidential Draft Watch',
        brand: 'Rolex',
        category: cats.data.categories[0]._id,
        price: 50000,
        stock: 2,
        status: 'draft',
        description: 'Unpublished draft item.',
        images: ['/uploads/products/prod-home-mug.jpg'],
      }),
    });
    assert.strictEqual(draftRes.status, 201);
    const draftId = draftRes.data.product._id;

    const publicDraftList = await req('/products?status=draft&limit=50');
    assert.strictEqual(
      publicDraftList.data.products.some((p) => p._id === draftId),
      false,
      'Public catalog must not expose draft products'
    );
    const publicDraftItem = await req(`/products/${draftId}`);
    assert.strictEqual(publicDraftItem.status, 404);
    const adminDraftItem = await req(`/products/${draftId}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert.strictEqual(adminDraftItem.status, 200);
    await req(`/products/${draftId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });

    // 8d. Spoofed Multer file signature rejected
    const fakeFd = new FormData();
    fakeFd.append(
      'images',
      new Blob(['<script>alert(1)</script>'], { type: 'image/png' }),
      'spoofed-xss.png'
    );
    const spoofRes = await fetch(`${baseUrl}/upload?folder=products`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: fakeFd,
    });
    assert.strictEqual(spoofRes.status, 400);

    // 8e. Cross-user order IDOR blocked, NoSQL sanitization, and password-change JWT revocation
    await req(`/admin/users/${reg.data.user._id}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ isActive: true }),
    });
    const buyerLogin2 = await req('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: uniqueEmail, password: 'Password123' }),
    });
    assert.strictEqual(buyerLogin2.status, 200);
    const activeBuyerToken = buyerLogin2.data.token;

    // Seeded sample customer accounts cannot sign in (only signed-up customers & admin)
    const blockedDemoCustLogin = await req('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'customer@shopsphere.com', password: 'Customer@123' }),
    });
    assert.strictEqual(
      blockedDemoCustLogin.status,
      403,
      'Seeded sample customer account must not be allowed to sign in'
    );

    const demoForgot = await req('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email: 'customer@shopsphere.com' }),
    });
    assert.strictEqual(demoForgot.status, 200);
    assert.strictEqual(demoForgot.data.resetToken, undefined);

    // Register a second signed-up buyer to verify cross-user order IDOR protection
    const uniqueEmail2 = `test.buyer2.${Date.now()}@example.com`;
    const reg2 = await req('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Second Buyer',
        email: uniqueEmail2,
        password: 'Password123',
      }),
    });
    assert.strictEqual(reg2.status, 201);
    const idorAttempt = await req(`/orders/${createdOrderId}`, {
      headers: { Authorization: `Bearer ${reg2.data.token}` },
    });
    assert.strictEqual(idorAttempt.status, 403);

    const nosqlProfile = await req('/users/profile', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${activeBuyerToken}` },
      body: JSON.stringify({ name: 'Hardened Buyer', $set: { role: 'admin' }, role: 'admin' }),
    });
    assert.strictEqual(nosqlProfile.status, 200);
    assert.strictEqual(nosqlProfile.data.user.role, 'customer');

    await new Promise((r) => setTimeout(r, 1100));
    const pwChange = await req('/users/change-password', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${activeBuyerToken}` },
      body: JSON.stringify({
        currentPassword: 'Password123',
        newPassword: 'Password456!',
      }),
    });
    assert.strictEqual(pwChange.status, 200);

    const staleAfterPwChange = await req('/auth/me', {
      headers: { Authorization: `Bearer ${activeBuyerToken}` },
    });
    assert.strictEqual(
      staleAfterPwChange.status,
      401,
      'JWT issued before password change must be invalidated'
    );

    const freshAfterPwChange = await req('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: uniqueEmail, password: 'Password456!' }),
    });
    assert.strictEqual(freshAfterPwChange.status, 200);
    const freshToken = freshAfterPwChange.data.token;

    // 8f. Variant Size/Weight Price Resolution Verification (server-authoritative)
    const variantProduct = prods.data.products.find(
      (p) => (p.variants?.sizeOptions?.length || 0) >= 2 && p.variants.sizeOptions[1].price !== p.price
    );
    assert.ok(variantProduct, 'Expected multi-price size/weight product in catalog');
    const secondOpt = variantProduct.variants.sizeOptions[1];
    const variantCartRes = await req('/cart', {
      method: 'POST',
      headers: { Authorization: `Bearer ${freshToken}` },
      body: JSON.stringify({
        productId: variantProduct._id,
        quantity: 1,
        selectedSize: secondOpt.label,
      }),
    });
    assert.strictEqual(variantCartRes.status, 201);
    assert.strictEqual(variantCartRes.data.cart.items[0].unitPrice, secondOpt.price);
    assert.strictEqual(variantCartRes.data.cart.items[0].selectedWeight, secondOpt.weight);

    // 8g. Stale productId auto-resolves via productSlug fallback
    const staleRecoveryRes = await req('/cart', {
      method: 'POST',
      headers: { Authorization: `Bearer ${freshToken}` },
      body: JSON.stringify({
        productId: '659999999999999999999999',
        productSlug: variantProduct.slug,
        quantity: 1,
        selectedSize: secondOpt.label,
      }),
    });
    assert.strictEqual(staleRecoveryRes.status, 201);

    // 8h. Stale addressId recovers via addressFallback street+postalCode match & cancelled order stays locked
    assert.ok(pwChange.data.token, 'Expected rotated JWT returned from changePassword');
    const staleAddrOrderRes = await req('/orders', {
      method: 'POST',
      headers: { Authorization: `Bearer ${freshToken}` },
      body: JSON.stringify({
        addressId: '659999999999999999999998',
        addressFallback: { street: '100 Main St', postalCode: '02108' },
        paymentMethod: 'mock_card',
      }),
    });
    assert.strictEqual(staleAddrOrderRes.status, 201);

    const reopenCancelledRes = await req(`/admin/orders/${createdOrderId}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ orderStatus: 'processing' }),
    });
    assert.strictEqual(reopenCancelledRes.status, 400);

    console.log('ALL FULL-STACK API & SECURITY VERIFICATION CHECKS PASSED!');
  } finally {
    server.close();
  }
};

runFullApiVerification()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('VERIFICATION FAILED:', err);
    process.exit(1);
  });
