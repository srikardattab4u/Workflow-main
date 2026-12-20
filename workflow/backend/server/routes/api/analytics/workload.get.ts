import { defineEventHandler } from "h3";
import { requireAuth } from "../../../utils/auth";
import { query } from "../../../utils/db";
export default defineEventHandler(async (event) => {
  const user = await requireAuth(event);
  const workload = await query(
    `WITH my_teams AS (SELECT team_id FROM team_members WHERE user_id = $1),
     visible_users AS (SELECT DISTINCT u.id, u.name, u.email, u.job_title FROM users u JOIN team_members tm ON tm.user_id = u.id WHERE tm.team_id IN (SELECT team_id FROM my_teams))
     SELECT vu.id AS user_id, vu.name, vu.email, vu.job_title, COUNT(t.id)::int AS total_assigned,
       COUNT(t.id) FILTER (WHERE t.status = 'Completed')::int AS completed_tasks,
       COUNT(t.id) FILTER (WHERE t.status <> 'Completed')::int AS pending_tasks,
       COUNT(t.id) FILTER (WHERE t.status <> 'Completed' AND t.deadline < NOW())::int AS overdue_tasks
     FROM visible_users vu LEFT JOIN tasks t ON t.assigned_to = vu.id LEFT JOIN projects p ON p.id = t.project_id AND p.team_id IN (SELECT team_id FROM my_teams)
     GROUP BY vu.id, vu.name, vu.email, vu.job_title ORDER BY pending_tasks DESC, total_assigned DESC`,
    [user.id]
  );
  return { workload };
});