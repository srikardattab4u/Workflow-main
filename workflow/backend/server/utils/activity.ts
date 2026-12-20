import { query } from "./db";
export async function logActivity(p: { teamId?: string | null; projectId?: string | null; userId: string; action: string; entityType: string; entityId?: string | null; details?: Record<string, unknown>; }) {
  await query(
    `INSERT INTO activity_logs (team_id, project_id, user_id, action, entity_type, entity_id, details) VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)`,
    [p.teamId ?? null, p.projectId ?? null, p.userId, p.action, p.entityType, p.entityId ?? null, JSON.stringify(p.details ?? {})]
  );
}
export async function createNotification(p: { userId: string; type: "task_assigned" | "deadline_reminder" | "task_status_changed" | "project_updated" | "team_invitation"; title: string; message: string; entityType?: string; entityId?: string; }) {
  await query(
    `INSERT INTO notifications (user_id, type, title, message, entity_type, entity_id) VALUES ($1, $2, $3, $4, $5, $6)`,
    [p.userId, p.type, p.title, p.message, p.entityType ?? null, p.entityId ?? null]
  );
}
export async function syncDeadlineRemindersForUser(userId: string) {
  await query(
    `INSERT INTO notifications (user_id, type, title, message, entity_type, entity_id)
     SELECT t.assigned_to, 'deadline_reminder', 'Upcoming Task Deadline', 'Task "' || t.title || '" is due within 24 hours.', 'task', t.id
     FROM tasks t
     WHERE t.assigned_to = $1 AND t.status <> 'Completed' AND t.deadline IS NOT NULL
       AND t.deadline BETWEEN NOW() AND NOW() + INTERVAL '24 hours'
       AND NOT EXISTS (SELECT 1 FROM notifications n WHERE n.user_id = $1 AND n.type = 'deadline_reminder' AND n.entity_id = t.id AND n.created_at > NOW() - INTERVAL '24 hours')`,
    [userId]
  );
}