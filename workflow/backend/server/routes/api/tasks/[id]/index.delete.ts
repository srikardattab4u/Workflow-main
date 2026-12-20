import { createError, defineEventHandler, getRouterParam } from "h3";
import { requireAuth, requireTeamRole } from "../../../../utils/auth";
import { queryOne } from "../../../../utils/db";
import { uuidSchema } from "../../../../utils/validation";
import { logActivity } from "../../../../utils/activity";
export default defineEventHandler(async (event) => {
  const user = await requireAuth(event);
  const taskId = uuidSchema.parse(getRouterParam(event, "id"));
  const existing = await queryOne<{ id: string; project_id: string; team_id: string; title: string }>(`SELECT t.id, t.project_id, p.team_id, t.title FROM tasks t JOIN projects p ON p.id = t.project_id WHERE t.id = $1`, [taskId]);
  if (!existing) throw createError({ statusCode: 404, statusMessage: "Task not found" });
  await requireTeamRole(user.id, existing.team_id);
  await queryOne(`DELETE FROM tasks WHERE id = $1`, [taskId]);
  await logActivity({ teamId: existing.team_id, projectId: existing.project_id, userId: user.id, action: `deleted task "${existing.title}"`, entityType: "task", entityId: taskId });
  return { deleted: true };
});