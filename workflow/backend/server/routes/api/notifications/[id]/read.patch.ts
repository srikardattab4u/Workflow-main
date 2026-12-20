import { defineEventHandler, getRouterParam } from "h3";
import { requireAuth } from "../../../../utils/auth";
import { query } from "../../../../utils/db";
import { uuidSchema } from "../../../../utils/validation";
export default defineEventHandler(async (event) => {
  const user = await requireAuth(event);
  const id = uuidSchema.parse(getRouterParam(event, "id"));
  await query(`UPDATE notifications SET is_read = TRUE WHERE id = $1 AND user_id = $2`, [id, user.id]);
  return { ok: true };
});