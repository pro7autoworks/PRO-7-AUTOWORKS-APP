import { pgTable, serial, text, integer, timestamp, jsonb, doublePrecision } from "drizzle-orm/pg-core";

// Staff table for PIN-based access suitable for mechanics with gloves
export const staff = pgTable("staff", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  name: text("name").notNull(),
  pin: text("pin").notNull(), // 4-digit PIN
  role: text("role").notNull(), // 'ADMIN' or 'MECHANIC'
  theme: text("theme").default("light").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Permanent Vehicle and Customer entries indexed by vehicle Plate Number
export const vehicles = pgTable("vehicles", {
  plateNumber: text("plate_number").primaryKey(),
  customerName: text("customer_name").notNull(),
  phoneNumber: text("phone_number").notNull(),
  vehicleModel: text("vehicle_model").notNull(),
  engineCapacity: text("engine_capacity").notNull(), // e.g. "2000 CC" or "2.0L"
  transmissionType: text("transmission_type").notNull(), // "Auto" or "Manual"
  vehicleYear: text("vehicle_year").notNull(),
  vinNumber: text("vin_number").notNull(),
  mileage: text("mileage").default("").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Dynamic Workshop Jobsheet records
export const jobsheets = pgTable("jobsheets", {
  id: serial("id").primaryKey(),
  plateNumber: text("plate_number")
    .references(() => vehicles.plateNumber, { onDelete: "cascade" })
    .notNull(),
  status: text("status").notNull(), // "Pending", "In Progress", "Waiting Parts", "Completed", "Delivered"
  paymentStatus: text("payment_status").notNull(), // "UNPAID", "PARTIAL PAID", "PAID"
  date: text("date").notNull(), // YYYY-MM-DD
  mechanicName: text("mechanic_name").notNull(),
  customerName: text("customer_name").notNull(),
  phoneNumber: text("phone_number").notNull(),
  vehicleModel: text("vehicle_model").notNull(),
  engineCapacity: text("engine_capacity").notNull(),
  transmission: text("transmission").notNull(),
  vehicleYear: text("vehicle_year").notNull(),
  vinNumber: text("vin_number").notNull(),
  mileage: integer("mileage").notNull(),
  vehicleCondition: text("vehicle_condition"),
  dentPhotoUrl: text("dent_photo_url"), // Stored as local media, Base64, or uploaded string
  checkEngineLight: text("check_engine_light").notNull(), // "YES" or "NO"
  clusterIndicators: jsonb("cluster_indicators").$type<string[]>().default([]),
  scannerPhotoUrl: text("scanner_photo_url"), // Stored as Base64 or uploaded string representing scanner diagnostics photo
  dueDate: text("due_date"), // YYYY-MM-DD or readable string
  dueTime: text("due_time"), // Expect pickup/recover time request (e.g. HH:MM)
  
  // JSONB sections to stay dynamic and cleanly nested for rich detail
  complaints: jsonb("complaints").$type<string[]>().default([]), // Up to 10 complaints
  diagnoseResults: jsonb("diagnose_results").$type<string[]>().default([]), // Up to 10 diagnose results
  partsLabour: jsonb("parts_labour").$type<{
    description: string;
    quantity: number;
    unitPrice: number;
    total: number;
  }[]>().default([]), // Up to 20 rows of { description, quantity, unitPrice, total }
  recommendedServices: jsonb("recommended_services").$type<string[]>().default([]), // Up to 5 recommendations
  whatsappReminder: jsonb("whatsapp_reminder").$type<{
    enabled: boolean;
    serviceType: string;
    dueDate: string;
    messageTemplate: string;
    sent: boolean;
    sentAt?: string;
  }>().default({
    enabled: false,
    serviceType: "Engine Oil Change",
    dueDate: "",
    messageTemplate: "",
    sent: false
  }),

  totalAmount: doublePrecision("total_amount").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

// Registered FCM Push Tokens for Mechanics, Admins and Customers
export const pushTokens = pgTable("push_tokens", {
  id: serial("id").primaryKey(),
  token: text("token").notNull().unique(),
  role: text("role").notNull(), // 'ADMIN', 'MECHANIC', 'CUSTOMER'
  username: text("username"), // links to staff.username if staff
  plateNumber: text("plate_number"), // links to vehicles.plateNumber if customer
  createdAt: timestamp("created_at").defaultNow(),
});

