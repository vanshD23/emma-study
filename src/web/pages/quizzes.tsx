import { useEffect, useState } from "react";
import { Link } from "wouter";
import { Brain, Play, Trophy, Clock } from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";

interface Quiz { id: string; noteId: string; title: string; questionsJson: string; createdAt: number; }

export default function QuizzesPage() {
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/quizzes").then(r => r.json()).then(d => { setQuizzes(d); setLoading(false); });
  }, []);

  return (
    <div className="px-6 py-8 max-w-4xl mx-auto">
      <div className="mb-6 animate-fade-up">
        <h1 className="text-3xl font-semibold text-[#2D2D2D]" style={{ fontFamily: "Fraunces, serif" }}>Quizzes</h1>
        <p className="text-sm text-[#7A7A7A] mt-1">{quizzes.length} generated quizzes</p>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1,2,3].map(i => <div key={i} className="bg-white rounded-2xl h-24 border border-[#EBEBEB] animate-pulse-soft" />)}
        </div>
      ) : quizzes.length === 0 ? (
        <div className="text-center py-20">
          <Brain size={40} className="text-[#EBEBEB] mx-auto mb-4" />
          <p className="text-[#7A7A7A] mb-2" style={{ fontFamily: "Fraunces, serif" }}>No quizzes yet</p>
          <p className="text-sm text-[#7A7A7A] mb-4">Open a note and generate a quiz to test your knowledge</p>
          <Link href="/notes">
            <Button className="rounded-xl bg-[#E8B4B8] hover:bg-[#D4949A] text-white border-0">
              Go to Notes
            </Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {quizzes.map((quiz, i) => {
            const questions = JSON.parse(quiz.questionsJson);
            return (
              <div key={quiz.id} className={`bg-white rounded-2xl border border-[#EBEBEB] p-5 hover-card animate-fade-up`}
                style={{ animationDelay: `${i * 0.05}s` }}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-[#F7E8EA] rounded-xl flex items-center justify-center">
                      <Brain size={18} className="text-[#E8B4B8]" />
                    </div>
                    <div>
                      <h3 className="font-medium text-[#2D2D2D]">{quiz.title}</h3>
                      <div className="flex items-center gap-3 mt-0.5">
                        <span className="text-xs text-[#7A7A7A] flex items-center gap-1">
                          <Trophy size={10} /> {questions.length} questions
                        </span>
                        <span className="text-xs text-[#7A7A7A] flex items-center gap-1">
                          <Clock size={10} /> {format(quiz.createdAt, "MMM d")}
                        </span>
                      </div>
                    </div>
                  </div>
                  <Link href={`/quizzes/${quiz.id}/take`}>
                    <Button size="sm" className="rounded-xl bg-[#E8B4B8] hover:bg-[#D4949A] text-white border-0 gap-1.5">
                      <Play size={12} /> Take Quiz
                    </Button>
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
