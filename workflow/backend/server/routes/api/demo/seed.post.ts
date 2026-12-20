import { createError, defineEventHandler, setResponseStatus } from "h3";
import { requireAuth } from "../../../utils/auth";
import { withTransaction } from "../../../utils/db";

export default defineEventHandler(async (event) => {
  if (process.env.DEMO_MODE !== "true") {
    throw createError({ statusCode: 404, statusMessage: "Not found" });
  }
  const user = await requireAuth(event);

  const result = await withTransaction(async (client) => {
    const existing = await client.query<{ id: string }>(
      `SELECT t.id
       FROM teams t
       JOIN team_members tm ON tm.team_id = t.id
       WHERE tm.user_id = $1 AND t.name = 'WorkFlow Demo Team'
       LIMIT 1`,
      [user.id]
    );

    const existingTeamId = existing.rows[0]?.id;
    if (existingTeamId) {
      const existingProject = await client.query<{ id: string }>(
        `SELECT id FROM projects WHERE team_id = $1 AND name = 'Campus Placement Portal' LIMIT 1`,
        [existingTeamId]
      );
      if (existingProject.rows[0]) {
        return { seeded: false, teamId: existingTeamId, message: "Demo workspace already exists." };
      }
    }

    // Make current user job title Admin if still default
    await client.query(
      `UPDATE users SET job_title = CASE WHEN job_title = 'Team Member' THEN 'Project Admin' ELSE job_title END WHERE id = $1`,
      [user.id]
    );

    // Create sample teammate profiles for workload & assignment views
    const priya = (await client.query<{ id: string }>(
      `INSERT INTO users (auth_id, name, email, job_title, bio)
       VALUES ('demo-manager-1', 'Priya Sharma', 'priya@demo.workflow.local', 'Engineering Manager', 'Demo manager profile')
       ON CONFLICT (auth_id) DO UPDATE SET name = EXCLUDED.name RETURNING id`
    )).rows[0].id;

    const arjun = (await client.query<{ id: string }>(
      `INSERT INTO users (auth_id, name, email, job_title, bio)
       VALUES ('demo-dev-1', 'Arjun Mehta', 'arjun@demo.workflow.local', 'Backend Developer', 'Demo developer profile')
       ON CONFLICT (auth_id) DO UPDATE SET name = EXCLUDED.name RETURNING id`
    )).rows[0].id;

    const sneha = (await client.query<{ id: string }>(
      `INSERT INTO users (auth_id, name, email, job_title, bio)
       VALUES ('demo-dev-2', 'Sneha Iyer', 'sneha@demo.workflow.local', 'Frontend Developer', 'Demo developer profile')
       ON CONFLICT (auth_id) DO UPDATE SET name = EXCLUDED.name RETURNING id`
    )).rows[0].id;

    // Create demo team and make current logged-in user Admin
    const teamId = existingTeamId ?? (await client.query<{ id: string }>(
      `INSERT INTO teams (name, description, created_by)
       VALUES ('WorkFlow Demo Team', 'Sample workspace for placement presentation and testing.', $1)
       RETURNING id`,
      [user.id]
    )).rows[0].id;

    await client.query(
      `INSERT INTO team_members (team_id, user_id, role) VALUES
       ($1, $2, 'Admin'),
       ($1, $3, 'Manager'),
       ($1, $4, 'Member'),
       ($1, $5, 'Member')
       ON CONFLICT (team_id, user_id) DO UPDATE SET role = EXCLUDED.role`,
      [teamId, user.id, priya, arjun, sneha]
    );

    // Create 3 sample projects
    const p1 = (await client.query<{ id: string }>(
      `INSERT INTO projects (team_id, name, description, status, deadline, created_by)
       VALUES ($1, 'Campus Placement Portal', 'Full-stack portal for student placement tracking and interviews.', 'Active', NOW() + INTERVAL '21 days', $2)
       RETURNING id`,
      [teamId, user.id]
    )).rows[0].id;

    const p2 = (await client.query<{ id: string }>(
      `INSERT INTO projects (team_id, name, description, status, deadline, created_by)
       VALUES ($1, 'WorkFlow Mobile Companion', 'Responsive mobile web enhancements and notification UX.', 'Planning', NOW() + INTERVAL '45 days', $2)
       RETURNING id`,
      [teamId, priya]
    )).rows[0].id;

    const p3 = (await client.query<{ id: string }>(
      `INSERT INTO projects (team_id, name, description, status, deadline, created_by)
       VALUES ($1, 'Docker CI/CD Pipeline', 'Containerization, Nginx reverse proxy, and health check automation.', 'Completed', NOW() - INTERVAL '3 days', $2)
       RETURNING id`,
      [teamId, user.id]
    )).rows[0].id;

    // Create 9 sample tasks across statuses, priorities, overdue, upcoming, and completed dates
    const t1 = (await client.query<{ id: string }>(
      `INSERT INTO tasks (project_id, assigned_to, created_by, title, description, status, priority, deadline, completed_at)
       VALUES ($1, $2, $2, 'Review database ER diagram', 'Finalize foreign keys and indexing before viva.', 'In Progress', 'High', NOW() + INTERVAL '18 hours', NULL)
       RETURNING id`,
      [p1, user.id]
    )).rows[0].id;

    await client.query(
      `INSERT INTO tasks (project_id, assigned_to, created_by, title, description, status, priority, deadline, completed_at) VALUES
       ($1, $3, $2, 'Implement resume upload API', 'Add validation and size limits for PDF uploads.', 'In Review', 'Urgent', NOW() - INTERVAL '2 days', NULL),
       ($1, $4, $2, 'Build student dashboard filters', 'Filter drives by CTC, branch, and deadline.', 'To Do', 'Medium', NOW() + INTERVAL '5 days', NULL),
       ($1, $5, $2, 'Coordinate mock interview schedule', 'Assign panel slots and update deadlines.', 'Completed', 'Medium', NOW() - INTERVAL '1 day', NOW() - INTERVAL '1 day'),
       ($1, $2, $2, 'Prepare placement demo walkthrough', 'Draft architecture explanation and API flow.', 'To Do', 'High', NOW() + INTERVAL '3 days', NULL),
       ($6, $4, $5, 'Audit responsive sidebar on mobile', 'Verify menu drawer and table horizontal scrolling.', 'In Progress', 'Low', NOW() + INTERVAL '12 days', NULL),
       ($6, $3, $5, 'Design deadline reminder rules', 'Avoid duplicate reminder alerts inside 24h window.', 'Completed', 'High', NOW() - INTERVAL '4 days', NOW() - INTERVAL '4 days'),
       ($7, $2, $2, 'Configure Nginx reverse proxy', 'Proxy /api/* to Nitro backend and serve SPA fallback.', 'Completed', 'Urgent', NOW() - INTERVAL '7 days', NOW() - INTERVAL '7 days'),
       ($7, $3, $2, 'Add PostgreSQL healthcheck', 'Wait for pg_isready before starting Nitro container.', 'Completed', 'High', NOW() - INTERVAL '9 days', NOW() - INTERVAL '9 days')`,
      [p1, user.id, arjun, sneha, priya, p2, p3]
    );

    // Log a daily work update
    await client.query(
      `INSERT INTO work_updates (task_id, user_id, update_text, hours_spent, progress_percent)
       VALUES ($1, $2, 'Reviewed table constraints, cascade rules, and query indexes.', 2.5, 70)`,
      [t1, user.id]
    );

    // Notifications for the Admin user
    await client.query(
      `INSERT INTO notifications (user_id, type, title, message, entity_type, entity_id) VALUES
       ($1, 'project_updated', 'Demo Workspace Ready', 'You are Admin of WorkFlow Demo Team with 3 sample projects.', 'team', $2),
       ($1, 'task_assigned', 'Task Ready for Review', 'Arjun moved "Implement resume upload API" to In Review.', 'project', $3)`,
      [user.id, teamId, p1]
    );

    // Activity logs
    await client.query(
      `INSERT INTO activity_logs (team_id, project_id, user_id, action, entity_type, entity_id) VALUES
       ($1, NULL, $2, 'created team', 'team', $1),
       ($1, $3, $2, 'created project "Campus Placement Portal"', 'project', $3),
       ($1, $4, $2, 'completed project "Docker CI/CD Pipeline"', 'project', $4)`,
      [teamId, user.id, p1, p3]
    );

    return { seeded: true, teamId, message: "Demo Admin workspace created!" };
  });

  setResponseStatus(event, result.seeded ? 201 : 200);
  return result;
});
