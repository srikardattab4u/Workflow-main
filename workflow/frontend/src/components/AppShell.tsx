import { useEffect, useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { LayoutDashboard, Users, FolderKanban, CheckSquare, CalendarCheck, BarChart3, Activity, Bell, LogOut, Menu, X } from "lucide-react";
import { authClient, isDemoMode, setDemoToken } from "@/lib/auth";
import { apiRequest } from "@/lib/api";
import type { NotificationItem, UserProfile } from "@/types";

const NAV_ITEMS = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/my-work", label: "Daily Work", icon: CalendarCheck },
  { to: "/tasks", label: "Tasks", icon: CheckSquare },
  { to: "/projects", label: "Projects", icon: FolderKanban },
  { to: "/teams", label: "Teams", icon: Users },
  { to: "/analytics", label: "Workload & Analytics", icon: BarChart3 },
  { to: "/activity", label: "Activity Log", icon: Activity },
];

export function AppShell() {
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    Promise.all([
      apiRequest<{ user: UserProfile }>("/api/me"),
      apiRequest<{ notifications: NotificationItem[]; unreadCount: number }>("/api/notifications"),
    ]).then(([meRes, notifRes]) => {
      setProfile(meRes.user);
      setNotifications(notifRes.notifications);
      setUnreadCount(notifRes.unreadCount);
    }).catch(() => {});
  }, []);

  async function markAllRead() {
    await apiRequest("/api/notifications/read-all", { method: "PATCH" });
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    setUnreadCount(0);
  }

  async function handleLogout() {
    if (isDemoMode()) {
      setDemoToken(null);
      navigate("/auth");
      return;
    }
    await authClient.signOut();
    navigate("/auth");
  }

  return (
    <div className="min-h-screen flex bg-zinc-950 text-zinc-100">
      <aside className={`fixed inset-y-0 left-0 z-40 w-64 bg-zinc-900 border-r border-zinc-800 flex flex-col transition-transform lg:static lg:translate-x-0 ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="h-16 px-6 flex items-center justify-between border-b border-zinc-800">
          <span className="text-lg font-semibold tracking-tight text-white">WorkFlow</span>
          <button className="lg:hidden text-zinc-400" onClick={() => setSidebarOpen(false)}><X className="w-5 h-5" /></button>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === "/"} onClick={() => setSidebarOpen(false)}
              className={({ isActive }) => `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${isActive ? "bg-zinc-800 text-white border border-zinc-700" : "text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/50"}`}>
              <Icon className="w-4 h-4" />{label}
            </NavLink>
          ))}
        </nav>
        <div className="p-4 border-t border-zinc-800 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-sm font-medium truncate">{profile?.name ?? "Loading..."}</p>
            <p className="text-xs text-zinc-400 truncate">{profile?.email ?? ""}</p>
          </div>
          <button onClick={handleLogout} title="Sign Out" className="p-2 rounded-lg text-zinc-400 hover:text-red-400 hover:bg-zinc-800"><LogOut className="w-4 h-4" /></button>
        </div>
      </aside>
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 px-4 lg:px-8 border-b border-zinc-800 bg-zinc-950/80 backdrop-blur flex items-center justify-between">
          <button className="lg:hidden p-2 rounded-lg text-zinc-400 hover:bg-zinc-900" onClick={() => setSidebarOpen(true)}><Menu className="w-5 h-5" /></button>
          <div className="ml-auto flex items-center gap-4 relative">
            <button onClick={() => setNotifOpen((v) => !v)} className="relative p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-900">
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && <span className="absolute -top-0.5 -right-0.5 h-4 min-w-4 px-1 rounded-full bg-indigo-500 text-[10px] font-semibold text-white flex items-center justify-center">{unreadCount}</span>}
            </button>
            {notifOpen && (
              <div className="absolute right-0 top-12 w-80 bg-zinc-900 border border-zinc-800 rounded-xl shadow-2xl p-3 z-50">
                <div className="flex items-center justify-between pb-2 mb-2 border-b border-zinc-800">
                  <span className="text-sm font-semibold">Notifications</span>
                  <button onClick={markAllRead} className="text-xs text-indigo-400 hover:underline">Mark all read</button>
                </div>
                <div className="max-h-72 overflow-y-auto space-y-2">
                  {notifications.length === 0 ? <p className="text-xs text-zinc-500 py-4 text-center">No notifications yet</p> : notifications.map((n) => (
                    <div key={n.id} className={`p-2.5 rounded-lg text-xs border ${n.is_read ? "bg-zinc-950/50 border-zinc-800/60 text-zinc-400" : "bg-zinc-800/60 border-zinc-700 text-zinc-100"}`}>
                      <p className="font-medium">{n.title}</p>
                      <p className="mt-0.5 text-zinc-400">{n.message}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </header>
        <main className="flex-1 p-4 lg:p-8 max-w-7xl w-full mx-auto"><Outlet /></main>
      </div>
    </div>
  );
}
