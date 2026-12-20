import { createAuthClient } from "@neondatabase/auth";
import { BetterAuthReactAdapter } from "@neondatabase/auth/react/adapters";

const DEMO_SESSION_KEY = "workflow-demo-session";
const DEMO_SESSION_EVENT = "workflow-demo-session-change";

export const authClient = createAuthClient(import.meta.env.VITE_NEON_AUTH_URL, {
  adapter: BetterAuthReactAdapter(),
});

export function isDemoMode(): boolean {
  return import.meta.env.VITE_DEMO_MODE === "true";
}

export function getDemoToken(): string | null {
  return sessionStorage.getItem(DEMO_SESSION_KEY);
}

export function setDemoToken(token: string | null): void {
  if (token) sessionStorage.setItem(DEMO_SESSION_KEY, token);
  else sessionStorage.removeItem(DEMO_SESSION_KEY);
  window.dispatchEvent(new Event(DEMO_SESSION_EVENT));
}

export function subscribeToDemoSession(callback: () => void): () => void {
  window.addEventListener(DEMO_SESSION_EVENT, callback);
  return () => window.removeEventListener(DEMO_SESSION_EVENT, callback);
}

export async function getAccessToken(): Promise<string | null> {
  if (isDemoMode()) return getDemoToken();

  const tokenRes = await authClient.token();
  if (tokenRes?.data?.token) return tokenRes.data.token;
  const sessionRes = await authClient.getSession();
  return (sessionRes?.data?.session as { token?: string } | undefined)?.token ?? null;
}
