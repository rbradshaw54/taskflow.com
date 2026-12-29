import { randomUUID } from "node:crypto";
import type { tasksTable } from "@workspace/db";

type NewTask = typeof tasksTable.$inferInsert;

const CATEGORIES = ["00_Inbox", "10_Projects", "20_Areas", "30_Resources", "40_Archives"] as const;
const PRIORITIES = ["High", "Medium", "Low"] as const;

const text = (v: unknown) => (typeof v === "string" ? v : "");
const validId = (v: unknown) => {
  const s = typeof v === "number" ? String(v) : text(v);
  return /^[A-Za-z0-9_-]{1,100}$/.test(s) ? s : null;
};

/** Older ids are millisecond timestamps; keep that creation order. */
export function createdAtFromId(id: string, fallback: Date): Date {
  const ms = Number(/^\d{13}/.exec(id)?.[0]);
  return ms > 0 && ms <= Date.now() ? new Date(ms) : fallback;
}

export function newId(): string {
  return `${Date.now()}-${randomUUID().slice(0, 8)}`;
}

/** Same clean-up rules as the original TaskFlow backup import. */
export function normalizeImport(userId: string, items: Record<string, unknown>[]): NewTask[] {
  const now = Date.now();
  const seen = new Set<string>();
  const rows: NewTask[] = [];
  items.forEach((t, index) => {
    const title = text(t.title).trim().slice(0, 1000);
    if (!title) return;
    let id = validId(t.id) ?? newId();
    if (seen.has(id)) id = newId();
    seen.add(id);
    rows.push({
      userId,
      id,
      title,
      status: t.status === "Done" ? "Done" : "Doing",
      para_category: CATEGORIES.find((c) => c === t.para_category) ?? "00_Inbox",
      project: text(t.project),
      priority: PRIORITIES.find((p) => p === t.priority) ?? "Medium",
      dueDate: /^\d{4}-\d{2}-\d{2}$/.test(text(t.dueDate)) ? text(t.dueDate) : "",
      url: text(t.url),
      delegatedTo: text(t.delegatedTo),
      contactName: text(t.contactName),
      contactEmail: text(t.contactEmail),
      contactPhone: text(t.contactPhone),
      notes: text(t.notes),
      pinned: Boolean(t.pinned),
      onHold: Boolean(t.onHold),
      createdAt: createdAtFromId(id, new Date(now - index)),
    });
  });
  return rows;
}
