import { useEffect, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { apiRequest } from "@/lib/api";

interface DashboardResponse {
  summary: { totalProjects: number; totalTasks: number; completedTasks: number; pendingTasks: number; overdueTasks: number; myAssignedTasks: number; completionPercentage: number; };
  upcomingDeadlines: Array<{ id: string; title: string; priority: string; deadline: string; project_name: string }>;
  recentActivities: Array<{ id: string; user_name: string; action: string; created_at: string }>;
  tasksByStatus: Array<{ status: string; count: number }>;
}

export function DashboardPage() {
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<DashboardResponse>("/api/dashboard")
      .then(setData)
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load dashboard"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="text-zinc-400 text-sm">Loading dashboard...</div>;
  if (error) return <div className="text-red-400 text-sm">Error: {error}</div>;
  if (!data) return null;

  const cards = [
    { label: "Total Projects", value: data.summary.totalProjects },
    { label: "Total Tasks", value: data.summary.totalTasks },
    { label: "Completed Tasks", value: data.summary.completedTasks },
    { label: "Pending Tasks", value: data.summary.pendingTasks },
    { label: "Overdue Tasks", value: data.summary.overdueTasks, danger: data.summary.overdueTasks > 0 },
    { label: "Assigned to Me", value: data.summary.myAssignedTasks },
    { label: "Completion Rate", value: `${data.summary.completionPercentage}%` },
  ];

  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-semibold">Dashboard</h1><p className="text-sm text-zinc-400">Real-time overview across your teams and projects.</p></div>
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
        {cards.map((c) => (
          <div key={c.label} className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
            <p className="text-xs text-zinc-400">{c.label}</p>
            <p className={`text-2xl font-semibold mt-1 ${c.danger ? "text-red-400" : "text-white"}`}>{c.value}</p>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-zinc-900 border border-zinc-800 rounded-xl p-5">
          <h2 className="text-sm font-semibold mb-4">Tasks by Status</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.tasksByStatus}>
                <XAxis dataKey="status" stroke="#a1a1aa" fontSize={12} />
                <YAxis stroke="#a1a1aa" fontSize={12} allowDecimals={false} />
                <Tooltip contentStyle={{ backgroundColor: "#18181b", borderColor: "#27272a" }} />
                <Bar dataKey="count" fill="#6366f1" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
          <h2 className="text-sm font-semibold mb-4">Upcoming Deadlines</h2>
          {data.upcomingDeadlines.length === 0 ? <p className="text-xs text-zinc-500">No pending tasks with deadlines.</p> : (
            <div className="space-y-3">
              {data.upcomingDeadlines.map((t) => (
                <div key={t.id} className="p-3 rounded-lg bg-zinc-950 border border-zinc-800">
                  <p className="text-sm font-medium">{t.title}</p>
                  <p className="text-xs text-zinc-400 mt-0.5">{t.project_name} · Due {new Date(t.deadline).toLocaleDateString()}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
        <h2 className="text-sm font-semibold mb-3">Recent Team Activity</h2>
        {data.recentActivities.length === 0 ? <p className="text-xs text-zinc-500">No recent activity recorded yet.</p> : (
          <div className="divide-y divide-zinc-800">
            {data.recentActivities.map((a) => (
              <div key={a.id} className="py-2.5 flex items-center justify-between text-sm">
                <span><strong className="text-white">{a.user_name}</strong> <span className="text-zinc-400">{a.action}</span></span>
                <span className="text-xs text-zinc-500">{new Date(a.created_at).toLocaleString()}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}