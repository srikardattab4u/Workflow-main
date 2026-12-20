import { useEffect, useState } from "react";
import { apiRequest } from "@/lib/api";
import type { Project, Task, TaskPriority, TaskStatus } from "@/types";

const STATUSES: TaskStatus[] = ["To Do", "In Progress", "In Review", "Completed"];
const PRIORITIES: TaskPriority[] = ["Low", "Medium", "High", "Urgent"];

export function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [view, setView] = useState<"table" | "kanban">("kanban");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [projectId, setProjectId] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("Medium");
  const [deadline, setDeadline] = useState("");

  async function loadTasks() {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (search) qs.set("search", search);
      if (statusFilter !== "All") qs.set("status", statusFilter);
      if (priorityFilter !== "All") qs.set("priority", priorityFilter);
      const [tasksRes, projRes] = await Promise.all([
        apiRequest<{ tasks: Task[] }>(`/api/tasks?${qs.toString()}`),
        apiRequest<{ projects: Project[] }>("/api/projects"),
      ]);
      setTasks(tasksRes.tasks); setProjects(projRes.projects);
      if (!projectId && projRes.projects[0]) setProjectId(projRes.projects[0].id);
    } catch (e) { setError(e instanceof Error ? e.message : "Failed to load tasks"); }
    finally { setLoading(false); }
  }

  useEffect(() => { loadTasks(); }, [search, statusFilter, priorityFilter]);

  async function handleCreateTask(e: React.FormEvent) {
    e.preventDefault();
    await apiRequest("/api/tasks", { method: "POST", body: JSON.stringify({ project_id: projectId, title, description, priority, deadline: deadline ? new Date(deadline).toISOString() : null }) });
    setTitle(""); setDescription(""); setDeadline(""); setShowCreate(false); await loadTasks();
  }

  async function handleStatusChange(taskId: string, nextStatus: TaskStatus) {
    await apiRequest(`/api/tasks/${taskId}`, { method: "PATCH", body: JSON.stringify({ status: nextStatus }) });
    setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, status: nextStatus } : t)));
  }

  async function handleDelete(taskId: string) {
    if (!window.confirm("Delete this task permanently?")) return;
    await apiRequest(`/api/tasks/${taskId}`, { method: "DELETE" });
    setTasks((prev) => prev.filter((t) => t.id !== taskId));
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div><h1 className="text-2xl font-semibold">Tasks</h1><p className="text-sm text-zinc-400">Organize work across table and Kanban views.</p></div>
        <div className="flex items-center gap-2">
          <button onClick={() => setView(view === "table" ? "kanban" : "table")} className="px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-800 text-sm hover:bg-zinc-800">{view === "table" ? "Kanban View" : "Table View"}</button>
          <button onClick={() => setShowCreate((v) => !v)} className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-sm font-medium text-white">+ New Task</button>
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <input placeholder="Search tasks..." value={search} onChange={(e) => setSearch(e.target.value)} className="px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-800 text-sm" />
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-800 text-sm"><option value="All">All Statuses</option>{STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}</select>
        <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} className="px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-800 text-sm"><option value="All">All Priorities</option>{PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}</select>
      </div>
      {showCreate && (
        <form onSubmit={handleCreateTask} className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input required placeholder="Task title" value={title} onChange={(e) => setTitle(e.target.value)} className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm" />
            <select required value={projectId} onChange={(e) => setProjectId(e.target.value)} className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm">{projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
          </div>
          <textarea placeholder="Description" value={description} onChange={(e) => setDescription(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <select value={priority} onChange={(e) => setPriority(e.target.value as TaskPriority)} className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm">{PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}</select>
            <input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm" />
          </div>
          <button className="px-4 py-2 rounded-lg bg-indigo-600 text-sm font-medium text-white">Create Task</button>
        </form>
      )}
      {loading && <p className="text-sm text-zinc-400">Loading tasks...</p>}
      {error && <p className="text-sm text-red-400">{error}</p>}
      {!loading && view === "kanban" && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {STATUSES.map((col) => (
            <div key={col} className="bg-zinc-900/70 border border-zinc-800 rounded-xl p-3 space-y-3">
              <div className="flex items-center justify-between px-1"><h3 className="text-sm font-semibold">{col}</h3><span className="text-xs text-zinc-500">{tasks.filter((t) => t.status === col).length}</span></div>
              <div className="space-y-2.5">
                {tasks.filter((t) => t.status === col).map((task) => (
                  <div key={task.id} className="bg-zinc-950 border border-zinc-800 rounded-lg p-3 space-y-2">
                    <p className="text-sm font-medium">{task.title}</p>
                    <p className="text-xs text-zinc-400">{task.project_name} · {task.priority}</p>
                    <div className="flex items-center justify-between pt-1">
                      <select value={task.status} onChange={(e) => handleStatusChange(task.id, e.target.value as TaskStatus)} className="text-xs bg-zinc-900 border border-zinc-800 rounded px-2 py-1">{STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}</select>
                      <button onClick={() => handleDelete(task.id)} className="text-xs text-zinc-500 hover:text-red-400">Delete</button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
      {!loading && view === "table" && (
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-800 text-zinc-400 text-xs uppercase"><tr><th className="p-3">Title</th><th className="p-3">Project</th><th className="p-3">Assignee</th><th className="p-3">Priority</th><th className="p-3">Status</th><th className="p-3">Deadline</th><th className="p-3 text-right">Actions</th></tr></thead>
            <tbody className="divide-y divide-zinc-800">
              {tasks.map((t) => (
                <tr key={t.id} className="hover:bg-zinc-800/30">
                  <td className="p-3 font-medium">{t.title}</td><td className="p-3 text-zinc-400">{t.project_name}</td><td className="p-3 text-zinc-400">{t.assignee_name ?? "Unassigned"}</td><td className="p-3">{t.priority}</td>
                  <td className="p-3"><select value={t.status} onChange={(e) => handleStatusChange(t.id, e.target.value as TaskStatus)} className="text-xs bg-zinc-950 border border-zinc-800 rounded px-2 py-1">{STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}</select></td>
                  <td className="p-3 text-zinc-400">{t.deadline ? new Date(t.deadline).toLocaleDateString() : "—"}</td>
                  <td className="p-3 text-right"><button onClick={() => handleDelete(t.id)} className="text-xs text-red-400 hover:underline">Delete</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}