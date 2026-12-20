import { createError, readBody, type H3Event } from "h3";
import { z } from "zod";
export const uuidSchema = z.string().uuid("Invalid UUID format");
export async function parseBody<T extends z.ZodTypeAny>(event: H3Event, schema: T): Promise<z.infer<T>> {
  const raw = await readBody(event);
  const parsed = schema.safeParse(raw);
  if (!parsed.success) throw createError({ statusCode: 400, statusMessage: "Validation Error", data: parsed.error.flatten().fieldErrors });
  return parsed.data;
}
export const updateProfileSchema = z.object({ name: z.string().min(2).max(120), job_title: z.string().min(2).max(120).optional(), bio: z.string().max(1000).optional() });
export const createTeamSchema = z.object({ name: z.string().min(2).max(120), description: z.string().max(1000).default("") });
export const addMemberSchema = z.object({ email: z.string().email(), role: z.enum(["Admin", "Manager", "Member"]).default("Member") });
export const updateMemberRoleSchema = z.object({ role: z.enum(["Admin", "Manager", "Member"]) });
export const createProjectSchema = z.object({ team_id: z.string().uuid(), name: z.string().min(2).max(150), description: z.string().max(2000).default(""), status: z.enum(["Planning", "Active", "On Hold", "Completed"]).default("Planning"), deadline: z.string().datetime().nullable().optional() });
export const updateProjectSchema = createProjectSchema.partial().omit({ team_id: true });
export const createTaskSchema = z.object({ project_id: z.string().uuid(), assigned_to: z.string().uuid().nullable().optional(), title: z.string().min(2).max(200), description: z.string().max(3000).default(""), status: z.enum(["To Do", "In Progress", "In Review", "Completed"]).default("To Do"), priority: z.enum(["Low", "Medium", "High", "Urgent"]).default("Medium"), deadline: z.string().datetime().nullable().optional() });
export const updateTaskSchema = createTaskSchema.partial().omit({ project_id: true });
export const createWorkUpdateSchema = z.object({ update_text: z.string().min(2).max(2000), hours_spent: z.number().min(0).max(24).default(0), progress_percent: z.number().int().min(0).max(100).default(0), status: z.enum(["To Do", "In Progress", "In Review", "Completed"]).optional() });