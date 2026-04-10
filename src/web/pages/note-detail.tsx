import { useEffect, useState, useRef } from "react";
import { useRoute, Link } from "wouter";
import { ArrowLeft, Brain, Layers, Play, MessageSquare, Loader2, CheckCircle2, Sparkles, ChevronLeft, ChevronRight, X, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

interface Note { id: string; filename: string; extractedText: string; subjectId: string | null; createdAt: number; }
interface VideoSlide { type: string; heading: string; bullets?: string[]; narration?: string; code?: string; }
interface VideoScript { title: string; duration: string; slides: VideoSlide[] }

export default function NoteDetailPage() {
  const [, params] = useRoute("/notes/:id");
  const id = params?.id;
  const [note, setNote] = useState<Note | null>(null);
  const [loading, setLoading] = useState(true);
  const [generatingQuiz, setGeneratingQuiz] = useState(false);
  const [generatingFlash, setGeneratingFlash] = useState(false);
  const [generatingVideo, setGeneratingVideo] = useState(false);
  const [quizId, setQuizId] = useState<string | null>(null);
  const [flashId, setFlashId] = useState<string | null>(null);
  const [videoScript, setVideoScript] = useState<VideoScript | null>(null);
  const [videoSlide, setVideoSlide] = useState(0);
  const [showVideo, setShowVideo] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState("");
  const [saving, setSaving] = useState(false);
  const [reextracting, setReextracting] = useState(false);
  const reextractRef = useRef<HTMLInputElement>(null);

  const loadNote = () => {
    if (!id) return;
    fetch(`/api/notes/${id}`)
      .then(r => r.json())
      .then(d => { setNote(d); setEditText(d.extractedText); setLoading(false); });
  };

  useEffect(loadNote, [id]);

  const setError = (key: string, msg: string) => setErrors(e => ({ ...e, [key]: msg }));
  const clearError = (key: string) => setErrors(e => { const n = { ...e }; delete n[key]; return n; });

  const generateQuiz = async () => {
    clearError("quiz");
    setGeneratingQuiz(true);
    try {
      const res = await fetch(`/api/quizzes/generate/${id}`, { method: "POST" });
      const data = await res.json();
      if (data.error) setError("quiz", data.error);
      else if (data.id) setQuizId(data.id);
    } catch {
      setError("quiz", "Network error — please try again");
    }
    setGeneratingQuiz(false);
  };

  const generateFlashcards = async () => {
    clearError("flash");
    setGeneratingFlash(true);
    try {
      const res = await fetch(`/api/flashcards/generate/${id}`, { method: "POST" });
      const data = await res.json();
      if (data.error) setError("flash", data.error);
      else if (data.id) setFlashId(data.id);
    } catch {
      setError("flash", "Network error — please try again");
    }
    setGeneratingFlash(false);
  };

  const generateVideo = async () => {
    clearError("video");
    setGeneratingVideo(true);
    try {
      const res = await fetch(`/api/videos/generate/${id}`, { method: "POST" });
      const data = await res.json();
      if (data.error) setError("video", data.error);
      else if (data.script) { setVideoScript(data.script); setVideoSlide(0); setShowVideo(true); }
    } catch {
      setError("video", "Network error — please try again");
    }
    setGeneratingVideo(false);
  };

  const saveEdit = async () => {
    setSaving(true);
    await fetch(`/api/notes/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ extractedText: editText }),
    });
    setNote(n => n ? { ...n, extractedText: editText } : null);
    setEditing(false);
    setSaving(false);
  };

  const reextract = async (file: File) => {
    setReextracting(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch(`/api/notes/${id}/reextract`, { method: "POST", body: fd });
      const data = await res.json();
      if (data.ok) loadNote();
    } catch {}
    setReextracting(false);
  };

  // A note has usable content if extractedText is non-empty and not an error placeholder
  const hasContent = note &&
    note.extractedText &&
    note.extractedText.length > 30 &&
    !note.extractedText.startsWith("[Text extraction failed");

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-8 h-8 border-2 border-[#E8B4B8] border-t-transparent rounded-full animate-spin" /></div>;
  if (!note) return <div className="p-8 text-center text-[#7A7A7A]">Note not found.</div>;

  return (
    <div className="px-6 py-8 max-w-4xl mx-auto">
      <div className="flex items-center gap-3 mb-6 animate-fade-up">
        <Link href="/notes">
          <a className="w-8 h-8 flex items-center justify-center rounded-xl bg-white border border-[#EBEBEB] hover:bg-[#F7E8EA] transition-colors">
            <ArrowLeft size={15} />
          </a>
        </Link>
        <h1 className="text-2xl font-semibold text-[#2D2D2D]" style={{ fontFamily: "Fraunces, serif" }}>
          {note.filename}
        </h1>
      </div>

      {/* No content warning */}
      {!hasContent && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 mb-5 animate-fade-up-delay-1">
          <p className="text-sm text-amber-700 font-medium">No text extracted from this file</p>
          <p className="text-xs text-amber-600 mt-1 mb-3">
            Re-upload the file to try again (supports scanned PDFs via AI vision), or click <strong>Edit</strong> below to paste notes manually.
          </p>
          <input
            ref={reextractRef}
            type="file"
            accept=".pdf,.docx,.txt,.md,.png,.jpg,.jpeg,.webp"
            className="hidden"
            onChange={e => { const f = e.target.files?.[0]; if (f) reextract(f); e.target.value = ""; }}
          />
          <Button
            size="sm"
            className="rounded-xl text-xs bg-amber-600 hover:bg-amber-700 text-white border-0 gap-1.5"
            onClick={() => reextractRef.current?.click()}
            disabled={reextracting}
          >
            {reextracting
              ? <><Loader2 size={12} className="animate-spin" /> Re-extracting...</>
              : <><RefreshCw size={12} /> Re-upload & Extract</>
            }
          </Button>
        </div>
      )}

      {/* AI Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6 animate-fade-up-delay-1">
        {/* Quiz */}
        <div className="bg-white rounded-2xl border border-[#EBEBEB] p-4">
          <div className="w-9 h-9 rounded-xl bg-[#F7E8EA] flex items-center justify-center mb-3">
            <Brain size={18} className="text-[#E8B4B8]" />
          </div>
          <h3 className="font-medium text-[#2D2D2D] text-sm">Generate Quiz</h3>
          <p className="text-xs text-[#7A7A7A] mt-0.5 mb-3">10 MCQs from your notes</p>
          {errors.quiz && <p className="text-xs text-red-500 mb-2">{errors.quiz}</p>}
          {quizId ? (
            <Link href={`/quizzes/${quizId}/take`}>
              <a className="text-xs font-medium text-[#D4949A] flex items-center gap-1">
                <CheckCircle2 size={12} /> Take Quiz →
              </a>
            </Link>
          ) : (
            <Button onClick={generateQuiz} disabled={generatingQuiz || !hasContent} size="sm"
              className="w-full rounded-xl text-xs bg-transparent border border-[#EBEBEB] text-[#2D2D2D] hover:bg-[#F7E8EA] hover:border-[#E8B4B8]">
              {generatingQuiz ? <><Loader2 size={12} className="animate-spin mr-1" />Generating...</> : <><Sparkles size={12} className="mr-1" />Generate</>}
            </Button>
          )}
        </div>

        {/* Flashcards */}
        <div className="bg-white rounded-2xl border border-[#EBEBEB] p-4">
          <div className="w-9 h-9 rounded-xl bg-[#E8F2ED] flex items-center justify-center mb-3">
            <Layers size={18} className="text-[#A8C5B5]" />
          </div>
          <h3 className="font-medium text-[#2D2D2D] text-sm">Generate Flashcards</h3>
          <p className="text-xs text-[#7A7A7A] mt-0.5 mb-3">15 study cards</p>
          {errors.flash && <p className="text-xs text-red-500 mb-2">{errors.flash}</p>}
          {flashId ? (
            <Link href={`/flashcards/${flashId}/study`}>
              <a className="text-xs font-medium text-[#6BA88A] flex items-center gap-1">
                <CheckCircle2 size={12} /> Study Cards →
              </a>
            </Link>
          ) : (
            <Button onClick={generateFlashcards} disabled={generatingFlash || !hasContent} size="sm"
              className="w-full rounded-xl text-xs bg-transparent border border-[#EBEBEB] text-[#2D2D2D] hover:bg-[#E8F2ED] hover:border-[#A8C5B5]">
              {generatingFlash ? <><Loader2 size={12} className="animate-spin mr-1" />Generating...</> : <><Sparkles size={12} className="mr-1" />Generate</>}
            </Button>
          )}
        </div>

        {/* Video */}
        <div className="bg-white rounded-2xl border border-[#EBEBEB] p-4">
          <div className="w-9 h-9 rounded-xl bg-[#F0EDFB] flex items-center justify-center mb-3">
            <Play size={18} className="text-[#8B7EC8]" />
          </div>
          <h3 className="font-medium text-[#2D2D2D] text-sm">Video Explanation</h3>
          <p className="text-xs text-[#7A7A7A] mt-0.5 mb-3">Slide-by-slide lesson</p>
          {errors.video && <p className="text-xs text-red-500 mb-2">{errors.video}</p>}
          {videoScript ? (
            <button onClick={() => setShowVideo(true)}
              className="text-xs font-medium text-[#8B7EC8] flex items-center gap-1">
              <CheckCircle2 size={12} /> Watch Again →
            </button>
          ) : (
            <Button onClick={generateVideo} disabled={generatingVideo || !hasContent} size="sm"
              className="w-full rounded-xl text-xs bg-transparent border border-[#EBEBEB] text-[#2D2D2D] hover:bg-[#F0EDFB] hover:border-[#C5B8E8]">
              {generatingVideo ? <><Loader2 size={12} className="animate-spin mr-1" />Generating...</> : <><Sparkles size={12} className="mr-1" />Generate</>}
            </Button>
          )}
        </div>
      </div>

      {/* Ask AI about this note */}
      <div className="bg-[#F7E8EA] rounded-2xl p-4 mb-6 flex items-center justify-between animate-fade-up-delay-2">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-[#E8B4B8] rounded-xl flex items-center justify-center">
            <MessageSquare size={16} className="text-white" />
          </div>
          <div>
            <p className="text-sm font-medium text-[#2D2D2D]">Ask AI about this note</p>
            <p className="text-xs text-[#7A7A7A]">Chat tutor with full context from this note</p>
          </div>
        </div>
        <Link href={`/chat?noteId=${id}`}>
          <Button size="sm" className="rounded-xl bg-[#E8B4B8] hover:bg-[#D4949A] text-white border-0 text-xs">
            Open Chat
          </Button>
        </Link>
      </div>

      {/* Extracted text */}
      <div className="bg-white rounded-2xl border border-[#EBEBEB] p-5 animate-fade-up-delay-3">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-medium text-[#2D2D2D]" style={{ fontFamily: "Fraunces, serif" }}>Note Content</h2>
          {!editing ? (
            <Button size="sm" variant="ghost" className="text-xs text-[#7A7A7A]" onClick={() => setEditing(true)}>
              Edit
            </Button>
          ) : (
            <div className="flex gap-2">
              <Button size="sm" variant="ghost" className="text-xs" onClick={() => { setEditing(false); setEditText(note.extractedText); }}>Cancel</Button>
              <Button size="sm" className="text-xs bg-[#E8B4B8] hover:bg-[#D4949A] text-white border-0 rounded-xl" onClick={saveEdit} disabled={saving}>
                {saving ? "Saving..." : "Save"}
              </Button>
            </div>
          )}
        </div>
        {editing ? (
          <Textarea
            value={editText}
            onChange={e => setEditText(e.target.value)}
            className="min-h-80 text-sm font-mono rounded-xl"
            placeholder="Paste your notes here..."
          />
        ) : (
          <pre className="text-sm text-[#2D2D2D] whitespace-pre-wrap font-sans leading-relaxed max-h-96 overflow-y-auto">
            {note.extractedText
              ? (note.extractedText.startsWith("[Text extraction failed")
                  ? <span className="text-amber-600 italic">{note.extractedText}</span>
                  : note.extractedText)
              : <span className="text-[#7A7A7A] italic">Click Edit to paste your notes here.</span>
            }
          </pre>
        )}
      </div>

      {/* Video Modal */}
      {showVideo && videoScript && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" onClick={() => setShowVideo(false)}>
          <div className="bg-white rounded-3xl max-w-2xl w-full p-8 relative" onClick={e => e.stopPropagation()}>
            <button onClick={() => setShowVideo(false)} className="absolute top-4 right-4 text-[#7A7A7A] hover:text-[#2D2D2D]">
              <X size={18} />
            </button>

            {/* Progress */}
            <div className="flex gap-1 mb-6">
              {videoScript.slides.map((_, i) => (
                <div key={i} className={`h-1 flex-1 rounded-full transition-all ${i <= videoSlide ? "bg-[#E8B4B8]" : "bg-[#EBEBEB]"}`} />
              ))}
            </div>

            <div className="min-h-64">
              {(() => {
                const slide = videoScript.slides[videoSlide];
                const typeColors: Record<string, string> = {
                  intro: "bg-[#F7E8EA] text-[#D4949A]",
                  concept: "bg-[#E8F2ED] text-[#6BA88A]",
                  example: "bg-[#F0EDFB] text-[#8B7EC8]",
                  summary: "bg-[#F7E8EA] text-[#D4949A]",
                  diagram: "bg-[#FBF0ED] text-[#C87E6B]",
                };
                const badge = typeColors[slide.type] || typeColors.concept;
                return (
                  <div className="animate-fade-up" key={videoSlide}>
                    <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${badge} mb-3 inline-block capitalize`}>
                      {slide.type}
                    </span>
                    <h2 className="text-2xl font-semibold text-[#2D2D2D] mb-4" style={{ fontFamily: "Fraunces, serif" }}>
                      {slide.heading}
                    </h2>
                    {slide.bullets && (
                      <ul className="space-y-2 mb-4">
                        {slide.bullets.map((b, i) => (
                          <li key={i} className="flex items-start gap-2 text-sm text-[#2D2D2D]">
                            <span className="w-1.5 h-1.5 bg-[#E8B4B8] rounded-full mt-1.5 flex-shrink-0" />
                            {b}
                          </li>
                        ))}
                      </ul>
                    )}
                    {slide.code && (
                      <pre className="bg-[#F5F5F3] rounded-xl p-4 text-xs font-mono text-[#2D2D2D] overflow-x-auto mb-4">
                        {slide.code}
                      </pre>
                    )}
                    {slide.narration && (
                      <p className="text-sm text-[#7A7A7A] italic border-t border-[#EBEBEB] pt-3 mt-3">
                        🎙 {slide.narration}
                      </p>
                    )}
                  </div>
                );
              })()}
            </div>

            {/* Controls */}
            <div className="flex items-center justify-between mt-6">
              <Button variant="outline" size="sm" className="rounded-xl gap-1.5"
                onClick={() => setVideoSlide(s => Math.max(0, s - 1))} disabled={videoSlide === 0}>
                <ChevronLeft size={14} /> Prev
              </Button>
              <span className="text-xs text-[#7A7A7A]">{videoSlide + 1} / {videoScript.slides.length}</span>
              {videoSlide < videoScript.slides.length - 1 ? (
                <Button size="sm" className="rounded-xl gap-1.5 bg-[#E8B4B8] hover:bg-[#D4949A] text-white border-0"
                  onClick={() => setVideoSlide(s => s + 1)}>
                  Next <ChevronRight size={14} />
                </Button>
              ) : (
                <Button size="sm" className="rounded-xl bg-[#A8C5B5] hover:bg-[#8DAF9F] text-white border-0"
                  onClick={() => setShowVideo(false)}>
                  Done ✓
                </Button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
