import { useEffect, useState } from "react";
import { apiRequest } from "@/lib/api";
import type { Team, TeamRole } from "@/types";

interface TeamMemberRow { id: string; user_id: string; name: string; email: string; job_title: string; role: TeamRole; joined_at: string; }

export function TeamsPage() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);
  const [myRole, setMyRole] = useState<TeamRole>("Member");
  const [members, setMembers] = useState<TeamMemberRow[]>([]);
  const [teamName, setTeamName] = useState("");
  const [teamDesc, setTeamDesc] = useState("");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<TeamRole>("Member");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  async function loadTeams() {
    setLoading(true);
    try {
      const res = await apiRequest<{ teams: Team[] }>("/api/teams");
      setTeams(res.teams);
      if (!selectedTeamId && res.teams[0]) setSelectedTeamId(res.teams[0].id);
    } catch (e) { setError(e instanceof Error ? e.message : "Failed to load teams"); }
    finally { setLoading(false); }
  }

  async function loadMembers(teamId: string) {
    try {
      const res = await apiRequest<{ members: TeamMemberRow[]; myRole: TeamRole }>(`/api/teams/${teamId}`);
      setMembers(res.members); setMyRole(res.myRole);
    } catch (e) { setError(e instanceof Error ? e.message : "Failed to load members"); }
  }

  useEffect(() => { loadTeams(); }, []);
  useEffect(() => { if (selectedTeamId) loadMembers(selectedTeamId); }, [selectedTeamId]);

  async function handleCreateTeam(e: React.FormEvent) {
    e.preventDefault(); setError(null);
    const res = await apiRequest<{ team: { id: string } }>("/api/teams", { method: "POST", body: JSON.stringify({ name: teamName, description: teamDesc }) });
    setTeamName(""); setTeamDesc("");
    await loadTeams(); setSelectedTeamId(res.team.id);
  }

  async function handleAddMember(e: React.FormEvent) {
    e.preventDefault(); if (!selectedTeamId) return; setError(null);
    try {
      await apiRequest(`/api/teams/${selectedTeamId}/members`, { method: "POST", body: JSON.stringify({ email: inviteEmail, role: inviteRole }) });
      setInviteEmail(""); await loadMembers(selectedTeamId); await loadTeams();
    } catch (e) { setError(e instanceof Error ? e.message : "Could not add member"); }
  }

  async function handleRoleChange(memberId: string, role: TeamRole) {
    if (!selectedTeamId) return;
    await apiRequest(`/api/teams/${selectedTeamId}/members/${memberId}`, { method: "PATCH", body: JSON.stringify({ role }) });
    await loadMembers(selectedTeamId);
  }

  async function handleRemoveMember(memberId: string) {
    if (!selectedTeamId || !window.confirm("Remove this member from the team?")) return;
    await apiRequest(`/api/teams/${selectedTeamId}/members/${memberId}`, { method: "DELETE" });
    await loadMembers(selectedTeamId); await loadTeams();
  }

  const canManage = myRole === "Admin" || myRole === "Manager";
  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-semibold">Teams</h1><p className="text-sm text-zinc-400">Create teams, invite members, and manage roles.</p></div>
      {error && <div className="p-3 rounded-lg bg-red-950/50 border border-red-900 text-red-300 text-sm">{error}</div>}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="space-y-4">
          <form onSubmit={handleCreateTeam} className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 space-y-3">
            <h2 className="text-sm font-semibold">Create New Team</h2>
            <input required placeholder="Team name" value={teamName} onChange={(e) => setTeamName(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm" />
            <input placeholder="Description (optional)" value={teamDesc} onChange={(e) => setTeamDesc(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm" />
            <button className="w-full py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-sm font-medium text-white">Create Team</button>
          </form>
          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-3 space-y-2">
            <h2 className="text-sm font-semibold px-1">My Teams</h2>
            {loading && <p className="text-xs text-zinc-400 px-1">Loading...</p>}
            {!loading && teams.length === 0 && <p className="text-xs text-zinc-500 px-1">No teams yet.</p>}
            {teams.map((t) => (
              <button key={t.id} onClick={() => setSelectedTeamId(t.id)} className={`w-full text-left p-3 rounded-lg border transition-colors ${selectedTeamId === t.id ? "bg-zinc-800 border-zinc-700" : "bg-zinc-950 border-zinc-800 hover:bg-zinc-800/40"}`}>
                <div className="flex justify-between items-center"><span className="text-sm font-medium">{t.name}</span><span className="text-[11px] px-2 py-0.5 rounded bg-zinc-900 text-zinc-300">{t.my_role}</span></div>
                <p className="text-xs text-zinc-400 mt-1">{t.member_count} members · {t.project_count} projects</p>
              </button>
            ))}
          </div>
        </div>
        <div className="lg:col-span-2 bg-zinc-900 border border-zinc-800 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between"><h2 className="text-sm font-semibold">Team Members</h2><span className="text-xs text-zinc-400">Your role: {myRole}</span></div>
          {canManage && selectedTeamId && (
            <form onSubmit={handleAddMember} className="flex flex-wrap gap-2">
              <input required type="email" placeholder="Member email (must be registered)" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} className="flex-1 min-w-52 px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm" />
              <select value={inviteRole} onChange={(e) => setInviteRole(e.target.value as TeamRole)} className="px-3 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-sm">
                <option value="Member">Member</option><option value="Manager">Manager</option><option value="Admin">Admin</option>
              </select>
              <button className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-sm font-medium text-white">Add Member</button>
            </form>
          )}
          <div className="divide-y divide-zinc-800">
            {members.map((m) => (
              <div key={m.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                <div><p className="text-sm font-medium">{m.name}</p><p className="text-xs text-zinc-400">{m.email} · {m.job_title}</p></div>
                <div className="flex items-center gap-2">
                  {myRole === "Admin" ? (
                    <select value={m.role} onChange={(e) => handleRoleChange(m.id, e.target.value as TeamRole)} className="text-xs bg-zinc-950 border border-zinc-800 rounded px-2 py-1">
                      <option value="Admin">Admin</option><option value="Manager">Manager</option><option value="Member">Member</option>
                    </select>
                  ) : <span className="text-xs px-2 py-1 rounded bg-zinc-800">{m.role}</span>}
                  {canManage && <button onClick={() => handleRemoveMember(m.id)} className="text-xs text-red-400 hover:underline">Remove</button>}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}