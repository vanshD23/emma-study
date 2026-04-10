import { useEffect, useState } from "react";
import { Link } from "wouter";
import { BookOpen, Brain, Layers, Calendar, ArrowRight, Clock, CheckCircle2, Sparkles } from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";

interface DashboardStats {
  notesCount: number;
  quizzesTaken: number;
  avgScore: number;
  flashcardsMastered: number;
  flashcardsTotal: number;
  upcomingExams: Array<{ id: string; examName: string; examDate: number; subjectId: string | null }>;
  todaySessions: Array<{ id: string; topic: string; durationMins: number; isDone: boolean; subjectId: string | null }>;
  recentNotes: Array<{ id: string; filename: string; createdAt: number }>;
}

const GREETINGS = ["Ready to ace it?", "Let's get studying!", "Knowledge is power.", "Keep going, you're doing great!"];

function StatCard({ value, label, icon, color, delay }: {
  value: string | number; label: string; icon: React.ReactNode; color: string; delay: string;
}) {
  return (
    <div className={`bg-white rounded-2xl p-5 border border-[#EBEBEB] hover-card animate-fade-up ${delay}`}>
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 ${color}`}>
        {icon}
      </div>
      <div className="text-2xl font-semibold text-[#2D2D2D]" style={{ fontFamily: "Fraunces, serif" }}>
        {value}
      </div>
      <div className="text-xs text-[#7A7A7A] mt-0.5">{label}</div>
    </div>
  );
}

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const greeting = GREETINGS[new Date().getHours() % GREETINGS.length];

  useEffect(() => {
    fetch("/api/dashboard/stats")
      .then(r => r.json())
      .then(data => { setStats(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const today = new Date();

  return (
    <div className="px-6 py-8 max-w-5xl mx-auto">
      {/* Header */}
      <div className="mb-8 animate-fade-up">
        <p className="text-sm text-[#7A7A7A] mb-1">{format(today, "EEEE, MMMM d")}</p>
        <h1 className="text-3xl font-semibold text-[#2D2D2D]" style={{ fontFamily: "Fraunces, serif" }}>
          {greeting}
        </h1>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1,2,3,4].map(i => (
            <div key={i} className="bg-white rounded-2xl p-5 border border-[#EBEBEB] animate-pulse-soft h-28" />
          ))}
        </div>
      ) : stats ? (
        <>
          {/* Stats grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <StatCard
              value={stats.notesCount}
              label="Notes uploaded"
              icon={<BookOpen size={18} className="text-[#E8B4B8]" />}
              color="bg-[#F7E8EA]"
              delay="animate-fade-up-delay-1"
            />
            <StatCard
              value={stats.quizzesTaken}
              label="Quizzes taken"
              icon={<Brain size={18} className="text-[#A8C5B5]" />}
              color="bg-[#E8F2ED]"
              delay="animate-fade-up-delay-2"
            />
            <StatCard
              value={stats.avgScore > 0 ? `${stats.avgScore}%` : "—"}
              label="Avg quiz score"
              icon={<Sparkles size={18} className="text-[#C5B8E8]" />}
              color="bg-[#F0EDFB]"
              delay="animate-fade-up-delay-3"
            />
            <StatCard
              value={stats.flashcardsTotal > 0 ? `${stats.flashcardsMastered}/${stats.flashcardsTotal}` : "—"}
              label="Cards mastered"
              icon={<Layers size={18} className="text-[#E8B4B8]" />}
              color="bg-[#F7E8EA]"
              delay="animate-fade-up-delay-4"
            />
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {/* Today's sessions */}
            <div className="bg-white rounded-2xl border border-[#EBEBEB] p-5 animate-fade-up-delay-1">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold text-[#2D2D2D]" style={{ fontFamily: "Fraunces, serif" }}>
                  Today's Plan
                </h2>
                <Link href="/timetable">
                  <a className="text-xs text-[#D4949A] flex items-center gap-1 hover:gap-1.5 transition-all">
                    View all <ArrowRight size={12} />
                  </a>
                </Link>
              </div>
              {stats.todaySessions.length === 0 ? (
                <div className="text-center py-6">
                  <Calendar size={24} className="text-[#EBEBEB] mx-auto mb-2" />
                  <p className="text-sm text-[#7A7A7A]">No sessions today</p>
                  <Link href="/timetable">
                    <a className="text-xs text-[#D4949A] mt-1 inline-block">Generate timetable →</a>
                  </Link>
                </div>
              ) : (
                <div className="space-y-2">
                  {stats.todaySessions.map(s => (
                    <div key={s.id} className="flex items-center gap-3 p-3 rounded-xl bg-[#FAFAF8]">
                      <div className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 ${s.isDone ? "bg-[#E8F2ED]" : "bg-[#F7E8EA]"}`}>
                        <CheckCircle2 size={12} className={s.isDone ? "text-[#A8C5B5]" : "text-[#E8B4B8]"} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className={`text-sm font-medium truncate ${s.isDone ? "line-through text-[#7A7A7A]" : "text-[#2D2D2D]"}`}>
                          {s.topic}
                        </p>
                      </div>
                      <span className="text-xs text-[#7A7A7A] flex items-center gap-1 flex-shrink-0">
                        <Clock size={10} /> {s.durationMins}m
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Upcoming exams */}
            <div className="bg-white rounded-2xl border border-[#EBEBEB] p-5 animate-fade-up-delay-2">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold text-[#2D2D2D]" style={{ fontFamily: "Fraunces, serif" }}>
                  Upcoming Exams
                </h2>
                <Link href="/timetable">
                  <a className="text-xs text-[#D4949A] flex items-center gap-1 hover:gap-1.5 transition-all">
                    Manage <ArrowRight size={12} />
                  </a>
                </Link>
              </div>
              {stats.upcomingExams.length === 0 ? (
                <div className="text-center py-6">
                  <Calendar size={24} className="text-[#EBEBEB] mx-auto mb-2" />
                  <p className="text-sm text-[#7A7A7A]">No exams added yet</p>
                  <Link href="/timetable">
                    <a className="text-xs text-[#D4949A] mt-1 inline-block">Add exams →</a>
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {stats.upcomingExams.map(exam => {
                    const daysLeft = Math.ceil((exam.examDate - Date.now()) / (1000 * 60 * 60 * 24));
                    const urgent = daysLeft <= 7;
                    return (
                      <div key={exam.id} className="flex items-center justify-between p-3 rounded-xl bg-[#FAFAF8]">
                        <div>
                          <p className="text-sm font-medium text-[#2D2D2D]">{exam.examName}</p>
                          <p className="text-xs text-[#7A7A7A]">{format(new Date(exam.examDate), "MMM d, yyyy")}</p>
                        </div>
                        <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${urgent ? "bg-[#F7E8EA] text-[#D4949A]" : "bg-[#E8F2ED] text-[#6BA88A]"}`}>
                          {daysLeft}d left
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Recent notes */}
            <div className="bg-white rounded-2xl border border-[#EBEBEB] p-5 animate-fade-up-delay-3 md:col-span-2">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold text-[#2D2D2D]" style={{ fontFamily: "Fraunces, serif" }}>
                  Recent Notes
                </h2>
                <Link href="/notes">
                  <a className="text-xs text-[#D4949A] flex items-center gap-1 hover:gap-1.5 transition-all">
                    All notes <ArrowRight size={12} />
                  </a>
                </Link>
              </div>
              {stats.recentNotes.length === 0 ? (
                <div className="text-center py-6">
                  <BookOpen size={24} className="text-[#EBEBEB] mx-auto mb-2" />
                  <p className="text-sm text-[#7A7A7A]">No notes yet — upload your first note!</p>
                  <Link href="/notes">
                    <a className="text-xs text-[#D4949A] mt-1 inline-block">Upload notes →</a>
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {stats.recentNotes.map(note => (
                    <Link key={note.id} href={`/notes/${note.id}`}>
                      <a className="block p-4 rounded-xl bg-[#FAFAF8] hover:bg-[#F7E8EA] transition-colors group">
                        <div className="w-8 h-8 rounded-lg bg-[#F7E8EA] flex items-center justify-center mb-2 group-hover:bg-[#E8B4B8] transition-colors">
                          <BookOpen size={14} className="text-[#E8B4B8] group-hover:text-white transition-colors" />
                        </div>
                        <p className="text-sm font-medium text-[#2D2D2D] truncate">{note.filename}</p>
                        <p className="text-xs text-[#7A7A7A] mt-0.5">{formatDistanceToNow(note.createdAt, { addSuffix: true })}</p>
                      </a>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Quick actions */}
          <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-3 animate-fade-up-delay-4">
            {[
              { label: "Upload Notes", href: "/notes", color: "bg-[#F7E8EA]", text: "text-[#D4949A]" },
              { label: "Take a Quiz", href: "/quizzes", color: "bg-[#E8F2ED]", text: "text-[#6BA88A]" },
              { label: "Study Flashcards", href: "/flashcards", color: "bg-[#F0EDFB]", text: "text-[#8B7EC8]" },
              { label: "Ask AI Tutor", href: "/chat", color: "bg-[#F7E8EA]", text: "text-[#D4949A]" },
            ].map(action => (
              <Link key={action.href} href={action.href}>
                <a className={`block p-4 rounded-2xl ${action.color} text-center hover-card`}>
                  <span className={`text-sm font-medium ${action.text}`}>{action.label}</span>
                </a>
              </Link>
            ))}
          </div>
        </>
      ) : (
        <div className="text-center py-20 text-[#7A7A7A]">Failed to load stats.</div>
      )}
    </div>
  );
}
