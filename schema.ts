import { boolean, doublePrecision, integer, jsonb, pgTable, text, timestamp, varchar } from "drizzle-orm/pg-core";

export const rooms = pgTable("rooms", {
  code: varchar("code", { length: 8 }).primaryKey(),
  hostId: text("host_id").notNull(),
  status: text("status").notNull().default("lobby"), // lobby | playing
  isPublic: boolean("is_public").notNull().default(true),
  settings: jsonb("settings").notNull().default({}),
  snapshot: jsonb("snapshot"),
  privates: jsonb("privates"),
  events: jsonb("events").notNull().default([]),
  snapshotAt: timestamp("snapshot_at", { withTimezone: true }),
  gameNo: integer("game_no").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const roomPlayers = pgTable("room_players", {
  id: text("id").primaryKey(),
  roomCode: varchar("room_code", { length: 8 }).notNull(),
  name: text("name").notNull(),
  color: integer("color").notNull().default(0),
  x: doublePrecision("x").notNull().default(0),
  y: doublePrecision("y").notNull().default(0),
  joinedAt: timestamp("joined_at", { withTimezone: true }).notNull().defaultNow(),
  lastSeen: timestamp("last_seen", { withTimezone: true }).notNull().defaultNow(),
});
