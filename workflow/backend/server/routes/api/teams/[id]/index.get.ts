import { createError, defineEventHandler, getRouterParam } from "h3";
import { requireAuth, requireTeamRole } from "../../../../utils/auth";
import { query, queryOne } from "../../../../utils/db";
import { uuidSchema } from "../../../../utils/validation";
export default defineEventHandler(async (event) => {
  const user = await requireAuth(event);
  const teamId = uuidSchema.parse(getRouterParam(event, "id"));
  const myRole = await requireTeamRole(user.id, teamId);
  const team = await queryOne(`SELECT * FROM teams WHERE id = $1`, [teamId]);
  if (!team) throw createError({ statusCode: 404, statusMessage: "Team not found" });
  const members = await query(
    `SELECT tm.id, tm.role, tm.joined_at, u.id AS user_id, u.name, u.email, u.job_title FROM team_members tm JOIN users u ON u.id = tm.user_id WHERE tm.team_id = $1 ORDER BY CASE tm.role WHEN 'Admin' THEN 1 WHEN 'Manager' THEN 2 ELSE 3 END, u.name ASC`,
    [teamId]
  );
  return { team, myRole, members };
});