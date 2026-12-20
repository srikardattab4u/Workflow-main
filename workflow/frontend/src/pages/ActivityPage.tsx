import { useEffect, useState } from "react";
import { apiRequest } from "@/lib/api";

interface ActivityRow { id: string; user_name: string; team_name: string | null; action: string; entity_type: string; created_at: string; }

export function ActivityPage() {
  const [activities, setActivities] = useState<ActivityRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<{ activities: ActivityRow[] }>("/api/activities").then((res) => setActivities(res.activities)).finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="text-sm text-zinc-400">Loading activity log...</p>;
  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-semibold">Activity Log</h1><p className="text-sm text-zinc-400">Audit trail of project, task, and membership actions.</p></div>
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl divide-y divide-zinc-800">
        {activities.length === 0 ? <p className="p-6 text-sm text-zinc-500 text-center">No activities recorded yet.</p> : activities.map((a) => (
          <div key={a.id} className="p-4 flex flex-wrap items-center justify-between gap-2 text-sm">
            <div><span className="font-medium text-white">{a.user_name}</span> <span className="text-zinc-400">{a.action}</span>{a.team_name && <span className="text-xs text-zinc-500 ml-2">({a.team_name})</span>}</div>
            <span className="text-xs text-zinc-500">{new Date(a.created_at).toLocaleString()}</span>
          </div>
        ))}
      </div>
    </div>
  );
}