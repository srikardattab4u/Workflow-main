import { useEffect, useState } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, CartesianGrid } from "recharts";
import { apiRequest } from "@/lib/api";

interface WorkloadRow { user_id: string; name: string; email: string; job_title: string; total_assigned: number; completed_tasks: number; pending_tasks: number; overdue_tasks: number; }
interface OverviewResponse { projectProgress: Array<{ id: string; name: string; status: string; total_tasks: number; completed_tasks: number }>; productivityTrend: Array<{ date: string; completed_count: number }>; priorityBreakdown: Array<{ priority: string; count: number }>; }

export function AnalyticsPage() {
  const [workload, setWorkload] = useState<WorkloadRow[]>([]);
  const [overview, setOverview] = useState<OverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      apiRequest<{ workload: WorkloadRow[] }>("/api/analytics/workload"),
      apiRequest<OverviewResponse>("/api/analytics/overview"),
    ]).then(([w, o]) => { setWorkload(w.workload); setOverview(o); }).finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="text-sm text-zinc-400">Loading analytics...</p>;
  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-semibold">Workload & Analytics</h1><p className="text-sm text-zinc-400">Monitor team capacity, completion trends, and overdue work.</p></div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
          <h2 className="text-sm font-semibold mb-4">14-Day Completion Trend</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={overview?.productivityTrend ?? []}>
                <CartesianGrid stroke="#27272a" strokeDasharray="3 3" /><XAxis dataKey="date" stroke="#a1a1aa" fontSize={11} /><YAxis stroke="#a1a1aa" fontSize={12} allowDecimals={false} />
                <Tooltip contentStyle={{ backgroundColor: "#18181b", borderColor: "#27272a" }} />
                <Line type="monotone" dataKey="completed_count" stroke="#6366f1" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
          <h2 className="text-sm font-semibold mb-4">Workload Distribution (Pending vs Completed)</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={workload}>
                <XAxis dataKey="name" stroke="#a1a1aa" fontSize={11} /><YAxis stroke="#a1a1aa" fontSize={12} allowDecimals={false} />
                <Tooltip contentStyle={{ backgroundColor: "#18181b", borderColor: "#27272a" }} />
                <Bar dataKey="completed_tasks" stackId="a" fill="#22c55e" name="Completed" />
                <Bar dataKey="pending_tasks" stackId="a" fill="#6366f1" name="Pending" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-zinc-800 text-xs uppercase text-zinc-400"><tr><th className="p-3">Member</th><th className="p-3">Role / Title</th><th className="p-3">Assigned</th><th className="p-3">Completed</th><th className="p-3">Pending</th><th className="p-3">Overdue</th></tr></thead>
          <tbody className="divide-y divide-zinc-800">
            {workload.map((row) => (
              <tr key={row.user_id}>
                <td className="p-3 font-medium">{row.name}</td><td className="p-3 text-zinc-400">{row.job_title}</td><td className="p-3">{row.total_assigned}</td>
                <td className="p-3 text-emerald-400">{row.completed_tasks}</td><td className="p-3 text-indigo-400">{row.pending_tasks}</td>
                <td className={`p-3 ${row.overdue_tasks > 0 ? "text-red-400 font-semibold" : "text-zinc-400"}`}>{row.overdue_tasks}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}