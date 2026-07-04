import { pgTable, text, serial, timestamp, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const ratioSnapshotsTable = pgTable("ratio_snapshots", {
  id: serial("id").primaryKey(),
  roomId: text("room_id").notNull(),
  roomName: text("room_name").notNull(),
  ageGroup: text("age_group"),
  childrenPresent: integer("children_present").notNull(),
  educatorsPresent: integer("educators_present").notNull(),
  requiredRatio: text("required_ratio").notNull(),
  actualRatio: text("actual_ratio").notNull(),
  compliant: boolean("compliant").notNull(),
  breach: text("breach"),
  timestamp: timestamp("timestamp", { withTimezone: true }).notNull().defaultNow(),
});

export const educatorQualificationsTable = pgTable("educator_qualifications", {
  id: serial("id").primaryKey(),
  educatorName: text("educator_name").notNull(),
  roomId: text("room_id").notNull(),
  roomName: text("room_name").notNull(),
  qualification: text("qualification").notNull(),
  firstAidExpiry: text("first_aid_expiry"), // date string YYYY-MM-DD
  wwccExpiry: text("wwcc_expiry"), // date string YYYY-MM-DD
  wwccStatus: text("wwcc_status").notNull().default("valid"), // valid | expiring | expired | missing
  anaphylaxisExpiry: text("anaphylaxis_expiry"),
  asthmaExpiry: text("asthma_expiry"),
  qualified: boolean("qualified").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertRatioSnapshotSchema = createInsertSchema(ratioSnapshotsTable).omit({ id: true });
export type InsertRatioSnapshot = z.infer<typeof insertRatioSnapshotSchema>;
export type RatioSnapshot = typeof ratioSnapshotsTable.$inferSelect;

export const insertEducatorQualSchema = createInsertSchema(educatorQualificationsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertEducatorQual = z.infer<typeof insertEducatorQualSchema>;
export type EducatorQual = typeof educatorQualificationsTable.$inferSelect;
