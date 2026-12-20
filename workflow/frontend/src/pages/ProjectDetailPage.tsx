import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { apiRequest } from "@/lib/api";
import type { Project, ProjectStatus, Task, TaskPriority } from "@/types";

interface ProjectMember { id: string; name: string; email: string; role: string; }

export function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [project, setProject] = useState<Project | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [members, setMembers] = useState<ProjectMember[]>([]);
  const [title, setTitle] = useState("");
  const [assignee, setAssignee] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("Medium");
  const [error, setError] = useState<string | null>(null);

  async function load() {
    if (!id) return;
    try {
      const res = await apiRequest<{ project: Project; tasks: Task[]; members: ProjectMember[] }>(`/api/projects/${id}`);
      setProject(res.project); setTasks(res.tasks); setMembers(res.members);
    } catch (e) { setError(e instanceof Error ? e.message : "Failed to load project"); }
  }

  useEffect(() => { load(); }, [id]);

  async function updateStatus(status: ProjectStatus) {
    if (!id) return;
    await apiRequest(`/api/projects/${id}`, { method: "PATCH", body: JSON.stringify({ status }) });
    await load();
  }

  async function addTask(e: React.FormEvent) {
    e.preventDefault(); if (!id) return;
    await apiRequest("/api/tasks", { method: "POST", body: JSON.stringify({ project_id: id, title, priority, assigned_to: assignee || null }) });
    setTitle(""); setAssignee(""); await load();
  }

  if (error) return <p className="text-sm text-red-400">{error}</p>;
  if (!project) return <p className="text-sm text-zinc-400">Loading project...</p>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link to="/projects" className="text-xs text-indigo-400 hover:underline">&larr; Back to Projects</Link>
          <h1 className="text-2xl font-semibold mt-1">{project.name}</h1>
          <p className="text-sm text-zinc-400 mt-1">{project.description || "No description provided."}</p>
        </div>
        <select value={project.status} onChange={(e) => updateStatus(e.target.value as ProjectStatus)} className="px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-800 text-sm">
          <option value="Planning">Planning</option><option value="Active">Active</option><option value="On Hold">On Hold</option><option value="Completed">Completed</option>
        </select>
      </div>
      <form onSubmit={addTask} className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 flex flex-wrap gap-3">
        <input required placeholder="Quick add task..." value={title} onChange={(e) => setTitle(e.target.value)} className="flex-1 min-w-52 px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm" />
        <select value={assignee} onChange={(e) => setAssignee(e.target.value)} className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm">
          <option value="">Unassigned</option>
          {members.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
        </select>
        <select value={priority} onChange={(e) => setPriority(e.target.value as TaskPriority)} className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm">
          <option value="Low">Low</option><option value="Medium">Medium</option><option value="High">High</option><option value="Urgent">Urgent</option>
        </select>
        <button className="px-4 py-2 rounded-lg bg-indigo-600 text-sm font-medium text-white">Add Task</button>
      </form>
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl divide-y divide-zinc-800">
        {tasks.length === 0 ? <p className="p-4 text-sm text-zinc-500">No tasks in this project yet.</p> : tasks.map((t) => (
          <div key={t.id} className="p-4 flex items-center justify-between">
            <div><p className="text-sm font-medium">{t.title}</p><p className="text-xs text-zinc-400">{t.assignee_name ?? "Unassigned"} · {t.priority}</p></div>
            <span className="text-xs px-2.5 py-1 rounded-full bg-zinc-800">{t.status}</span>
          </div>
        ))}
      </div>
    </div>
  );
}