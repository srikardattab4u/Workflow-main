import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { authClient, getDemoToken, isDemoMode, setDemoToken } from "@/lib/auth";
import { apiRequest } from "@/lib/api";

export function AuthPage() {
  const navigate = useNavigate();
  const demoMode = isDemoMode();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState(demoMode ? (import.meta.env.VITE_DEMO_ADMIN_EMAIL ?? "admin@workflow.local") : "");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (demoMode && getDemoToken()) navigate("/", { replace: true });
  }, [demoMode, navigate]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (demoMode) {
        const response = await fetch("/api/demo/login", {
          method: "POST",
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.statusMessage || "Demo sign in failed");
        setDemoToken(result.token);
        await apiRequest("/api/demo/seed", { method: "POST" });
        navigate("/");
        return;
      }

      if (mode === "register") {
        const res = await authClient.signUp.email({ name, email, password });
        if (res.error) throw new Error(res.error.message || "Registration failed");
      } else {
        const res = await authClient.signIn.email({ email, password });
        if (res.error) throw new Error(res.error.message || "Invalid credentials");
      }
      navigate("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-zinc-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-xl p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-white">WorkFlow</h1>
          <p className="text-sm text-zinc-400 mt-1">{demoMode ? "Local demo admin sign in" : mode === "login" ? "Sign in to your team workspace" : "Create your WorkFlow account"}</p>
        </div>
        {demoMode && <p className="text-xs text-zinc-400">Demo admin account: <span className="text-zinc-200">{email}</span>. No email verification is required.</p>}
        {error && <div className="p-3 rounded-lg bg-red-950/50 border border-red-900 text-red-300 text-sm">{error}</div>}
        <form onSubmit={handleSubmit} className="space-y-4">
          {!demoMode && mode === "register" && (
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1">Full Name</label>
              <input required value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm focus:outline-none focus:border-indigo-500" />
            </div>
          )}
          {!demoMode && <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1">Email</label>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm focus:outline-none focus:border-indigo-500" />
          </div>}
          {!demoMode && <div>
            <label className="block text-xs font-medium text-zinc-400 mb-1">Password</label>
            <input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm focus:outline-none focus:border-indigo-500" />
          </div>}
          <button disabled={loading} className="w-full py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-sm font-medium text-white">
            {loading ? "Please wait..." : demoMode ? "Continue as Demo Admin" : mode === "login" ? "Sign In" : "Create Account"}
          </button>
        </form>
        {!demoMode && <button type="button" onClick={() => setMode(mode === "login" ? "register" : "login")} className="w-full text-center text-xs text-zinc-400 hover:text-zinc-200">
          {mode === "login" ? "Don't have an account? Register" : "Already have an account? Sign In"}
        </button>}
      </div>
    </div>
  );
}
