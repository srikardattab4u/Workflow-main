import { createError, defineEventHandler, setResponseStatus } from "h3";
import { requireAuth, requireTeamRole } from "../../../utils/auth";
import { queryOne } from "../../../utils/db";
import { createTaskSchema, parseBody } from "../../../utils/validation";
import { createNotification, logActivity } from "../../../utils/activity";
export default defineEventHandler(async (event) => {
  const user = await requireAuth(event);
  const body = await parseBody(event, createTaskSchema);
  const project = await queryOne<{ id: string; team_id: string; name: string }>(`SELECT id, team_id, name FROM projects WHERE id = $1`, [body.project_id]);
  if (!project) throw createError({ statusCode: 404, statusMessage: "Project not found" });
  await requireTeamRole(user.id, project.team_id);
  if (body.assigned_to) {
    const m = await queryOne(`SELECT id FROM team_members WHERE team_id = $1 AND user_id = $2`, [project.team_id, body.assigned_to]);
    if (!m) throw createError({ statusCode: 400, statusMessage: "Assigned user must belong to the project's team" });
  }
  const task = await queryOne(
    `INSERT INTO tasks (project_id, assigned_to, created_by, title, description, status, priority, deadline, completed_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
    [body.project_id, body.assigned_to ?? null, user.id, body.title, body.description, body.status, body.priority, body.deadline ?? null, body.status === "Completed" ? new Date().toISOString() : null]
  );
  await logActivity({ teamId: project.team_id, projectId: project.id, userId: user.id, action: "created task", entityType: "task", entityId: task?.id, details: { title: body.title, priority: body.priority } });
  if (body.assigned_to && body.assigned_to !== user.id) await createNotification({ userId: body.assigned_to, type: "task_assigned", title: "New Task Assigned", message: `${user.name} assigned you "${body.title}" in ${project.name}.`, entityType: "task", entityId: task?.id });
  setResponseStatus(event, 201);
  return { task };
});