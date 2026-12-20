import { createError, defineEventHandler, getRouterParam } from "h3";
import { requireAuth, requireTeamRole } from "../../../../utils/auth";
import { queryOne } from "../../../../utils/db";
import { createTeamSchema, parseBody, uuidSchema } from "../../../../utils/validation";
import { logActivity } from "../../../../utils/activity";
export default defineEventHandler(async (event) => {
  const user = await requireAuth(event);
  const teamId = uuidSchema.parse(getRouterParam(event, "id"));
  await requireTeamRole(user.id, teamId, ["Admin", "Manager"]);
  const body = await parseBody(event, createTeamSchema.partial());
  const team = await queryOne(`UPDATE teams SET name = COALESCE($1, name), description = COALESCE($2, description) WHERE id = $3 RETURNING *`, [body.name ?? null, body.description ?? null, teamId]);
  if (!team) throw createError({ statusCode: 404, statusMessage: "Team not found" });
  await logActivity({ teamId, userId: user.id, action: "updated team details", entityType: "team", entityId: teamId, details: body });
  return { team };
});