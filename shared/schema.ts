import { pgTable, text, integer, timestamp, json, uuid } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: text("email").notNull().unique(),
  name: text("name").notNull(),
  avatarUrl: text("avatar_url"),
  companyName: text("company_name"),
  senderPhone: text("sender_phone"),
  senderAddressLine1: text("sender_address_line1"),
  senderAddressLine2: text("sender_address_line2"),
  senderCity: text("sender_city"),
  senderState: text("sender_state"),
  senderPincode: text("sender_pincode"),
  senderCountry: text("sender_country").default("India"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const batches = pgTable("batches", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull(),
  courierType: text("courier_type").notNull(),
  totalRecords: integer("total_records").default(0),
  validRecords: integer("valid_records").default(0),
  duplicateCount: integer("duplicate_count").default(0),
  errorCount: integer("error_count").default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

export const addresses = pgTable("addresses", {
  id: uuid("id").primaryKey().defaultRandom(),
  batchId: uuid("batch_id").notNull(),
  name: text("name").notNull(),
  phone: text("phone"),
  addressLine: text("address_line").notNull(),
  city: text("city"),
  state: text("state"),
  pincode: text("pincode"),
  score: integer("score").default(100),
  duplicateType: text("duplicate_type").default('none'), // exact | probable | none
  validationStatus: text("validation_status").default('valid'), // valid | warning | high_risk
  suggestions: json("suggestions").$type<string[]>(), 
  createdAt: timestamp("created_at").defaultNow(),
});

export const exportsTable = pgTable("exports", {
  id: uuid("id").primaryKey().defaultRandom(),
  batchId: uuid("batch_id").notNull(),
  fileType: text("file_type").notNull(), // excel | pdf
  version: integer("version").default(1),
  createdAt: timestamp("created_at").defaultNow(),
});

// Base schemas
export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true });
export const insertBatchSchema = createInsertSchema(batches).omit({ id: true, createdAt: true });
export const insertAddressSchema = createInsertSchema(addresses).omit({ id: true, createdAt: true });
export const insertExportSchema = createInsertSchema(exportsTable).omit({ id: true, createdAt: true });

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

export type Batch = typeof batches.$inferSelect;
export type InsertBatch = z.infer<typeof insertBatchSchema>;

export type Address = typeof addresses.$inferSelect;
export type InsertAddress = z.infer<typeof insertAddressSchema>;

export type Export = typeof exportsTable.$inferSelect;
export type InsertExport = z.infer<typeof insertExportSchema>;
