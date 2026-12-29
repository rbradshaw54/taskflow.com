import { and, desc, eq } from "drizzle-orm";
import { Router, type IRouter, type Response } from "express";
import {
  CreateTaskBody,
  CreateTaskResponse,
  DeleteTaskParams,
  GetMeResponse,
  ImportTasksBody,
  ImportTasksResponse,
  ListTasksResponse,
  UpdateTaskBody,
  UpdateTaskParams,
  UpdateTaskResponse,
} from "@workspace/api-zod";
import { db, tasksTable } from "@workspace/db";
import { createdAtFromId, newId, normalizeImport } from "../lib/tasks";
import { requireUser, type AppUser } from "../middlewares/auth";

const router: IRouter = Router();
const me = (res: Response) => res.locals.user as AppUser;
const owned = (userId: string, id: string) => and(eq(tasksTable.userId, userId), eq(tasksTable.id, id));

router.get("/me", requireUser, (_req, res): void => {
  res.json(GetMeResponse.parse(me(res)));
});

router.get("/tasks", requireUser, async (_req, res): Promise<void> => {
  const rows = await db
    .select()
    .from(tasksTable)
    .where(eq(tasksTable.userId, me(res).id))
    .orderBy(desc(tasksTable.createdAt));
  res.json(ListTasksResponse.parse(rows));
});

router.post("/tasks", requireUser, async (req, res): Promise<void> => {
  const body = CreateTaskBody.safeParse(req.body);
  if (!body.success || !body.data.title.trim()) {
    res.status(400).json({ error: "Please check the task details and try again." });
    return;
  }
  const id = body.data.id && /^[A-Za-z0-9_-]{1,100}$/.test(body.data.id) ? body.data.id : newId();
  const [task] = await db
    .insert(tasksTable)
    .values({
      ...body.data,
      title: body.data.title.trim(),
      id,
      userId: me(res).id,
      createdAt: createdAtFromId(id, new Date()),
    })
    .onConflictDoNothing()
    .returning();
  if (!task) {
    res.status(409).json({ error: "That task already exists." });
    return;
  }
  res.status(201).json(CreateTaskResponse.parse(task));
});

router.post("/tasks/import", requireUser, async (req, res): Promise<void> => {
  const body = ImportTasksBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: "That file is not a TaskFlow backup, or it has more than 5,000 tasks." });
    return;
  }
  const userId = me(res).id;
  const rows = normalizeImport(userId, body.data.tasks);
  if (rows.length === 0 && (body.data.tasks.length > 0 || body.data.mode === "merge")) {
    res.status(400).json({ error: "No valid tasks found in the backup file." });
    return;
  }
  const imported = await db.transaction(async (tx) => {
    if (body.data.mode === "replace") {
      await tx.delete(tasksTable).where(eq(tasksTable.userId, userId));
    }
    let count = 0;
    for (let i = 0; i < rows.length; i += 500) {
      const inserted = await tx
        .insert(tasksTable)
        .values(rows.slice(i, i + 500))
        .onConflictDoNothing()
        .returning({ id: tasksTable.id });
      count += inserted.length;
    }
    return count;
  });
  res.json(ImportTasksResponse.parse({ imported, skipped: body.data.tasks.length - imported }));
});

router.delete("/tasks", requireUser, async (_req, res): Promise<void> => {
  await db.delete(tasksTable).where(eq(tasksTable.userId, me(res).id));
  res.sendStatus(204);
});

router.put("/tasks/:id", requireUser, async (req, res): Promise<void> => {
  const params = UpdateTaskParams.safeParse(req.params);
  const body = UpdateTaskBody.safeParse(req.body);
  if (!params.success || !body.success || !body.data.title.trim()) {
    res.status(400).json({ error: "Please check the task details and try again." });
    return;
  }
  const { id: _ignored, ...fields } = body.data;
  const [task] = await db
    .update(tasksTable)
    .set({ ...fields, title: fields.title.trim(), updatedAt: new Date() })
    .where(owned(me(res).id, params.data.id))
    .returning();
  if (!task) {
    res.status(404).json({ error: "That task no longer exists." });
    return;
  }
  res.json(UpdateTaskResponse.parse(task));
});

router.delete("/tasks/:id", requireUser, async (req, res): Promise<void> => {
  const params = DeleteTaskParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid task." });
    return;
  }
  await db.delete(tasksTable).where(owned(me(res).id, params.data.id));
  res.sendStatus(204);
});

export default router;
