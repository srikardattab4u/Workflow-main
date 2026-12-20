import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiRequest } from "@/lib/api";
import type { Project, ProjectStatus, Team } from "@/types";

const STATUSES: ProjectStatus[] = ["Planning", "Active", "On Hold", "Completed"];

export function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [teamId, setTeamId] = useState("");
  const [status, setStatus] = useState<ProjectStatus>("Planning");
  const [deadline, setDeadline] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  async function loadAll() {
    setLoading(true);
    try {
      const [projRes, teamRes] = await Promise.all([
        apiRequest<{ projects: Project[] }>("/api/projects"),
        apiRequest<{ teams: Team[] }>("/api/teams"),
      ]);
      setProjects(projRes.projects); setTeams(teamRes.teams);
      if (!teamId && teamRes.teams[0]) setTeamId(teamRes.teams[0].id);
    } catch (e) { setError(e instanceof Error ? e.message : "Failed to load projects"); }
    finally { setLoading(false); }
  }

  useEffect(() => { loadAll(); }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault(); setError(null);
    try {
      await apiRequest("/api/projects", { method: "POST", body: JSON.stringify({ team_id: teamId, name, description, status, deadline: deadline ? new Date(deadline).toISOString() : null }) });
      setName(""); setDescription(""); setDeadline(""); setShowCreate(false); await loadAll();
    } catch (e) { setError(e instanceof Error ? e.message : "Failed to create project"); }
  }

  async function handleDelete(id: string) {
    if (!window.confirm("Delete this project and all its tasks?")) return;
    try {
      await apiRequest(`/api/projects/${id}`, { method: "DELETE" });
      setProjects((prev) => prev.filter((p) => p.id !== id));
    } catch (e) { setError(e instanceof Error ? e.message : "Failed to delete project"); }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div><h1 className="text-2xl font-semibold">Projects</h1><p className="text-sm text-zinc-400">Manage team initiatives, statuses, and deadlines.</p></div>
        <button onClick={() => setShowCreate((v) => !v)} className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-sm font-medium text-white">+ New Project</button>
      </div>
      {error && <div className="p-3 rounded-lg bg-red-950/50 border border-red-900 text-red-300 text-sm">{error}</div>}
      {showCreate && (
        <form onSubmit={handleCreate} className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <input required placeholder="Project name" value={name} onChange={(e) => setName(e.target.value)} className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm" />
            <select required value={teamId} onChange={(e) => setTeamId(e.target.value)} className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm">
              {teams.length === 0 && <option value="">Create a team first</option>}
              {teams.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>
          <textarea placeholder="Project description" value={description} onChange={(e) => setDescription(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <select value={status} onChange={(e) => setStatus(e.target.value as ProjectStatus)} className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm">
              {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <input type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm" />
          </div>
          <button disabled={teams.length === 0} className="px-4 py-2 rounded-lg bg-indigo-600 disabled:opacity-50 text-sm font-medium text-white">Create Project</button>
        </form>
      )}
      {loading ? <p className="text-sm text-zinc-400">Loading projects...</p> : projects.length === 0 ? <p className="text-sm text-zinc-500">No projects found. Create your first project above.</p> : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {projects.map((p) => {
            const pct = p.total_tasks > 0 ? Math.round((p.completed_tasks / p.total_tasks) * 100) : 0;
            return (
              <div key={p.id} className="bg-zinc-900 border border-zinc-800 rounded-xl p-5 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <Link to={`/projects/${p.id}`} className="text-base font-semibold hover:text-indigo-400">{p.name}</Link>
                    <span className="text-xs px-2 py-0.5 rounded bg-zinc-800 text-zinc-300">{p.status}</span>
                  </div>
                  <p className="text-xs text-zinc-400 mt-1">{p.team_name}</p>
                  <p className="text-sm text-zinc-400 mt-2 line-clamp-2">{p.description || "No description"}</p>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between text-xs text-zinc-400"><span>{p.completed_tasks} / {p.total_tasks} tasks</span><span>{pct}%</span></div>
                  <div className="h-1.5 rounded-full bg-zinc-800 overflow-hidden"><div className="h-full bg-indigo-500" style={{ width: `${pct}%` }} /></div>
                  <div className="flex items-center justify-between pt-1 text-xs">
                    <span className="text-zinc-500">Deadline: {p.deadline ? new Date(p.deadline).toLocaleDateString() : "None"}</span>
                    <button onClick={() => handleDelete(p.id)} className="text-red-400 hover:underline">Delete</button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}