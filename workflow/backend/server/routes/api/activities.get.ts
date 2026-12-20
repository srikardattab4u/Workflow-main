import { defineEventHandler } from "h3";
import { requireAuth } from "../../utils/auth";
import { query } from "../../utils/db";
export default defineEventHandler(async (event) => {
  const user = await requireAuth(event);
  const activities = await query(
    `SELECT a.*, u.name AS user_name, t.name AS team_name FROM activity_logs a JOIN users u ON u.id = a.user_id LEFT JOIN teams t ON t.id = a.team_id WHERE a.team_id IN (SELECT team_id FROM team_members WHERE user_id = $1) ORDER BY a.created_at DESC LIMIT 50`,
    [user.id]
  );
  return { activities };
});