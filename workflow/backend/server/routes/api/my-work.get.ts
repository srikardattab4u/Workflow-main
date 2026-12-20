import { defineEventHandler } from "h3";
import { requireAuth } from "../../utils/auth";
import { query } from "../../utils/db";
import { syncDeadlineRemindersForUser } from "../../utils/activity";
export default defineEventHandler(async (event) => {
  const user = await requireAuth(event);
  await syncDeadlineRemindersForUser(user.id);
  const assignedTasks = await query(
    `SELECT t.*, p.name AS project_name, (SELECT w.progress_percent FROM work_updates w WHERE w.task_id = t.id ORDER BY w.created_at DESC LIMIT 1) AS latest_progress
     FROM tasks t JOIN projects p ON p.id = t.project_id WHERE t.assigned_to = $1 ORDER BY CASE WHEN t.status = 'Completed' THEN 1 ELSE 0 END, t.deadline ASC NULLS LAST`,
    [user.id]
  );
  const todaysUpdates = await query(
    `SELECT w.*, t.title AS task_title, p.name AS project_name FROM work_updates w JOIN tasks t ON t.id = w.task_id JOIN projects p ON p.id = t.project_id WHERE w.user_id = $1 AND w.created_at >= CURRENT_DATE ORDER BY w.created_at DESC`,
    [user.id]
  );
  return { assignedTasks, todaysUpdates };
});