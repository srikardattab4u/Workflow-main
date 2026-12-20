import { defineEventHandler, getQuery } from "h3";
import { requireAuth } from "../../../utils/auth";
import { query } from "../../../utils/db";
export default defineEventHandler(async (event) => {
  const user = await requireAuth(event);
  const q = getQuery(event);
  const statusFilter = typeof q.status === "string" && q.status !== "All" ? q.status : null;
  const projects = await query(
    `SELECT p.*, t.name AS team_name, COUNT(tk.id)::int AS total_tasks, COUNT(tk.id) FILTER (WHERE tk.status = 'Completed')::int AS completed_tasks
     FROM projects p JOIN teams t ON t.id = p.team_id JOIN team_members tm ON tm.team_id = t.id LEFT JOIN tasks tk ON tk.project_id = p.id
     WHERE tm.user_id = $1 AND ($2::text IS NULL OR p.status = $2) GROUP BY p.id, t.name ORDER BY p.created_at DESC`,
    [user.id, statusFilter]
  );
  return { projects };
});