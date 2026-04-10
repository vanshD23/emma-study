import { useEffect, useState } from "react";
import { Link } from "wouter";
import { Layers, Play, Star } from "lucide-react";
import { format } from "date-fns";
import { Button } from "@/components/ui/button";

interface Deck { id: string; noteId: string; title: string; cardsJson: string; createdAt: number; }

export default function FlashcardsPage() {
  const [decks, setDecks] = useState<Deck[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/flashcards").then(r => r.json()).then(d => { setDecks(d); setLoading(false); });
  }, []);

  return (
    <div className="px-6 py-8 max-w-4xl mx-auto">
      <div className="mb-6 animate-fade-up">
        <h1 className="text-3xl font-semibold text-[#2D2D2D]" style={{ fontFamily: "Fraunces, serif" }}>Flashcards</h1>
        <p className="text-sm text-[#7A7A7A] mt-1">{decks.length} decks</p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1,2].map(i => <div key={i} className="bg-white rounded-2xl h-32 border border-[#EBEBEB] animate-pulse-soft" />)}
        </div>
      ) : decks.length === 0 ? (
        <div className="text-center py-20">
          <Layers size={40} className="text-[#EBEBEB] mx-auto mb-4" />
          <p className="text-[#7A7A7A] mb-2" style={{ fontFamily: "Fraunces, serif" }}>No flashcard decks yet</p>
          <p className="text-sm text-[#7A7A7A] mb-4">Open a note and generate flashcards to start studying</p>
          <Link href="/notes">
            <Button className="rounded-xl bg-[#E8B4B8] hover:bg-[#D4949A] text-white border-0">Go to Notes</Button>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {decks.map((deck, i) => {
            const cards = JSON.parse(deck.cardsJson);
            return (
              <div key={deck.id} className={`bg-white rounded-2xl border border-[#EBEBEB] p-5 hover-card animate-fade-up`}
                style={{ animationDelay: `${i * 0.06}s` }}>
                <div className="flex items-start justify-between mb-3">
                  <div className="w-10 h-10 bg-[#E8F2ED] rounded-xl flex items-center justify-center">
                    <Layers size={18} className="text-[#A8C5B5]" />
                  </div>
                  <span className="text-xs text-[#7A7A7A]">{format(deck.createdAt, "MMM d")}</span>
                </div>
                <h3 className="font-medium text-[#2D2D2D] mb-1">{deck.title}</h3>
                <div className="flex items-center gap-2 mb-4">
                  <Star size={12} className="text-[#E8B4B8]" />
                  <span className="text-xs text-[#7A7A7A]">{cards.length} cards</span>
                </div>
                <Link href={`/flashcards/${deck.id}/study`}>
                  <Button size="sm" className="w-full rounded-xl bg-[#A8C5B5] hover:bg-[#8DAF9F] text-white border-0 gap-1.5">
                    <Play size={12} /> Study Deck
                  </Button>
                </Link>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
