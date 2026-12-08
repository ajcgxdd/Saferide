import {
  pgTable,
  pgEnum,
  uuid,
  text,
  doublePrecision,
  timestamp,
  index,
} from "drizzle-orm/pg-core";

/* ---------------------------------- Enums --------------------------------- */

export const sosStatusEnum = pgEnum("sos_status", [
  "pending",
  "accepted",
  "declined",
  "resolved",
  "cancelled",
]);

export const rideStatusEnum = pgEnum("ride_status", ["active", "completed"]);

/* --------------------------------- Tables --------------------------------- */

export const commuters = pgTable("commuters", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  phone: text("phone").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const guardians = pgTable("guardians", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  unit: text("unit").notNull().default(""),
  email: text("email").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const trustedContacts = pgTable(
  "trusted_contacts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    commuterId: uuid("commuter_id")
      .notNull()
      .references(() => commuters.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    relation: text("relation").notNull(),
    phone: text("phone").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [index("trusted_contacts_commuter_idx").on(t.commuterId)],
);

export const rides = pgTable(
  "rides",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    commuterId: uuid("commuter_id")
      .notNull()
      .references(() => commuters.id, { onDelete: "cascade" }),
    startLocation: text("start_location").notNull(),
    endLocation: text("end_location").notNull(),
    vehicleType: text("vehicle_type").notNull().default("Cab"),
    vehicleNumber: text("vehicle_number").notNull().default(""),
    status: rideStatusEnum("status").notNull().default("active"),
    startLat: doublePrecision("start_lat"),
    startLng: doublePrecision("start_lng"),
    endLat: doublePrecision("end_lat"),
    endLng: doublePrecision("end_lng"),
    startedAt: timestamp("started_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    endedAt: timestamp("ended_at", { withTimezone: true }),
  },
  (t) => [index("rides_commuter_idx").on(t.commuterId)],
);

export const sosRequests = pgTable(
  "sos_requests",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    commuterId: uuid("commuter_id")
      .notNull()
      .references(() => commuters.id, { onDelete: "cascade" }),
    guardianId: uuid("guardian_id").references(() => guardians.id, {
      onDelete: "set null",
    }),
    lat: doublePrecision("lat").notNull(),
    lng: doublePrecision("lng").notNull(),
    area: text("area").notNull().default(""),
    status: sosStatusEnum("status").notNull().default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [index("sos_status_idx").on(t.status)],
);

export const incidentReports = pgTable(
  "incident_reports",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    commuterId: uuid("commuter_id").references(() => commuters.id, {
      onDelete: "set null",
    }),
    rideId: uuid("ride_id").references(() => rides.id, {
      onDelete: "set null",
    }),
    category: text("category").notNull(),
    description: text("description").notNull().default(""),
    area: text("area").notNull().default(""),
    lat: doublePrecision("lat").notNull(),
    lng: doublePrecision("lng").notNull(),
    occurredAt: timestamp("occurred_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [index("incident_occurred_idx").on(t.occurredAt)],
);

/* ---------------------------------- Types --------------------------------- */

export type Commuter = typeof commuters.$inferSelect;
export type Guardian = typeof guardians.$inferSelect;
export type TrustedContact = typeof trustedContacts.$inferSelect;
export type Ride = typeof rides.$inferSelect;
export type SosRequest = typeof sosRequests.$inferSelect;
export type IncidentReport = typeof incidentReports.$inferSelect;
