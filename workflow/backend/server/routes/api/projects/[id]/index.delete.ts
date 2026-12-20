import { createError, defineEventHandler, getRouterParam } from "h3";
import { requireAuth, requireTeamRole } from "../../../../utils/auth";
import { queryOne } from "../../../../utils/db";
import { uuidSchema } from "../../../../utils/validation";
import { logActivity } from "../../../../utils/activity";
export default defineEventHandler(async (event) => {
  const user = await requireAuth(event);
  const projectId = uuidSchema.parse(getRouterParam(event, "id"));
  const existing = await queryOne<{ id: string; team_id: string; name: string }>(`SELECT id, team_id, name FROM projects WHERE id = $1`, [projectId]);
  if (!existing) throw createError({ statusCode: 404, statusMessage: "Project not found" });
  await requireTeamRole(user.id, existing.team_id, ["Admin", "Manager"]);
  await queryOne(`DELETE FROM projects WHERE id = $1`, [projectId]);
  await logActivity({ teamId: existing.team_id, userId: user.id, action: `deleted project "${existing.name}"`, entityType: "project", entityId: projectId });
  return { deleted: true };
});