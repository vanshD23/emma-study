import { useEffect, useState } from "react";
import { Calendar, Sparkles, Plus, Trash2, CheckCircle2, Clock, Loader2, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { format, startOfWeek, addDays, isSameDay, addWeeks, subWeeks } from "date-fns";

interface TimetableEntry { id: string; date: number; subjectId: string | null; topic: string; durationMins: number; isDone: boolean; }
interface Exam { id: string; examName: string; examDate: number; subjectId: string | null; }
interface Subject { id: string; name: string; colorTag: string; }

const COLOR_MAP: Record<string, string> = {
  rose: "bg-[#F7E8EA] text-[#D4949A] border-[#E8B4B8]",
  sage: "bg-[#E8F2ED] text-[#6BA88A] border-[#A8C5B5]",
  lavender: "bg-[#F0EDFB] text-[#8B7EC8] border-[#C5B8E8]",
  peach: "bg-[#FBF0ED] text-[#C87E6B] border-[#D4A090]",
};

export default function TimetablePage() {
  const [entries, setEntries] = useState<TimetableEntry[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [showExamModal, setShowExamModal] = useState(false);
  const [newExam, setNewExam] = useState({ examName: "", subjectId: "", examDate: "" });
  const [weekOffset, setWeekOffset] = useState(0);
  const [generateError, setGenerateError] = useState("");

  const load = () => {
    Promise.all([
      fetch("/api/timetable").then(r => r.json()),
      fetch("/api/exams").then(r => r.json()),
      fetch("/api/subjects").then(r => r.json()),
    ]).then(([t, e, s]) => { setEntries(t); setExams(e); setSubjects(s); setLoading(false); });
  };
  useEffect(load, []);

  const generateTimetable = async () => {
    setGenerating(true);
    setGenerateError("");
    try {
      const res = await fetch("/api/timetable/generate", { method: "POST" });
      const data = await res.json();
      if (data.error) { setGenerateError(data.error); }
      else { setEntries(data); setGenerateError(""); }
    } catch {
      setGenerateError("Network error — please try again");
    }
    setGenerating(false);
  };

  const toggleDone = async (id: string, isDone: boolean) => {
    await fetch(`/api/timetable/${id}/done`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isDone: !isDone }),
    });
    setEntries(e => e.map(x => x.id === id ? { ...x, isDone: !isDone } : x));
  };

  const addExam = async () => {
    if (!newExam.examName || !newExam.examDate) return;
    const res = await fetch("/api/exams", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        examName: newExam.examName,
        subjectId: newExam.subjectId || null,
        examDate: new Date(newExam.examDate).getTime(),
      }),
    });
    const { id } = await res.json();
    setExams(e => [...e, { id, examName: newExam.examName, examDate: new Date(newExam.examDate).getTime(), subjectId: newExam.subjectId || null }]);
    setNewExam({ examName: "", subjectId: "", examDate: "" });
    setShowExamModal(false);
  };

  const deleteExam = async (id: string) => {
    await fetch(`/api/exams/${id}`, { method: "DELETE" });
    setExams(e => e.filter(x => x.id !== id));
  };

  // Week calendar
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const weekStart = addWeeks(startOfWeek(today, { weekStartsOn: 1 }), weekOffset);
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const getEntriesForDay = (day: Date) =>
    entries.filter(e => isSameDay(new Date(e.date), day));

  const getSubject = (id: string | null) => subjects.find(s => s.id === id);

  return (
    <div className="px-6 py-8 max-w-5xl mx-auto">
      <div className="flex items-start justify-between mb-6 animate-fade-up">
        <div>
          <h1 className="text-3xl font-semibold text-[#2D2D2D]" style={{ fontFamily: "Fraunces, serif" }}>Study Timetable</h1>
          <p className="text-sm text-[#7A7A7A] mt-1">AI-generated from your exam calendar</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => setShowExamModal(true)} variant="outline" size="sm" className="rounded-xl gap-1.5">
            <Plus size={14} /> Add Exam
          </Button>
          <Button
            onClick={generateTimetable}
            disabled={generating}
            size="sm"
            className="rounded-xl bg-[#E8B4B8] hover:bg-[#D4949A] text-white border-0 gap-1.5"
          >
            {generating ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
            {generating ? "Generating..." : "Generate Plan"}
          </Button>
        </div>
      </div>

      {generateError && (
        <div className="bg-red-50 text-red-600 rounded-xl p-3 text-sm mb-4">{generateError}</div>
      )}

      {/* Upcoming exams */}
      {exams.length > 0 && (
        <div className="mb-6 animate-fade-up-delay-1">
          <h2 className="text-sm font-medium text-[#7A7A7A] mb-3 uppercase tracking-wider">Upcoming Exams</h2>
          <div className="flex gap-3 flex-wrap">
            {exams.sort((a, b) => a.examDate - b.examDate).map(exam => {
              const daysLeft = Math.ceil((exam.examDate - Date.now()) / (1000 * 60 * 60 * 24));
              const sub = getSubject(exam.subjectId);
              return (
                <div key={exam.id} className="bg-white rounded-xl border border-[#EBEBEB] px-4 py-3 flex items-center gap-3 group">
                  <div>
                    <p className="text-sm font-medium text-[#2D2D2D]">{exam.examName}</p>
                    <p className="text-xs text-[#7A7A7A]">{format(exam.examDate, "MMM d, yyyy")} {sub ? `· ${sub.name}` : ""}</p>
                  </div>
                  <span className={`text-xs px-2 py-1 rounded-full ml-2 ${daysLeft <= 7 ? "bg-[#F7E8EA] text-[#D4949A]" : "bg-[#E8F2ED] text-[#6BA88A]"}`}>
                    {daysLeft > 0 ? `${daysLeft}d` : "Today!"}
                  </span>
                  <button onClick={() => deleteExam(exam.id)} className="opacity-0 group-hover:opacity-100 transition-opacity text-[#7A7A7A] hover:text-red-400 ml-1">
                    <Trash2 size={12} />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Week navigation */}
      <div className="flex items-center justify-between mb-4 animate-fade-up-delay-2">
        <div className="flex items-center gap-2">
          <button onClick={() => setWeekOffset(w => w - 1)} className="w-7 h-7 rounded-lg bg-white border border-[#EBEBEB] flex items-center justify-center hover:bg-[#F7E8EA] transition-colors">
            <ChevronLeft size={14} />
          </button>
          <span className="text-sm font-medium text-[#2D2D2D]">
            {format(weekStart, "MMM d")} – {format(addDays(weekStart, 6), "MMM d, yyyy")}
          </span>
          <button onClick={() => setWeekOffset(w => w + 1)} className="w-7 h-7 rounded-lg bg-white border border-[#EBEBEB] flex items-center justify-center hover:bg-[#F7E8EA] transition-colors">
            <ChevronRight size={14} />
          </button>
        </div>
        {weekOffset !== 0 && (
          <button onClick={() => setWeekOffset(0)} className="text-xs text-[#D4949A] hover:underline">
            Back to today
          </button>
        )}
      </div>

      {/* Weekly grid */}
      <div className="grid grid-cols-7 gap-2 animate-fade-up-delay-2">
        {weekDays.map(day => {
          const dayEntries = getEntriesForDay(day);
          const isToday = isSameDay(day, new Date());
          return (
            <div key={day.toISOString()} className={`min-h-32 rounded-xl p-2 ${isToday ? "bg-[#F7E8EA] border border-[#E8B4B8]" : "bg-white border border-[#EBEBEB]"}`}>
              <div className="text-center mb-2">
                <p className="text-xs text-[#7A7A7A]">{format(day, "EEE")}</p>
                <p className={`text-sm font-semibold ${isToday ? "text-[#D4949A]" : "text-[#2D2D2D]"}`}>
                  {format(day, "d")}
                </p>
              </div>
              <div className="space-y-1">
                {dayEntries.map(entry => {
                  const sub = getSubject(entry.subjectId);
                  const colorClass = sub ? COLOR_MAP[sub.colorTag] || COLOR_MAP.rose : COLOR_MAP.rose;
                  return (
                    <button
                      key={entry.id}
                      onClick={() => toggleDone(entry.id, entry.isDone)}
                      className={`w-full text-left p-1.5 rounded-lg text-xs transition-all ${entry.isDone ? "opacity-50 line-through" : ""} ${colorClass}`}
                    >
                      <div className="flex items-start gap-1">
                        <CheckCircle2 size={10} className={`mt-0.5 flex-shrink-0 ${entry.isDone ? "opacity-100" : "opacity-30"}`} />
                        <span className="leading-tight line-clamp-2">{entry.topic}</span>
                      </div>
                      <div className="flex items-center gap-0.5 mt-0.5 opacity-70">
                        <Clock size={8} />
                        <span>{entry.durationMins}m</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {entries.length === 0 && !loading && (
        <div className="text-center py-10 mt-4">
          <Calendar size={32} className="text-[#EBEBEB] mx-auto mb-3" />
          <p className="text-[#7A7A7A] text-sm" style={{ fontFamily: "Fraunces, serif" }}>
            Add your exams and click "Generate Plan" to get your AI study timetable
          </p>
        </div>
      )}

      {/* Add Exam Dialog */}
      <Dialog open={showExamModal} onOpenChange={setShowExamModal}>
        <DialogContent className="rounded-2xl max-w-sm">
          <DialogHeader>
            <DialogTitle style={{ fontFamily: "Fraunces, serif" }}>Add Exam</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div>
              <Label className="text-sm">Exam name</Label>
              <Input className="mt-1 rounded-xl" placeholder="e.g. Operating Systems Mid-sem"
                value={newExam.examName} onChange={e => setNewExam(x => ({ ...x, examName: e.target.value }))} />
            </div>
            <div>
              <Label className="text-sm">Subject (optional)</Label>
              <select
                className="mt-1 w-full rounded-xl border border-[#EBEBEB] bg-white px-3 py-2 text-sm text-[#2D2D2D] focus:outline-none focus:ring-2 focus:ring-[#E8B4B8]"
                value={newExam.subjectId}
                onChange={e => setNewExam(x => ({ ...x, subjectId: e.target.value }))}
              >
                <option value="">No subject</option>
                {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div>
              <Label className="text-sm">Exam date</Label>
              <Input className="mt-1 rounded-xl" type="date"
                value={newExam.examDate} onChange={e => setNewExam(x => ({ ...x, examDate: e.target.value }))} />
            </div>
            <Button onClick={addExam} className="w-full rounded-xl bg-[#E8B4B8] hover:bg-[#D4949A] text-white border-0">
              Add Exam
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
