import { boolean, index, pgTable, primaryKey, text, timestamp } from "drizzle-orm/pg-core";

export const usersTable = pgTable("app_users", {
  id: text("id").primaryKey(),
  email: text("email").notNull().default(""),
  name: text("name").notNull().default(""),
  role: text("role", { enum: ["admin", "user"] }).notNull().default("user"),
  disabled: boolean("disabled").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  lastSeenAt: timestamp("last_seen_at", { withTimezone: true }).notNull().defaultNow(),
});

export const tasksTable = pgTable(
  "tasks",
  {
    userId: text("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
    // Ids are unique per person, so two people can import the same backup file.
    id: text("id").notNull(),
    title: text("title").notNull(),
    status: text("status", { enum: ["Doing", "Done"] }).notNull().default("Doing"),
    para_category: text("para_category", {
      enum: ["00_Inbox", "10_Projects", "20_Areas", "30_Resources", "40_Archives"],
    }).notNull().default("00_Inbox"),
    project: text("project").notNull().default(""),
    priority: text("priority", { enum: ["High", "Medium", "Low"] }).notNull().default("Medium"),
    dueDate: text("due_date").notNull().default(""),
    url: text("url").notNull().default(""),
    delegatedTo: text("delegated_to").notNull().default(""),
    contactName: text("contact_name").notNull().default(""),
    contactEmail: text("contact_email").notNull().default(""),
    contactPhone: text("contact_phone").notNull().default(""),
    notes: text("notes").notNull().default(""),
    pinned: boolean("pinned").notNull().default(false),
    onHold: boolean("on_hold").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.id] }), index("tasks_user_idx").on(t.userId)],
);

/** Project and area names a person saved, including ones no task uses yet. */
export const projectsTable = pgTable(
  "project_names",
  {
    userId: text("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    kind: text("kind", { enum: ["project", "area", "resource", "archive"] }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.name] })],
);
