import { useEffect, useState } from "react";
import { BarChart2, Brain, Layers, BookOpen, Trophy, TrendingUp } from "lucide-react";
import { Progress } from "@/components/ui/progress";

interface DashboardStats {
  notesCount: number;
  quizzesTaken: number;
  avgScore: number;
  flashcardsMastered: number;
  flashcardsTotal: number;
  upcomingExams: Array<{ id: string; examName: string; examDate: number }>;
}

interface Quiz { id: string; title: string; questionsJson: string; }
interface QuizAttempt { id: string; quizId: string; score: number; total: number; takenAt: number; }
interface Subject { id: string; name: string; colorTag: string; }
interface Note { id: string; subjectId: string | null; }

const COLOR_MAP: Record<string, string> = {
  rose: "#E8B4B8",
  sage: "#A8C5B5",
  lavender: "#C5B8E8",
  peach: "#D4A090",
};

export default function ProgressPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/dashboard/stats").then(r => r.json()),
      fetch("/api/subjects").then(r => r.json()),
      fetch("/api/notes").then(r => r.json()),
    ]).then(([s, sub, n]) => {
      setStats(s);
      setSubjects(sub);
      setNotes(n);
      setLoading(false);
    });
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-8 h-8 border-2 border-[#E8B4B8] border-t-transparent rounded-full animate-spin" />
    </div>
  );

  const totalCards = stats?.flashcardsTotal || 0;
  const masteredCards = stats?.flashcardsMastered || 0;
  const masteryPct = totalCards > 0 ? Math.round((masteredCards / totalCards) * 100) : 0;

  // Notes per subject
  const notesPerSubject = subjects.map(s => ({
    ...s,
    count: notes.filter(n => n.subjectId === s.id).length,
    color: COLOR_MAP[s.colorTag] || "#E8B4B8",
  }));

  return (
    <div className="px-6 py-8 max-w-4xl mx-auto">
      <div className="mb-6 animate-fade-up">
        <h1 className="text-3xl font-semibold text-[#2D2D2D]" style={{ fontFamily: "Fraunces, serif" }}>Progress</h1>
        <p className="text-sm text-[#7A7A7A] mt-1">Your study stats at a glance</p>
      </div>

      {/* Big stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8 animate-fade-up-delay-1">
        {[
          { label: "Notes", value: stats?.notesCount || 0, icon: <BookOpen size={16} />, color: "bg-[#F7E8EA] text-[#E8B4B8]" },
          { label: "Quizzes taken", value: stats?.quizzesTaken || 0, icon: <Brain size={16} />, color: "bg-[#E8F2ED] text-[#A8C5B5]" },
          { label: "Avg score", value: stats?.avgScore ? `${stats.avgScore}%` : "—", icon: <Trophy size={16} />, color: "bg-[#F0EDFB] text-[#C5B8E8]" },
          { label: "Cards mastered", value: masteredCards, icon: <Layers size={16} />, color: "bg-[#F7E8EA] text-[#E8B4B8]" },
        ].map(s => (
          <div key={s.label} className="bg-white rounded-2xl border border-[#EBEBEB] p-5 hover-card">
            <div className={`w-8 h-8 rounded-xl flex items-center justify-center mb-3 ${s.color.split(" ")[0]}`}>
              <span className={s.color.split(" ")[1]}>{s.icon}</span>
            </div>
            <div className="text-2xl font-semibold text-[#2D2D2D]" style={{ fontFamily: "Fraunces, serif" }}>{s.value}</div>
            <div className="text-xs text-[#7A7A7A]">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Flashcard mastery */}
        <div className="bg-white rounded-2xl border border-[#EBEBEB] p-5 animate-fade-up-delay-2">
          <div className="flex items-center gap-2 mb-4">
            <Layers size={16} className="text-[#A8C5B5]" />
            <h2 className="font-semibold text-[#2D2D2D] text-sm" style={{ fontFamily: "Fraunces, serif" }}>
              Flashcard Mastery
            </h2>
          </div>
          <div className="text-3xl font-bold text-[#A8C5B5] mb-2" style={{ fontFamily: "Fraunces, serif" }}>
            {masteryPct}%
          </div>
          <Progress value={masteryPct} className="mb-3 progress-sage" />
          <p className="text-xs text-[#7A7A7A]">{masteredCards} of {totalCards} cards mastered</p>
        </div>

        {/* Quiz performance */}
        <div className="bg-white rounded-2xl border border-[#EBEBEB] p-5 animate-fade-up-delay-2">
          <div className="flex items-center gap-2 mb-4">
            <Brain size={16} className="text-[#E8B4B8]" />
            <h2 className="font-semibold text-[#2D2D2D] text-sm" style={{ fontFamily: "Fraunces, serif" }}>
              Quiz Performance
            </h2>
          </div>
          {(stats?.quizzesTaken || 0) === 0 ? (
            <div className="text-center py-4">
              <p className="text-sm text-[#7A7A7A]">No quizzes taken yet</p>
            </div>
          ) : (
            <>
              <div className="text-3xl font-bold text-[#E8B4B8] mb-2" style={{ fontFamily: "Fraunces, serif" }}>
                {stats?.avgScore}%
              </div>
              <Progress value={stats?.avgScore || 0} className="mb-3 progress-rose" />
              <p className="text-xs text-[#7A7A7A]">Average across {stats?.quizzesTaken} quiz attempts</p>
            </>
          )}
        </div>

        {/* Notes by subject */}
        <div className="bg-white rounded-2xl border border-[#EBEBEB] p-5 animate-fade-up-delay-3 md:col-span-2">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp size={16} className="text-[#C5B8E8]" />
            <h2 className="font-semibold text-[#2D2D2D] text-sm" style={{ fontFamily: "Fraunces, serif" }}>
              Notes by Subject
            </h2>
          </div>
          {subjects.length === 0 || notes.length === 0 ? (
            <div className="text-center py-6">
              <BookOpen size={24} className="text-[#EBEBEB] mx-auto mb-2" />
              <p className="text-sm text-[#7A7A7A]">Add subjects and upload notes to see breakdown</p>
            </div>
          ) : (
            <div className="space-y-3">
              {notesPerSubject.sort((a, b) => b.count - a.count).map(s => (
                <div key={s.id}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm text-[#2D2D2D]">{s.name}</span>
                    <span className="text-xs text-[#7A7A7A]">{s.count} notes</span>
                  </div>
                  <div className="h-2 bg-[#F5F5F3] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{
                        width: `${notes.length > 0 ? (s.count / notes.length) * 100 : 0}%`,
                        backgroundColor: s.color,
                      }}
                    />
                  </div>
                </div>
              ))}
              {notes.filter(n => !n.subjectId).length > 0 && (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm text-[#7A7A7A] italic">Uncategorized</span>
                    <span className="text-xs text-[#7A7A7A]">{notes.filter(n => !n.subjectId).length} notes</span>
                  </div>
                  <div className="h-2 bg-[#F5F5F3] rounded-full overflow-hidden">
                    <div className="h-full rounded-full bg-[#EBEBEB] transition-all duration-700"
                      style={{ width: `${(notes.filter(n => !n.subjectId).length / notes.length) * 100}%` }} />
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Upcoming exams readiness */}
        {(stats?.upcomingExams || []).length > 0 && (
          <div className="bg-white rounded-2xl border border-[#EBEBEB] p-5 animate-fade-up-delay-4 md:col-span-2">
            <div className="flex items-center gap-2 mb-4">
              <Trophy size={16} className="text-[#E8B4B8]" />
              <h2 className="font-semibold text-[#2D2D2D] text-sm" style={{ fontFamily: "Fraunces, serif" }}>
                Exam Countdown
              </h2>
            </div>
            <div className="space-y-3">
              {stats!.upcomingExams.map(exam => {
                const daysLeft = Math.ceil((exam.examDate - Date.now()) / (1000 * 60 * 60 * 24));
                const urgency = daysLeft <= 3 ? "text-red-400" : daysLeft <= 7 ? "text-[#D4949A]" : "text-[#6BA88A]";
                return (
                  <div key={exam.id} className="flex items-center justify-between py-2 border-b border-[#EBEBEB] last:border-0">
                    <span className="text-sm text-[#2D2D2D]">{exam.examName}</span>
                    <span className={`text-sm font-semibold ${urgency}`} style={{ fontFamily: "Fraunces, serif" }}>
                      {daysLeft > 0 ? `${daysLeft} days` : "Today!"}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
