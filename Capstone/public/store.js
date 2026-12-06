const select = (selector) => document.querySelector(selector);
const panel = select("#panel");
const body = select("#panel-body");
const productGrid = select("#products");
const filters = select("#filters");
const toast = select("#toast");
const validAssets = ["wave", "pulse", "orbit"];
const categories = ["Headphones", "Earbuds", "Speakers"];
const statuses = ["Placed", "Confirmed", "Shipped", "Delivered", "Cancelled"];

function readStorage(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; }
  catch { return fallback; }
}
function store(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); }
  catch { /* The current session remains usable when storage is unavailable. */ }
}

const state = {
  products: [], category: "All", sort: "featured", query: "", view: "",
  bag: readStorage("freq-bag", {}), saved: new Set(readStorage("freq-saved", [])),
  user: undefined, checkoutRef: readStorage("freq-checkout-id", null), lastFocus: null,
};

const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (character) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
const icon = (id) => '<svg aria-hidden="true"><use href="#i-' + id + '"></use></svg>';
const money = (cents) => new Intl.NumberFormat("en-US", {
  style: "currency", currency: "USD", maximumFractionDigits: cents % 100 ? 2 : 0
}).format(cents / 100);
const shipping = (subtotal) => subtotal === 0 || subtotal >= 15000 ? 0 : 800;
const date = (value) => new Intl.DateTimeFormat("en", { dateStyle: "medium" }).format(new Date(value));
const byId = (id) => state.products.find((product) => product.id === id);
const productArt = (product) => validAssets.includes(product.asset) ? product.asset : "wave";
const image = (product) => '<img src="/assets/' + productArt(product) +
  '.webp" alt="' + esc(product.name) + '" loading="lazy" width="512" height="620">';
const empty = (message) => '<div class="empty-state">' + esc(message) + '</div>';

async function api(path, method = "GET", data) {
  let response;
  try {
    response = await fetch("/api/" + path, {
      method, cache: "no-store",
      ...(data === undefined ? {} : { headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) }),
    });
  } catch {
    throw new Error("The store is unreachable. Check your connection and try again.");
  }
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw Object.assign(new Error(payload.error || "Something went wrong. Try again."), { status: response.status });
  return payload;
}

let toastTimer;
function notify(message) {
  toast.textContent = message;
  toast.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("visible"), 2800);
}

function productCard(product) {
  const id = esc(product.id);
  const saved = state.saved.has(product.id);
  const stock = Number(product.stock);
  return '<article class="product-card">' +
    '<button class="product-image art-' + productArt(product) + '" type="button" data-product="' + id + '" aria-label="View ' + esc(product.name) + '">' + image(product) + '</button>' +
    (product.badge ? '<span class="product-tag">' + esc(product.badge) + '</span>' : '') +
    '<button class="icon-button save-button" type="button" data-save="' + id + '" aria-pressed="' + saved + '" aria-label="Save ' + esc(product.name) + '">' + icon("heart") + '</button>' +
    '<div class="product-info"><button class="product-name" type="button" data-product="' + id + '">' + esc(product.name) + '</button>' +
    '<b class="product-price">' + money(product.price) + '</b><span class="product-type">' + esc(stock ? product.type : "Sold out") + '</span>' +
    '<button class="icon-button add-button" type="button" data-add="' + id + '" aria-label="Add ' + esc(product.name) + ' to bag"' + (stock ? '' : ' disabled') + '>' + icon("plus") + '</button></div></article>';
}

function matches(product, query) {
  return [product.name, product.type, product.category, product.description, product.color].join(" ").toLocaleLowerCase().includes(query.toLocaleLowerCase());
}

function drawCatalog() {
  const active = state.products
    .filter((product) => (state.category === "All" || product.category === state.category) && matches(product, state.query));
  if (state.sort !== "featured") active.sort((first, second) => (first.price - second.price) * (state.sort === "price-low" ? 1 : -1));
  productGrid.innerHTML = active.length ? active.map(productCard).join("") : empty("No products match your search.");
  for (const button of filters.querySelectorAll("button")) {
    const pressed = button.dataset.category === state.category;
    button.classList.toggle("active", pressed);
    button.setAttribute("aria-pressed", String(pressed));
  }
  select("#catalog-tools").hidden = state.category === "All" && !state.query && state.sort === "featured";
  select("#catalog-summary").textContent = state.query ? active.length + ' results for “' + state.query + '”' : active.length + " products";
}

async function loadProducts() {
  const response = await api("products");
  state.products = response.products;
  drawCatalog();
}
function bagItems() {
  return Object.entries(state.bag).flatMap(([id, quantity]) => {
    const product = byId(id);
    return product && Number.isSafeInteger(quantity) && quantity > 0 ? [{ product, quantity }] : [];
  });
}
function updateCount() {
  const count = Object.values(state.bag).reduce((sum, quantity) => sum + (Number.isSafeInteger(quantity) && quantity > 0 ? quantity : 0), 0);
  select("#bag-count").textContent = count;
  select(".bag-button").setAttribute("aria-label", "Bag, " + count + (count === 1 ? " item" : " items"));
}
function setQuantity(id, quantity, trigger) {
  const product = byId(id);
  if (!product) return;
  if (quantity > Math.min(10, product.stock)) {
    notify(product.stock ? "Available quantity reached." : "This item is sold out.");
    return;
  }
  if (quantity > 0) state.bag[id] = quantity;
  else delete state.bag[id];
  state.checkoutRef = null;
  store("freq-checkout-id", null);
  store("freq-bag", state.bag);
  updateCount();
  if (state.view === "bag") {
    const attribute = trigger?.hasAttribute("data-delete") ? "data-delete" : trigger?.hasAttribute("data-decrement") ? "data-decrement" : "data-add";
    drawBag();
    [...body.querySelectorAll("[" + attribute + "]")].find((button) => button.getAttribute(attribute) === id)?.focus();
  } else if (quantity > 0) notify(product.name + " added to your bag");
}

function show(title, markup, view) {
  if (!panel.open) state.lastFocus = document.activeElement;
  state.view = view;
  select("#panel-title").textContent = title;
  body.innerHTML = markup;
  body.scrollTop = 0;
  if (!panel.open) panel.showModal();
}
panel.addEventListener("close", () => {
  state.view = "";
  if (state.lastFocus instanceof HTMLElement && state.lastFocus.isConnected) state.lastFocus.focus();
});
panel.addEventListener("click", (event) => { if (event.target === panel) panel.close(); });
select("#close-panel").addEventListener("click", () => panel.close());

function showProduct(id) {
  const product = byId(id);
  if (!product) { notify("This product is unavailable."); return; }
  const safeId = esc(product.id);
  show(product.name,
    '<div class="detail-image">' + image(product) + '</div><p class="detail-price">' + money(product.price) + '</p>' +
    '<p class="small">' + esc(product.type) + ' · ' + esc(product.color) + '</p><p>' + esc(product.description) + '</p>' +
    '<ul class="detail-specs">' + product.specs.map((spec) => '<li>' + esc(spec) + '</li>').join("") + '</ul>' +
    '<p class="stock">' + (product.stock ? 'In stock' : 'Sold out') + '</p><div class="detail-actions">' +
    '<button type="button" class="button button-primary" data-add="' + safeId + '"' + (product.stock ? '' : ' disabled') + '>Add to bag</button>' +
    '<button type="button" class="button button-ghost" data-save="' + safeId + '" aria-pressed="' + state.saved.has(id) + '">' + icon("heart") + '<span>' + (state.saved.has(id) ? 'Saved' : 'Save') + '</span></button></div>',
    "product:" + id);
}
function thumb(product) {
  return '<button class="product-thumb" type="button" data-product="' + esc(product.id) + '" aria-label="View ' + esc(product.name) + '">' + image(product) + '</button>';
}
function savedProducts() {
  const items = state.products.filter((product) => state.saved.has(product.id));
  show("Saved products", items.length ? items.map((product) => '<div class="line-item">' + thumb(product) + '<div><h3>' + esc(product.name) +
    '</h3><p>' + money(product.price) + '</p></div><button class="icon-button save-button" style="position:static" type="button" data-save="' + esc(product.id) +
    '" aria-pressed="true" aria-label="Unsave ' + esc(product.name) + '">' + icon("heart") + '</button></div>').join("") : empty("Save products with the heart icon to see them here."), "saved");
}
function totalMarkup(subtotal, fee) {
  return '<div class="totals"><div><span>Subtotal</span><b>' + money(subtotal) + '</b></div><div><span>Shipping</span><b>' +
    (fee ? money(fee) : 'Free') + '</b></div><div><strong>Total</strong><strong>' + money(subtotal + fee) + '</strong></div></div>';
}
function drawBag() {
  const items = bagItems();
  if (!items.length) { show("Your bag", empty("Your bag is empty.") + '<p><button class="button button-primary" type="button" data-shop>Browse the collection</button></p>', "bag"); return; }
  const subtotal = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  show("Your bag",
    items.map(({ product, quantity }) => {
      const id = esc(product.id);
      return '<div class="line-item">' + thumb(product) + '<div><h3>' + esc(product.name) + '</h3><p>' + esc(product.color) +
        '</p><div class="quantity-control"><button class="icon-button" type="button" aria-label="Decrease ' + esc(product.name) + ' quantity" data-decrement="' + id + '">' +
        icon("minus") + '</button><span aria-label="Quantity">' + quantity + '</span><button class="icon-button" type="button" aria-label="Increase ' + esc(product.name) +
        ' quantity" data-add="' + id + '">' + icon("plus") + '</button><button class="text-button" type="button" data-delete="' + id +
        '">Remove</button></div></div><strong>' + money(product.price * quantity) + '</strong></div>';
    }).join("") + totalMarkup(subtotal, shipping(subtotal)) +
    '<button class="button button-primary checkout-button" type="button" data-open="checkout">Checkout</button>',
    "bag");
}
function addressFields(values = {}) {
  return '<label>Full name<input name="name" autocomplete="name" required maxlength="100" value="' + esc(values.name) + '"></label>' +
    '<label>Email<input name="email" type="email" autocomplete="email" required maxlength="150" value="' + esc(values.email) + '"></label>' +
    '<label>Street address<input name="street" autocomplete="address-line1" required maxlength="150" value="' + esc(values.street) + '"></label>' +
    '<div class="two-fields"><label>City<input name="city" autocomplete="address-level2" required maxlength="80" value="' + esc(values.city) + '"></label>' +
    '<label>ZIP / postal code<input name="postal" autocomplete="postal-code" required maxlength="20" value="' + esc(values.postal) + '"></label></div>' +
    '<label>Country<input name="country" autocomplete="country-name" required maxlength="80" value="' + esc(values.country) + '"></label>';
}
async function openCheckout() {
  if (!bagItems().length) { drawBag(); return; }
  show("Checkout", '<p role="status">Checking your sign-in…</p>', "checkout-session");
  const loading = body.firstElementChild;
  try {
    const { user } = await api("auth/session");
    if (!panel.open || !loading.isConnected) return;
    state.user = user;
    checkout();
  } catch (error) {
    if (!panel.open || !loading.isConnected) return;
    show("Checkout", empty(error.message) + '<p><button class="button button-primary" type="button" data-open="checkout">Try again</button> ' +
      '<button class="button button-ghost" type="button" data-open="bag">Back to bag</button></p>', "checkout-session");
  }
}
function checkout() {
  const items = bagItems();
  if (!items.length) { drawBag(); return; }
  const user = state.user;
  if (!user) { account("login", true); return; }
  const subtotal = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  if (state.checkoutRef?.owner !== user.id) {
    state.checkoutRef = { owner: user.id, id: crypto.randomUUID() };
    store("freq-checkout-id", state.checkoutRef);
  }
  const address = { name: user.name, email: user.email, ...user.address };
  show("Checkout", '<form class="stack" data-form="checkout"><h3>Delivery details</h3>' + addressFields(address) +
    '<p class="form-note"><b>Mock payment.</b> This demo does not request payment details or charge you.</p>' +
    totalMarkup(subtotal, shipping(subtotal)) + '<p class="form-error" hidden></p><button type="submit" class="button button-primary">Place demo order</button>' +
    '<button type="button" class="text-button" data-open="bag">Back to bag</button></form>', "checkout");
}
function search() {
  show("Search the collection",
    '<form class="stack" data-form="search"><label>Product search<input type="search" name="query" maxlength="100" placeholder="Search headphones, earbuds, speakers" value="' + esc(state.query) +
    '"></label><button class="button button-primary" type="submit">Show results</button></form><div id="search-results"></div>', "search");
  const field = body.querySelector("input");
  field.focus();
  field.addEventListener("input", showSearchMatches);
  showSearchMatches();
}
function showSearchMatches() {
  const result = body.querySelector("#search-results");
  const input = body.querySelector("input");
  const term = input.value.trim();
  const match = state.products.filter((product) => matches(product, term));
  result.innerHTML = term ? match.map((product) => '<div class="line-item">' + thumb(product) +
    '<div><button type="button" class="text-button" data-product="' + esc(product.id) + '">' + esc(product.name) +
    '</button><p>' + esc(product.type) + '</p></div><strong>' + money(product.price) + '</strong></div>').join("") || empty("No products found.") : "";
}
function account(mode = "login", forCheckout = false, notice = "") {
  if (state.user) {
    const user = state.user;
    show("Your account", '<h3>' + esc(user.name) + '</h3><p>' + esc(user.email) + '</p><div class="stack">' +
      '<button class="button button-primary" type="button" data-open="orders">Order history</button>' +
      '<button class="button button-ghost" type="button" data-open="address">Saved address</button>' +
      (user.role === "admin" ? '<button class="button button-ghost" type="button" data-open="admin">Store administration</button>' : '') +
      '<button class="text-button" type="button" data-logout>Sign out</button></div>', "account");
    return;
  }
  const register = mode === "register";
  const title = register ? "Create your account" : forCheckout ? "Sign in to checkout" : "Your account";
  const alternate = forCheckout ? (register ? "checkout-login" : "checkout-register") : (register ? "account" : "register");
  show(title, '<form class="stack" data-form="' + mode + '">' +
    (forCheckout ? '<p class="form-note">' + esc(notice || "Sign in or create an account to place your order.") + '</p>' : '') +
    (register ? '<label>Name<input name="name" autocomplete="name" required maxlength="100"></label>' : '') +
    '<label>Email<input name="email" type="email" autocomplete="email" required maxlength="150"></label><label>Password<input name="password" type="password" autocomplete="' +
    (register ? 'new-password' : 'current-password') + '" required minlength="' + (register ? '12' : '1') + '" maxlength="150"></label>' +
    (register ? '<p class="small">Use 12 characters or more.</p>' : '') +
    '<p class="form-error" hidden></p><button class="button button-primary" type="submit">' + (register ? 'Create account' : 'Sign in') +
    '</button><button class="text-button" type="button" data-open="' + alternate + '">' +
    (register ? 'Already have an account? Sign in' : 'Create an account') + '</button>' +
    (forCheckout ? '<button class="text-button" type="button" data-open="bag">Back to bag</button>' :
      '<button class="text-button" type="button" data-open="orders">Order history on this device</button>') + '</form>',
    forCheckout ? "checkout-auth" : "account");
  if (forCheckout) body.querySelector("input")?.focus();
}
function address() {
  if (!state.user) { account(); return; }
  const address = { name: state.user.name, email: state.user.email, ...state.user.address };
  show("Saved address", '<form class="stack" data-form="address">' + addressFields(address) +
    '<p class="form-error" hidden></p><button class="button button-primary" type="submit">Save address</button><button class="text-button" type="button" data-open="account">Back to account</button></form>', "address");
}
function orderSummary(order, isNew) {
  const destination = order.address;
  show(isNew ? "Order placed" : "Order details", '<div class="order-heading"><h3>' + esc(order.id) + '</h3>' +
    (isNew ? icon("check") : "") + '</div><p class="order-status">' + esc(order.status) + ' · Mock payment complete</p>' +
    '<p class="small">' + date(order.created) + '</p>' + order.items.map((item) => '<div class="line-item"><div></div><div><h3>' +
    esc(item.name) + '</h3><p>Quantity ' + item.quantity + '</p></div><strong>' + money(item.price * item.quantity) + '</strong></div>').join("") +
    totalMarkup(order.subtotal, order.shipping) + '<p><strong>Delivery address</strong><br>' + esc(destination.name) + '<br>' +
    esc(destination.street) + '<br>' + esc(destination.city) + ', ' + esc(destination.postal) + '<br>' + esc(destination.country) +
    '</p><button class="button button-ghost" type="button" data-open="orders">Order history</button>', "receipt");
}
async function history() {
  show("Order history", '<p role="status">Loading orders…</p>', "orders");
  try {
    const { orders } = await api("orders");
    if (state.view !== "orders") return;
    show("Order history", orders.length ? '<div class="stack">' + orders.map((order) =>
      '<button type="button" class="order-item" data-order="' + esc(order.id) + '"><strong>' + esc(order.id) + '</strong><span>' +
      date(order.created) + ' · ' + esc(order.status) + ' · ' + money(order.subtotal + order.shipping) + '</span></button>').join("") +
      '</div>' : empty("You have no orders yet."), "orders");
  } catch (error) {
    if (state.view === "orders") show("Order history", empty(error.message), "orders");
  }
}
async function orderDetail(id) {
  show("Order details", '<p role="status">Loading order…</p>', "order:" + id);
  try {
    const { order } = await api("orders/" + encodeURIComponent(id));
    if (state.view === "order:" + id) orderSummary(order, false);
  } catch (error) {
    if (state.view === "order:" + id) show("Order details", empty(error.message), "receipt");
  }
}
async function admin() {
  show("Store administration", '<p role="status">Loading store data…</p>', "admin");
  try {
    const { orders, summary } = await api("admin");
    if (state.view !== "admin") return;
    show("Store administration", '<p>' + summary.count + ' orders · ' + money(summary.revenue) + ' demo sales</p>' +
      '<h3>Inventory</h3><div class="stack"><button class="button button-ghost" type="button" data-edit="">New product</button>' +
      state.products.map((product) => '<div class="admin-card"><strong>' + esc(product.name) + '</strong><span class="small">' +
      product.stock + ' in stock · ' + money(product.price) + '</span><button class="text-button" type="button" data-edit="' +
      esc(product.id) + '">Edit product</button></div>').join("") + '</div><h3 style="margin-top:22px">Orders</h3>' +
      (orders.length ? orders.map((order) => '<form class="admin-card" data-form="status" data-id="' + esc(order.id) +
      '"><strong>' + esc(order.id) + '</strong><span class="small">' + date(order.created) + ' · ' + money(order.subtotal + order.shipping) +
      '</span><label>Status <select name="status">' + statuses.map((status) => '<option' + (order.status === status ? ' selected' : '') + '>' +
      status + '</option>').join("") + '</select></label><p class="form-error" hidden></p><button class="button button-ghost" type="submit">Update order</button></form>').join("") : empty("No orders yet.")), "admin");
  } catch (error) { if (state.view === "admin") show("Store administration", empty(error.message), "admin"); }
}
function editProduct(id) {
  const product = byId(id) ?? {};
  const field = (label, name, extra = "") => '<label>' + label + '<input name="' + name + '" value="' + esc(product[name]) + '" ' + extra + '></label>';
  const options = (values, current) => values.map((value) => '<option' + (current === value ? ' selected' : '') + '>' + esc(value) + '</option>').join("");
  show(id ? "Edit product" : "New product", '<form class="stack" data-form="product" data-id="' + esc(id) + '">' +
    field("Product name", "name", 'required maxlength="70"') + field("Label", "type", 'required maxlength="100"') +
    '<label>Category<select name="category">' + options(categories, product.category) + '</select></label>' +
    '<div class="two-fields"><label>Price in cents<input type="number" name="price" required min="1" max="1000000" value="' + esc(product.price) +
    '"></label>' + field("Stock", "stock", 'type="number" required min="0" max="100000"') + '</div>' +
    '<label>Product artwork<select name="asset">' + options(validAssets, product.asset) + '</select></label>' +
    field("Color", "color", 'required maxlength="28"') + field("Badge", "badge", 'maxlength="18"') + field("Description", "description", 'required maxlength="500"') +
    '<label>Specifications separated by commas<input name="specs" required maxlength="240" value="' + esc(product.specs?.join(", ")) + '"></label>' +
    '<p class="form-error" hidden></p><button class="button button-primary" type="submit">Save product</button>' +
    (id ? '<button class="text-button" type="button" data-remove-product="' + esc(id) + '">Delete product</button>' : '') +
    '<button class="text-button" type="button" data-open="admin">Back to administration</button></form>', "edit");
}

const openers = {
  search, saved: savedProducts, bag: drawBag, checkout: openCheckout, account, register: () => account("register"),
  "checkout-login": () => account("login", true), "checkout-register": () => account("register", true),
  address, orders: history, admin,
};
document.addEventListener("click", async (event) => {
  const control = event.target.closest("button");
  if (!control) return;
  const { category, product, save, add, decrement, open, order, edit, removeProduct } = control.dataset;
  if (category) { state.category = category; state.query = ""; drawCatalog(); }
  if (product) showProduct(product);
  if (save) {
    const wasSaved = state.saved.delete(save);
    if (!wasSaved) state.saved.add(save);
    store("freq-saved", [...state.saved]);
    for (const matching of document.querySelectorAll("[data-save]")) {
      if (matching.dataset.save !== save) continue;
      matching.setAttribute("aria-pressed", String(!wasSaved));
      if (matching.querySelector("span")) matching.querySelector("span").textContent = wasSaved ? "Save" : "Saved";
    }
    if (state.view === "saved") savedProducts();
    if (!panel.open) notify(wasSaved ? "Removed from saved products" : "Saved to your wishlist");
  }
  if (add) setQuantity(add, (state.bag[add] ?? 0) + 1, control);
  if (decrement) setQuantity(decrement, (state.bag[decrement] ?? 0) - 1, control);
  if (control.dataset.delete) setQuantity(control.dataset.delete, 0, control);
  if (open && openers[open]) openers[open]();
  if (order) orderDetail(order);
  if (edit !== undefined) editProduct(edit);
  if (control.hasAttribute("data-shop")) { panel.close(); location.hash = "collection"; }
  if (control.hasAttribute("data-retry")) loadProducts().catch(showCatalogError);
  if (control.hasAttribute("data-logout")) {
    try { await api("auth/logout", "POST", {}); state.user = null; account(); }
    catch (error) { body.insertAdjacentHTML("beforeend", '<p class="form-error">' + esc(error.message) + '</p>'); }
  }
  if (removeProduct && window.confirm("Delete this product from the collection?")) {
    try { await api("admin/products/" + encodeURIComponent(removeProduct), "DELETE"); await loadProducts(); admin(); }
    catch (error) { body.querySelector(".form-error").hidden = false; body.querySelector(".form-error").textContent = error.message; }
  }
});
select("#sort-products").addEventListener("change", (event) => { state.sort = event.target.value; drawCatalog(); });
panel.addEventListener("submit", async (event) => {
  event.preventDefault();
  const form = event.target;
  const action = form.dataset.form;
  const resumeCheckout = state.view === "checkout-auth";
  const values = Object.fromEntries(new FormData(form));
  if (action === "search") {
    state.query = values.query.trim();
    state.category = "All";
    drawCatalog();
    panel.close();
    location.hash = "collection";
    return;
  }
  const submit = form.querySelector('[type="submit"]');
  const errorMessage = form.querySelector(".form-error");
  errorMessage.hidden = true;
  submit.disabled = true;
  try {
    if (action === "checkout") {
      const checkoutId = state.checkoutRef.id;
      const items = bagItems().map(({ product, quantity }) => ({ id: product.id, quantity }));
      const { order } = await api("orders", "POST", { checkoutId, address: values, items });
      for (const { id, quantity } of items) {
        if (state.bag[id] > quantity) state.bag[id] -= quantity;
        else delete state.bag[id];
      }
      if (state.checkoutRef?.id === checkoutId) {
        state.checkoutRef = null;
        store("freq-checkout-id", null);
      }
      store("freq-bag", state.bag);
      updateCount();
      if (state.view === "checkout") orderSummary(order, true);
      else notify("Demo order placed");
      loadProducts().catch(() => {});
    }
    if (action === "login" || action === "register") {
      const { user } = await api("auth/" + action, "POST", values);
      state.user = user;
      if (panel.open && form.isConnected) {
        if (resumeCheckout) checkout();
        else account();
      }
    }
    if (action === "address") {
      const { user } = await api("address", "PUT", values);
      state.user = user;
      account();
    }
    if (action === "status") {
      await api("admin/orders/" + encodeURIComponent(form.dataset.id), "PATCH", values);
      admin();
    }
    if (action === "product") {
      const id = form.dataset.id;
      await api("admin/products" + (id ? "/" + encodeURIComponent(id) : ""), id ? "PUT" : "POST", values);
      await loadProducts();
      admin();
    }
  } catch (error) {
    if (action === "checkout" && error.status === 401) {
      state.user = null;
      if (panel.open && form.isConnected) account("login", true, "Your session has ended. Sign in again to place your order.");
      return;
    }
    errorMessage.textContent = error.message;
    errorMessage.hidden = false;
  } finally { submit.disabled = false; }
});
function showCatalogError(error) {
  productGrid.innerHTML = empty(error.message) + '<button class="button button-ghost" type="button" data-retry>Reload products</button>';
}
updateCount();
loadProducts().catch(showCatalogError);
api("auth/session").then(({ user }) => { if (state.user === undefined) state.user = user; }).catch(() => {});
import("./headset.js").then(({ mountHeadset }) => mountHeadset()).catch(() => {
  select("#spin-model").hidden = true;
  select(".model-hint").hidden = true;
});
