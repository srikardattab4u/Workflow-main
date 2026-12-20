import { createError, defineEventHandler } from "h3";
import { SignJWT } from "jose";
import { withTransaction } from "../../../utils/db";

export default defineEventHandler(async (event) => {
  if (process.env.DEMO_MODE !== "true") {
    throw createError({ statusCode: 404, statusMessage: "Not found" });
  }

  const expectedEmail = process.env.DEMO_ADMIN_EMAIL ?? "admin@workflow.local";
  const sessionSecret = process.env.DEMO_SESSION_SECRET;

  if (!sessionSecret || sessionSecret.length < 32) {
    throw createError({ statusCode: 500, statusMessage: "Demo login is not configured correctly" });
  }

  const user = await withTransaction(async (client) => {
    const userResult = await client.query<{
      id: string;
      auth_id: string;
      name: string;
      email: string;
      job_title: string;
      bio: string;
      avatar_url: string | null;
    }>(
      `INSERT INTO users (auth_id, name, email, job_title)
       VALUES ('workflow-demo-admin', 'Demo Admin', $1, 'Project Admin')
       ON CONFLICT (auth_id) DO UPDATE SET email = EXCLUDED.email, name = EXCLUDED.name, job_title = EXCLUDED.job_title
       RETURNING id, auth_id, name, email, job_title, bio, avatar_url`,
      [expectedEmail]
    );
    const user = userResult.rows[0];

    return user;
  });

  const token = await new SignJWT({ demo: true })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer("workflow-demo")
    .setAudience("workflow-api")
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(new TextEncoder().encode(sessionSecret));

  return { token, user };
});
