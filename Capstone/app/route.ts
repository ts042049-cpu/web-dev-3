import storefront from "./store.html?raw";

export function GET() {
  return new Response(storefront, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}
