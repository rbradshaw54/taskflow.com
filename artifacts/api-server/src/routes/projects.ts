import { and, asc, eq, sql } from "drizzle-orm";
import { Router, type IRouter, type Response } from "express";
import {
  CreateProjectBody,
  DeleteProjectBody,
  ListProjectsResponse,
  RenameProjectBody,
} from "@workspace/api-zod";
import { db, projectsTable, tasksTable } from "@workspace/db";
import { requireUser, type AppUser } from "../middlewares/auth";

const router: IRouter = Router();
const me = (res: Response) => (res.locals.user as AppUser).id;
const saved = (userId: string, name: string) =>
  and(eq(projectsTable.userId, userId), eq(projectsTable.name, name));
const usedBy = (userId: string, name: string) =>
  and(eq(tasksTable.userId, userId), sql`trim(${tasksTable.project}) = ${name}`);
const invalid = (res: Response) => res.status(400).json({ error: "Please enter a name." });

router.get("/projects", requireUser, async (_req, res): Promise<void> => {
  const rows = await db
    .select()
    .from(projectsTable)
    .where(eq(projectsTable.userId, me(res)))
    .orderBy(asc(projectsTable.name));
  res.json(ListProjectsResponse.parse(rows));
});

router.post("/projects", requireUser, async (req, res): Promise<void> => {
  const body = CreateProjectBody.safeParse(req.body);
  const name = body.data?.name.trim();
  if (!body.success || !name) {
    invalid(res);
    return;
  }
  await db
    .insert(projectsTable)
    .values({ userId: me(res), name, kind: body.data.kind })
    .onConflictDoUpdate({
      target: [projectsTable.userId, projectsTable.name],
      set: { kind: body.data.kind },
    });
  res.sendStatus(204);
});

router.post("/projects/rename", requireUser, async (req, res): Promise<void> => {
  const body = RenameProjectBody.safeParse(req.body);
  const from = body.data?.from.trim();
  const to = body.data?.to.trim();
  if (!from || !to) {
    invalid(res);
    return;
  }
  const userId = me(res);
  if (from !== to) {
    await db.transaction(async (tx) => {
      await tx.update(tasksTable).set({ project: to, updatedAt: new Date() }).where(usedBy(userId, from));
      const [old] = await tx.delete(projectsTable).where(saved(userId, from)).returning();
      // If the new name already exists, the two are merged.
      if (old) await tx.insert(projectsTable).values({ ...old, name: to }).onConflictDoNothing();
    });
  }
  res.sendStatus(204);
});

// Removes the name only. Tasks that used it are kept.
router.post("/projects/delete", requireUser, async (req, res): Promise<void> => {
  const body = DeleteProjectBody.safeParse(req.body);
  const name = body.data?.name.trim();
  if (!name) {
    invalid(res);
    return;
  }
  const userId = me(res);
  await db.transaction(async (tx) => {
    await tx.update(tasksTable).set({ project: "", updatedAt: new Date() }).where(usedBy(userId, name));
    await tx.delete(projectsTable).where(saved(userId, name));
  });
  res.sendStatus(204);
});

export default router;
