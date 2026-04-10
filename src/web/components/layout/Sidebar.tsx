import { Link, useLocation } from "wouter";
import {
  LayoutDashboard, BookOpen, Brain, Layers, Calendar, MessageSquare,
  BarChart2, Sparkles, GraduationCap, Menu, X
} from "lucide-react";
import { useState } from "react";

const navItems = [
  { path: "/", label: "Dashboard", icon: LayoutDashboard },
  { path: "/notes", label: "My Notes", icon: BookOpen },
  { path: "/quizzes", label: "Quizzes", icon: Brain },
  { path: "/flashcards", label: "Flashcards", icon: Layers },
  { path: "/timetable", label: "Timetable", icon: Calendar },
  { path: "/chat", label: "AI Tutor", icon: MessageSquare },
  { path: "/progress", label: "Progress", icon: BarChart2 },
];

export function Sidebar() {
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <>
      {/* Mobile toggle */}
      <button
        onClick={() => setMobileOpen(!mobileOpen)}
        className="fixed top-4 left-4 z-50 md:hidden bg-white rounded-lg p-2 shadow-sm border border-[#EBEBEB]"
      >
        {mobileOpen ? <X size={18} /> : <Menu size={18} />}
      </button>

      {/* Overlay for mobile */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/20 md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed top-0 left-0 h-full w-60 bg-white border-r border-[#EBEBEB] z-40 flex flex-col transition-transform duration-300
          ${mobileOpen ? "translate-x-0" : "-translate-x-full"} md:translate-x-0`}
      >
        {/* Logo */}
        <div className="px-6 pt-8 pb-6 border-b border-[#EBEBEB]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#E8B4B8] flex items-center justify-center">
              <GraduationCap size={16} className="text-white" />
            </div>
            <div>
              <h1 className="text-base font-semibold text-[#2D2D2D]" style={{ fontFamily: "Fraunces, serif" }}>
                EmmaStudy
              </h1>
              <p className="text-xs text-[#7A7A7A]">personal ai hub</p>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map(({ path, label, icon: Icon }) => {
            const active = location === path;
            return (
              <Link key={path} href={path} onClick={() => setMobileOpen(false)}>
                <a
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150
                    ${active
                      ? "bg-[#F7E8EA] text-[#D4949A]"
                      : "text-[#7A7A7A] hover:bg-[#F5F5F3] hover:text-[#2D2D2D]"
                    }`}
                >
                  <Icon size={17} strokeWidth={active ? 2 : 1.5} />
                  {label}
                </a>
              </Link>
            );
          })}
        </nav>

        {/* Bottom hint */}
        <div className="px-5 py-5 border-t border-[#EBEBEB]">
          <div className="flex items-center gap-2 text-xs text-[#7A7A7A]">
            <Sparkles size={12} className="text-[#C5B8E8]" />
            <span>AI-powered learning</span>
          </div>
        </div>
      </aside>
    </>
  );
}
