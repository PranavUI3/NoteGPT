import { Link, useLocation } from "react-router-dom";
import { BookOpen, LayoutDashboard, PlusCircle } from "lucide-react";

// Top navigation bar shared across all pages.
export default function Navbar() {
  const { pathname } = useLocation();

  const linkClass = (active: boolean) =>
    `inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
      active
        ? "bg-indigo-50 text-indigo-700"
        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
            <BookOpen className="h-5 w-5" />
          </span>
          <div className="leading-tight">
            <span className="block text-base font-bold tracking-tight text-slate-900">
              Playlist NoteGPT
            </span>
            <span className="block text-[11px] font-medium text-slate-500">
              YouTube Courses → Markdown Notes
            </span>
          </div>
        </Link>

        <nav className="flex items-center gap-1.5">
          <Link to="/" className={linkClass(pathname === "/")}>
            <PlusCircle className="h-4 w-4" />
            <span>New Playlist</span>
          </Link>
          <Link to="/dashboard" className={linkClass(pathname === "/dashboard")}>
            <LayoutDashboard className="h-4 w-4" />
            <span>Dashboard</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
