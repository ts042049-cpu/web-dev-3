import { env } from "cloudflare:workers";
import { catalog, categories, orderStatuses, productAssets, shippingCost, type Product } from "../../../lib/catalog";

type Row = Record<string, unknown>;
type Address = { name: string; email: string; street: string; city: string; postal: string; country: string };
type Account = { id: string; email: string; name: string; role: string; address: string | null; password: string };
type CartLine = { id: string; quantity: number };
type Snapshot = CartLine & { name: string; price: number };
type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

const sessionsDays = 30;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const tokenPattern = /^[a-f0-9]{64}$/;
const productColumns = "id,name,category,type,price,stock,asset,color,badge,description,specs";
const encoder = new TextEncoder();
let seeded = false;

class HttpError extends Error {
  constructor(readonly status: number, message: string) { super(message); }
}

function fail(status: number, message: string): never { throw new HttpError(status, message); }
function db() {
  if (!env.DB) fail(503, "The store database is unavailable.");
  return env.DB;
}
function statement(sql: string, ...args: unknown[]) { return db().prepare(sql).bind(...args); }
function reply(data: unknown, status = 200, headers?: Headers) {
  const result = new Headers(headers);
  result.set("Cache-Control", "no-store");
  result.set("X-Content-Type-Options", "nosniff");
  return Response.json(data, { status, headers: result });
}
function field(data: Row, name: string, max: number, required = true) {
  const value = typeof data[name] === "string" ? data[name].trim() : "";
  if (value.length > max || (required && !value)) fail(400, "Enter a valid " + name + ".");
  return value;
}
function email(data: Row) {
  const value = field(data, "email", 150).toLowerCase();
  if (!emailPattern.test(value)) fail(400, "Enter a valid email address.");
  return value;
}
function address(data: Row): Address {
  return {
    name: field(data, "name", 100), email: email(data), street: field(data, "street", 150),
    city: field(data, "city", 80), postal: field(data, "postal", 20), country: field(data, "country", 80),
  };
}
function object(value: unknown): Row {
  if (!value || typeof value !== "object" || Array.isArray(value)) fail(400, "Enter valid request details.");
  return value as Row;
}
async function requestData(request: Request) {
  if (!request.headers.get("content-type")?.startsWith("application/json")) fail(415, "Use a JSON request.");
  const text = await request.text();
  if (text.length > 15000) fail(413, "The request is too large.");
  try { return object(JSON.parse(text)); }
  catch { return fail(400, "Enter valid request details."); }
}
async function seed() {
  if (!seeded) {
    const items = catalog.map((product) => statement(
      "INSERT OR IGNORE INTO products (" + productColumns + ") SELECT ?,?,?,?,?,?,?,?,?,?,? WHERE NOT EXISTS (SELECT 1 FROM store_config WHERE key = 'catalog-v1')",
      product.id, product.name, product.category, product.type, product.price, product.stock,
      product.asset, product.color, product.badge, product.description, JSON.stringify(product.specs),
    ));
    await db().batch([...items, statement("INSERT OR IGNORE INTO store_config VALUES ('catalog-v1')")]);
    seeded = true;
  }
}
const hex = (bytes: Uint8Array) => Array.from(bytes, (value) => value.toString(16).padStart(2, "0")).join("");
const randomToken = () => hex(crypto.getRandomValues(new Uint8Array(32)));
async function digest(value: string) {
  return hex(new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(value))));
}
async function passwordKey(value: string, salt: string) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(value), "PBKDF2", false, ["deriveBits"]);
  return hex(new Uint8Array(await crypto.subtle.deriveBits({
    name: "PBKDF2", hash: "SHA-256", salt: encoder.encode(salt), iterations: 310000,
  }, key, 256)));
}
function equals(first: string, second: string) {
  if (first.length !== second.length) return false;
  let bits = 0;
  for (let index = 0; index < first.length; index++) bits |= first.charCodeAt(index) ^ second.charCodeAt(index);
  return bits === 0;
}
function cookies(headers: Headers, request: Request, name: string, value: string, days: number) {
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  headers.append("Set-Cookie", name + "=" + value + "; Path=/; HttpOnly; SameSite=Lax; Max-Age=" + days * 86400 + secure);
}
function cookie(request: Request, name: string) {
  const pair = request.headers.get("cookie")?.split(";").map((value) => value.trim()).find((value) => value.startsWith(name + "="));
  const value = pair?.slice(name.length + 1) ?? "";
  return tokenPattern.test(value) ? value : "";
}
async function session(request: Request) {
  const token = cookie(request, "freq_session");
  if (!token) return null;
  return statement("SELECT u.* FROM users u JOIN sessions s ON s.user_id = u.id WHERE s.token = ? AND s.expires > ?", await digest(token), Date.now()).first<Account>();
}
function publicUser(user: Account | null) {
  return user ? { id: user.id, name: user.name, email: user.email, role: user.role, address: user.address ? JSON.parse(user.address) : null } : null;
}
async function startSession(request: Request, user: Account, headers: Headers) {
  const token = randomToken();
  await statement("INSERT INTO sessions (token,user_id,expires) VALUES (?,?,?)", await digest(token), user.id, Date.now() + sessionsDays * 86400000).run();
  cookies(headers, request, "freq_session", token, sessionsDays);
  return reply({ user: publicUser(user) }, 200, headers);
}
async function guest(request: Request, headers: Headers) {
  let token = cookie(request, "freq_guest");
  if (!token) {
    token = randomToken();
    cookies(headers, request, "freq_guest", token, 180);
  }
  return "guest:" + await digest(token);
}
async function auth(path: string, request: Request, headers: Headers) {
  if (path === "session" && request.method === "GET") {
    if (!cookie(request, "freq_guest")) await guest(request, headers);
    return reply({ user: publicUser(await session(request)) }, 200, headers);
  }
  if (request.method !== "POST") return fail(405, "Method not allowed.");
  if (path === "logout") {
    const token = cookie(request, "freq_session");
    if (token) await statement("DELETE FROM sessions WHERE token = ?", await digest(token)).run();
    cookies(headers, request, "freq_session", "", 0);
    return reply({ user: null }, 200, headers);
  }
  if (path !== "register" && path !== "login") return fail(404, "Page not found.");
  const data = await requestData(request);
  const login = email(data);
  const password = typeof data.password === "string" ? data.password : "";
  if (!password || password.length > 150) return fail(400, "Enter a valid password.");
  if (path === "register") {
    if (password.length < 12) return fail(400, "Use at least 12 characters for your password.");
    const user: Account = { id: crypto.randomUUID(), name: field(data, "name", 100), email: login, role: "customer", address: null, password: "" };
    const salt = randomToken();
    user.password = salt + "." + await passwordKey(password, salt);
    const created = await statement("INSERT OR IGNORE INTO users (id,email,name,password) VALUES (?,?,?,?)", user.id, user.email, user.name, user.password).run();
    if (!created.meta.changes) return fail(409, "An account already exists for this email.");
    return startSession(request, user, headers);
  }
  const user = await statement("SELECT * FROM users WHERE email = ?", login).first<Account>();
  const [salt, hash] = user?.password.split(".") ?? ["invalid", "0".repeat(64)];
  const actual = await passwordKey(password, salt);
  if (!user || !equals(hash, actual)) return fail(401, "Email or password is incorrect.");
  return startSession(request, user, headers);
}

function hydrateProduct<T extends { specs: string }>(row: T) { return { ...row, specs: JSON.parse(row.specs) }; }
function hydrateOrder(row: Row) {
  const { owner: _owner, checkout_id: _checkoutId, ...visible } = row;
  return { ...visible, items: JSON.parse(String(row.items)), address: JSON.parse(String(row.address)) };
}
async function placeOrder(owner: string, request: Request, headers: Headers) {
  const data = await requestData(request);
  const checkoutId = field(data, "checkoutId", 36);
  if (!/^[a-f0-9-]{36}$/.test(checkoutId)) return fail(400, "Invalid checkout reference.");
  const existingOrder = () => statement("SELECT * FROM orders WHERE owner = ? AND checkout_id = ?", owner, checkoutId).first<Row>();
  const existing = await existingOrder();
  if (existing) return reply({ order: hydrateOrder(existing) }, 200, headers);

  const destination = address(object(data.address));
  if (!Array.isArray(data.items) || !data.items.length || data.items.length > 30) return fail(400, "Add items to your bag before checking out.");
  const lines: CartLine[] = data.items.map((raw: unknown) => {
    const item = object(raw);
    const quantity = Number(item.quantity);
    if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 10) return fail(400, "Each quantity must be between 1 and 10.");
    return { id: field(item, "id", 45), quantity };
  });
  if (new Set(lines.map((line) => line.id)).size !== lines.length) return fail(400, "Remove duplicate products from the bag.");
  const { results } = await statement("SELECT id,name,price,stock FROM products WHERE id IN (" + lines.map(() => "?").join(",") + ")", ...lines.map((line) => line.id)).all<Product>();
  const items: Snapshot[] = lines.map((line) => {
    const product = results.find((row) => row.id === line.id);
    if (!product || product.stock < line.quantity) return fail(409, "Some quantities are unavailable. Update your bag and try again.");
    return { ...line, name: product.name, price: product.price };
  });
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const shipping = shippingCost(subtotal);
  const created = new Date().toISOString();
  const id = "FREQ-" + randomToken().slice(0, 12).toUpperCase();
  const snapshot = JSON.stringify(items);
  const insert = statement(
    "INSERT OR IGNORE INTO orders (id,checkout_id,owner,address,items,subtotal,shipping,created) SELECT ?,?,?,?,?,?,?,? WHERE (" +
    "SELECT COUNT(*) FROM products p JOIN json_each(?) line ON p.id = json_extract(line.value, '$.id') " +
    "WHERE p.stock >= json_extract(line.value, '$.quantity') AND p.price = json_extract(line.value, '$.price')) = ?",
    id, checkoutId, owner, JSON.stringify(destination), snapshot, subtotal, shipping, created, snapshot, items.length,
  );
  const inventory = items.map((item) => statement(
    "UPDATE products SET stock = stock - ? WHERE id = ? AND EXISTS (SELECT 1 FROM orders WHERE id = ?)", item.quantity, item.id, id,
  ));
  await db().batch([insert, ...inventory]);
  const order = await existingOrder();
  if (!order) return fail(409, "Inventory changed. Update your bag and try again.");
  return reply({ order: hydrateOrder(order) }, 201, headers);
}

function productInput(data: Row) {
  const category = field(data, "category", 22);
  const asset = field(data, "asset", 10);
  const price = Number(data.price);
  const stock = Number(data.stock);
  if (!categories.includes(category) || !productAssets.includes(asset)) return fail(400, "Select a valid category and artwork.");
  if (!Number.isSafeInteger(price) || price < 1 || price > 1000000) return fail(400, "Enter a valid price in cents.");
  if (!Number.isSafeInteger(stock) || stock < 0 || stock > 100000 || !["number", "string"].includes(typeof data.stock) || String(data.stock).trim() === "") return fail(400, "Enter a valid stock count.");
  const specs = field(data, "specs", 240).split(",").map((value) => value.trim()).filter(Boolean);
  if (!specs.length) return fail(400, "Add at least one specification.");
  return [field(data, "name", 70), category, field(data, "type", 100), price, stock, asset, field(data, "color", 28),
    field(data, "badge", 18, false), field(data, "description", 500), JSON.stringify(specs)];
}
async function updateOrder(request: Request, id: string) {
  const { status } = await requestData(request);
  const current = await statement("SELECT status,items FROM orders WHERE id = ?", id).first<{ status: string; items: string }>();
  if (!current) return fail(404, "Order not found.");
  if (!orderStatuses.includes(String(status))) return fail(400, "Select a valid status.");
  if (status === current.status) return reply({ ok: true });
  const allowed = ({ Placed: ["Confirmed", "Cancelled"], Confirmed: ["Shipped", "Cancelled"], Shipped: ["Delivered"] } as Record<string, string[]>)[current.status];
  if (!allowed?.includes(String(status))) return fail(409, "This status change is unavailable.");
  const restock: D1PreparedStatement[] = status === "Cancelled" ? (JSON.parse(current.items) as Snapshot[]).map((item) => statement(
    "UPDATE products SET stock = stock + ? WHERE id = ? AND EXISTS (SELECT 1 FROM orders WHERE id = ? AND status = ?)",
    item.quantity, item.id, id, current.status,
  )) : [];
  const changes = await db().batch([...restock, statement("UPDATE orders SET status = ? WHERE id = ? AND status = ?", status, id, current.status)]);
  if (!changes.at(-1)?.meta.changes) return fail(409, "This order was updated. Reload before trying again.");
  return reply({ ok: true });
}
async function admin(request: Request, area: string, id: string) {
  if ((await session(request))?.role !== "admin") return fail(403, "Administrator access is required.");
  if (!area && request.method === "GET") {
    const list = await statement("SELECT id,status,subtotal,shipping,created FROM orders ORDER BY created DESC LIMIT 75").all();
    const summary = await statement("SELECT COUNT(*) as count, COALESCE(SUM(CASE WHEN status != 'Cancelled' THEN subtotal ELSE 0 END),0) as revenue FROM orders").first();
    return reply({ orders: list.results, summary });
  }
  if (area === "products" && !id && request.method === "POST") {
    const input = productInput(await requestData(request));
    await statement("INSERT INTO products (" + productColumns + ") VALUES (?,?,?,?,?,?,?,?,?,?,?)", crypto.randomUUID(), ...input).run();
    return reply({ ok: true }, 201);
  }
  if (area === "products" && id && request.method === "PUT") {
    const input = productInput(await requestData(request));
    const result = await statement("UPDATE products SET name=?,category=?,type=?,price=?,stock=?,asset=?,color=?,badge=?,description=?,specs=? WHERE id=?", ...input, id).run();
    if (!result.meta.changes) return fail(404, "Product not found.");
    return reply({ ok: true });
  }
  if (area === "products" && id && request.method === "DELETE") {
    const result = await statement("DELETE FROM products WHERE id = ?", id).run();
    if (!result.meta.changes) return fail(404, "Product not found.");
    return reply({ ok: true });
  }
  if (area === "orders" && id && request.method === "PATCH") return updateOrder(request, id);
  return fail(404, "Page not found.");
}

async function handle(request: Request) {
  const url = new URL(request.url);
  const [, , resource, subroute = "", id = ""] = url.pathname.split("/");
  const method = request.method as HttpMethod;
  const headers = new Headers();
  try {
    const origin = request.headers.get("origin");
    if (method !== "GET" && (request.headers.get("sec-fetch-site") === "cross-site" || (origin && origin !== url.origin))) return fail(403, "Request origin is not allowed.");
    if (resource === "products" && method === "GET") {
      await seed();
      const { results } = await statement("SELECT * FROM products ORDER BY rowid").all<{ specs: string }>();
      return reply({ products: results.map(hydrateProduct) });
    }
    if (resource === "auth") return await auth(subroute, request, headers);
    if (resource === "admin") { await seed(); return await admin(request, subroute, id); }
    if (resource === "address" && method === "PUT") {
      const user = await session(request);
      if (!user) return fail(401, "Sign in to save your address.");
      user.address = JSON.stringify(address(await requestData(request)));
      await statement("UPDATE users SET address = ? WHERE id = ?", user.address, user.id).run();
      return reply({ user: publicUser(user) });
    }
    if (resource === "orders") {
      const user = await session(request);
      if (method === "POST" && !subroute) {
        if (!user) return fail(401, "Sign in to place your order.");
        await seed();
        return await placeOrder("user:" + user.id, request, headers);
      }
      const localOwner = await guest(request, headers);
      const owner = user ? "user:" + user.id : localOwner;
      if (method === "GET" && subroute) {
        const row = await statement("SELECT * FROM orders WHERE id = ? AND (owner = ? OR owner = ?)", subroute, owner, localOwner).first<Row>();
        if (!row) return fail(404, "Order not found.");
        return reply({ order: hydrateOrder(row) }, 200, headers);
      }
      if (method === "GET") {
        const { results } = await statement("SELECT id,status,subtotal,shipping,created FROM orders WHERE owner = ? OR owner = ? ORDER BY created DESC LIMIT 75", owner, localOwner).all();
        return reply({ orders: results }, 200, headers);
      }
    }
    return fail(404, "Page not found.");
  } catch (error) {
    if (error instanceof HttpError) return reply({ error: error.message }, error.status, headers);
    console.error("Store API error:", error instanceof Error ? error.message : String(error));
    return reply({ error: "The store couldn't complete this request. Try again shortly." }, 500, headers);
  }
}
export { handle as GET, handle as POST, handle as PUT, handle as PATCH, handle as DELETE };
