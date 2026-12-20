import { useEffect, useState } from "react";
import { apiRequest } from "@/lib/api";
import type { Task, TaskStatus } from "@/types";

interface WorkUpdateRow { id: string; task_title: string; project_name: string; update_text: string; hours_spent: string; progress_percent: number; created_at: string; }

export function DailyWorkPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [updates, setUpdates] = useState<WorkUpdateRow[]>([]);
  const [selectedTaskId, setSelectedTaskId] = useState("");
  const [updateText, setUpdateText] = useState("");
  const [hoursSpent, setHoursSpent] = useState("1");
  const [progress, setProgress] = useState("50");
  const [status, setStatus] = useState<TaskStatus>("In Progress");
  const [loading, setLoading] = useState(true);

  async function loadWork() {
    setLoading(true);
    try {
      const res = await apiRequest<{ assignedTasks: Task[]; todaysUpdates: WorkUpdateRow[] }>("/api/my-work");
      setTasks(res.assignedTasks); setUpdates(res.todaysUpdates);
      if (!selectedTaskId && res.assignedTasks[0]) setSelectedTaskId(res.assignedTasks[0].id);
    } finally { setLoading(false); }
  }

  useEffect(() => { loadWork(); }, []);

  async function submitUpdate(e: React.FormEvent) {
    e.preventDefault(); if (!selectedTaskId) return;
    await apiRequest(`/api/tasks/${selectedTaskId}/updates`, { method: "POST", body: JSON.stringify({ update_text: updateText, hours_spent: Number(hoursSpent), progress_percent: Number(progress), status }) });
    setUpdateText(""); await loadWork();
  }

  if (loading) return <p className="text-sm text-zinc-400">Loading daily work...</p>;
  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-semibold">Daily Work Tracking</h1><p className="text-sm text-zinc-400">Track assigned tasks, log daily progress, and review upcoming deadlines.</p></div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={submitUpdate} className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-semibold">Record Daily Work Update</h2>
          <select required value={selectedTaskId} onChange={(e) => setSelectedTaskId(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm">
            {tasks.length === 0 && <option value="">No tasks assigned to you</option>}
            {tasks.map((t) => <option key={t.id} value={t.id}>{t.title} ({t.project_name})</option>)}
          </select>
          <textarea required placeholder="What did you accomplish today?" value={updateText} onChange={(e) => setUpdateText(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm min-h-24" />
          <div className="grid grid-cols-3 gap-3">
            <div><label className="text-xs text-zinc-400">Hours Spent</label><input type="number" step="0.5" min="0" max="24" value={hoursSpent} onChange={(e) => setHoursSpent(e.target.value)} className="w-full mt-1 px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm" /></div>
            <div><label className="text-xs text-zinc-400">Progress %</label><input type="number" min="0" max="100" value={progress} onChange={(e) => setProgress(e.target.value)} className="w-full mt-1 px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm" /></div>
            <div><label className="text-xs text-zinc-400">New Status</label><select value={status} onChange={(e) => setStatus(e.target.value as TaskStatus)} className="w-full mt-1 px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm"><option value="To Do">To Do</option><option value="In Progress">In Progress</option><option value="In Review">In Review</option><option value="Completed">Completed</option></select></div>
          </div>
          <button disabled={tasks.length === 0} className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-sm font-medium text-white">Save Work Update</button>
        </form>
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 space-y-3">
          <h2 className="text-sm font-semibold">Today&apos;s Logged Updates</h2>
          {updates.length === 0 ? <p className="text-xs text-zinc-500">No work updates logged today yet.</p> : updates.map((u) => (
            <div key={u.id} className="p-3 rounded-lg bg-zinc-950 border border-zinc-800 text-sm">
              <div className="flex justify-between"><span className="font-medium">{u.task_title}</span><span className="text-xs text-indigo-400">{u.hours_spent}h · {u.progress_percent}%</span></div>
              <p className="text-xs text-zinc-400 mt-1">{u.update_text}</p>
            </div>
          ))}
        </div>
      </div>
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 space-y-3">
        <h2 className="text-sm font-semibold">My Assigned Tasks ({tasks.length})</h2>
        <div className="space-y-2">
          {tasks.map((t) => (
            <div key={t.id} className="p-3 rounded-lg bg-zinc-950 border border-zinc-800 flex items-center justify-between">
              <div><p className="text-sm font-medium">{t.title}</p><p className="text-xs text-zinc-400">{t.project_name} · Priority: {t.priority} · Deadline: {t.deadline ? new Date(t.deadline).toLocaleDateString() : "None"}</p></div>
              <span className="text-xs px-2.5 py-1 rounded-full bg-zinc-800 text-zinc-200">{t.status}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}