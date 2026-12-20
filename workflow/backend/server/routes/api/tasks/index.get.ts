import { defineEventHandler, getQuery } from "h3";
import { requireAuth } from "../../../utils/auth";
import { query } from "../../../utils/db";
export default defineEventHandler(async (event) => {
  const user = await requireAuth(event);
  const q = getQuery(event);
  const search = typeof q.search === "string" && q.search.trim() ? `%${q.search.trim()}%` : null;
  const status = typeof q.status === "string" && q.status !== "All" ? q.status : null;
  const priority = typeof q.priority === "string" && q.priority !== "All" ? q.priority : null;
  const projectId = typeof q.project_id === "string" && q.project_id !== "All" ? q.project_id : null;
  const tasks = await query(
    `SELECT t.*, p.name AS project_name, p.team_id, u.name AS assignee_name
     FROM tasks t JOIN projects p ON p.id = t.project_id JOIN team_members tm ON tm.team_id = p.team_id LEFT JOIN users u ON u.id = t.assigned_to
     WHERE tm.user_id = $1 AND ($2::text IS NULL OR t.title ILIKE $2 OR t.description ILIKE $2) AND ($3::text IS NULL OR t.status = $3) AND ($4::text IS NULL OR t.priority = $4) AND ($5::uuid IS NULL OR t.project_id = $5::uuid)
     ORDER BY CASE t.priority WHEN 'Urgent' THEN 1 WHEN 'High' THEN 2 WHEN 'Medium' THEN 3 ELSE 4 END, t.deadline ASC NULLS LAST, t.created_at DESC`,
    [user.id, search, status, priority, projectId]
  );
  return { tasks };
});