import { defineEventHandler } from "h3";
import { requireAuth } from "../../../utils/auth";
import { query } from "../../../utils/db";
export default defineEventHandler(async (event) => {
  const user = await requireAuth(event);
  await query(`UPDATE notifications SET is_read = TRUE WHERE user_id = $1`, [user.id]);
  return { ok: true };
});