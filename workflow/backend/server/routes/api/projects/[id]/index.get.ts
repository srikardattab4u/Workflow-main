import { createError, defineEventHandler, getRouterParam } from "h3";
import { requireAuth, requireTeamRole } from "../../../../utils/auth";
import { query, queryOne } from "../../../../utils/db";
import { uuidSchema } from "../../../../utils/validation";
export default defineEventHandler(async (event) => {
  const user = await requireAuth(event);
  const projectId = uuidSchema.parse(getRouterParam(event, "id"));
  const project = await queryOne<{ id: string; team_id: string }>(`SELECT p.*, t.name AS team_name FROM projects p JOIN teams t ON t.id = p.team_id WHERE p.id = $1`, [projectId]);
  if (!project) throw createError({ statusCode: 404, statusMessage: "Project not found" });
  await requireTeamRole(user.id, project.team_id);
  const tasks = await query(`SELECT t.*, u.name AS assignee_name FROM tasks t LEFT JOIN users u ON u.id = t.assigned_to WHERE t.project_id = $1 ORDER BY t.created_at DESC`, [projectId]);
  const members = await query(`SELECT u.id, u.name, u.email, tm.role FROM team_members tm JOIN users u ON u.id = tm.user_id WHERE tm.team_id = $1 ORDER BY u.name ASC`, [project.team_id]);
  return { project, tasks, members };
});