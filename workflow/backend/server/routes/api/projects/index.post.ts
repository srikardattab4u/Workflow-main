import { defineEventHandler, setResponseStatus } from "h3";
import { requireAuth, requireTeamRole } from "../../../utils/auth";
import { queryOne } from "../../../utils/db";
import { createProjectSchema, parseBody } from "../../../utils/validation";
import { logActivity } from "../../../utils/activity";
export default defineEventHandler(async (event) => {
  const user = await requireAuth(event);
  const body = await parseBody(event, createProjectSchema);
  await requireTeamRole(user.id, body.team_id, ["Admin", "Manager"]);
  const project = await queryOne(`INSERT INTO projects (team_id, name, description, status, deadline, created_by) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`, [body.team_id, body.name, body.description, body.status, body.deadline ?? null, user.id]);
  await logActivity({ teamId: body.team_id, projectId: project?.id, userId: user.id, action: "created project", entityType: "project", entityId: project?.id, details: { name: body.name } });
  setResponseStatus(event, 201);
  return { project };
});