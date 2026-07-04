import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const obligationsTable = pgTable("obligations", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  sourceType: text("source_type").notNull(), // nqs_element | national_regulation | policy
  sourceRef: text("source_ref").notNull(),
  status: text("status").notNull().default("unknown"), // compliant | at_risk | breached | unknown
  owningAgent: text("owning_agent").notNull(), // ratios | policy | incident | records | qip
  qualityArea: text("quality_area"),
  evidenceCount: integer("evidence_count").notNull().default(0),
  lastCheckedAt: timestamp("last_checked_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertObligationSchema = createInsertSchema(obligationsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertObligation = z.infer<typeof insertObligationSchema>;
export type Obligation = typeof obligationsTable.$inferSelect;
