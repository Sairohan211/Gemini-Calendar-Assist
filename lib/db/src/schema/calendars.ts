import { pgTable, serial, text, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const calendarsTable = pgTable("calendars", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  color: text("color").notNull().default("#4285F4"),
  description: text("description"),
  isDefault: boolean("is_default").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertCalendarSchema = createInsertSchema(calendarsTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type Calendar = typeof calendarsTable.$inferSelect;
export type InsertCalendar = z.infer<typeof insertCalendarSchema>;
