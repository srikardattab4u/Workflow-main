export type TeamRole = "Admin" | "Manager" | "Member";
export type ProjectStatus = "Planning" | "Active" | "On Hold" | "Completed";
export type TaskStatus = "To Do" | "In Progress" | "In Review" | "Completed";
export type TaskPriority = "Low" | "Medium" | "High" | "Urgent";

export interface UserProfile { id: string; auth_id: string; name: string; email: string; job_title: string; bio: string; }
export interface Team { id: string; name: string; description: string; my_role: TeamRole; member_count: number; project_count: number; }
export interface Project { id: string; team_id: string; team_name: string; name: string; description: string; status: ProjectStatus; deadline: string | null; total_tasks: number; completed_tasks: number; }
export interface Task { id: string; project_id: string; project_name?: string; team_id?: string; assigned_to: string | null; assignee_name?: string | null; title: string; description: string; status: TaskStatus; priority: TaskPriority; deadline: string | null; latest_progress?: number | null; }
export interface NotificationItem { id: string; type: string; title: string; message: string; is_read: boolean; created_at: string; }