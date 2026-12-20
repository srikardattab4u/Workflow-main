import { createError, defineEventHandler, getRouterParam } from "h3";
import { requireAuth, requireTeamRole } from "../../../../utils/auth";
import { queryOne } from "../../../../utils/db";
import { uuidSchema } from "../../../../utils/validation";
export default defineEventHandler(async (event) => {
  const user = await requireAuth(event);
  const teamId = uuidSchema.parse(getRouterParam(event, "id"));
  await requireTeamRole(user.id, teamId, ["Admin"]);
  const deleted = await queryOne(`DELETE FROM teams WHERE id = $1 RETURNING id`, [teamId]);
  if (!deleted) throw createError({ statusCode: 404, statusMessage: "Team not found" });
  return { deleted: true };
});