import { defineEventHandler } from "h3";
import { requireAuth } from "../../../utils/auth";
import { query } from "../../../utils/db";
import { syncDeadlineRemindersForUser } from "../../../utils/activity";
export default defineEventHandler(async (event) => {
  const user = await requireAuth(event);
  await syncDeadlineRemindersForUser(user.id);
  const notifications = await query(`SELECT * FROM notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT 30`, [user.id]);
  return { notifications, unreadCount: notifications.filter((n) => !n.is_read).length };
});