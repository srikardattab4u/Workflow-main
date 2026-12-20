import { useSyncExternalStore } from "react";
import { Navigate } from "react-router-dom";
import { authClient, getDemoToken, isDemoMode, subscribeToDemoSession } from "@/lib/auth";

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  if (isDemoMode()) return <DemoProtectedRoute>{children}</DemoProtectedRoute>;
  return <NeonProtectedRoute>{children}</NeonProtectedRoute>;
}

function DemoProtectedRoute({ children }: { children: React.ReactNode }) {
  const token = useSyncExternalStore(subscribeToDemoSession, getDemoToken, () => null);
  if (!token) return <Navigate to="/auth" replace />;
  return <>{children}</>;
}

function NeonProtectedRoute({ children }: { children: React.ReactNode }) {
  const { data: session, isPending } = authClient.useSession();
  if (isPending) {
    return (
      <div className="min-h-screen bg-zinc-950 flex items-center justify-center text-sm text-zinc-400">
        Verifying session...
      </div>
    );
  }
  if (!session?.user) return <Navigate to="/auth" replace />;
  return <>{children}</>;
}
