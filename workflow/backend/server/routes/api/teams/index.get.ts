import { defineEventHandler } from "h3";
import { requireAuth } from "../../../utils/auth";
import { query } from "../../../utils/db";
export default defineEventHandler(async (event) => {
  const user = await requireAuth(event);
  const teams = await query(
    `SELECT t.id, t.name, t.description, t.created_at, tm.role AS my_role,
       (SELECT COUNT(*)::int FROM team_members m WHERE m.team_id = t.id) AS member_count,
       (SELECT COUNT(*)::int FROM projects p WHERE p.team_id = t.id) AS project_count
     FROM teams t JOIN team_members tm ON tm.team_id = t.id WHERE tm.user_id = $1 ORDER BY t.created_at DESC`,
    [user.id]
  );
  return { teams };
});