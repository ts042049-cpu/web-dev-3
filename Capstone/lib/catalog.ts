export type Product = {
  id: string;
  name: string;
  category: string;
  type: string;
  price: number;
  stock: number;
  asset: string;
  color: string;
  badge: string;
  description: string;
  specs: string[];
};

export const catalog: Product[] = [
  {
    id: "wave-one", name: "Wave One", category: "Headphones", type: "Wireless over-ear headphones",
    price: 24900, stock: 24, asset: "wave", color: "Graphite", badge: "FLAGSHIP",
    description: "Settle into your favorite records with deep, balanced sound and a padded over-ear fit. Switch on noise cancellation to soften the world around you.",
    specs: ["40 mm drivers", "Active noise cancellation", "Up to 60 hours of playback"],
  },
  {
    id: "pulse-buds", name: "Pulse Buds", category: "Earbuds", type: "True wireless earbuds",
    price: 12900, stock: 36, asset: "pulse", color: "Obsidian", badge: "",
    description: "Pocket-sized earbuds tuned for clear vocals and a full low end. The compact charging case keeps them ready between commutes and workouts.",
    specs: ["Adaptive transparency", "IPX4 splash resistance", "Up to 28 hours with case"],
  },
  {
    id: "orbit-mini", name: "Orbit Mini", category: "Speakers", type: "Portable Bluetooth speaker",
    price: 8900, stock: 32, asset: "orbit", color: "Carbon", badge: "",
    description: "A compact, fabric-wrapped speaker with room-filling sound. Slip it into a bag or pair two for a wider stereo setup.",
    specs: ["Stereo pairing", "IP67 water and dust resistance", "Up to 16 hours of playback"],
  },
];

export const productAssets = ["wave", "pulse", "orbit"];
export const categories = ["Headphones", "Earbuds", "Speakers"];
export const orderStatuses = ["Placed", "Confirmed", "Shipped", "Delivered", "Cancelled"];
export const shippingCost = (subtotal: number) => subtotal === 0 || subtotal >= 15000 ? 0 : 800;
export const money = (cents: number) => new Intl.NumberFormat("en-US", {
  style: "currency", currency: "USD", maximumFractionDigits: cents % 100 ? 2 : 0,
}).format(cents / 100);
