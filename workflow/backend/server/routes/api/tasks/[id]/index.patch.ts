import { createError, defineEventHandler, getRouterParam } from "h3";
import { requireAuth, requireTeamRole } from "../../../../utils/auth";
import { queryOne } from "../../../../utils/db";
import { parseBody, updateTaskSchema, uuidSchema } from "../../../../utils/validation";
import { createNotification, logActivity } from "../../../../utils/activity";
export default defineEventHandler(async (event) => {
  const user = await requireAuth(event);
  const taskId = uuidSchema.parse(getRouterParam(event, "id"));
  const existing = await queryOne<{ id: string; project_id: string; team_id: string; title: string; status: string; assigned_to: string | null; created_by: string; }>(`SELECT t.*, p.team_id FROM tasks t JOIN projects p ON p.id = t.project_id WHERE t.id = $1`, [taskId]);
  if (!existing) throw createError({ statusCode: 404, statusMessage: "Task not found" });
  await requireTeamRole(user.id, existing.team_id);
  const body = await parseBody(event, updateTaskSchema);
  const nextStatus = body.status ?? existing.status;
  const completedAt = nextStatus === "Completed" && existing.status !== "Completed" ? new Date().toISOString() : nextStatus !== "Completed" ? null : undefined;
  const updated = await queryOne(
    `UPDATE tasks SET title = COALESCE($1, title), description = COALESCE($2, description), status = COALESCE($3, status), priority = COALESCE($4, priority),
       assigned_to = CASE WHEN $5::boolean THEN $6 ELSE assigned_to END, deadline = CASE WHEN $7::boolean THEN $8 ELSE deadline END,
       completed_at = CASE WHEN $9::boolean THEN $10::timestamptz ELSE completed_at END WHERE id = $11 RETURNING *`,
    [body.title ?? null, body.description ?? null, body.status ?? null, body.priority ?? null, body.assigned_to !== undefined, body.assigned_to ?? null, body.deadline !== undefined, body.deadline ?? null, completedAt !== undefined, completedAt ?? null, taskId]
  );
  if (body.status && body.status !== existing.status) {
    await logActivity({ teamId: existing.team_id, projectId: existing.project_id, userId: user.id, action: `changed task status to ${body.status}`, entityType: "task", entityId: taskId, details: { title: existing.title, from: existing.status, to: body.status } });
    const recipient = existing.assigned_to && existing.assigned_to !== user.id ? existing.assigned_to : existing.created_by !== user.id ? existing.created_by : null;
    if (recipient) await createNotification({ userId: recipient, type: "task_status_changed", title: "Task Status Updated", message: `${user.name} moved "${existing.title}" to ${body.status}.`, entityType: "task", entityId: taskId });
  }
  if (body.assigned_to && body.assigned_to !== existing.assigned_to && body.assigned_to !== user.id) {
    await createNotification({ userId: body.assigned_to, type: "task_assigned", title: "Task Reassigned to You", message: `${user.name} assigned "${updated?.title ?? existing.title}" to you.`, entityType: "task", entityId: taskId });
  }
  return { task: updated };
});