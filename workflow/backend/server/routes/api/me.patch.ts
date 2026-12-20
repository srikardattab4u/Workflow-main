import { defineEventHandler } from "h3";
import { requireAuth } from "../../utils/auth";
import { queryOne } from "../../utils/db";
import { parseBody, updateProfileSchema } from "../../utils/validation";
export default defineEventHandler(async (event) => {
  const user = await requireAuth(event);
  const body = await parseBody(event, updateProfileSchema);
  const updated = await queryOne(
    `UPDATE users SET name = $1, job_title = COALESCE($2, job_title), bio = COALESCE($3, bio) WHERE id = $4 RETURNING id, auth_id, name, email, job_title, bio, avatar_url`,
    [body.name, body.job_title ?? null, body.bio ?? null, user.id]
  );
  return { user: updated };
});