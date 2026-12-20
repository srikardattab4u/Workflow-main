import { defineEventHandler } from "h3";
import { requireAuth } from "../../utils/auth";
import { query, queryOne } from "../../utils/db";
export default defineEventHandler(async (event) => {
  const user = await requireAuth(event);
  const stats = await queryOne<{ total_projects: string; total_tasks: string; completed_tasks: string; pending_tasks: string; overdue_tasks: string; my_tasks: string; }>(
    `WITH my_teams AS (SELECT team_id FROM team_members WHERE user_id = $1),
     accessible_projects AS (SELECT id FROM projects WHERE team_id IN (SELECT team_id FROM my_teams)),
     accessible_tasks AS (SELECT t.* FROM tasks t JOIN accessible_projects p ON p.id = t.project_id)
     SELECT (SELECT COUNT(*) FROM accessible_projects)::text AS total_projects,
       (SELECT COUNT(*) FROM accessible_tasks)::text AS total_tasks,
       (SELECT COUNT(*) FROM accessible_tasks WHERE status = 'Completed')::text AS completed_tasks,
       (SELECT COUNT(*) FROM accessible_tasks WHERE status <> 'Completed')::text AS pending_tasks,
       (SELECT COUNT(*) FROM accessible_tasks WHERE status <> 'Completed' AND deadline < NOW())::text AS overdue_tasks,
       (SELECT COUNT(*) FROM accessible_tasks WHERE assigned_to = $1 AND status <> 'Completed')::text AS my_tasks`,
    [user.id]
  );
  const totalTasks = Number(stats?.total_tasks ?? 0);
  const completedTasks = Number(stats?.completed_tasks ?? 0);
  const upcomingDeadlines = await query(
    `SELECT t.id, t.title, t.status, t.priority, t.deadline, p.name AS project_name FROM tasks t JOIN projects p ON p.id = t.project_id JOIN team_members tm ON tm.team_id = p.team_id WHERE tm.user_id = $1 AND t.status <> 'Completed' AND t.deadline IS NOT NULL ORDER BY t.deadline ASC LIMIT 6`,
    [user.id]
  );
  const recentActivities = await query(
    `SELECT a.id, a.action, a.entity_type, a.details, a.created_at, u.name AS user_name FROM activity_logs a JOIN users u ON u.id = a.user_id JOIN team_members tm ON tm.team_id = a.team_id WHERE tm.user_id = $1 ORDER BY a.created_at DESC LIMIT 8`,
    [user.id]
  );
  const tasksByStatus = await query(
    `SELECT t.status, COUNT(*)::int AS count FROM tasks t JOIN projects p ON p.id = t.project_id JOIN team_members tm ON tm.team_id = p.team_id WHERE tm.user_id = $1 GROUP BY t.status`,
    [user.id]
  );
  return {
    summary: { totalProjects: Number(stats?.total_projects ?? 0), totalTasks, completedTasks, pendingTasks: Number(stats?.pending_tasks ?? 0), overdueTasks: Number(stats?.overdue_tasks ?? 0), myAssignedTasks: Number(stats?.my_tasks ?? 0), completionPercentage: totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0 },
    upcomingDeadlines, recentActivities, tasksByStatus,
  };
});