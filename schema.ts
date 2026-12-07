import { jsonb, pgTable, primaryKey, text, timestamp } from "drizzle-orm/pg-core";

/**
 * Generic collection document table.
 *
 * In demo mode PostgreSQL mirrors the Firestore collection/document model.
 * In Firebase mode the same records are stored as Firestore documents.
 * The composite key prevents duplicate IDs within a collection.
 */
export const records = pgTable(
  "records",
  {
    collection: text("collection").notNull(),
    id: text("id").notNull(),
    data: jsonb("data").$type<Record<string, unknown>>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [primaryKey({ columns: [table.collection, table.id] })],
);
