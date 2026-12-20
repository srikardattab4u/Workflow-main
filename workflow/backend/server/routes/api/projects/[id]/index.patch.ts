import { createError, defineEventHandler, getRouterParam } from "h3";
import { requireAuth, requireTeamRole } from "../../../../utils/auth";
import { query, queryOne } from "../../../../utils/db";
import { parseBody, updateProjectSchema, uuidSchema } from "../../../../utils/validation";
import { createNotification, logActivity } from "../../../../utils/activity";
export default defineEventHandler(async (event) => {
  const user = await requireAuth(event);
  const projectId = uuidSchema.parse(getRouterParam(event, "id"));
  const existing = await queryOne<{ id: string; team_id: string; name: string }>(`SELECT id, team_id, name FROM projects WHERE id = $1`, [projectId]);
  if (!existing) throw createError({ statusCode: 404, statusMessage: "Project not found" });
  await requireTeamRole(user.id, existing.team_id, ["Admin", "Manager"]);
  const body = await parseBody(event, updateProjectSchema);
  const updated = await queryOne(`UPDATE projects SET name = COALESCE($1, name), description = COALESCE($2, description), status = COALESCE($3, status), deadline = COALESCE($4, deadline) WHERE id = $5 RETURNING *`, [body.name ?? null, body.description ?? null, body.status ?? null, body.deadline !== undefined ? body.deadline : null, projectId]);
  await logActivity({ teamId: existing.team_id, projectId, userId: user.id, action: body.status === "Completed" ? "completed project" : "updated project", entityType: "project", entityId: projectId, details: body });
  const teamMembers = await query<{ user_id: string }>(`SELECT user_id FROM team_members WHERE team_id = $1 AND user_id <> $2`, [existing.team_id, user.id]);
  await Promise.all(teamMembers.map((m) => createNotification({ userId: m.user_id, type: "project_updated", title: "Project Updated", message: `${user.name} updated project "${updated?.name ?? existing.name}".`, entityType: "project", entityId: projectId })));
  return { project: updated };
});