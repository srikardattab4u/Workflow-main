import { defineEventHandler, setResponseStatus } from "h3";
import { requireAuth } from "../../../utils/auth";
import { withTransaction } from "../../../utils/db";
import { createTeamSchema, parseBody } from "../../../utils/validation";
import { logActivity } from "../../../utils/activity";
export default defineEventHandler(async (event) => {
  const user = await requireAuth(event);
  const body = await parseBody(event, createTeamSchema);
  const team = await withTransaction(async (client) => {
    const createdTeam = (await client.query(`INSERT INTO teams (name, description, created_by) VALUES ($1, $2, $3) RETURNING *`, [body.name, body.description, user.id])).rows[0];
    await client.query(`INSERT INTO team_members (team_id, user_id, role) VALUES ($1, $2, 'Admin')`, [createdTeam.id, user.id]);
    return createdTeam;
  });
  await logActivity({ teamId: team.id, userId: user.id, action: "created team", entityType: "team", entityId: team.id, details: { name: team.name } });
  setResponseStatus(event, 201);
  return { team };
});