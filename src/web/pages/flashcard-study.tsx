import { useEffect, useState } from "react";
import { useRoute, Link } from "wouter";
import { ArrowLeft, RotateCcw, ThumbsUp, ThumbsDown, Lightbulb, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

interface Card { front: string; back: string; hint?: string; }

export default function FlashcardStudyPage() {
  const [, params] = useRoute("/flashcards/:id/study");
  const id = params?.id;
  const [cards, setCards] = useState<Card[]>([]);
  const [title, setTitle] = useState("");
  const [current, setCurrent] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [gotIt, setGotIt] = useState<Set<number>>(new Set());
  const [review, setReview] = useState<Set<number>>(new Set());
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    if (!id) return;
    fetch(`/api/flashcards/${id}`)
      .then(r => r.json())
      .then(d => { setCards(JSON.parse(d.cardsJson)); setTitle(d.title); });
  }, [id]);

  const markCard = async (status: "got_it" | "review") => {
    // Update sets correctly
    const newGotIt = status === "got_it" ? new Set([...gotIt, current]) : gotIt;
    const newReview = status === "review" ? new Set([...review, current]) : review;
    setGotIt(newGotIt);
    setReview(newReview);

    await fetch(`/api/flashcards/${id}/progress`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cardIndex: current, status }),
    });

    if (current + 1 >= cards.length) {
      setFinished(true);
    } else {
      setCurrent(c => c + 1);
      setFlipped(false);
      setShowHint(false);
    }
  };

  const restart = () => {
    setCurrent(0);
    setFlipped(false);
    setShowHint(false);
    setGotIt(new Set());
    setReview(new Set());
    setFinished(false);
  };

  if (cards.length === 0) {
    return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-2 border-[#A8C5B5] border-t-transparent rounded-full animate-spin" /></div>;
  }

  if (finished) {
    const masteredCount = gotIt.size;
    const reviewCount = review.size;
    return (
      <div className="px-6 py-8 max-w-lg mx-auto text-center">
        <div className="bg-white rounded-3xl border border-[#EBEBEB] p-10 animate-fade-up">
          <div className="w-16 h-16 bg-[#E8F2ED] rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 size={28} className="text-[#A8C5B5]" />
          </div>
          <h1 className="text-2xl font-semibold text-[#2D2D2D] mb-2" style={{ fontFamily: "Fraunces, serif" }}>
            Deck complete!
          </h1>
          <p className="text-[#7A7A7A] mb-6">You've gone through all {cards.length} cards</p>
          <div className="grid grid-cols-2 gap-3 mb-8">
            <div className="bg-[#E8F2ED] rounded-xl p-4">
              <div className="text-2xl font-bold text-[#6BA88A]">{masteredCount}</div>
              <div className="text-xs text-[#7A7A7A]">Got it!</div>
            </div>
            <div className="bg-[#F7E8EA] rounded-xl p-4">
              <div className="text-2xl font-bold text-[#D4949A]">{reviewCount}</div>
              <div className="text-xs text-[#7A7A7A]">Review again</div>
            </div>
          </div>
          <div className="flex gap-3 justify-center">
            <Button onClick={restart} variant="outline" className="rounded-xl gap-2">
              <RotateCcw size={14} /> Restart
            </Button>
            <Link href="/flashcards">
              <Button className="rounded-xl bg-[#A8C5B5] hover:bg-[#8DAF9F] text-white border-0">
                All Decks
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const card = cards[current];

  return (
    <div className="px-6 py-8 max-w-lg mx-auto">
      <div className="flex items-center gap-3 mb-6 animate-fade-up">
        <Link href="/flashcards">
          <a className="w-8 h-8 flex items-center justify-center rounded-xl bg-white border border-[#EBEBEB] hover:bg-[#F7E8EA] transition-colors">
            <ArrowLeft size={15} />
          </a>
        </Link>
        <div className="flex-1">
          <div className="flex items-center justify-between mb-1">
            <span className="text-sm text-[#7A7A7A] truncate">{title}</span>
            <span className="text-sm font-medium text-[#2D2D2D]">{current + 1}/{cards.length}</span>
          </div>
          <Progress value={(current / cards.length) * 100} className="h-1.5 progress-sage" />
        </div>
      </div>

      {/* Flashcard */}
      <div
        className="flashcard-container h-72 mb-4 cursor-pointer animate-fade-up-delay-1"
        onClick={() => setFlipped(f => !f)}
      >
        <div className={`flashcard-inner ${flipped ? "flipped" : ""}`}>
          {/* Front */}
          <div className="flashcard-front bg-white rounded-3xl border-2 border-[#EBEBEB] flex flex-col items-center justify-center p-8 text-center shadow-sm">
            <div className="text-xs text-[#7A7A7A] mb-4 uppercase tracking-wider">Question</div>
            <p className="text-xl font-medium text-[#2D2D2D] leading-relaxed" style={{ fontFamily: "Fraunces, serif" }}>
              {card.front}
            </p>
            <p className="text-xs text-[#7A7A7A] mt-6">Tap to reveal answer</p>
          </div>
          {/* Back */}
          <div className="flashcard-back bg-[#F7E8EA] rounded-3xl border-2 border-[#E8B4B8] flex flex-col items-center justify-center p-8 text-center">
            <div className="text-xs text-[#D4949A] mb-4 uppercase tracking-wider">Answer</div>
            <p className="text-lg text-[#2D2D2D] leading-relaxed">{card.back}</p>
          </div>
        </div>
      </div>

      {/* Hint */}
      {card.hint && !flipped && (
        <button
          onClick={(e) => { e.stopPropagation(); setShowHint(h => !h); }}
          className="flex items-center gap-2 text-xs text-[#7A7A7A] mx-auto mb-3 hover:text-[#D4949A] transition-colors"
        >
          <Lightbulb size={12} /> {showHint ? card.hint : "Show hint"}
        </button>
      )}

      {/* Action buttons — show after flip */}
      {flipped ? (
        <div className="flex gap-3 animate-fade-up">
          <Button
            onClick={() => markCard("review")}
            variant="outline"
            className="flex-1 rounded-xl gap-2 border-[#F7E8EA] text-[#D4949A] hover:bg-[#F7E8EA]"
          >
            <ThumbsDown size={14} /> Review Again
          </Button>
          <Button
            onClick={() => markCard("got_it")}
            className="flex-1 rounded-xl gap-2 bg-[#A8C5B5] hover:bg-[#8DAF9F] text-white border-0"
          >
            <ThumbsUp size={14} /> Got It!
          </Button>
        </div>
      ) : (
        <div className="flex justify-center gap-4 text-xs text-[#7A7A7A]">
          <span className="flex items-center gap-1"><ThumbsUp size={11} className="text-[#A8C5B5]" /> {gotIt.size} got it</span>
          <span className="flex items-center gap-1"><ThumbsDown size={11} className="text-[#E8B4B8]" /> {review.size} to review</span>
        </div>
      )}
    </div>
  );
}
