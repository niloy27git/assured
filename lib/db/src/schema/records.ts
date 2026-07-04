import { pgTable, text, serial, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const recordItemsTable = pgTable("record_items", {
  id: serial("id").primaryKey(),
  category: text("category").notNull(), // enrolment | wwcc | staff | medical | attendance
  subject: text("subject").notNull(),
  description: text("description"),
  status: text("status").notNull().default("complete"), // complete | missing | expiring | expired
  expiryDate: text("expiry_date"), // YYYY-MM-DD string
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertRecordItemSchema = createInsertSchema(recordItemsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertRecordItem = z.infer<typeof insertRecordItemSchema>;
export type RecordItem = typeof recordItemsTable.$inferSelect;
