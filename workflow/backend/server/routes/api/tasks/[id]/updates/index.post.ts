import { createError, defineEventHandler, getRouterParam, setResponseStatus } from "h3";
import { requireAuth, requireTeamRole } from "../../../../../utils/auth";
import { withTransaction } from "../../../../../utils/db";
import { createWorkUpdateSchema, parseBody, uuidSchema } from "../../../../../utils/validation";
import { logActivity } from "../../../../../utils/activity";
export default defineEventHandler(async (event) => {
  const user = await requireAuth(event);
  const taskId = uuidSchema.parse(getRouterParam(event, "id"));
  const body = await parseBody(event, createWorkUpdateSchema);
  const result = await withTransaction(async (client) => {
    const task = (await client.query<{ id: string; project_id: string; team_id: string; title: string }>(`SELECT t.id, t.project_id, p.team_id, t.title FROM tasks t JOIN projects p ON p.id = t.project_id WHERE t.id = $1`, [taskId])).rows[0];
    if (!task) throw createError({ statusCode: 404, statusMessage: "Task not found" });
    await requireTeamRole(user.id, task.team_id);
    const update = (await client.query(`INSERT INTO work_updates (task_id, user_id, update_text, hours_spent, progress_percent) VALUES ($1, $2, $3, $4, $5) RETURNING *`, [taskId, user.id, body.update_text, body.hours_spent, body.progress_percent])).rows[0];
    if (body.status) await client.query(`UPDATE tasks SET status = $1, completed_at = CASE WHEN $1 = 'Completed' THEN NOW() ELSE NULL END WHERE id = $2`, [body.status, taskId]);
    return { update, task };
  });
  await logActivity({ teamId: result.task.team_id, projectId: result.task.project_id, userId: user.id, action: `logged daily work update (${body.hours_spent}h)`, entityType: "task", entityId: taskId, details: { title: result.task.title, progress: body.progress_percent } });
  setResponseStatus(event, 201);
  return { update: result.update };
});