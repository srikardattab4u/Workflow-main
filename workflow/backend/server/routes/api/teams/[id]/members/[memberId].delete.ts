import { createError, defineEventHandler, getRouterParam } from "h3";
import { requireAuth, requireTeamRole } from "../../../../../utils/auth";
import { queryOne } from "../../../../../utils/db";
import { uuidSchema } from "../../../../../utils/validation";
import { logActivity } from "../../../../../utils/activity";
export default defineEventHandler(async (event) => {
  const user = await requireAuth(event);
  const teamId = uuidSchema.parse(getRouterParam(event, "id"));
  const memberId = uuidSchema.parse(getRouterParam(event, "memberId"));
  await requireTeamRole(user.id, teamId, ["Admin", "Manager"]);
  const removed = await queryOne(`DELETE FROM team_members WHERE id = $1 AND team_id = $2 RETURNING *`, [memberId, teamId]);
  if (!removed) throw createError({ statusCode: 404, statusMessage: "Team member not found" });
  await logActivity({ teamId, userId: user.id, action: "removed team member", entityType: "team_member", entityId: memberId });
  return { deleted: true };
});