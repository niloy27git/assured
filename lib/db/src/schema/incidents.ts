import { pgTable, text, serial, timestamp, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const incidentsTable = pgTable("incidents", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  category: text("category").notNull(), // serious_injury | death | missing_child | emergency | illness | natural_disaster | other
  reg176Category: text("reg176_category"),
  requiresNotification: boolean("requires_notification").notNull().default(false),
  notificationWindowHours: integer("notification_window_hours"),
  notificationDeadline: timestamp("notification_deadline", { withTimezone: true }),
  status: text("status").notNull().default("open"), // open | notified | closed | overdue
  notifiedAt: timestamp("notified_at", { withTimezone: true }),
  notifiedBy: text("notified_by"),
  occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertIncidentSchema = createInsertSchema(incidentsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertIncident = z.infer<typeof insertIncidentSchema>;
export type Incident = typeof incidentsTable.$inferSelect;
