import { createError, defineEventHandler, getRouterParam } from "h3";
import { requireAuth, requireTeamRole } from "../../../../../utils/auth";
import { queryOne } from "../../../../../utils/db";
import { parseBody, updateMemberRoleSchema, uuidSchema } from "../../../../../utils/validation";
import { logActivity } from "../../../../../utils/activity";
export default defineEventHandler(async (event) => {
  const user = await requireAuth(event);
  const teamId = uuidSchema.parse(getRouterParam(event, "id"));
  const memberId = uuidSchema.parse(getRouterParam(event, "memberId"));
  await requireTeamRole(user.id, teamId, ["Admin"]);
  const body = await parseBody(event, updateMemberRoleSchema);
  const updated = await queryOne(`UPDATE team_members SET role = $1 WHERE id = $2 AND team_id = $3 RETURNING *`, [body.role, memberId, teamId]);
  if (!updated) throw createError({ statusCode: 404, statusMessage: "Team member not found" });
  await logActivity({ teamId, userId: user.id, action: `updated member role to ${body.role}`, entityType: "team_member", entityId: memberId });
  return { member: updated };
});