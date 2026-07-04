import { pgTable, text, serial, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const qipItemsTable = pgTable("qip_items", {
  id: serial("id").primaryKey(),
  qualityArea: text("quality_area").notNull(),
  element: text("element").notNull(),
  goal: text("goal").notNull(),
  strategies: text("strategies"),
  progress: text("progress").notNull().default("not_started"), // not_started | in_progress | achieved
  evidenceNotes: text("evidence_notes"),
  targetDate: text("target_date"), // YYYY-MM-DD string
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertQipItemSchema = createInsertSchema(qipItemsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertQipItem = z.infer<typeof insertQipItemSchema>;
export type QipItem = typeof qipItemsTable.$inferSelect;
