import { count, eq, ne, sql } from "drizzle-orm";
import { Router, type IRouter } from "express";
import {
  GetAdminOverviewResponse,
  ListAdminUsersResponse,
  UpdateAdminUserBody,
  UpdateAdminUserParams,
  UpdateAdminUserResponse,
} from "@workspace/api-zod";
import { db, tasksTable, usersTable } from "@workspace/db";
import { requireAdmin, requireUser, ROLE_LOCK, type AppUser } from "../middlewares/auth";

const router: IRouter = Router();
router.use("/admin", requireUser, requireAdmin);

// Admin views expose counts only, never task contents.
async function listUsers() {
  return db
    .select({
      id: usersTable.id,
      email: usersTable.email,
      name: usersTable.name,
      role: usersTable.role,
      disabled: usersTable.disabled,
      createdAt: usersTable.createdAt,
      lastSeenAt: usersTable.lastSeenAt,
      taskCount: count(tasksTable.id),
    })
    .from(usersTable)
    .leftJoin(tasksTable, eq(tasksTable.userId, usersTable.id))
    .groupBy(usersTable.id)
    .orderBy(usersTable.createdAt);
}

router.get("/admin/overview", async (_req, res): Promise<void> => {
  const users = await listUsers();
  const [open] = await db.select({ n: count() }).from(tasksTable).where(ne(tasksTable.status, "Done"));
  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  res.json(
    GetAdminOverviewResponse.parse({
      totalUsers: users.length,
      activeUsersLast7Days: users.filter((u) => u.lastSeenAt.getTime() >= weekAgo).length,
      disabledUsers: users.filter((u) => u.disabled).length,
      totalTasks: users.reduce((sum, u) => sum + u.taskCount, 0),
      openTasks: open?.n ?? 0,
    }),
  );
});

router.get("/admin/users", async (_req, res): Promise<void> => {
  res.json(ListAdminUsersResponse.parse(await listUsers()));
});

router.patch("/admin/users/:id", async (req, res): Promise<void> => {
  const params = UpdateAdminUserParams.safeParse(req.params);
  const body = UpdateAdminUserBody.safeParse(req.body);
  if (!params.success || !body.success || Object.keys(body.data).length === 0) {
    res.status(400).json({ error: "Nothing to change." });
    return;
  }
  const actorId = (res.locals.user as AppUser).id;
  if (params.data.id === actorId) {
    res.status(400).json({ error: "You cannot change your own admin access." });
    return;
  }
  const found = await db.transaction(async (tx) => {
    await tx.execute(ROLE_LOCK);
    const [actor] = await tx
      .select()
      .from(usersTable)
      .where(sql`${usersTable.id} = ${actorId} AND ${usersTable.role} = 'admin' AND NOT ${usersTable.disabled}`);
    if (!actor) return false;
    const updated = await tx
      .update(usersTable)
      .set(body.data)
      .where(eq(usersTable.id, params.data.id))
      .returning();
    return updated.length > 0;
  });
  const user = found ? (await listUsers()).find((u) => u.id === params.data.id) : undefined;
  if (!user) {
    res.status(404).json({ error: "That person could not be updated." });
    return;
  }
  res.json(UpdateAdminUserResponse.parse(user));
});

export default router;
