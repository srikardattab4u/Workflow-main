import { createError, defineEventHandler, getRouterParam } from "h3";
import { requireAuth, requireTeamRole } from "../../../../../utils/auth";
import { query, queryOne } from "../../../../../utils/db";
import { uuidSchema } from "../../../../../utils/validation";
export default defineEventHandler(async (event) => {
  const user = await requireAuth(event);
  const taskId = uuidSchema.parse(getRouterParam(event, "id"));
  const task = await queryOne<{ team_id: string }>(`SELECT p.team_id FROM tasks t JOIN projects p ON p.id = t.project_id WHERE t.id = $1`, [taskId]);
  if (!task) throw createError({ statusCode: 404, statusMessage: "Task not found" });
  await requireTeamRole(user.id, task.team_id);
  return { updates: await query(`SELECT w.*, u.name AS user_name FROM work_updates w JOIN users u ON u.id = w.user_id WHERE w.task_id = $1 ORDER BY w.created_at DESC`, [taskId]) };
});