import { useEffect, useState } from "react";
import { useRoute, Link } from "wouter";
import { ArrowLeft, CheckCircle2, XCircle, Trophy, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

interface Question { question: string; options: string[]; correct: number; explanation: string; }
interface Quiz { id: string; title: string; questionsJson: string; }

export default function QuizTakePage() {
  const [, params] = useRoute("/quizzes/:id/take");
  const id = params?.id;
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [current, setCurrent] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [answers, setAnswers] = useState<number[]>([]);
  const [showExplanation, setShowExplanation] = useState(false);
  const [finished, setFinished] = useState(false);
  const [score, setScore] = useState(0);

  useEffect(() => {
    if (!id) return;
    fetch(`/api/quizzes/${id}`)
      .then(r => r.json())
      .then(d => {
        setQuiz(d);
        setQuestions(JSON.parse(d.questionsJson));
      });
  }, [id]);

  const handleSelect = (idx: number) => {
    if (selected !== null) return;
    setSelected(idx);
    setShowExplanation(true);
  };

  const next = () => {
    const newAnswers = [...answers, selected!];
    setAnswers(newAnswers);
    if (current + 1 >= questions.length) {
      const finalScore = newAnswers.filter((a, i) => a === questions[i].correct).length;
      setScore(finalScore);
      fetch(`/api/quizzes/${id}/attempt`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ score: finalScore, total: questions.length, answers: newAnswers }),
      });
      setFinished(true);
    } else {
      setCurrent(c => c + 1);
      setSelected(null);
      setShowExplanation(false);
    }
  };

  const restart = () => {
    setCurrent(0);
    setSelected(null);
    setAnswers([]);
    setShowExplanation(false);
    setFinished(false);
    setScore(0);
  };

  if (!quiz || questions.length === 0) {
    return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-2 border-[#E8B4B8] border-t-transparent rounded-full animate-spin" /></div>;
  }

  const pct = Math.round(((score) / questions.length) * 100);

  if (finished) {
    return (
      <div className="px-6 py-8 max-w-2xl mx-auto text-center">
        <div className="bg-white rounded-3xl border border-[#EBEBEB] p-10 animate-fade-up">
          <div className="w-16 h-16 bg-[#F7E8EA] rounded-full flex items-center justify-center mx-auto mb-4">
            <Trophy size={28} className="text-[#E8B4B8]" />
          </div>
          <h1 className="text-3xl font-semibold text-[#2D2D2D] mb-2" style={{ fontFamily: "Fraunces, serif" }}>
            {pct >= 80 ? "Brilliant!" : pct >= 60 ? "Good effort!" : "Keep studying!"}
          </h1>
          <p className="text-[#7A7A7A] mb-6">You scored {score} out of {questions.length}</p>
          <div className="text-5xl font-bold text-[#E8B4B8] mb-6" style={{ fontFamily: "Fraunces, serif" }}>
            {pct}%
          </div>
          <Progress value={pct} className="mb-8 progress-rose" />
          <div className="flex gap-3 justify-center">
            <Button onClick={restart} variant="outline" className="rounded-xl gap-2">
              <RotateCcw size={14} /> Retry
            </Button>
            <Link href="/quizzes">
              <Button className="rounded-xl bg-[#E8B4B8] hover:bg-[#D4949A] text-white border-0">
                All Quizzes
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const q = questions[current];

  return (
    <div className="px-6 py-8 max-w-2xl mx-auto">
      <div className="flex items-center gap-3 mb-6 animate-fade-up">
        <Link href="/quizzes">
          <a className="w-8 h-8 flex items-center justify-center rounded-xl bg-white border border-[#EBEBEB] hover:bg-[#F7E8EA] transition-colors">
            <ArrowLeft size={15} />
          </a>
        </Link>
        <div className="flex-1">
          <div className="flex items-center justify-between mb-1">
            <span className="text-sm text-[#7A7A7A]">{quiz.title}</span>
            <span className="text-sm font-medium text-[#2D2D2D]">{current + 1} / {questions.length}</span>
          </div>
          <Progress value={((current) / questions.length) * 100} className="h-1.5 progress-rose" />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-[#EBEBEB] p-6 mb-4 animate-flip-in" key={current}>
        <p className="text-lg font-medium text-[#2D2D2D] leading-relaxed mb-6" style={{ fontFamily: "Fraunces, serif" }}>
          {q.question}
        </p>
        <div className="space-y-3">
          {q.options.map((opt, i) => {
            let style = "border-[#EBEBEB] text-[#2D2D2D] hover:border-[#E8B4B8] hover:bg-[#F7E8EA]";
            if (selected !== null) {
              if (i === q.correct) style = "border-[#A8C5B5] bg-[#E8F2ED] text-[#2D2D2D]";
              else if (i === selected && selected !== q.correct) style = "border-red-300 bg-red-50 text-red-600";
              else style = "border-[#EBEBEB] text-[#7A7A7A]";
            }
            return (
              <button
                key={i}
                onClick={() => handleSelect(i)}
                className={`w-full text-left px-4 py-3 rounded-xl border-2 transition-all duration-150 text-sm ${style} ${selected !== null ? "cursor-default" : "cursor-pointer"}`}
              >
                <div className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-full border-2 border-current flex items-center justify-center text-xs font-medium flex-shrink-0">
                    {String.fromCharCode(65 + i)}
                  </span>
                  {opt.replace(/^[A-D]\)\s*/, "")}
                  {selected !== null && i === q.correct && <CheckCircle2 size={16} className="text-[#A8C5B5] ml-auto" />}
                  {selected !== null && i === selected && selected !== q.correct && <XCircle size={16} className="text-red-400 ml-auto" />}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {showExplanation && (
        <div className="bg-[#F0EDFB] rounded-2xl p-4 mb-4 animate-fade-up">
          <p className="text-sm text-[#2D2D2D]">
            <span className="font-medium">Explanation: </span>{q.explanation}
          </p>
        </div>
      )}

      {selected !== null && (
        <Button
          onClick={next}
          className="w-full rounded-xl bg-[#E8B4B8] hover:bg-[#D4949A] text-white border-0 animate-fade-up"
        >
          {current + 1 >= questions.length ? "See Results" : "Next Question"}
        </Button>
      )}
    </div>
  );
}
