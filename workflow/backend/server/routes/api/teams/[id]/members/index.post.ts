import { createError, defineEventHandler, getRouterParam, setResponseStatus } from "h3";
import { requireAuth, requireTeamRole } from "../../../../../utils/auth";
import { queryOne } from "../../../../../utils/db";
import { addMemberSchema, parseBody, uuidSchema } from "../../../../../utils/validation";
import { createNotification, logActivity } from "../../../../../utils/activity";
export default defineEventHandler(async (event) => {
  const user = await requireAuth(event);
  const teamId = uuidSchema.parse(getRouterParam(event, "id"));
  await requireTeamRole(user.id, teamId, ["Admin", "Manager"]);
  const body = await parseBody(event, addMemberSchema);
  const targetUser = await queryOne<{ id: string; name: string }>(`SELECT id, name FROM users WHERE LOWER(email) = LOWER($1)`, [body.email]);
  if (!targetUser) throw createError({ statusCode: 404, statusMessage: "No registered user found with that email. Ask them to sign up first." });
  const existing = await queryOne(`SELECT id FROM team_members WHERE team_id = $1 AND user_id = $2`, [teamId, targetUser.id]);
  if (existing) throw createError({ statusCode: 409, statusMessage: "User is already a member of this team" });
  const member = await queryOne(`INSERT INTO team_members (team_id, user_id, role) VALUES ($1, $2, $3) RETURNING *`, [teamId, targetUser.id, body.role]);
  const team = await queryOne<{ name: string }>(`SELECT name FROM teams WHERE id = $1`, [teamId]);
  await Promise.all([
    logActivity({ teamId, userId: user.id, action: `added ${targetUser.name} as ${body.role}`, entityType: "team_member", entityId: member?.id, details: { targetUserId: targetUser.id, role: body.role } }),
    createNotification({ userId: targetUser.id, type: "team_invitation", title: "Added to Team", message: `${user.name} added you to team "${team?.name ?? "Team"}" as ${body.role}.`, entityType: "team", entityId: teamId }),
  ]);
  setResponseStatus(event, 201);
  return { member };
});