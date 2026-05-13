import { pgTable, text, serial, timestamp, integer, numeric, date, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const locationsTable = pgTable("locations", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  address: text("address"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertLocationSchema = createInsertSchema(locationsTable).omit({ id: true, createdAt: true });
export type InsertLocation = z.infer<typeof insertLocationSchema>;
export type Location = typeof locationsTable.$inferSelect;

export const bookingsTable = pgTable("bookings", {
  id: serial("id").primaryKey(),
  locationId: integer("location_id").notNull().references(() => locationsTable.id),
  customerName: text("customer_name").notNull(),
  customerEmail: text("customer_email").notNull(),
  customerPhone: text("customer_phone").notNull(),
  customerLocation: text("customer_location").notNull(),
  bookingDate: date("booking_date").notNull(),
  weddingDate: date("wedding_date"),
  bookingTime: text("booking_time").notNull(),
  duration: integer("duration").notNull().default(90),
  price: numeric("price", { precision: 10, scale: 2 }).notNull(),
  paymentMethod: text("payment_method").notNull().default("payfast"),
  paymentStatus: text("payment_status").notNull().default("pending"),
  paymentReference: text("payment_reference"),
  status: text("status").notNull().default("pending"),
  notes: text("notes"),
  numberOfGuests: integer("number_of_guests").notNull().default(1),
  standardDressSize: integer("standard_dress_size"),
  triedOnDressesBefore: text("tried_on_dresses_before").notNull().default("No"),
  howDidYouHear: text("how_did_you_hear").notNull(),
  budget: text("budget").notNull(),
  purchased: boolean("purchased").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertBookingSchema = createInsertSchema(bookingsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertBooking = z.infer<typeof insertBookingSchema>;
export type Booking = typeof bookingsTable.$inferSelect;
