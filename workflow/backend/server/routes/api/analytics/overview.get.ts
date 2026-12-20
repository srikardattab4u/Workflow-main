import { defineEventHandler } from "h3";
import { requireAuth } from "../../../utils/auth";
import { query } from "../../../utils/db";
export default defineEventHandler(async (event) => {
  const user = await requireAuth(event);
  const projectProgress = await query(
    `SELECT p.id, p.name, p.status, COUNT(t.id)::int AS total_tasks, COUNT(t.id) FILTER (WHERE t.status = 'Completed')::int AS completed_tasks
     FROM projects p JOIN team_members tm ON tm.team_id = p.team_id LEFT JOIN tasks t ON t.project_id = p.id WHERE tm.user_id = $1 GROUP BY p.id, p.name, p.status ORDER BY p.created_at DESC`,
    [user.id]
  );
  const productivityTrend = await query(
    `SELECT TO_CHAR(d.day, 'Mon DD') AS date, COUNT(t.id)::int AS completed_count
     FROM generate_series(CURRENT_DATE - INTERVAL '13 days', CURRENT_DATE, INTERVAL '1 day') AS d(day)
     LEFT JOIN tasks t ON DATE(t.completed_at) = DATE(d.day) AND t.project_id IN (SELECT p.id FROM projects p JOIN team_members tm ON tm.team_id = p.team_id WHERE tm.user_id = $1)
     GROUP BY d.day ORDER BY d.day ASC`,
    [user.id]
  );
  const priorityBreakdown = await query(
    `SELECT t.priority, COUNT(*)::int AS count FROM tasks t JOIN projects p ON p.id = t.project_id JOIN team_members tm ON tm.team_id = p.team_id WHERE tm.user_id = $1 GROUP BY t.priority`,
    [user.id]
  );
  return { projectProgress, productivityTrend, priorityBreakdown };
});