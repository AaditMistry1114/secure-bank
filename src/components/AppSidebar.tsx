import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import {
  LayoutDashboard,
  PlusCircle,
  SendHorizontal,
  ArrowLeftRight,
  ShieldAlert,
  LogOut,
  Shield,
  Settings,
} from "lucide-react";

export default function AppSidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const isAdmin = user?.username === "admin";

  const userLinks = [
    { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/add-money", label: "Add Money", icon: PlusCircle },
    { to: "/send-money", label: "Send Money", icon: SendHorizontal },
    { to: "/transactions", label: "Transactions", icon: ArrowLeftRight },
  ];

  const adminLinks = [
    { to: "/admin", label: "Admin Panel", icon: Settings },
  ];

  const links = isAdmin ? adminLinks : userLinks;

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <aside className="fixed left-0 top-0 z-40 flex h-screen w-64 flex-col bank-gradient text-primary-foreground">
      {/* Logo */}
      <div className="flex items-center gap-3 px-6 py-6 border-b border-white/10">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary">
          <Shield className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-sm font-bold tracking-wide">SecureBank</h1>
          <p className="text-[11px] text-white/50">Management System</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 space-y-1 px-3 py-4">
        {links.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200 ${
                isActive
                  ? "bg-white/15 text-white"
                  : "text-white/60 hover:bg-white/8 hover:text-white/90"
              }`
            }
          >
            <Icon className="h-4 w-4" />
            {label}
          </NavLink>
        ))}
      </nav>

      {/* User */}
      <div className="border-t border-white/10 p-4">
        {user ? (
          <div className="mb-3 flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/30 text-xs font-bold">
              {user?.username?.slice(0, 2).toUpperCase() || "U"}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{user?.username}</p>
              <p className="text-xs text-white/40">Active Session</p>
            </div>
          </div>
        ) : (
          <div className="mb-3 flex items-center gap-3 animate-pulse">
            <div className="h-9 w-9 rounded-full bg-white/10" />
            <div className="flex-1 space-y-2">
              <div className="h-3 w-20 rounded bg-white/10" />
              <div className="h-2 w-16 rounded bg-white/5" />
            </div>
          </div>
        )}
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-white/50 transition-colors hover:bg-white/8 hover:text-white/80 active:scale-[0.97] mb-2"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
        <p className="text-[10px] text-center text-white/20 mt-2 font-mono italic">Developed by Aadit</p>
      </div>
    </aside>
  );
}
