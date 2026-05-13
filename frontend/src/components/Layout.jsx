import React from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { Sun, Moon, Sparkles, LogOut, LayoutDashboard, Upload, Target, Map, FileCheck, User } from "lucide-react";

const navItems = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/upload", label: "Upload", icon: Upload },
  { to: "/analysis", label: "Skill Gap", icon: Target },
  { to: "/roadmap", label: "Roadmap", icon: Map },
  { to: "/resume", label: "AI Resume", icon: FileCheck },
  { to: "/profile", label: "Profile", icon: User },
];

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background text-foreground grain">
      <div className="fixed inset-0 -z-10 ambient-glow pointer-events-none" />
      <header className="sticky top-0 z-50 backdrop-blur-2xl bg-background/60 border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2 group" data-testid="brand-link">
            <div className="w-9 h-9 rounded-xl bg-amber-500 flex items-center justify-center shadow-[0_0_20px_rgba(245,158,11,0.4)] group-hover:shadow-[0_0_30px_rgba(245,158,11,0.7)] transition-shadow">
              <Sparkles className="w-5 h-5 text-black" strokeWidth={2} />
            </div>
            <div className="leading-tight">
              <div className="font-heading font-semibold text-lg">Career.AI</div>
              <div className="text-[10px] tracking-[0.2em] uppercase text-muted-foreground">Advisor</div>
            </div>
          </Link>

          {user && (
            <nav className="hidden lg:flex items-center gap-1" data-testid="main-nav">
              {navItems.map((n) => (
                <NavLink
                  key={n.to}
                  to={n.to}
                  data-testid={`nav-${n.label.toLowerCase().replace(/\s+/g, "-")}`}
                  className={({ isActive }) =>
                    `flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                      isActive
                        ? "bg-amber-500/10 text-amber-500"
                        : "text-muted-foreground hover:text-foreground hover:bg-white/5 dark:hover:bg-white/5"
                    }`
                  }
                >
                  <n.icon className="w-4 h-4" />
                  {n.label}
                </NavLink>
              ))}
            </nav>
          )}

          <div className="flex items-center gap-2">
            <button
              data-testid="theme-toggle"
              onClick={toggle}
              className="p-2 rounded-lg hover:bg-white/5 dark:hover:bg-white/5 transition-colors"
              aria-label="Toggle theme"
            >
              {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            {user ? (
              <>
                <span className="hidden md:inline text-sm text-muted-foreground" data-testid="user-name">{user.name}</span>
                <button
                  data-testid="logout-button"
                  onClick={() => {
                    logout();
                    navigate("/");
                  }}
                  className="p-2 rounded-lg hover:bg-white/5 dark:hover:bg-white/5 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            ) : (
              <>
                <Link to="/login" data-testid="header-login" className="text-sm px-3 py-2 rounded-lg hover:bg-white/5 dark:hover:bg-white/5">
                  Log in
                </Link>
                <Link
                  to="/signup"
                  data-testid="header-signup"
                  className="text-sm bg-amber-500 hover:bg-amber-600 text-black font-semibold px-4 py-2 rounded-lg shadow-[0_0_20px_rgba(245,158,11,0.3)] transition-colors"
                >
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">{children}</main>
    </div>
  );
}
