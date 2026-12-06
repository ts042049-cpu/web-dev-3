import { sqliteTable, text, integer, index } from "drizzle-orm/sqlite-core";

export const storeConfig = sqliteTable("store_config", {
  key: text().primaryKey(),
});

export const products = sqliteTable("products", {
  id: text().primaryKey(),
  name: text().notNull(),
  category: text().notNull(),
  type: text().notNull(),
  price: integer().notNull(),
  stock: integer().notNull(),
  asset: text().notNull(),
  color: text().notNull(),
  badge: text().notNull(),
  description: text().notNull(),
  specs: text().notNull(),
});

export const users = sqliteTable("users", {
  id: text().primaryKey(),
  email: text().notNull().unique(),
  name: text().notNull(),
  password: text().notNull(),
  role: text().notNull().default("customer"),
  address: text(),
});

export const sessions = sqliteTable("sessions", {
  token: text().primaryKey(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expires: integer().notNull(),
}, (table) => [index("sessions_user").on(table.userId)]);

export const orders = sqliteTable("orders", {
  id: text().primaryKey(),
  checkoutId: text("checkout_id").notNull().unique(),
  owner: text().notNull(),
  address: text().notNull(),
  items: text().notNull(),
  subtotal: integer().notNull(),
  shipping: integer().notNull(),
  status: text().notNull().default("Placed"),
  created: text().notNull(),
}, (table) => [index("orders_owner_created").on(table.owner, table.created)]);
