import { createError, getHeader, type H3Event } from "h3";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { queryOne } from "./db";
export interface AppUser { id: string; auth_id: string; name: string; email: string; job_title: string; bio: string; avatar_url: string | null; }
export type TeamRole = "Admin" | "Manager" | "Member";
let jwksCache: ReturnType<typeof createRemoteJWKSet> | null = null;
function getJwks() {
  if (!jwksCache) {
    const jwksUrl = process.env.NEON_AUTH_JWKS_URL;
    if (!jwksUrl) throw new Error("NEON_AUTH_JWKS_URL environment variable is not set");
    jwksCache = createRemoteJWKSet(new URL(jwksUrl));
  }
  return jwksCache;
}
export async function requireAuth(event: H3Event): Promise<AppUser> {
  const authHeader = getHeader(event, "authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) throw createError({ statusCode: 401, statusMessage: "Missing or invalid Authorization header" });
  const token = authHeader.slice(7).trim();

  if (process.env.DEMO_MODE === "true" && process.env.DEMO_SESSION_SECRET) {
    let demoSubject: string | undefined;
    try {
      const { payload } = await jwtVerify(token, new TextEncoder().encode(process.env.DEMO_SESSION_SECRET), {
        issuer: "workflow-demo",
        audience: "workflow-api",
      });
      if (typeof payload.sub === "string") demoSubject = payload.sub;
    } catch {
      // Continue with the regular Neon Auth token check.
    }

    if (demoSubject) {
      const demoUser = await queryOne<AppUser>(
        `SELECT id, auth_id, name, email, job_title, bio, avatar_url FROM users WHERE id = $1 AND auth_id = 'workflow-demo-admin'`,
        [demoSubject]
      );
      if (demoUser) return demoUser;
      throw createError({ statusCode: 401, statusMessage: "Invalid demo session" });
    }
  }

  const baseUrl = process.env.NEON_AUTH_BASE_URL;
  if (!baseUrl) throw createError({ statusCode: 500, statusMessage: "NEON_AUTH_BASE_URL is not configured" });
  try {
    const issuer = new URL(baseUrl).origin;
    const { payload } = await jwtVerify(token, getJwks(), { issuer });
    const authId = payload.sub;
    const email = typeof payload.email === "string" ? payload.email : null;
    const name = typeof payload.name === "string" && payload.name.trim() ? payload.name.trim() : email?.split("@")[0] ?? "User";
    if (!authId || !email) throw new Error("JWT missing sub or email claim");
    const user = await queryOne<AppUser>(
      `INSERT INTO users (auth_id, name, email) VALUES ($1, $2, $3)
       ON CONFLICT (auth_id) DO UPDATE SET email = EXCLUDED.email
       RETURNING id, auth_id, name, email, job_title, bio, avatar_url`,
      [authId, name, email]
    );
    if (!user) throw new Error("Failed to sync user record");
    return user;
  } catch {
    throw createError({ statusCode: 401, statusMessage: "Unauthorized: Invalid or expired authentication token" });
  }
}
export async function requireTeamRole(userId: string, teamId: string, allowedRoles: TeamRole[] = ["Admin", "Manager", "Member"]): Promise<TeamRole> {
  const membership = await queryOne<{ role: TeamRole }>(`SELECT role FROM team_members WHERE team_id = $1 AND user_id = $2`, [teamId, userId]);
  if (!membership) throw createError({ statusCode: 403, statusMessage: "Forbidden: You are not a member of this team" });
  if (!allowedRoles.includes(membership.role)) throw createError({ statusCode: 403, statusMessage: `Forbidden: Requires role ${allowedRoles.join(" or ")}` });
  return membership.role;
}
